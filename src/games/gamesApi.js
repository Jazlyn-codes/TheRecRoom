// Every Firestore call about games lives here, so the screens don't need to
// know how games are stored, and tests can run the exact same code.
//
// `db` is passed in instead of imported so the integration tests can hand in
// a database connected to the emulator.
//
// All writes use a transaction rather than a plain write or batch:
//  - It reads the latest data first, so we can say exactly why something
//    failed ("someone took the last spot") instead of a vague refusal.
//  - It fails when offline. A plain write would wait in a queue and could join
//    you to a game much later, when you no longer expect it.
// The checks here are for clear messages; firestore.rules does the enforcing.
import {
  collection,
  deleteField,
  doc,
  getDoc,
  limit,
  onSnapshot,
  orderBy,
  query,
  runTransaction,
  serverTimestamp,
  Timestamp,
  where,
} from 'firebase/firestore'

import { HOURS_LISTED_AFTER_START } from './gameModel'

// Caps how many documents one visit can read, since reads cost money.
const LIST_LIMIT = 50

// Shaped like a Firebase error (it has a code) so friendlyError() handles both.
const gameError = (code) => Object.assign(new Error(code), { code })

const gameRef = (db, gameId) => doc(db, 'games', gameId)
const playerRef = (db, gameId, uid) => doc(db, 'games', gameId, 'players', uid)
const withId = (snap) => ({ id: snap.id, ...snap.data() })

// Without this option, Firestore wouldn't call us when it reconnects and finds
// the data unchanged, and the "can't connect" message would never go away.
const LISTEN_OPTIONS = { includeMetadataChanges: true }

// Offline, Firestore reports "nothing there" from its empty local cache. That
// isn't an answer from the server, so we must not show "No games yet".
const OFFLINE = { code: 'unavailable' }

// ── Listening ─────────────────────────────────────────────────────────────
// Each returns a function that stops the listener.

// Soonest first. Cancelled games are included, so this only filters and sorts
// on startsAt, which Firestore indexes automatically.
export function listenToGames(db, onGames, onError) {
  const oldest = Date.now() - HOURS_LISTED_AFTER_START * 60 * 60 * 1000
  const upcoming = query(
    collection(db, 'games'),
    where('startsAt', '>', Timestamp.fromMillis(oldest)),
    orderBy('startsAt'),
    limit(LIST_LIMIT),
  )
  return onSnapshot(upcoming, LISTEN_OPTIONS, (snap) => {
    if (snap.empty && snap.metadata.fromCache) onError(OFFLINE)
    else onGames(snap.docs.map(withId))
  }, onError)
}

// Calls onGame(null) when the server confirms there's no such game.
export function listenToGame(db, gameId, onGame, onError) {
  return onSnapshot(gameRef(db, gameId), LISTEN_OPTIONS, (snap) => {
    if (snap.exists()) onGame(withId(snap))
    else if (snap.metadata.fromCache) onError(OFFLINE)
    else onGame(null)
  }, onError)
}

// In the order people joined, so the host comes first.
export function listenToPlayers(db, gameId, onPlayers, onError) {
  const players = query(collection(db, 'games', gameId, 'players'), orderBy('joinedAt'))
  return onSnapshot(players, LISTEN_OPTIONS, (snap) => {
    if (snap.empty && snap.metadata.fromCache) onError(OFFLINE)
    else onPlayers(snap.docs.map(withId))
  }, onError)
}

// ── One-time read ─────────────────────────────────────────────────────────

// For the Edit form, which needs starting values once. A listener could
// replace what the host is typing.
export async function fetchGame(db, gameId) {
  const snap = await getDoc(gameRef(db, gameId))
  return snap.exists() ? withId(snap) : null
}

// ── Writing ───────────────────────────────────────────────────────────────

// Creates the game with the host as its first player. Returns the new ID.
export async function createGame(db, { uid, username }, values) {
  const ref = doc(collection(db, 'games')) // picks a random ID; saves nothing yet
  const game = {
    activity: values.activity,
    startsAt: Timestamp.fromDate(new Date(values.startsAt)),
    maxPlayers: Number(values.maxPlayers),
    hostUid: uid,
    hostUsername: username,
    createdAt: serverTimestamp(),
    playerCount: 1,
    status: 'open',
  }
  // Optional fields are left out entirely when unused; the rules refuse a
  // customName on a preset activity.
  if (values.activity === 'other') game.customName = values.customName.trim()
  if (values.note.trim()) game.note = values.note.trim()

  await runTransaction(db, async (tx) => {
    tx.set(ref, game)
    tx.set(playerRef(db, ref.id, uid), { username, joinedAt: serverTimestamp() })
  })
  return ref.id
}

// Reads the latest version of a game inside a transaction and checks it's
// still open and hasn't started.
async function getOpenGame(tx, db, gameId) {
  const snap = await tx.get(gameRef(db, gameId))
  if (!snap.exists()) throw gameError('game/not-found')
  const game = snap.data()
  if (game.status !== 'open') throw gameError('game/not-open')
  if (game.startsAt.toMillis() <= Date.now()) throw gameError('game/started')
  return game
}

export function updateGame(db, gameId, values) {
  return runTransaction(db, async (tx) => {
    const game = await getOpenGame(tx, db, gameId)
    const maxPlayers = Number(values.maxPlayers)
    if (maxPlayers < game.playerCount) throw gameError('game/too-many-joined')
    tx.update(gameRef(db, gameId), {
      activity: values.activity,
      // deleteField() clears leftovers, e.g. after switching "Other" to Pool.
      customName: values.activity === 'other' ? values.customName.trim() : deleteField(),
      startsAt: Timestamp.fromDate(new Date(values.startsAt)),
      maxPlayers,
      note: values.note.trim() || deleteField(),
    })
  })
}

// Joining and leaving both change playerCount. If two people do it at the same
// moment, the rules compare the slower one's outdated count with the new one
// and refuse it as "permission-denied". Trying again reads the new count, so it
// either works or gives the real reason (e.g. the game is now full).
async function changePlayers(db, change, triesLeft = 3) {
  try {
    return await runTransaction(db, change)
  } catch (error) {
    if (error.code !== 'permission-denied' || triesLeft <= 1) throw error
    return changePlayers(db, change, triesLeft - 1)
  }
}

export function joinGame(db, gameId, { uid, username }) {
  return changePlayers(db, async (tx) => {
    const game = await getOpenGame(tx, db, gameId)
    const player = await tx.get(playerRef(db, gameId, uid))
    if (player.exists()) return // already in, e.g. joined on another device
    if (game.playerCount >= game.maxPlayers) throw gameError('game/full')
    tx.set(playerRef(db, gameId, uid), { username, joinedAt: serverTimestamp() })
    tx.update(gameRef(db, gameId), { playerCount: game.playerCount + 1 })
  })
}

export function leaveGame(db, gameId, uid) {
  return changePlayers(db, async (tx) => {
    const game = await getOpenGame(tx, db, gameId)
    const player = await tx.get(playerRef(db, gameId, uid))
    if (!player.exists()) return // already left on another device
    tx.delete(playerRef(db, gameId, uid))
    tx.update(gameRef(db, gameId), { playerCount: game.playerCount - 1 })
  })
}

export function cancelGame(db, gameId) {
  return runTransaction(db, async (tx) => {
    await getOpenGame(tx, db, gameId)
    tx.update(gameRef(db, gameId), { status: 'cancelled' })
  })
}

// Hides a cancelled game from the list straight away. The rules only allow it
// when nobody but the host had joined.
export function removeGame(db, gameId) {
  return runTransaction(db, async (tx) => {
    tx.update(gameRef(db, gameId), { status: 'removed' })
  })
}
