// Verify-email page: signed-in users whose email isn't verified yet are kept
// here until they click the link in the verification email. They can re-check,
// get the email sent again, or log out (e.g. if they typed the wrong email).
import './AuthForm.css'

import { useEffect, useState } from 'react'
import { sendEmailVerification, signOut } from 'firebase/auth'

import { auth } from '../firebase'
import { useAuth } from '../auth/AuthContext'
import { friendlyError } from '../firebaseErrors'

// Firebase limits how often verification emails can be sent; waiting between
// tries avoids hitting that limit and stops the button being spammed.
const RESEND_WAIT_MS = 60 * 1000

export const VerifyEmail = () => {
    const { user, refreshUser } = useAuth()
    const [message, setMessage] = useState('')
    const [error, setError] = useState('')
    const [checking, setChecking] = useState(false)
    const [resendWaiting, setResendWaiting] = useState(false)

    // The link opens in another tab or app, so check again whenever they come
    // back to this page. If it worked, the route guard moves them on without
    // needing the button.
    useEffect(() => {
        const checkQuietly = () => {
            // Nobody asked for this check, so a failure isn't worth a message;
            // the button still reports problems.
            if (document.visibilityState === 'visible') refreshUser().catch(() => {})
        }
        // Switching tabs fires visibilitychange; switching windows fires focus.
        document.addEventListener('visibilitychange', checkQuietly)
        window.addEventListener('focus', checkQuietly)
        return () => {
            document.removeEventListener('visibilitychange', checkQuietly)
            window.removeEventListener('focus', checkQuietly)
        }
    }, [refreshUser])

    const handleCheck = async () => {
        setChecking(true)
        setMessage('')
        setError('')
        try {
            const verified = await refreshUser()
            // If it worked, the route guard notices and moves them on by itself.
            if (!verified) {
                setError("Your email isn't verified yet. Open the email we sent you, click the link, then come back here.")
            }
        } catch (err) {
            setError(friendlyError(err))
        } finally {
            setChecking(false)
        }
    }

    const handleResend = async () => {
        setMessage('')
        setError('')
        setResendWaiting(true)
        setTimeout(() => setResendWaiting(false), RESEND_WAIT_MS)
        try {
            await sendEmailVerification(user)
            setMessage('Sent! Check your inbox (and your spam folder).')
        } catch (err) {
            setError(friendlyError(err))
        }
    }

    return (
        <main className='login-page'>
            <div className='login-form'>
                <h1>TheRecRoom</h1>
                <p className='auth-message'>
                    We sent a verification link to <strong>{user.email}</strong>.
                    Click it, then come back here.
                </p>

                {message && <p className='auth-note' role='status'>{message}</p>}
                {error && <p className='error-message' role='alert'>{error}</p>}

                <button type='submit' onClick={handleCheck} disabled={checking}>
                    {checking ? 'Checking…' : "I've verified my email"}
                </button>

                <button type='button' className='signup-button' onClick={handleResend} disabled={resendWaiting}>
                    {resendWaiting ? 'Email sent. You can resend in a minute' : 'Resend email'}
                </button>

                <button type='button' className='signup-button' onClick={() => signOut(auth)}>
                    Wrong email? Log out
                </button>
            </div>
        </main>
    )
}
