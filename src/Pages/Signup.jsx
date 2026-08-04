import './AuthForm.css'

import { useState } from 'react'
import { useNavigate } from 'react-router-dom'



export const Signup = () => {

    const [username, setUsername] = useState('')
    const [password, setPassword] = useState('')
    const [confirmPass, setConfirmPass] = useState('')
    const [email, setEmail] = useState('')
    const [error, setError] = useState('')

    const navigate = useNavigate();

    const handleSubmit = (event) => {
        event.preventDefault()

        if(password !== confirmPass)
        {
            setError('Passwords Do Not Match')
            return
        } 

        setError('')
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
                    <input id='email' type='text'  placeholder='Email'
                    value={email} onChange={(event) => setEmail(event.target.value)} required/>
                </div>

               <div className='input-group'>
                 <label htmlFor='username' className='visually-hidden'>Username</label>
                <input id='username' type='text'  placeholder='Username'
                value={username} onChange={(event) => setUsername(event.target.value)} required/>
            </div>

            <div className='input-group'>
                <label htmlFor='password' className='visually-hidden'>Password</label>
                <input id='password' type='password' placeholder='Password' value={password}
                onChange={(event) => setPassword(event.target.value)} required/>
            </div>

             <div className='input-group'>
                <label htmlFor='confirm-password' className='visually-hidden'>Confirm Password</label>
                <input id='confirm-password' type='password' placeholder='Confirm Password' 
                value={confirmPass} onChange={(event) => setConfirmPass(event.target.value)} required/>
            </div>

                {error && <p className='error-message'>{error}</p>}

                <button type='submit'>Signup</button>


                <button type='button' className='signup-button' onClick={goToLogin}>Already Signed Up? Login</button>

            </form>
        </main>
    )
}
