// Verify-email page: where new users land after signing up, telling them to
// check their inbox. Placeholder for now; later it can offer "resend email"
// and notice when the email has been verified.
import './AuthForm.css'

import { Link } from 'react-router-dom'

export const VerifyEmail = () => {
    return (
        <main className='login-page'>
            <div className='login-form'>
                <h1>TheRecRoom</h1>
                <h2>Check your email</h2>
                <p>We sent you a link to verify your email address. Click it, then log in.</p>
                <Link to='/Login'>Go to Login</Link>
            </div>
        </main>
    )
}
