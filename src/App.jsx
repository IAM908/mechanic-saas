import { Routes, Route, Navigate } from 'react-router-dom'

import { ProtectedRoute, PublicOnlyRoute } from './frontend/components/protectedRoute.jsx'

import Main from './frontend/admin/taller.jsx'
import Reparaciones from './frontend/admin/reparaciones.jsx'

import UsuarioUI from './frontend/cliente/usuario.jsx'

import LandingPage from './frontend/HomePage/landingPage/landingPage.jsx'
import ClientLandingPage from './frontend/HomePage/landingPage/clientLandingPage.jsx'
import Register from './frontend/HomePage/subscription/register.jsx'
import RegisterCustomer from './frontend/HomePage/subscription/registercustomer.jsx'
import Login from './frontend/HomePage/subscription/login.jsx'

function App() {
  return (
    <section className='min-h-screen w-full bg-zinc-200'>
      <Routes>
        <Route path='/' element={<LandingPage />} />
        <Route path='/clientes' element={<ClientLandingPage />} />

        <Route element={<PublicOnlyRoute portal='workshop' />}>
          <Route path='/register' element={<Register />} />
          <Route path='/login' element={<Login variant='workshop' />} />
        </Route>

        <Route element={<PublicOnlyRoute portal='customer' />}>
          <Route path='/clientes/register-customer' element={<RegisterCustomer />} />
          <Route path='/clientes/login' element={<Login variant='customer' />} />
        </Route>

        <Route element={<ProtectedRoute allowedRoles={['owner', 'admin', 'mechanic']} />}>
          <Route path='/admin-dashboard' element={<Main />} />
          <Route path='/reparaciones' element={<Reparaciones />} />
        </Route>

        <Route element={<ProtectedRoute allowedRoles={['customer']} />}>
          <Route path='/usuario' element={<UsuarioUI />} />
        </Route>

        <Route path='*' element={<Navigate to='/' replace />} />
      </Routes>
    </section>
  )
}

export default App