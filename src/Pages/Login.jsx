// Login page: signs people in with their email and password.
//
// Login is email-only on purpose. Logging in by username would mean looking
// up a user's email from their username, which requires the users collection
// (and everyone's email) to be readable by people who aren't signed in yet.
import './AuthForm.css'

import { useState} from 'react'
import { Link, useNavigate } from 'react-router-dom';

import {
    signInWithEmailAndPassword,
    setPersistence,
    browserLocalPersistence,
    browserSessionPersistence,
} from "firebase/auth";
import { auth } from '../firebase'
import { friendlyError } from '../firebaseErrors'
import { PasswordInput } from '../components/PasswordInput'


export const Login = () => {

    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [showPassword, setShowPassword] = useState(false);
    // Checked by default: most students sign in on their own phone. On a
    // shared computer they untick it (see DECISIONS.md).
    const [remember, setRemember] = useState(true);
    const navigate = useNavigate();
    const [error, setError] = useState('');

    const handleSubmit = async (event) => {
        event.preventDefault(); // stops the browser's default full-page-reload form submit
        setError('')

        try {
            // Must be set BEFORE signing in: it decides where Firebase stores
            // this sign-in. Local survives closing the browser or app; session
            // ends when this tab closes, so on a shared computer the next
            // person isn't left signed in as you.
            await setPersistence(auth, remember ? browserLocalPersistence : browserSessionPersistence)
            await signInWithEmailAndPassword(auth, email, password)
            navigate('/')
        } catch (err) {
            setError(friendlyError(err))
        }
    }

    const goToSignup = () => {
        navigate('/Signup')
    }


    return (
        <main className='login-page'>
            <form className='login-form' onSubmit={handleSubmit}>
                <h1>TheRecRoom</h1>
                <h2>Login</h2>

               <div className='input-group'>
                 <label htmlFor='email' className='visually-hidden'>Email</label>
                <input id='email' type='email' autoComplete='email' placeholder='Email'
                value={email} onChange={(event) => setEmail(event.target.value)} required/>
            </div>

            <PasswordInput id='password' label='Password' placeholder='Password'
                autoComplete='current-password' value={password}
                onChange={(event) => setPassword(event.target.value)}
                shown={showPassword} onToggleShown={() => setShowPassword(!showPassword)} />
                <div className='remember-me'>
                    <input id='remember-me-checkbox' type='checkbox' checked={remember}
                        onChange={(event) => setRemember(event.target.checked)} aria-describedby='remember-me-hint'/>
                    <label htmlFor='remember-me-checkbox'>Remember Me</label>
                </div>
                <p id='remember-me-hint' className='remember-me-hint'>Untick on a shared or public computer.</p>

                {error && <p className='error-message'>{error}</p>}

                <button type='submit'>Login</button>

                <div className='forgot-password'>
                    {/* Link (not <a href>) changes pages without reloading the
                        app, and carries over the email so it needn't be retyped. */}
                    <Link to='/ForgotPassword' state={{ email }}>Forgot Password?</Link>
                </div>

                <button type='button' className='signup-button' onClick={goToSignup}>Create an Account</button>

            </form>
        </main>
    )
}
