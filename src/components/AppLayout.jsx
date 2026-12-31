// The frame around every signed-in page: the page itself, with the tab bar
// fixed at the bottom where thumbs can reach it.
import './AppLayout.css'

import { NavLink, Outlet } from 'react-router-dom'

// NavLink marks the current tab with aria-current="page", which the CSS uses
// for the highlight and screen readers announce. `end` stops "/" from matching
// every address, since they all start with "/".
export const AppLayout = () => (
    <div className='app-shell'>
        <main className='app-page'><Outlet /></main>
        <nav className='tab-bar' aria-label='Main'>
            <NavLink to='/' end>
                <svg viewBox='0 0 24 24' aria-hidden='true'><path d='M4 6h16M4 12h16M4 18h16' /></svg>
                Games
            </NavLink>
            <NavLink to='/games/new' className='tab-new'>
                <svg viewBox='0 0 24 24' aria-hidden='true'><path d='M12 5v14M5 12h14' /></svg>
                New game
            </NavLink>
            <NavLink to='/profile'>
                <svg viewBox='0 0 24 24' aria-hidden='true'><circle cx='12' cy='8' r='4' /><path d='M4 21c0-4 3.6-7 8-7s8 3 8 7' /></svg>
                Profile
            </NavLink>
        </nav>
    </div>
)
