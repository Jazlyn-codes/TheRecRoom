// The app's pages and the rules for who can open each one.
// AuthProvider makes the signed-in user available everywhere; the guard
// wrappers (RequireAuth, RequireStep, RedirectIfSignedIn) send people to the
// right page for where they are in signing up.
import './App.css'

import {BrowserRouter, Routes, Route, Navigate} from 'react-router-dom'

import { AuthProvider } from './auth/AuthProvider'
import { RequireAuth, RequireStep, RedirectIfSignedIn } from './auth/AuthGuards'

import {Login} from './Pages/Login'
import {Signup} from './Pages/Signup'
import { ForgotPassword } from './Pages/ForgotPassword'
import { VerifyEmail } from './Pages/VerifyEmail'
import { ChooseUsername } from './Pages/ChooseUsername'
import { AppLayout } from './components/AppLayout'
import { Games } from './Pages/Games'
import { NewGame } from './Pages/NewGame'
import { GameDetails } from './Pages/GameDetails'
import { EditGame } from './Pages/EditGame'
import { Profile } from './Pages/Profile'

function App() {

  return (
   <AuthProvider>
   <BrowserRouter>
    <Routes>
      {/* Private: only for signed-in, verified users with a profile. The guard
          wraps the shared layout, so every page nested here is covered and a
          new one can't be left unguarded by accident. */}
      <Route element={<RequireAuth><AppLayout /></RequireAuth>}>
        <Route path='/' element={<Games />} />
        <Route path='/games/new' element={<NewGame />} />
        <Route path='/games/:gameId' element={<GameDetails />} />
        <Route path='/games/:gameId/edit' element={<EditGame />} />
        <Route path='/profile' element={<Profile />} />
      </Route>

      {/* Only for people who aren't signed in yet */}
      <Route path='/Login' element={<RedirectIfSignedIn><Login /></RedirectIfSignedIn>} />
      <Route path='/Signup' element={<RedirectIfSignedIn><Signup /></RedirectIfSignedIn>} />

      {/* Signup steps: only shown when it's the step this person is on */}
      <Route path='/verify-email' element={<RequireStep step='/verify-email'><VerifyEmail /></RequireStep>} />
      <Route path='/choose-username' element={<RequireStep step='/choose-username'><ChooseUsername /></RequireStep>} />

      {/* Open to everyone: you need it precisely when you can't sign in */}
      <Route path='/ForgotPassword' element={<ForgotPassword />} />

      {/*This reroutes bad URLs to match one of the ones above. Replace means it swaps out the bad URL */}
      <Route path='*' element={<Navigate to='/' replace />} />
    </Routes>
   </BrowserRouter>
   </AuthProvider>
  )
}

export default App
