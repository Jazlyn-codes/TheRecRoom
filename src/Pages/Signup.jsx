// Signup page: creates a Firebase Auth account, saves the user's profile and
// reserves their username in Firestore, then sends a verification email.
//
// The checks on this page are for friendly messages only. Anyone can skip
// them, so firestore.rules repeats every check that matters for security.
import './AuthForm.css'

import { useState } from 'react'
import { useNavigate } from 'react-router-dom'

import { auth, db } from '../firebase'
import { friendlyError } from '../firebaseErrors'
import { PasswordInput } from '../components/PasswordInput'
import { createUserWithEmailAndPassword, sendEmailVerification } from 'firebase/auth'
import { doc, getDoc, writeBatch, serverTimestamp } from 'firebase/firestore'

export const Signup = () => {

    const [username, setUsername] = useState('')
    const [password, setPassword] = useState('')
    const [confirmPass, setConfirmPass] = useState('')
    const [showPasswords, setShowPasswords] = useState(false)
    const [email, setEmail] = useState('')
    const [error, setError] = useState('')
    // Stops a double-click from starting two signups at once.
    const [submitting, setSubmitting] = useState(false)

    const navigate = useNavigate();

    const handleSubmit = async (event) => {
        event.preventDefault()

        if (password !== confirmPass) {
            setError('Passwords Do Not Match')
            return
        }

        if(username.length < 3 || username.length > 25) {
            setError('Username must be between 3 and 25 characters')
            return
        }

        if(!/^[a-zA-Z0-9_]+$/.test(username)) {
            setError('Username must only contain letters, numbers, or underscores')
            return
        }

        if(password.length < 8) {
            setError('The password must be at least 8 characters')
            return
        }

        if(!/[A-Z]/.test(password)) {
            setError('Password must contain at least one uppercase letter')
            return
        }

        if(!/[0-9]/.test(password)) {
            setError('Password must contain at least one number')
            return
        }

        setError('')
        setSubmitting(true)

        // Usernames are reserved by their lowercase form so "Alice" and
        // "alice" count as the same name. We still save the name as typed,
        // so people see it the way they wrote it.
        const usernameKey = username.toLowerCase()

        try {
            // Early check so people hear "taken" before we create an account.
            // It can't guarantee the name is still free a moment later (someone
            // else could claim it in between); the rules handle that case.
            // getDoc reads one document by ID, which the rules allow. Searching
            // the collection is not allowed.
            const nameSnap = await getDoc(doc(db, 'usernames', usernameKey))
            if (nameSnap.exists()) {
                setError('That username is already taken')
                setSubmitting(false)
                return
            }
        } catch (err) {
            setError(friendlyError(err))
            setSubmitting(false)
            return
        }

        let user
        try {
            const userCredential = await createUserWithEmailAndPassword(auth, email, password)
            user = userCredential.user
        } catch (err) {
            setError(friendlyError(err))
            setSubmitting(false)
            return
        }

        // Both documents are saved in one batch: either both are written or
        // neither is. The rules also refuse either one without the other.
        const batch = writeBatch(db)
        batch.set(doc(db, 'users', user.uid), {
            username: username,
            // The server's clock, not the browser's, which the user could change.
            createdAt: serverTimestamp(),
        })
        batch.set(doc(db, 'usernames', usernameKey), { uid: user.uid })

        try {
            await batch.commit()
        } catch (err) {
            // The account exists but its profile doesn't. Delete the account so
            // the person isn't stuck with an email that's "already in use" but
            // has no profile. They can simply try again.
            try {
                await user.delete()
            } catch {
                // Rare (e.g. the connection dropped). The half-made account
                // remains; we'll need a "finish setting up" flow to handle it.
            }
            // permission-denied here almost always means someone claimed the
            // username between our check and this save.
            setError(err.code === 'permission-denied'
                ? 'That username was just taken. Please choose another one.'
                : friendlyError(err))
            setSubmitting(false)
            return
        }

        try {
            await sendEmailVerification(user)
        } catch {
            // The account is fully created, so don't block the person over
            // the email. The verify page can offer "resend" later.
        }

        navigate('/verify-email')
    }

    const goToLogin = () => {
        navigate('/Login')
    }

    return (
        <main className='signup-page'>
            <form className='login-form' onSubmit={handleSubmit}>
                <h1>TheRecRoom</h1>
                <h2>Signup</h2>

                <div className='input-group'>
                     <label htmlFor='email' className='visually-hidden'>Email</label>
                    <input id='email' type='email' autoComplete='email' placeholder='Email'
                    value={email} onChange={(event) => setEmail(event.target.value)} required/>
                </div>

               <div className='input-group'>
                 <label htmlFor='username' className='visually-hidden'>Username</label>
                <input id='username' type='text' autoComplete='username' placeholder='Username'
                value={username} onChange={(event) => setUsername(event.target.value)} required/>
            </div>

            {/* Both fields share showPasswords, so one tap reveals both and
                the user can compare them side by side. */}
            <PasswordInput id='password' label='Password' placeholder='Password'
                autoComplete='new-password' value={password}
                onChange={(event) => setPassword(event.target.value)}
                shown={showPasswords} onToggleShown={() => setShowPasswords(!showPasswords)} />

            <PasswordInput id='confirm-password' label='Confirm Password' placeholder='Confirm Password'
                autoComplete='new-password' value={confirmPass}
                onChange={(event) => setConfirmPass(event.target.value)}
                shown={showPasswords} onToggleShown={() => setShowPasswords(!showPasswords)} />

                {error && <p className='error-message'>{error}</p>}

                <button type='submit' disabled={submitting}>
                    {submitting ? 'Creating account…' : 'Signup'}
                </button>

                <button type='button' className='signup-button' onClick={goToLogin}>Already Signed Up? Login</button>

            </form>
        </main>
    )
}
