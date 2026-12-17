// Login page: signs people in with their email and password.
//
// Login is email-only on purpose. Logging in by username would mean looking
// up a user's email from their username, which requires the users collection
// (and everyone's email) to be readable by people who aren't signed in yet.
import './AuthForm.css'

import { useState} from 'react'
import { useNavigate } from 'react-router-dom';

import { signInWithEmailAndPassword } from "firebase/auth";
import { auth } from '../firebase'
import { friendlyError } from '../firebaseErrors'


export const Login = () => {

    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const navigate = useNavigate();
    const [error, setError] = useState('');

    const handleSubmit = async (event) => {
        event.preventDefault(); // stops the browser's default full-page-reload form submit
        setError('')

        try {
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

            <div className='input-group'>
                <label htmlFor='password' className='visually-hidden'>Password</label>
                <input id='password' type='password' autoComplete='current-password' placeholder='Password' value={password}
                onChange={(event) => setPassword(event.target.value)} required/>
            </div>
                {/* ensure that remember me actually works */}
                <div className='remember-me'>
                    <input id='remember-me-checkbox' type='checkbox'/>
                    <label htmlFor='remember-me-checkbox'>Remember Me</label>
                </div>

                {error && <p className='error-message'>{error}</p>}

                <button type='submit'>Login</button>

                <div className='forgot-password'>
                    {/* link to a page that rewrites password */}
                    <a href='/ForgotPassword'>Forgot Password?</a>
                </div>

                <button type='button' className='signup-button' onClick={goToSignup}>Create an Account</button>

            </form>
        </main>
    )
}
