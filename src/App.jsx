// The app's pages and the rules for who can open each one.
// AuthProvider makes the signed-in user available everywhere; the guard
// wrappers (RequireAuth, RequireStep, RedirectIfSignedIn) send people to the
// right page for where they are in signing up.
import './App.css'

import {BrowserRouter, Routes, Route, Navigate} from 'react-router-dom'

import { AuthProvider } from './auth/AuthProvider'
import { RequireAuth, RequireStep, RedirectIfSignedIn } from './auth/AuthGuards'

import {Login} from './Pages/Login'
import {Home} from './Pages/Home'
import {Signup} from './Pages/Signup'
import { ForgotPassword } from './Pages/ForgotPassword'
import { VerifyEmail } from './Pages/VerifyEmail'
import { ChooseUsername } from './Pages/ChooseUsername'

function App() {

  return (
   <AuthProvider>
   <BrowserRouter>
    <Routes>
      {/* Private: only for signed-in, verified users with a profile */}
      <Route path='/' element={<RequireAuth><Home /></RequireAuth>} />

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
