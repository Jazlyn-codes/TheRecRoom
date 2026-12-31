// Integration tests for src/games/gamesApi.js: the same functions the Games
// screens call, run against the Auth + Firestore emulators with our real
// security rules. Each student gets their own Firebase app, so two people can
// be signed in at once, as they would be on two phones.
//
// Run with: npm run test:integration
import { afterAll, beforeEach, describe, expect, test } from 'vitest'
import { deleteApp, initializeApp } from 'firebase/app'
import { connectAuthEmulator, createUserWithEmailAndPassword, getAuth, sendEmailVerification } from 'firebase/auth'
import { connectFirestoreEmulator, doc, getFirestore, serverTimestamp, writeBatch } from 'firebase/firestore'

import { toInputValue } from '../src/games/gameHelpers'
import {
  cancelGame, createGame, fetchGame, joinGame, leaveGame, listenToGames, listenToPlayers, removeGame, updateGame,
} from '../src/games/gamesApi'

const PROJECT = 'demo-therecroom'
const AUTH_URL = 'http://127.0.0.1:9099'
const FIRESTORE_URL = 'http://127.0.0.1:8080'
const HOUR = 60 * 60 * 1000

const apps = []

// Signs up a student, verifies their email, and saves their profile.
async function newStudent(username) {
  const app = initializeApp({ apiKey: 'demo-api-key', projectId: PROJECT }, `${username}-${apps.length}`)
  apps.push(app)
  const auth = getAuth(app)
  connectAuthEmulator(auth, AUTH_URL, { disableWarnings: true })
  const db = getFirestore(app)
  connectFirestoreEmulator(db, '127.0.0.1', 8080)

  const email = `${username.toLowerCase()}@example.com`
  const { user } = await createUserWithEmailAndPassword(auth, email, 'Password123')
  await sendEmailVerification(user)
  const res = await fetch(`${AUTH_URL}/emulator/v1/projects/${PROJECT}/oobCodes`)
  const { oobCodes } = await res.json()
  await fetch(oobCodes.find((c) => c.email === email).oobLink)
  await user.reload()
  await user.getIdToken(true)

  const batch = writeBatch(db)
  batch.set(doc(db, 'users', user.uid), { username, createdAt: serverTimestamp() })
  batch.set(doc(db, 'usernames', username.toLowerCase()), { uid: user.uid })
  await batch.commit()
  return { db, uid: user.uid, username }
}

const values = (overrides = {}) => ({
  activity: 'pool', customName: '', startsAt: toInputValue(new Date(Date.now() + 2 * HOUR)), maxPlayers: '4', note: '', ...overrides,
})

// Waits until a listener reports something that passes `check`.
const waitFor = (listen, check) => new Promise((resolve, reject) => {
  const stop = listen((data) => {
    if (!check(data)) return
    setTimeout(() => stop()) // `stop` isn't set yet if data arrives at once
    resolve(data)
  }, reject)
})

beforeEach(async () => {
  await fetch(`${AUTH_URL}/emulator/v1/projects/${PROJECT}/accounts`, { method: 'DELETE' })
  await fetch(`${FIRESTORE_URL}/emulator/v1/projects/${PROJECT}/databases/(default)/documents`, { method: 'DELETE' })
})

afterAll(() => Promise.all(apps.map(deleteApp)))

describe('games', { timeout: 30000 }, () => {
  test('host creates, another student joins and leaves, and listeners see it live', async () => {
    const host = await newStudent('Host_1')
    const bob = await newStudent('Bob_2')
    const later = await createGame(host.db, host, values({ startsAt: toInputValue(new Date(Date.now() + 5 * HOUR)) }))
    const id = await createGame(host.db, host, values({ activity: 'other', customName: ' Darts ', note: ' hi ' }))

    // Soonest first, even though it was created last.
    const games = await waitFor((ok, bad) => listenToGames(bob.db, ok, bad), (g) => g.length === 2)
    expect(games.map((g) => g.id)).toEqual([id, later])
    expect(games[0]).toMatchObject({ customName: 'Darts', note: 'hi', playerCount: 1, hostUsername: 'Host_1' })

    // Bob is already listening when he joins, so the listener must report it.
    const seen = waitFor((ok, bad) => listenToPlayers(host.db, id, ok, bad), (p) => p.length === 2)
    await joinGame(bob.db, id, bob)
    expect((await seen).map((p) => p.username)).toEqual(['Host_1', 'Bob_2'])

    await joinGame(bob.db, id, bob) // tapping Join twice is harmless
    expect((await fetchGame(bob.db, id)).playerCount).toBe(2)
    await leaveGame(bob.db, id, bob.uid)
    expect((await fetchGame(bob.db, id)).playerCount).toBe(1)
  })

  test('two students racing for the last spot: one gets in, the other is told it is full', async () => {
    const host = await newStudent('Host_1')
    const bob = await newStudent('Bob_2')
    const cara = await newStudent('Cara_3')
    const id = await createGame(host.db, host, values({ maxPlayers: '2' }))

    const results = await Promise.allSettled([joinGame(bob.db, id, bob), joinGame(cara.db, id, cara)])
    expect(results.filter((r) => r.status === 'fulfilled')).toHaveLength(1)
    expect(results.find((r) => r.status === 'rejected').reason.code).toBe('game/full')
    expect((await fetchGame(host.db, id)).playerCount).toBe(2)
  })

  test('editing clears fields that no longer apply and respects who has joined', async () => {
    const host = await newStudent('Host_1')
    const bob = await newStudent('Bob_2')
    const cara = await newStudent('Cara_3')
    const id = await createGame(host.db, host, values({ activity: 'other', customName: 'Darts', note: 'hi' }))
    await joinGame(bob.db, id, bob)
    await joinGame(cara.db, id, cara)

    await updateGame(host.db, id, values({ activity: 'cards', maxPlayers: '3' }))
    const game = await fetchGame(host.db, id)
    expect(game).toMatchObject({ activity: 'cards', maxPlayers: 3 })
    expect(game).not.toHaveProperty('customName')
    expect(game).not.toHaveProperty('note')

    await expect(updateGame(host.db, id, values({ maxPlayers: '2' }))).rejects.toMatchObject({ code: 'game/too-many-joined' })
    await expect(updateGame(bob.db, id, values())).rejects.toMatchObject({ code: 'permission-denied' })
  })

  test('cancelling closes the game; removing works only if nobody else joined', async () => {
    const host = await newStudent('Host_1')
    const bob = await newStudent('Bob_2')
    const joined = await createGame(host.db, host, values())
    const empty = await createGame(host.db, host, values())
    await joinGame(bob.db, joined, bob)
    await cancelGame(host.db, joined)
    await cancelGame(host.db, empty)

    await expect(joinGame(bob.db, empty, bob)).rejects.toMatchObject({ code: 'game/not-open' })
    await expect(removeGame(host.db, joined)).rejects.toMatchObject({ code: 'permission-denied' })
    await removeGame(host.db, empty)
    expect((await fetchGame(host.db, empty)).status).toBe('removed')
  })
})
