// Choose-username page: for people who are signed in and verified but have no
// profile yet. Google sign-in will send new users here (built in the next
// feature). For now it's a placeholder with a way to log out.
import './AuthForm.css'

import { signOut } from 'firebase/auth'
import { auth } from '../firebase'

export const ChooseUsername = () => {
    return (
        <main className='login-page'>
            <div className='login-form'>
                <h1>TheRecRoom</h1>
                <p className='auth-message'>Almost there! Choosing a username is coming soon.</p>
                <button type='button' className='signup-button' onClick={() => signOut(auth)}>Log out</button>
            </div>
        </main>
    )
}
