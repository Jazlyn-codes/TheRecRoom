// Keeps track of who is signed in and their profile, and shares that with the
// whole app through AuthContext. Wraps everything in App.jsx.
import { useCallback, useEffect, useState } from 'react'
import { onAuthStateChanged } from 'firebase/auth'
import { doc, onSnapshot } from 'firebase/firestore'

import { auth, db } from '../firebase'
import { AuthContext } from './AuthContext'
import { hasVerifiedToken, isVerified } from './nextStep'

export const AuthProvider = ({ children }) => {
    // undefined = "haven't heard from Firebase yet", null = signed out.
    const [user, setUser] = useState(undefined)
    const [profile, setProfile] = useState(undefined)
    const [verified, setVerified] = useState(false)
    // True once we've heard from Firebase for the first time. Never goes back
    // to false, so later changes (like signing in during Signup) don't swap
    // the whole app for a loading screen in the middle of what the user is doing.
    const [ready, setReady] = useState(false)

    useEffect(() => {
        let stopProfileListener = () => {}

        // Firebase calls this when the page loads (once it has checked for a
        // saved session) and again on every sign-in and sign-out.
        const stopAuthListener = onAuthStateChanged(auth, (firebaseUser) => {
            // Stop listening to the previous person's profile first. After
            // sign-out the rules would reject that read anyway.
            stopProfileListener()

            setUser(firebaseUser)
            if (firebaseUser && isVerified(firebaseUser)) {
                // Don't open the private pages until the token agrees, or
                // their first read is refused by the rules.
                setVerified(undefined)
                hasVerifiedToken(firebaseUser)
                    // Offline we can't check. Let them in: the pages show
                    // their own connection errors, and the rules still decide.
                    .catch(() => true)
                    .then((result) => {
                        // Ignore a late answer about someone who has since logged out.
                        if (auth.currentUser === firebaseUser) setVerified(result)
                    })
            } else {
                setVerified(false)
            }

            if (!firebaseUser) {
                setProfile(null)
                setReady(true)
                return
            }

            setProfile(undefined)
            // onSnapshot keeps listening, so the profile appears here the
            // moment Signup's batch saves it. A one-time getDoc would run too
            // early, because Firebase signs the user in BEFORE their profile
            // is written.
            stopProfileListener = onSnapshot(
                doc(db, 'users', firebaseUser.uid),
                (snap) => {
                    setProfile(snap.exists() ? snap.data() : null)
                    setReady(true)
                },
                (error) => {
                    if (import.meta.env.DEV) console.error('[Profile listener]', error.code, error)
                    setProfile(null)
                    setReady(true)
                },
            )
        })

        return () => {
            stopAuthListener()
            stopProfileListener()
        }
    }, [])

    // Firebase doesn't notice on its own when someone clicks the verification
    // link (that happens in another tab or app), so we ask it to re-check.
    const refreshUser = useCallback(async () => {
        const current = auth.currentUser
        if (!current) return false
        await current.reload()
        // Also refresh the sign-in token, so the "email verified" fact the
        // security rules see is up to date, not just the one in the browser.
        await current.getIdToken(true)
        const nowVerified = isVerified(current)
        setVerified(nowVerified)
        return nowVerified
    }, [])

    // On first load, wait until we know who is signed in (and have their
    // profile) before showing any page. Otherwise a signed-in user would see
    // the Login page flash for a moment on every reload.
    if (!ready) {
        return <p className='auth-loading'>Loading…</p>
    }

    return (
        <AuthContext.Provider value={{ user, profile, verified, refreshUser }}>
            {children}
        </AuthContext.Provider>
    )
}
