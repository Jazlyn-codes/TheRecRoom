// Route guards: wrappers in App.jsx that decide whether a page may be shown
// or the person should be sent somewhere else first. The order of the checks
// lives in nextStep.js.
//
// Guards only control what the browser shows. They are not security: the data
// itself is protected by firestore.rules.
import { useState } from 'react'
import { Navigate } from 'react-router-dom'

import { useAuth } from './AuthContext'
import { nextStep } from './nextStep'

// For pages that need a fully set-up account (Home and everything after it).
export const RequireAuth = ({ children }) => {
    const step = nextStep(useAuth())
    if (step === 'loading') return <p className='auth-loading'>Loading…</p>
    if (step) return <Navigate to={step} replace />
    return children
}

// For the in-between pages (/verify-email, /choose-username). The page is only
// shown when it's the step this person is actually on, so a verified user can't
// get stuck on /verify-email and a signed-out visitor can't open either one.
export const RequireStep = ({ step: thisStep, children }) => {
    const step = nextStep(useAuth())
    if (step === 'loading') return <p className='auth-loading'>Loading…</p>
    if (step === thisStep) return children
    return <Navigate to={step ?? '/'} replace />
}

// For Login and Signup: someone already signed in has no reason to be here.
//
// It only checks once, when the page first opens. Signing up (or logging in)
// signs the person in while they're still on this page, and Signup still has
// work to do after that (saving the profile, sending the email). Redirecting
// then would yank them away halfway, so each page navigates by itself when
// it's finished.
export const RedirectIfSignedIn = ({ children }) => {
    const { user } = useAuth()
    const [signedInOnArrival] = useState(user !== null)
    if (signedInOnArrival) return <Navigate to='/' replace />
    return children
}
