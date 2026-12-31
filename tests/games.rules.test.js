// Tests for the games rules in firestore.rules: who can read, create, join,
// leave, edit, and cancel games. Every rule has tests for what should be
// allowed AND for what should be refused.
//
// Runs on the Firestore emulator. Run with: npm run test:rules
import { readFileSync } from 'node:fs'
import { afterAll, beforeAll, beforeEach, describe, test } from 'vitest'
import { initializeTestEnvironment, assertSucceeds, assertFails } from '@firebase/rules-unit-testing'
import {
  doc,
  getDoc,
  getDocs,
  collection,
  setDoc,
  updateDoc,
  deleteDoc,
  writeBatch,
  serverTimestamp,
  increment,
  Timestamp,
} from 'firebase/firestore'

import { ACTIVITIES } from '../src/games/gameModel'

let testEnv

beforeAll(async () => {
  testEnv = await initializeTestEnvironment({
    projectId: 'demo-therecroom',
    firestore: { rules: readFileSync('firestore.rules', 'utf8') },
  })
})

beforeEach(async () => {
  await testEnv.clearFirestore()
  // Three students who finished signup.
  await testEnv.withSecurityRulesDisabled(async (context) => {
    const db = context.firestore()
    for (const [uid, username] of [['host', 'Host_1'], ['bob', 'Bob_2'], ['cara', 'Cara_3']]) {
      await setDoc(doc(db, 'users', uid), { username, createdAt: new Date() })
    }
  })
})

afterAll(async () => {
  await testEnv.cleanup()
})

const HOUR = 60 * 60 * 1000
const DAY = 24 * HOUR
const inFuture = (ms) => Timestamp.fromMillis(Date.now() + ms)

// A verified student (the sign-in token says their email is verified).
const asStudent = (uid) => testEnv.authenticatedContext(uid, { email_verified: true }).firestore()
const asUnverified = (uid) => testEnv.authenticatedContext(uid, { email_verified: false }).firestore()
const asGuest = () => testEnv.unauthenticatedContext().firestore()

const validGame = (overrides = {}) => ({
  activity: 'pool',
  startsAt: inFuture(2 * HOUR),
  maxPlayers: 4,
  hostUid: 'host',
  hostUsername: 'Host_1',
  createdAt: serverTimestamp(),
  playerCount: 1,
  status: 'open',
  ...overrides,
})

// What the "Post a game" screen will send: the game plus the host's own
// player record, in one batch.
function createGame(db, gameData, { hostUid = 'host', hostUsername = 'Host_1', id = 'g1', withHostPlayer = true } = {}) {
  const batch = writeBatch(db)
  batch.set(doc(db, 'games', id), gameData)
  if (withHostPlayer) {
    batch.set(doc(db, 'games', id, 'players', hostUid), { username: hostUsername, joinedAt: serverTimestamp() })
  }
  return batch.commit()
}

// Removes a key (e.g. to test a missing field).
const without = (obj, key) => {
  const copy = { ...obj }
  delete copy[key]
  return copy
}

// Puts a game (and its players) in place directly, skipping the rules.
async function seedGame(overrides = {}, players = { host: 'Host_1' }) {
  await testEnv.withSecurityRulesDisabled(async (context) => {
    const db = context.firestore()
    await setDoc(doc(db, 'games', 'g1'), {
      ...validGame(),
      createdAt: new Date(),
      playerCount: Object.keys(players).length,
      ...overrides,
    })
    for (const [uid, username] of Object.entries(players)) {
      await setDoc(doc(db, 'games', 'g1', 'players', uid), { username, joinedAt: new Date() })
    }
  })
}

// What the "Join" button will send.
function join(db, uid, username, { countChange = 1 } = {}) {
  const batch = writeBatch(db)
  batch.set(doc(db, 'games', 'g1', 'players', uid), { username, joinedAt: serverTimestamp() })
  batch.update(doc(db, 'games', 'g1'), { playerCount: increment(countChange) })
  return batch.commit()
}

// What the "Leave" button will send.
function leave(db, uid, { countChange = -1 } = {}) {
  const batch = writeBatch(db)
  batch.delete(doc(db, 'games', 'g1', 'players', uid))
  batch.update(doc(db, 'games', 'g1'), { playerCount: increment(countChange) })
  return batch.commit()
}

describe('reading games', () => {
  test('a verified student can read and list games and players', async () => {
    await seedGame()
    const db = asStudent('bob')
    await assertSucceeds(getDoc(doc(db, 'games', 'g1')))
    await assertSucceeds(getDocs(collection(db, 'games')))
    await assertSucceeds(getDocs(collection(db, 'games', 'g1', 'players')))
  })

  test('a student whose email is not verified cannot read games', async () => {
    await seedGame()
    const db = asUnverified('bob')
    await assertFails(getDoc(doc(db, 'games', 'g1')))
    await assertFails(getDocs(collection(db, 'games', 'g1', 'players')))
  })

  test('a verified account without a profile (signup unfinished) cannot read games', async () => {
    await seedGame()
    await assertFails(getDocs(collection(asStudent('noprofile'), 'games')))
  })

  test('signed-out visitors cannot read games', async () => {
    await seedGame()
    await assertFails(getDocs(collection(asGuest(), 'games')))
  })
})

describe('creating games', () => {
  test('a verified student can host a valid game', async () => {
    await assertSucceeds(createGame(asStudent('host'), validGame()))
  })

  test('every activity in gameModel.js is accepted (the two lists match)', async () => {
    for (const [i, { id }] of ACTIVITIES.entries()) {
      const extra = id === 'other' ? { customName: 'Cornhole' } : {}
      await assertSucceeds(createGame(asStudent('host'), validGame({ activity: id, ...extra }), { id: `g${i}` }))
    }
  })

  test('"other" with a custom name, and an optional note, are accepted', async () => {
    await assertSucceeds(createGame(asStudent('host'),
      validGame({ activity: 'other', customName: 'Cornhole', note: 'Bring your own bags' })))
  })

  test('cannot host as another student', async () => {
    await assertFails(createGame(asStudent('bob'), validGame({ hostUid: 'host' }), { hostUid: 'host' }))
  })

  test('cannot use a username that is not yours', async () => {
    await assertFails(createGame(asStudent('host'), validGame({ hostUsername: 'Admin' })))
  })

  test('unverified students cannot create games', async () => {
    await assertFails(createGame(asUnverified('host'), validGame()))
  })

  test('a 200-character custom name is refused', async () => {
    await assertFails(createGame(asStudent('host'), validGame({ activity: 'other', customName: 'x'.repeat(200) })))
  })

  test('custom name rules: required for "other", not blank, max 30, not allowed on presets', async () => {
    const db = asStudent('host')
    await assertFails(createGame(db, validGame({ activity: 'other' })))
    await assertFails(createGame(db, validGame({ activity: 'other', customName: '   ' })))
    await assertFails(createGame(db, validGame({ activity: 'other', customName: 'x'.repeat(31) })))
    await assertSucceeds(createGame(db, validGame({ activity: 'other', customName: 'x'.repeat(30) })))
    await assertFails(createGame(db, validGame({ activity: 'pool', customName: 'Pool!' }), { id: 'g2' }))
  })

  test('unknown activities are refused', async () => {
    await assertFails(createGame(asStudent('host'), validGame({ activity: 'tennis' })))
  })

  test('startsAt must be a timestamp, in the future, at most 14 days ahead', async () => {
    const db = asStudent('host')
    await assertFails(createGame(db, validGame({ startsAt: inFuture(-HOUR) })))
    await assertFails(createGame(db, validGame({ startsAt: inFuture(15 * DAY) })))
    await assertFails(createGame(db, validGame({ startsAt: '2027-01-01T18:00' })))
    await assertSucceeds(createGame(db, validGame({ startsAt: inFuture(13 * DAY) })))
  })

  test('maxPlayers must be a whole number from 2 to 16', async () => {
    const db = asStudent('host')
    await assertFails(createGame(db, validGame({ maxPlayers: 1 })))
    await assertFails(createGame(db, validGame({ maxPlayers: 17 })))
    await assertFails(createGame(db, validGame({ maxPlayers: 2.5 })))
    await assertFails(createGame(db, validGame({ maxPlayers: '4' })))
    await assertSucceeds(createGame(db, validGame({ maxPlayers: 16 })))
  })

  test('note must be text of at most 140 characters', async () => {
    const db = asStudent('host')
    await assertFails(createGame(db, validGame({ note: 'x'.repeat(141) })))
    await assertFails(createGame(db, validGame({ note: 42 })))
    await assertSucceeds(createGame(db, validGame({ note: 'x'.repeat(140) })))
  })

  test('extra or missing fields are refused', async () => {
    const db = asStudent('host')
    await assertFails(createGame(db, validGame({ featured: true })))
    await assertFails(createGame(db, without(validGame(), 'maxPlayers')))
  })

  test('must start open with only the host: no fake player counts or statuses', async () => {
    const db = asStudent('host')
    await assertFails(createGame(db, validGame({ playerCount: 0 })))
    await assertFails(createGame(db, validGame({ playerCount: 4 })))
    await assertFails(createGame(db, validGame({ status: 'cancelled' })))
  })

  test("the host's player record must be saved in the same batch", async () => {
    await assertFails(createGame(asStudent('host'), validGame(), { withHostPlayer: false }))
  })

  test('createdAt must be the server time', async () => {
    await assertFails(createGame(asStudent('host'), validGame({ createdAt: Timestamp.fromMillis(0) })))
  })
})

describe('joining games', () => {
  test('a verified student can join an open game, and playerCount goes up', async () => {
    await seedGame()
    await assertSucceeds(join(asStudent('bob'), 'bob', 'Bob_2'))
  })

  test('cannot join as another student', async () => {
    await seedGame()
    // Bob tries to add Cara.
    await assertFails(join(asStudent('bob'), 'cara', 'Cara_3'))
  })

  test('cannot sneak another student in while joining yourself', async () => {
    // Bob joins (count +1, which the game rule accepts) and also adds Cara in
    // the same batch. Only the player rule's "must be your own uid" stops this.
    await seedGame()
    const db = asStudent('bob')
    const batch = writeBatch(db)
    batch.set(doc(db, 'games', 'g1', 'players', 'bob'), { username: 'Bob_2', joinedAt: serverTimestamp() })
    batch.set(doc(db, 'games', 'g1', 'players', 'cara'), { username: 'Cara_3', joinedAt: serverTimestamp() })
    batch.update(doc(db, 'games', 'g1'), { playerCount: increment(1) })
    await assertFails(batch.commit())
  })

  test('cannot join under a fake username', async () => {
    await seedGame()
    await assertFails(join(asStudent('bob'), 'bob', 'Host_1'))
  })

  test('playerCount must go up by exactly 1 with the player record', async () => {
    await seedGame()
    const db = asStudent('bob')
    await assertFails(join(db, 'bob', 'Bob_2', { countChange: 0 }))
    await assertFails(join(db, 'bob', 'Bob_2', { countChange: 2 }))
    await assertFails(setDoc(doc(db, 'games', 'g1', 'players', 'bob'), { username: 'Bob_2', joinedAt: serverTimestamp() }))
    await assertFails(updateDoc(doc(db, 'games', 'g1'), { playerCount: increment(1) }))
  })

  test('cannot join a full game', async () => {
    await seedGame({ maxPlayers: 2 }, { host: 'Host_1', cara: 'Cara_3' })
    await assertFails(join(asStudent('bob'), 'bob', 'Bob_2'))
  })

  test('race for the last spot: the first wins, the second is refused', async () => {
    await seedGame({ maxPlayers: 2 })
    await assertSucceeds(join(asStudent('bob'), 'bob', 'Bob_2'))
    await assertFails(join(asStudent('cara'), 'cara', 'Cara_3'))
  })

  test('cannot join a cancelled game or one that has started', async () => {
    await seedGame({ status: 'cancelled' })
    await assertFails(join(asStudent('bob'), 'bob', 'Bob_2'))
    await seedGame({ startsAt: inFuture(-HOUR) })
    await assertFails(join(asStudent('bob'), 'bob', 'Bob_2'))
  })

  test('cannot join the same game twice', async () => {
    await seedGame({}, { host: 'Host_1', bob: 'Bob_2' })
    await assertFails(join(asStudent('bob'), 'bob', 'Bob_2'))
  })

  test('unverified students cannot join', async () => {
    await seedGame()
    await assertFails(join(asUnverified('bob'), 'bob', 'Bob_2'))
  })
})

describe('leaving games', () => {
  test('a player can leave, and playerCount goes down', async () => {
    await seedGame({}, { host: 'Host_1', bob: 'Bob_2' })
    await assertSucceeds(leave(asStudent('bob'), 'bob'))
  })

  test('cannot remove another student', async () => {
    await seedGame({}, { host: 'Host_1', bob: 'Bob_2', cara: 'Cara_3' })
    await assertFails(leave(asStudent('bob'), 'cara'))
  })

  test('playerCount must go down by exactly 1', async () => {
    await seedGame({}, { host: 'Host_1', bob: 'Bob_2' })
    const db = asStudent('bob')
    await assertFails(leave(db, 'bob', { countChange: 0 }))
    await assertFails(deleteDoc(doc(db, 'games', 'g1', 'players', 'bob')))
  })

  test('the host cannot leave their own game (they cancel instead)', async () => {
    await seedGame({}, { host: 'Host_1', bob: 'Bob_2' })
    await assertFails(leave(asStudent('host'), 'host'))
  })

  test('cannot lower playerCount without having joined', async () => {
    await seedGame({}, { host: 'Host_1', bob: 'Bob_2' })
    await assertFails(updateDoc(doc(asStudent('cara'), 'games', 'g1'), { playerCount: increment(-1) }))
  })
})

describe('editing and cancelling games', () => {
  test('the host can edit the time, max players, and note', async () => {
    await seedGame()
    await assertSucceeds(updateDoc(doc(asStudent('host'), 'games', 'g1'), {
      startsAt: inFuture(5 * HOUR), maxPlayers: 6, note: 'Moved to 7pm',
    }))
  })

  test('a non-host cannot edit a game', async () => {
    await seedGame({}, { host: 'Host_1', bob: 'Bob_2' })
    await assertFails(updateDoc(doc(asStudent('bob'), 'games', 'g1'), { note: 'Hijacked' }))
  })

  test('the host can cancel; a non-host cannot', async () => {
    await seedGame({}, { host: 'Host_1', bob: 'Bob_2' })
    await assertFails(updateDoc(doc(asStudent('bob'), 'games', 'g1'), { status: 'cancelled' }))
    await assertSucceeds(updateDoc(doc(asStudent('host'), 'games', 'g1'), { status: 'cancelled' }))
  })

  test('the host can remove a cancelled game when nobody else joined', async () => {
    await seedGame({ status: 'cancelled' })
    await assertSucceeds(updateDoc(doc(asStudent('host'), 'games', 'g1'), { status: 'removed' }))
  })

  test('a cancelled game with other players cannot be removed, so they see it was cancelled', async () => {
    await seedGame({ status: 'cancelled' }, { host: 'Host_1', bob: 'Bob_2' })
    await assertFails(updateDoc(doc(asStudent('host'), 'games', 'g1'), { status: 'removed' }))
  })

  test('a non-host cannot remove a game, and an open game must be cancelled first', async () => {
    await seedGame({ status: 'cancelled' })
    await assertFails(updateDoc(doc(asStudent('bob'), 'games', 'g1'), { status: 'removed' }))
    await seedGame({ status: 'open' })
    await assertFails(updateDoc(doc(asStudent('host'), 'games', 'g1'), { status: 'removed' }))
  })

  test('a removed game cannot be brought back or changed at the same time as removing', async () => {
    await seedGame({ status: 'removed' })
    await assertFails(updateDoc(doc(asStudent('host'), 'games', 'g1'), { status: 'open' }))
    await seedGame({ status: 'cancelled' })
    await assertFails(updateDoc(doc(asStudent('host'), 'games', 'g1'), { status: 'removed', note: 'bye' }))
  })

  test('a cancelled game cannot be edited or un-cancelled', async () => {
    await seedGame({ status: 'cancelled' })
    const db = asStudent('host')
    await assertFails(updateDoc(doc(db, 'games', 'g1'), { note: 'Back on!' }))
    await assertFails(updateDoc(doc(db, 'games', 'g1'), { status: 'open' }))
  })

  test('even the host cannot change who hosts, the host name, createdAt, or playerCount', async () => {
    await seedGame()
    const db = asStudent('host')
    await assertFails(updateDoc(doc(db, 'games', 'g1'), { hostUid: 'bob' }))
    await assertFails(updateDoc(doc(db, 'games', 'g1'), { hostUsername: 'Someone' }))
    await assertFails(updateDoc(doc(db, 'games', 'g1'), { createdAt: serverTimestamp() }))
    await assertFails(updateDoc(doc(db, 'games', 'g1'), { playerCount: 3 }))
  })

  test('edits are validated too (e.g. no 200-character custom name)', async () => {
    await seedGame()
    const db = asStudent('host')
    await assertFails(updateDoc(doc(db, 'games', 'g1'), { activity: 'other', customName: 'x'.repeat(200) }))
    await assertFails(updateDoc(doc(db, 'games', 'g1'), { startsAt: inFuture(-HOUR) }))
  })

  test('maxPlayers cannot drop below the number who already joined', async () => {
    await seedGame({ maxPlayers: 4 }, { host: 'Host_1', bob: 'Bob_2', cara: 'Cara_3' })
    const db = asStudent('host')
    await assertFails(updateDoc(doc(db, 'games', 'g1'), { maxPlayers: 2 }))
    await assertSucceeds(updateDoc(doc(db, 'games', 'g1'), { maxPlayers: 3 }))
  })

  test('nobody can delete a game, not even the host', async () => {
    await seedGame()
    await assertFails(deleteDoc(doc(asStudent('host'), 'games', 'g1')))
  })

  test('player records cannot be edited after joining', async () => {
    await seedGame({}, { host: 'Host_1', bob: 'Bob_2' })
    await assertFails(updateDoc(doc(asStudent('bob'), 'games', 'g1', 'players', 'bob'), { username: 'Bob_2' }))
  })
})
