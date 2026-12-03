import { useState } from 'react'
import { Navigate, Outlet, useLocation, useNavigate } from 'react-router-dom'
import {
  clearSession,
  getHomeRouteByRole,
  getStoredUser,
  getToken
} from '../services/api'

const ROLE_LABELS = {
  owner: 'Dueño de taller',
  admin: 'Administrador',
  mechanic: 'Mecánico',
  customer: 'Cliente'
}

export const ProtectedRoute = ({ allowedRoles }) => {
  const location = useLocation()
  const token = getToken()
  const user = getStoredUser()

  if (!token || !user) {
    clearSession()
    return <Navigate to='/login' replace state={{ from: location }} />
  }

  if (allowedRoles && !allowedRoles.includes(user.role)) {
    return <Navigate to={getHomeRouteByRole(user.role)} replace />
  }

  return <Outlet />
}

export const PublicOnlyRoute = ({ portal }) => {
  const [, setSessionTick] = useState(0)
  const navigate = useNavigate()
  const token = getToken()
  const user = getStoredUser()

  if (token && user) {
    const userPortal = user.role === 'customer' ? 'customer' : 'workshop'

    if (portal && userPortal !== portal) {
      const targetLabel = portal === 'customer' ? 'portal de clientes' : 'panel de taller'
      const currentRoleLabel = ROLE_LABELS[user.role] || user.role

      const handleSwitchAccount = () => {
        clearSession()
        setSessionTick((prev) => prev + 1)
      }

      return (
        <main className='min-h-screen bg-[#fcfcfd] flex items-center justify-center px-6 py-12 text-[#111]'>
          <div className='w-full max-w-md rounded-3xl border border-zinc-200 bg-white p-8 shadow-xl shadow-black/5'>
            <span className='inline-flex items-center gap-2 rounded-full border border-amber-200 bg-amber-50 px-3 py-1 text-xs font-semibold text-amber-700'>
              Sesión activa detectada
            </span>

            <h1 className='mt-5 text-2xl font-bold tracking-tight text-zinc-900'>
              Ya iniciaste sesión con otra cuenta
            </h1>

            <p className='mt-3 text-sm leading-relaxed text-zinc-500'>
              Actualmente estás conectado como{' '}
              <strong className='text-zinc-900'>{currentRoleLabel}</strong>
              {user.email ? ` (${user.email})` : ''}. Para entrar al {targetLabel}, cierra tu sesión actual o vuelve a tu panel.
            </p>

            <div className='mt-7 space-y-3'>
              <button
                type='button'
                onClick={() => navigate(getHomeRouteByRole(user.role), { replace: true })}
                className='h-12 w-full rounded-xl bg-zinc-900 text-sm font-semibold text-white transition hover:bg-zinc-800'
              >
                Volver a mi panel ({currentRoleLabel})
              </button>

              <button
                type='button'
                onClick={handleSwitchAccount}
                className='h-12 w-full rounded-xl border border-zinc-200 bg-white text-sm font-semibold text-zinc-700 transition hover:border-zinc-300 hover:bg-zinc-50'
              >
                Cerrar sesión y entrar al {targetLabel}
              </button>
            </div>
          </div>
        </main>
      )
    }

    return <Navigate to={getHomeRouteByRole(user.role)} replace />
  }

  return <Outlet />
}