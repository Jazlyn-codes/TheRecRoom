// Tests for firestore.rules. Each test acts as a pretend user and checks that
// the rules allow what the app needs and block everything else.
//
// They run against the Firestore emulator (a local, throwaway copy of
// Firestore), never the real database. Run with: npm run test:rules
import { readFileSync } from 'node:fs'
import { afterAll, beforeAll, beforeEach, describe, test } from 'vitest'
import {
  initializeTestEnvironment,
  assertSucceeds,
  assertFails,
} from '@firebase/rules-unit-testing'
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
} from 'firebase/firestore'

let testEnv

beforeAll(async () => {
  testEnv = await initializeTestEnvironment({
    // "demo-" projects never touch a real Firebase project.
    projectId: 'demo-therecroom',
    firestore: { rules: readFileSync('firestore.rules', 'utf8') },
  })
})

beforeEach(async () => {
  await testEnv.clearFirestore()
})

afterAll(async () => {
  await testEnv.cleanup()
})

// The same batch that Signup.jsx sends.
function signupBatch(db, uid, username) {
  const batch = writeBatch(db)
  batch.set(doc(db, 'users', uid), { username, createdAt: serverTimestamp() })
  batch.set(doc(db, 'usernames', username.toLowerCase()), { uid })
  return batch.commit()
}

// Puts an existing account in place, skipping the rules (test setup only).
async function seedUser(uid, username) {
  await testEnv.withSecurityRulesDisabled(async (context) => {
    const db = context.firestore()
    await setDoc(doc(db, 'users', uid), { username, createdAt: new Date() })
    await setDoc(doc(db, 'usernames', username.toLowerCase()), { uid })
  })
}

const asUser = (uid) => testEnv.authenticatedContext(uid).firestore()
const asGuest = () => testEnv.unauthenticatedContext().firestore()

describe('signup batch', () => {
  test('a signed-in user can claim a free username for themselves', async () => {
    await assertSucceeds(signupBatch(asUser('alice'), 'alice', 'Alice_01'))
  })

  test('nobody can take a username that already exists, in any letter case', async () => {
    await seedUser('alice', 'Alice')
    await assertFails(signupBatch(asUser('bob'), 'bob', 'ALICE'))
  })

  test('race: when two people claim the same name, only the first wins', async () => {
    // Both people checked the name and saw it was free. Then both submit.
    // Firestore applies the batches one after the other: the first creates
    // usernames/samename, so for the second it is an update, which is denied.
    await assertSucceeds(signupBatch(asUser('alice'), 'alice', 'samename'))
    await assertFails(signupBatch(asUser('bob'), 'bob', 'samename'))
  })

  test('a profile cannot be written without reserving its username', async () => {
    const db = asUser('alice')
    await assertFails(setDoc(doc(db, 'users', 'alice'), { username: 'alice', createdAt: serverTimestamp() }))
  })

  test('a username cannot be reserved without the matching profile', async () => {
    const db = asUser('alice')
    await assertFails(setDoc(doc(db, 'usernames', 'alice'), { uid: 'alice' }))
  })

  test("you cannot create someone else's profile or claim a name for them", async () => {
    const db = asUser('mallory')
    const batch = writeBatch(db)
    batch.set(doc(db, 'users', 'alice'), { username: 'alice', createdAt: serverTimestamp() })
    batch.set(doc(db, 'usernames', 'alice'), { uid: 'alice' })
    await assertFails(batch.commit())
  })

  test('signed-out visitors cannot sign up through Firestore', async () => {
    await assertFails(signupBatch(asGuest(), 'alice', 'alice'))
  })

  test('extra fields such as email are rejected', async () => {
    const db = asUser('alice')
    const batch = writeBatch(db)
    batch.set(doc(db, 'users', 'alice'), {
      username: 'alice',
      createdAt: serverTimestamp(),
      email: 'alice@example.com',
    })
    batch.set(doc(db, 'usernames', 'alice'), { uid: 'alice' })
    await assertFails(batch.commit())
  })

  test('createdAt must be the server time, not a time the browser picks', async () => {
    const db = asUser('alice')
    const batch = writeBatch(db)
    batch.set(doc(db, 'users', 'alice'), { username: 'alice', createdAt: new Date('2000-01-01') })
    batch.set(doc(db, 'usernames', 'alice'), { uid: 'alice' })
    await assertFails(batch.commit())
  })

  test('invalid usernames are rejected even if the form check is skipped', async () => {
    await assertFails(signupBatch(asUser('alice'), 'alice', 'no spaces!'))
    await assertFails(signupBatch(asUser('bob'), 'bob', 'ab'))
  })

  test('the usernames document ID must be the lowercase name', async () => {
    const db = asUser('alice')
    const batch = writeBatch(db)
    batch.set(doc(db, 'users', 'alice'), { username: 'Alice', createdAt: serverTimestamp() })
    batch.set(doc(db, 'usernames', 'Alice'), { uid: 'alice' })
    await assertFails(batch.commit())
  })

  test('a user cannot claim a second username', async () => {
    await seedUser('alice', 'alice')
    const db = asUser('alice')
    await assertFails(setDoc(doc(db, 'usernames', 'alice2'), { uid: 'alice' }))
  })
})

describe('reading users', () => {
  test('you can read your own profile', async () => {
    await seedUser('alice', 'alice')
    await assertSucceeds(getDoc(doc(asUser('alice'), 'users', 'alice')))
  })

  test("you cannot read someone else's profile", async () => {
    await seedUser('alice', 'alice')
    await assertFails(getDoc(doc(asUser('bob'), 'users', 'alice')))
    await assertFails(getDoc(doc(asGuest(), 'users', 'alice')))
  })

  test('nobody can list the users collection', async () => {
    await seedUser('alice', 'alice')
    await assertFails(getDocs(collection(asUser('alice'), 'users')))
  })

  test('profiles cannot be changed or deleted (no rule for it yet)', async () => {
    await seedUser('alice', 'alice')
    const db = asUser('alice')
    await assertFails(updateDoc(doc(db, 'users', 'alice'), { username: 'newname' }))
    await assertFails(deleteDoc(doc(db, 'users', 'alice')))
  })
})

describe('reading usernames', () => {
  test('anyone, even signed out, can check one exact username', async () => {
    await seedUser('alice', 'alice')
    await assertSucceeds(getDoc(doc(asGuest(), 'usernames', 'alice')))
    await assertSucceeds(getDoc(doc(asGuest(), 'usernames', 'nobody')))
  })

  test('nobody can list all usernames', async () => {
    await assertFails(getDocs(collection(asGuest(), 'usernames')))
    await assertFails(getDocs(collection(asUser('alice'), 'usernames')))
  })

  test('a taken username can never be overwritten or deleted, even by its owner', async () => {
    await seedUser('alice', 'alice')
    await assertFails(setDoc(doc(asUser('bob'), 'usernames', 'alice'), { uid: 'bob' }))
    await assertFails(setDoc(doc(asUser('alice'), 'usernames', 'alice'), { uid: 'alice' }))
    await assertFails(deleteDoc(doc(asUser('alice'), 'usernames', 'alice')))
  })
})

describe('deny by default', () => {
  test('collections without rules are closed', async () => {
    const db = asUser('alice')
    await assertFails(setDoc(doc(db, 'posts', 'p1'), { text: 'hi' }))
    await assertFails(getDoc(doc(db, 'posts', 'p1')))
  })
})
