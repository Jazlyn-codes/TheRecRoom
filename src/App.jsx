import './App.css'

import {BrowserRouter, Routes, Route} from 'react-router-dom'

import {Login} from './pages/Login'
import {Home} from './pages/Home'
import {Signup} from './pages/Signup'

/* The multi-page setup using react-router-dom's Browser Router.*/

function App() {

  return (
   <BrowserRouter>
    <Routes>
      <Route path='/' element={<Home />} />
      <Route path='/Login' element={<Login />} />
      <Route path='/Signup' element={<Signup />} />
      {/*This reroutes bad URLs to match one of the ones above. Replace means it swaps out the bad URL */}
      <Route path='*' element={<Navigate to='/' replace />} />
    </Routes>
   </BrowserRouter>
  )
}

export default App
