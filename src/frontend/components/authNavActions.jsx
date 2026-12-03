import { useState } from 'react'
import { Link } from 'react-router-dom'
import {
  clearSession,
  getHomeRouteByRole,
  getStoredUser,
  getToken
} from '../services/api'

const ArrowIcon = () => (
  <svg
    viewBox='0 0 24 24'
    fill='none'
    className='h-4 w-4 transition-transform duration-200 group-hover:translate-x-1'
    stroke='currentColor'
    strokeWidth='2'
    strokeLinecap='round'
    strokeLinejoin='round'
    aria-hidden='true'
  >
    <path d='M5 12h14m-6-6 6 6-6 6' />
  </svg>
)

const PlayIcon = () => (
  <svg
    viewBox='0 0 24 24'
    fill='none'
    className='h-4 w-4'
    stroke='currentColor'
    strokeWidth='2'
    strokeLinecap='round'
    strokeLinejoin='round'
    aria-hidden='true'
  >
    <circle cx='12' cy='12' r='9' />
    <polygon points='10 8 16 12 10 16 10 8' fill='currentColor' stroke='none' />
  </svg>
)

const LogoutIcon = () => (
  <svg
    viewBox='0 0 24 24'
    fill='none'
    className='h-4 w-4'
    stroke='currentColor'
    strokeWidth='1.9'
    strokeLinecap='round'
    strokeLinejoin='round'
    aria-hidden='true'
  >
    <path d='M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4' />
    <polyline points='16 17 21 12 16 7' />
    <line x1='21' y1='12' x2='9' y2='12' />
  </svg>
)

const AuthNavActions = ({ variant = 'workshop', placement = 'nav' }) => {
  const [, setSessionTick] = useState(0)
  const token = getToken()
  const user = getStoredUser()
  const isLoggedIn = Boolean(token && user)

  const isCustomer = variant === 'customer'
  const isHero = placement === 'hero'

  const loginPath = isCustomer ? '/clientes/login' : '/login'
  const registerPath = isCustomer ? '/clientes/register-customer' : '/register'

  const primaryBase = isHero
    ? 'group inline-flex items-center justify-center gap-2.5 rounded-2xl px-7 py-4 text-sm font-semibold text-white transition-all duration-200 hover:-translate-y-0.5 active:scale-[0.98]'
    : 'group inline-flex items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-xs font-semibold text-white transition-all duration-200 active:scale-[0.98] sm:px-5 sm:text-sm'

  const primaryColor = isCustomer
    ? 'bg-[#111] shadow-xl shadow-black/15 hover:bg-neutral-800'
    : 'bg-indigo-600 shadow-xl shadow-indigo-600/20 hover:bg-indigo-700'

  const secondaryBase = isHero
    ? 'inline-flex items-center justify-center gap-2.5 rounded-2xl border px-7 py-4 text-sm font-semibold transition-all duration-200 hover:-translate-y-0.5 active:scale-[0.98]'
    : 'inline-flex items-center justify-center gap-2 rounded-xl border px-4 py-2.5 text-xs font-semibold transition-all duration-200 sm:text-sm'

  const secondaryColor = isCustomer
    ? 'border-[#e2e2e6] bg-white text-[#222] hover:border-[#111] hover:bg-[#f5f5f7]'
    : 'border-zinc-200 bg-white text-zinc-700 hover:border-indigo-200 hover:bg-indigo-50/50 hover:text-indigo-700'

  const logoutColor =
    'border-zinc-200 bg-white text-zinc-600 hover:border-red-200 hover:bg-red-50 hover:text-red-600'

  const handleLogout = () => {
    clearSession()
    setSessionTick((prev) => prev + 1)
  }

  if (isLoggedIn) {
    const firstName = user?.name ? user.name.split(' ')[0] : ''

    return (
      <div className={`flex flex-wrap items-center ${isHero ? 'gap-3.5' : 'gap-2.5'}`}>
        <Link
          to={getHomeRouteByRole(user.role)}
          className={`${primaryBase} ${primaryColor}`}
        >
          <span>{isHero && firstName ? `Ir a mi panel, ${firstName}` : 'Ir a mi panel'}</span>
          <ArrowIcon />
        </Link>

        <button
          type='button'
          onClick={handleLogout}
          className={`${secondaryBase} ${logoutColor}`}
        >
          <LogoutIcon />
          <span>{isHero ? 'Cambiar de cuenta' : 'Salir'}</span>
        </button>
      </div>
    )
  }

  if (isHero) {
    return (
      <div className='flex flex-wrap items-center gap-3.5'>
        <Link to={registerPath} className={`${primaryBase} ${primaryColor}`}>
          <span>{isCustomer ? 'Obtener mi código gratis' : 'Empieza con tu taller'}</span>
          <ArrowIcon />
        </Link>

        {isCustomer ? (
          <a href='#preview' className={`${secondaryBase} ${secondaryColor}`}>
            <PlayIcon />
            <span>Probar demo interactiva</span>
          </a>
        ) : (
          <Link to='/clientes' className={`${secondaryBase} ${secondaryColor}`}>
            <PlayIcon />
            <span>Ver experiencia del cliente</span>
          </Link>
        )}
      </div>
    )
  }

  return (
    <div className='flex items-center gap-2.5'>
      <Link
        to={loginPath}
        className={`hidden sm:inline-flex ${secondaryBase} ${secondaryColor}`}
      >
        Iniciar sesión
      </Link>

      <Link to={registerPath} className={`${primaryBase} ${primaryColor}`}>
        <span>{isCustomer ? 'Crear cuenta' : 'Registrar taller'}</span>
        <ArrowIcon />
      </Link>
    </div>
  )
}

export default AuthNavActions