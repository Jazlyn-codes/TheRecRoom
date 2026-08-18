import './AuthForm.css'

import { useState} from 'react'
import { useNavigate } from 'react-router-dom';
import { signInWithEmailAndPassword } from "firebase/auth";
import { auth } from '../firebase'



export const Login = () => {

    const [username, setUsername] = useState('');
    const [password, setPassword] = useState('');
    const navigate = useNavigate();
    const [email, setEmail] = useState('');
    const [error, setError] = useState('');

    const handleSubmit = (event) => {
        event.preventDefault(); // stops the browser's default full-page-reload form submit
            signInWithEmailAndPassword(auth, email, password)
        .then((userCredential) => {
            // Signed in 
         const user = userCredential.user;
            navigate('/Home')
            // ...
        })
        .catch((error) => {
           setError(error.message)
        });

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

               <div className='input-group'>
                 <label htmlFor='username' className='visually-hidden'>Username</label>
                <input id='username' type='text'  placeholder='Username or Email'
                value={username} onChange={(event) => setUsername(event.target.value)} required/>
            </div>

            <div className='input-group'>
                <label htmlFor='password' className='visually-hidden'>Password</label>
                <input id='password' type='password' placeholder='Password' value={password}
                onChange={(event) => setPassword(event.target.value)} required/>
            </div>
                {/* ensure that remember me actually works */}
                <div className='remember-me'>
                    <input id='remember-me-checkbox' type='checkbox'/>
                    <label htmlFor='remember-me-checkbox'>Remember Me</label> 
                </div>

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