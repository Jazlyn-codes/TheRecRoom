// Verify-email page: signed-in users whose email isn't verified yet are kept
// here until they click the link in the verification email. They can re-check,
// get the email sent again, or log out (e.g. if they typed the wrong email).
import './AuthForm.css'

import { useState } from 'react'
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
    const [checking, setChecking] = useState(false)
    const [resendWaiting, setResendWaiting] = useState(false)

    const handleCheck = async () => {
        setChecking(true)
        setMessage('')
        try {
            const verified = await refreshUser()
            // If it worked, the route guard notices and moves them on by itself.
            if (!verified) {
                setMessage("We couldn't confirm it yet. Click the link in the email, then try again.")
            }
        } catch (err) {
            setMessage(friendlyError(err))
        } finally {
            setChecking(false)
        }
    }

    const handleResend = async () => {
        setMessage('')
        setResendWaiting(true)
        setTimeout(() => setResendWaiting(false), RESEND_WAIT_MS)
        try {
            await sendEmailVerification(user)
            setMessage('Sent! Check your inbox (and your spam folder).')
        } catch (err) {
            setMessage(friendlyError(err))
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
