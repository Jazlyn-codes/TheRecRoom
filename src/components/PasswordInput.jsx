// A password box with an eye button that shows or hides what was typed.
// Used on Login and Signup so every password field behaves the same way.
//
// The parent page owns the shown/hidden state (`shown` + `onToggleShown`), so
// Signup can make one tap reveal both "Password" and "Confirm Password".
import '../Pages/AuthForm.css'

export const PasswordInput = ({ id, label, placeholder, value, onChange, autoComplete, shown, onToggleShown }) => {
    return (
        <div className='input-group password-group'>
            <label htmlFor={id} className='visually-hidden'>{label}</label>
            <input
                id={id}
                // Switching the type is what reveals the text. It starts as
                // "password" so nothing shows until the user asks for it, in
                // case someone is looking over their shoulder.
                type={shown ? 'text' : 'password'}
                placeholder={placeholder}
                value={value}
                onChange={onChange}
                autoComplete={autoComplete}
                required
            />
            <button
                // type='button' is essential: any other button inside a form
                // submits it, so tapping the eye would try to log in.
                type='button'
                className='password-toggle'
                onClick={onToggleShown}
                // Screen readers can't see the eye icon, so describe it in
                // words, and aria-pressed announces whether it's switched on.
                aria-label={shown ? 'Hide password' : 'Show password'}
                aria-pressed={shown}
                aria-controls={id}
            >
                {shown ? <EyeOffIcon /> : <EyeIcon />}
            </button>
        </div>
    )
}

const EyeIcon = () => (
    <svg width='20' height='20' viewBox='0 0 24 24' fill='none' stroke='currentColor' strokeWidth='2'
        strokeLinecap='round' strokeLinejoin='round' aria-hidden='true'>
        <path d='M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z' />
        <circle cx='12' cy='12' r='3' />
    </svg>
)

const EyeOffIcon = () => (
    <svg width='20' height='20' viewBox='0 0 24 24' fill='none' stroke='currentColor' strokeWidth='2'
        strokeLinecap='round' strokeLinejoin='round' aria-hidden='true'>
        <path d='M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94' />
        <path d='M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19' />
        <path d='M14.12 14.12a3 3 0 1 1-4.24-4.24' />
        <line x1='1' y1='1' x2='23' y2='23' />
    </svg>
)
