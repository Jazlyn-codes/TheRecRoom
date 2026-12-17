// Forgot Password page: sends Firebase's password-reset email. The link in
// that email opens Firebase's page for choosing a new password.
//
// It shows the same message whether or not the email has an account, so the
// page can't be used to find out who has signed up (account enumeration).
import './AuthForm.css'

import { useState } from 'react'
import { Link, useLocation } from 'react-router-dom'
import { sendPasswordResetEmail } from 'firebase/auth'

import { auth } from '../firebase'
import { friendlyError } from '../firebaseErrors'

// Stops the button being used to flood someone's inbox, and keeps us under
// Firebase's limit on how many emails a project can send.
const RESEND_WAIT_MS = 60 * 1000

export const ForgotPassword = () => {
    // Login passes along whatever email was already typed there.
    const location = useLocation()
    const [email, setEmail] = useState(location.state?.email ?? '')
    const [sent, setSent] = useState(false)
    const [error, setError] = useState('')
    const [waiting, setWaiting] = useState(false)

    const handleSubmit = async (event) => {
        event.preventDefault()
        setError('')
        setWaiting(true)
        setTimeout(() => setWaiting(false), RESEND_WAIT_MS)

        try {
            await sendPasswordResetEmail(auth, email)
        } catch (err) {
            // "No account with that email" must look exactly like success.
            // Showing a different message would tell anyone typing emails
            // here which people have accounts. (With email enumeration
            // protection on, the real project never sends this error, but
            // the emulator does, so we handle it anyway.)
            if (err.code !== 'auth/user-not-found') {
                // Safe to show: these say nothing about whether an account
                // exists (badly typed email, no internet, too many tries).
                setError(friendlyError(err))
                setWaiting(false)
                return
            }
        }
        setSent(true)
    }

    return (
        <main className='login-page'>
            <form className='login-form' onSubmit={handleSubmit}>
                <h1>TheRecRoom</h1>
                <p className='auth-message'>
                    {sent
                        ? <>If an account exists for <strong>{email}</strong>, we've sent a link to reset your password. Check your inbox and spam folder.</>
                        : "Enter your email and we'll send you a link to reset your password."}
                </p>

                <div className='input-group'>
                    <label htmlFor='email' className='visually-hidden'>Email</label>
                    <input id='email' type='email' autoComplete='email' placeholder='Email'
                        value={email} onChange={(event) => setEmail(event.target.value)} required />
                </div>

                {error && <p className='error-message'>{error}</p>}

                <button type='submit' disabled={waiting}>
                    {!sent ? 'Send reset link' : waiting ? 'Sent. You can resend in a minute' : 'Send again'}
                </button>

                <Link to='/Login' className='signup-button'>Back to Login</Link>
            </form>
        </main>
    )
}
