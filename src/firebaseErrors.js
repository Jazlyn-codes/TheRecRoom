// Turns Firebase error codes into messages that are friendly to show users.
//
// We never show Firebase's raw error.message: it's written for developers
// ("Firebase: Error (auth/invalid-credential).") and can reveal details about
// how the app works. Every page that talks to Firebase uses this instead.

const messages = {
  'auth/email-already-in-use': 'An account with that email already exists. Try logging in instead.',
  'auth/invalid-email': 'Please enter a valid email address.',
  'auth/weak-password': 'Please choose a stronger password.',
  // Firebase gives one code for "no such account" and "wrong password" on
  // purpose, so attackers can't use the login form to find out which emails
  // have accounts. Our message keeps that vague too.
  'auth/invalid-credential': 'Incorrect email or password.',
  'auth/user-disabled': 'This account has been disabled.',
  'auth/too-many-requests': 'Too many attempts. Please wait a few minutes and try again.',
  'auth/network-request-failed': "Can't reach the server. Check your internet connection and try again.",
  'unavailable': "Can't reach the server. Check your internet connection and try again.",
  // Usually means a sign-in method is switched off in the Firebase console.
  'auth/operation-not-allowed': "Sign up isn't available right now. Please try again later.",
  // Firestore's security rules refused the request.
  'permission-denied': "You don't have permission to do that.",
}

export function friendlyError(error) {
  // Users only ever see the friendly message, but while developing we need
  // the real cause. import.meta.env.DEV is true only under `npm run dev`;
  // Vite removes this line from the published build.
  if (import.meta.env.DEV) {
    console.error('[Firebase error]', error?.code, error)
  }
  return messages[error?.code] ?? 'Something went wrong. Please try again.'
}
