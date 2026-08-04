import './Login.css'

import { useState} from 'react'
import { useNavigate } from 'react-router-dom';


export const Login = () => {

    const [username, setUsername] = useState('');
    const [password, setPassword] = useState('');
    const navigate = useNavigate();

    const handleSubmit = (event) => {
        event.preventDefault(); // stops the browser's default full-page-reload form submit
    }

    const goToSignup = () => {
        navigate('/Signup')
    }
    // TODO: call Firebase auth sign-in here using username/password


    return (
        <main className='login-page'>
            <form className='login-form' onSubmit={handleSubmit}>
                <h1>TheRecRoom</h1>
                <h2>Login</h2>

                <div className='input'>
                    <label htmlFor='username'>Username or Email</label>
                    <input id='username' type='text' value={username} 
                      onChange={(event) => setUsername(event.target.value)} required />
                </div>

                <div className='input'>
                    <label htmlFor='password'>Password</label>
                    <input id='password' type='password' value={password}
                    onChange={(event) => setPassword(event.target.value)} required />
                </div>

                <div className='remember-me'>
                    <input id='remember-me-checkbox' type='checkbox'/>
                    <label htmlFor='remember-me-checkbox'>Remember Me</label> 
                </div>

                <button type='submit'>Login</button>

                <div className='forgot-password'>
                    {/* Need to put a valid link to a page that rewrites password */}
                    <a href>Forgot Password?</a>
                </div>

                <button type='button' className='signup-button' onClick={goToSignup}>Create an Account</button>

            </form>
        </main>
    )
}