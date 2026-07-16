import './Login.css'

import {use, useState} from 'react'


export const Login = () => {

    const [username, setUsername] = useState('');
    const [password, setPassword] = useState('');

    const handleSubmit = (event) => {
        event.preventDefault(); // stops the browser's default full-page-reload form submit
    // TODO: call Firebase auth sign-in here using username/password

    }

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
                    oncChange={(event) => setPassword(event.target.value)} required />
                </div>

                <div className='remember-me'>
                    <input id='remember-me-checkbox' type='checkbox'/>
                    <label htmlFor='remember-me-checkbox'>Remember Me</label> 
                </div>

                <button type='submit'>Login</button>

                <div className='forgot-password'>
                    <a href>Forgot Password?</a>
                </div>

                <button type='button'>Create an </button>

            </form>
        </main>
    )
}