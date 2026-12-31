// The shared "who is signed in" value. AuthProvider fills it in; any page
// reads it with useAuth(), instead of each page asking Firebase on its own.
import { createContext, useContext } from 'react'

export const AuthContext = createContext(null)

// Returns { user, profile, verified, refreshUser }.
//   user:     the Firebase Auth user, or null when signed out
//   profile:  their users/{uid} document data, or null if it doesn't exist yet
//   verified: whether their email counts as verified (see isVerified), or
//             undefined while their sign-in token is being checked
//   refreshUser(): re-check the user with Firebase, e.g. after they click
//                  the link in the verification email
export function useAuth() {
  return useContext(AuthContext)
}
