// Home page: the first page signed-in, verified users see. For now it greets
// them by username and lets them log out.
import './Home.css'
import './AuthForm.css'

import { signOut } from 'firebase/auth'
import { auth } from '../firebase'
import { useAuth } from '../auth/AuthContext'

export const Home = () => {
    // RequireAuth only shows this page once the profile exists, so it's safe
    // to use profile.username here.
    const { profile } = useAuth()

    return(
    <main className='login-page'>
        <div className='login-form'>
            <h1>TheRecRoom</h1>
            <p className='auth-message'>Hi, {profile.username}!</p>
            {/* No navigate() needed: signing out makes the route guard send
                the person to Login. */}
            <button type='button' className='signup-button' onClick={() => signOut(auth)}>Log out</button>
        </div>
    </main>
    )
}
