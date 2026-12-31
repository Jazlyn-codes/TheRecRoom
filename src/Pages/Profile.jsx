// Profile: shows who is signed in and lets them log out.
import { useState } from 'react'
import { signOut } from 'firebase/auth'

import { useAuth } from '../auth/AuthContext'
import { auth } from '../firebase'
import { friendlyError } from '../firebaseErrors'

export const Profile = () => {
    // No loading state needed: RequireAuth only shows this page once
    // AuthProvider has the profile, and its listener keeps it up to date.
    const { profile } = useAuth()
    const [error, setError] = useState('')

    const logOut = async () => {
        setError('')
        try {
            // No navigate() needed: signing out makes the route guard send the
            // person to Login.
            await signOut(auth)
        } catch (err) {
            setError(friendlyError(err))
        }
    }

    return (
        <>
            <h1>Profile</h1>
            <p>Signed in as <strong>{profile.username}</strong></p>
            <button type='button' className='btn secondary' onClick={logOut}>Log out</button>
            {error && <p className='form-error' role='alert'>{error}</p>}
        </>
    )
}
