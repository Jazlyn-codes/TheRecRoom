import './AuthForm.css'

import { useState} from 'react'
import { useNavigate } from 'react-router-dom';

import { signInWithEmailAndPassword } from "firebase/auth";
import { auth, db } from '../firebase'
import { collection, query, where, getDocs} from 'firebase/firestore'



export const Login = () => {

    const [username, setUsername] = useState('');
    const [password, setPassword] = useState('');
    const navigate = useNavigate();
    const [error, setError] = useState('');

    const handleSubmit = async (event) => {
        event.preventDefault(); // stops the browser's default full-page-reload form submit
        setError('')

        let loginEmail = username;

        //if the username has an @, meaning it is an email
        if(!username.includes('@')) {
            const usersRef = collection(db, 'users')
            const q = query(usersRef, where('username', '==', username))
            const querySnap = await getDocs(q)

            //if username does not match anything existing
            if(querySnap.empty) {
                setError('No account has been found with that username')
                return
            }
            //Take the first  matching user document from the query results,
            //pull its actual field data, and grab the email field specifically 
            //then store that email in the loginEmail variable
            loginEmail = querySnap.docs[0].data().email
        }

        //firebase function
            signInWithEmailAndPassword(auth, loginEmail, password)
        .then((userCredential) => {
         const user = userCredential.user;  // Signed in 
         console.log('Logged in as:', user.email)
            navigate('/Home')
        })
        .catch((error) => {
           setError(error.message)
        });

    }

    //this navigates to the signup page
    const goToSignup = () => {
        navigate('/Signup')
    }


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