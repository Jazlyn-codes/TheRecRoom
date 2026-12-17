import './App.css'

import {BrowserRouter, Routes, Route, Navigate} from 'react-router-dom'

import {Login} from './Pages/Login'
import {Home} from './Pages/Home'
import {Signup} from './Pages/Signup'
import { ForgotPassword } from './Pages/ForgotPassword'
import { VerifyEmail } from './Pages/VerifyEmail'

/* The multi-page setup using react-router-dom's Browser Router.*/

function App() {

  return (
   <BrowserRouter>
    <Routes>
      <Route path='/' element={<Home />} />
      <Route path='/Login' element={<Login />} />
      <Route path='/Signup' element={<Signup />} />
      <Route path='/ForgotPassword' element={<ForgotPassword />} />
      <Route path='/verify-email' element={<VerifyEmail />} />
      {/*This reroutes bad URLs to match one of the ones above. Replace means it swaps out the bad URL */}
      <Route path='*' element={<Navigate to='/' replace />} />
    </Routes>
   </BrowserRouter>
  )
}

export default App
