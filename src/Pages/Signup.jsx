import './AuthForm.css'

import { useState } from 'react'
import { useNavigate } from 'react-router-dom'

import { auth, db} from '../firebase'
import { createUserWithEmailAndPassword } from 'firebase/auth'
import { doc, setDoc, collection, query, where, getDocs} from 'firebase/firestore'

export const Signup = () => {

    const [username, setUsername] = useState('')
    const [password, setPassword] = useState('')
    const [confirmPass, setConfirmPass] = useState('')
    const [email, setEmail] = useState('')
    const [error, setError] = useState('')

    const navigate = useNavigate(); //to help navigate pages

    //use async just in case it takes too long
    const handleSubmit = async (event) => {
        event.preventDefault()

        //this confirms the passwords match 
        if (password !== confirmPass) {
            setError('Passwords Do Not Match')
            return
        }

        //this places restrictions on the length
        if(username.length < 3 || username.length > 25) {
            setError('Username must be between 3 and 25 characters')
            return
        }

        //this places restrictions on the characters that can be used
        if(!/^[a-zA-Z0-9_]+$/.test(username)) {
            setError('Username must only contain letters, numbers, or underscores')
            return
        }

        //this restricts password length
        if(password.length < 6) {
            setError('The password must be at least 6 characters')
            return
        }

        //this ensures at least one capitalized letter in password
        if(!/[A-Z]/.test(password)) {
            setError('Password must contain at least one uppercase letter')
            return
        }

        //this ensures there is at least one number in the password
        if(!/[0-9]/.test(password)) {
            setError('Password must contain at least one number')
            return
        }

        setError('')

        /*This is to check if the username is already taken */
        const usersRef = collection(db, 'users')
        const q = query(usersRef, where('username', '==', username))
        const querySnap = await getDocs(q)

        if(!querySnap.empty) {
            setError('That username is already taken')
            return
        }
        //if the username is not taken then proceed with the creation
        createUserWithEmailAndPassword(auth, email, password)
            .then(async(userCredential) => {
                const user = userCredential.user
                await setDoc(doc(db, 'users', user.uid), {
                    username: username,
                    email: email
                })
                navigate('/Home')
            })
            .catch((error) => {
                setError(error.message)
            })
    }

    //this navigates to login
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
