// Integration tests: run the real Firebase SDK against the local Auth and
// Firestore emulators, doing the same calls our pages make (signup batch,
// email verification, password reset) and checking that Firebase, our
// security rules, and our own helper code all work together.
//
// They don't click through the pages; browser tests (Playwright) will do that
// later. Nothing here touches the real Firebase project: "demo-" projects
// can only talk to emulators.
//
// Run with: npm run test:integration (starts the emulators automatically)
import { beforeAll, beforeEach, afterAll, describe, expect, test } from 'vitest'
import { initializeApp, deleteApp } from 'firebase/app'
import {
  getAuth,
  connectAuthEmulator,
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  signOut,
  sendEmailVerification,
  sendPasswordResetEmail,
  confirmPasswordReset,
} from 'firebase/auth'
import {
  getFirestore,
  connectFirestoreEmulator,
  doc,
  getDoc,
  writeBatch,
  serverTimestamp,
} from 'firebase/firestore'

import { hasVerifiedToken, isVerified } from '../src/auth/nextStep'

const PROJECT = 'demo-therecroom'
const AUTH_URL = 'http://127.0.0.1:9099'
const FIRESTORE_URL = 'http://127.0.0.1:8080'

let app, auth, db

beforeAll(() => {
  app = initializeApp({ apiKey: 'demo-api-key', projectId: PROJECT, authDomain: `${PROJECT}.firebaseapp.com` })
  auth = getAuth(app)
  connectAuthEmulator(auth, AUTH_URL, { disableWarnings: true })
  db = getFirestore(app)
  connectFirestoreEmulator(db, '127.0.0.1', 8080)
})

// Each test starts with no accounts and an empty database, so tests can't
// affect each other.
beforeEach(async () => {
  await signOut(auth)
  await fetch(`${AUTH_URL}/emulator/v1/projects/${PROJECT}/accounts`, { method: 'DELETE' })
  await fetch(`${FIRESTORE_URL}/emulator/v1/projects/${PROJECT}/databases/(default)/documents`, { method: 'DELETE' })
})

afterAll(async () => {
  await deleteApp(app)
})

// The emails the Auth emulator would have sent (it shows them instead of sending).
async function sentEmails(type) {
  const res = await fetch(`${AUTH_URL}/emulator/v1/projects/${PROJECT}/oobCodes`)
  const { oobCodes } = await res.json()
  return oobCodes.filter((c) => c.requestType === type)
}

// The same steps as Signup.jsx, after the account is created.
function saveProfile(uid, username) {
  const batch = writeBatch(db)
  batch.set(doc(db, 'users', uid), { username, createdAt: serverTimestamp() })
  batch.set(doc(db, 'usernames', username.toLowerCase()), { uid })
  return batch.commit()
}

describe('signup and email verification', { timeout: 20000 }, () => {
  test('a new user signs up, verifies their email, and can read their profile', async () => {
    // Signup's "is this username taken?" check runs while signed out.
    const nameSnap = await getDoc(doc(db, 'usernames', 'skater_1'))
    expect(nameSnap.exists()).toBe(false)

    const { user } = await createUserWithEmailAndPassword(auth, 'test+1@example.com', 'Password123')
    expect(isVerified(user)).toBe(false)

    await saveProfile(user.uid, 'Skater_1')

    await sendEmailVerification(user)
    const [verifyEmail] = await sentEmails('VERIFY_EMAIL')
    await fetch(verifyEmail.oobLink) // same as clicking the link in the email

    // The browser's copy of the user doesn't update by itself
    // (that's why VerifyEmail has an "I've verified" button)...
    expect(user.emailVerified).toBe(false)
    // ...until it re-checks with Firebase, like refreshUser() does.
    await user.reload()
    await user.getIdToken(true)
    expect(isVerified(user)).toBe(true)

    const profile = await getDoc(doc(db, 'users', user.uid))
    expect(profile.data().username).toBe('Skater_1')
  })

  test('after verifying, an old sign-in token is replaced so the games rules accept it', async () => {
    const { user } = await createUserWithEmailAndPassword(auth, 'test+1@example.com', 'Password123')
    await saveProfile(user.uid, 'Skater_1')
    await sendEmailVerification(user)
    const [verifyEmail] = await sentEmails('VERIFY_EMAIL')
    await fetch(verifyEmail.oobLink)

    // What happens when the page is refreshed: the user is up to date, but the
    // token is still the one from before they verified.
    await user.reload()
    expect(isVerified(user)).toBe(true)
    expect((await user.getIdTokenResult()).claims.email_verified).toBe(false)

    expect(await hasVerifiedToken(user)).toBe(true)
    const game = await getDoc(doc(db, 'games', 'none')) // refused with the old token
    expect(game.exists()).toBe(false)
  })

  test('a second person cannot take the same username, and their half-made account can be removed', async () => {
    const alice = (await createUserWithEmailAndPassword(auth, 'test+1@example.com', 'Password123')).user
    await saveProfile(alice.uid, 'Skater_1')
    await signOut(auth)

    const bob = (await createUserWithEmailAndPassword(auth, 'test+2@example.com', 'Password123')).user
    // Different capitals, same name: the rules must still refuse it.
    await expect(saveProfile(bob.uid, 'SKATER_1')).rejects.toMatchObject({ code: 'permission-denied' })

    // Signup.jsx deletes the account when the batch fails, freeing the email.
    await bob.delete()
    const again = await createUserWithEmailAndPassword(auth, 'test+2@example.com', 'Password123')
    expect(again.user.email).toBe('test+2@example.com')
  })
})

describe('password reset', { timeout: 20000 }, () => {
  test('the reset link sets a new password and the old one stops working', async () => {
    await createUserWithEmailAndPassword(auth, 'test+1@example.com', 'Password123')
    await signOut(auth)

    await sendPasswordResetEmail(auth, 'test+1@example.com')
    const [resetEmail] = await sentEmails('PASSWORD_RESET')
    expect(resetEmail.email).toBe('test+1@example.com')

    await confirmPasswordReset(auth, resetEmail.oobCode, 'NewPassword456')

    await expect(signInWithEmailAndPassword(auth, 'test+1@example.com', 'NewPassword456')).resolves.toBeTruthy()
    await signOut(auth)
    await expect(signInWithEmailAndPassword(auth, 'test+1@example.com', 'Password123')).rejects.toBeTruthy()
  })

  test('an email with no account gives only the error ForgotPassword.jsx hides', async () => {
    // The real project (with enumeration protection) gives no error at all.
    // The emulator gives auth/user-not-found, which the page treats as
    // success, so either way the user sees the same message.
    const result = await sendPasswordResetEmail(auth, 'nobody@example.com').then(
      () => 'no error',
      (err) => err.code,
    )
    expect(['no error', 'auth/user-not-found']).toContain(result)
  })
})
