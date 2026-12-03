import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { apiRequest, getHomeRouteByRole, saveSession } from '../../services/api'

const RegisterCustomer = () => {
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    password: '',
    confirmPassword: ''
  })

  const [showPassword, setShowPassword] = useState(false)
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  const navigate = useNavigate()

  const handleChange = (e) => {
    const { name, value } = e.target

    setFormData((prev) => ({
      ...prev,
      [name]: value
    }))

    setError('')
  }

  const handleSubmit = async (e) => {
    e.preventDefault()

    if (formData.password !== formData.confirmPassword) {
      setError('Las contraseñas no coinciden.')
      return
    }

    setError('')
    setLoading(true)

    try {
      const data = await apiRequest('/register-customer', {
        method: 'POST',
        auth: false,
        body: {
          name: formData.name.trim(),
          email: formData.email.trim(),
          password: formData.password
        }
      })

      if (data?.token && data?.user) {
        saveSession(data.token, data.user)
        navigate(getHomeRouteByRole(data.user.role), { replace: true })
      } else {
        navigate('/clientes/login', { replace: true })
      }
    } catch (err) {
      setError(err.message || 'No se pudo crear tu cuenta. Intenta de nuevo.')
    } finally {
      setLoading(false)
    }
  }

  const inputClass = `
    w-full h-12 px-4 rounded-xl
    bg-white border border-[#e2e2e6]
    text-sm text-[#111] placeholder:text-[#999]
    outline-none transition-all duration-200
    hover:border-[#ccc]
    focus:border-[#2c6ecb] focus:ring-4 focus:ring-[#2c6ecb]/10
  `

  return (
    <main className="min-h-screen bg-white grid lg:grid-cols-2 antialiased selection:bg-[#111] selection:text-white">
      <section className="relative hidden lg:flex min-h-screen flex-col justify-between overflow-hidden bg-[#131518] p-12 xl:p-16 text-white">
        <div className="pointer-events-none absolute -top-40 -right-40 h-[460px] w-[460px] rounded-full bg-[#2c6ecb]/25 blur-[110px]" />
        <div className="pointer-events-none absolute bottom-0 -left-32 h-[380px] w-[380px] rounded-full bg-blue-500/10 blur-[100px]" />

        <div className="relative z-10 flex items-center justify-between">
          <Link to="/clientes" className="inline-flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-white text-[#111] shadow-lg">
              <svg viewBox="0 0 24 24" fill="none" className="h-5 w-5" stroke="currentColor" strokeWidth="2">
                <path d="M5 11l2-5h10l2 5M3 13l2-2h14l2 2v5H3z" strokeLinecap="round" strokeLinejoin="round" />
                <circle cx="7.5" cy="17.5" r="1.5" />
                <circle cx="16.5" cy="17.5" r="1.5" />
              </svg>
            </div>

            <span className="text-2xl font-bold tracking-tight">
              mechanic<span className="text-[#2c6ecb]">.</span>
            </span>
          </Link>

          <Link
            to="/clientes"
            className="text-xs font-medium text-neutral-400 transition hover:text-white"
          >
            ← Volver
          </Link>
        </div>

        <div className="relative z-10 max-w-xl py-12">
          <span className="mb-7 inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/5 px-3.5 py-1.5 text-xs font-medium text-blue-300">
            <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" />
            Gratis para propietarios de vehículos
          </span>

          <h1 className="text-5xl xl:text-[56px] font-bold tracking-tight leading-[1.08]">
            Tu código único,
            <br />
            <span className="text-blue-400">tu taller sin sorpresas.</span>
          </h1>

          <p className="mt-6 max-w-md text-base leading-relaxed text-neutral-400">
            Al crear tu cuenta generamos un identificador personal para vincular tus vehículos en cualquier taller que use mechanic.
          </p>

          <div className="mt-8 rounded-2xl border border-white/10 bg-white/[0.04] p-5 backdrop-blur-sm">
            <div className="flex items-center justify-between gap-3">
              <div>
                <p className="text-[10px] font-bold uppercase tracking-widest text-neutral-400">
                  Ejemplo de tu código personal
                </p>
                <p className="mt-1.5 font-mono text-2xl font-bold tracking-widest text-white">
                  MEC-8K4P9Q
                </p>
              </div>
              <span className="rounded-xl border border-blue-400/25 bg-[#1c2438] px-3 py-1.5 text-[11px] font-semibold text-blue-300">
                Solo identificación
              </span>
            </div>
            <p className="mt-3 text-xs leading-relaxed text-neutral-400">
              Muéstralo en recepción al dejar tu carro. Tu cuenta siempre estará protegida por tu correo y contraseña.
            </p>
          </div>

          <div className="mt-10 space-y-5">
            {[
              {
                number: '01',
                title: 'Seguimiento paso a paso',
                description: 'Ve en tiempo real si tu carro está en diagnóstico, reparación o listo.'
              },
              {
                number: '02',
                title: 'Autoriza antes de pagar',
                description: 'Aprueba o rechaza piezas adicionales con precio exacto desde tu celular.'
              },
              {
                number: '03',
                title: 'Historial siempre contigo',
                description: 'Guarda todas tus órdenes, pagos y diagnósticos en un solo perfil.'
              }
            ].map((item) => (
              <div key={item.number} className="flex items-start gap-4">
                <span className="pt-0.5 text-sm font-bold text-blue-400">
                  {item.number}
                </span>
                <div>
                  <h3 className="text-sm font-semibold text-white">{item.title}</h3>
                  <p className="mt-0.5 text-xs text-neutral-400">{item.description}</p>
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="relative z-10 flex items-center justify-between text-xs text-neutral-500">
          <span>mechanic. © {new Date().getFullYear()}</span>
          <Link to="/register" className="text-neutral-400 transition hover:text-white">
            ¿Tienes un taller? Regístralo aquí →
          </Link>
        </div>
      </section>

      <section className="relative flex min-h-screen items-center justify-center overflow-hidden bg-[#fcfcfd] px-6 py-12 sm:px-12 lg:px-10 xl:px-20">
        <div className="pointer-events-none absolute -top-40 -right-40 h-96 w-96 rounded-full bg-[#eff4fe] blur-3xl" />

        <div className="relative z-10 w-full max-w-[440px]">
          <div className="mb-10 flex items-center justify-between lg:hidden">
            <Link to="/clientes" className="flex items-center gap-2.5">
              <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#111] text-white">
                <span className="text-base font-bold">m.</span>
              </div>
              <span className="text-xl font-bold tracking-tight text-[#111]">
                mechanic<span className="text-[#2c6ecb]">.</span>
              </span>
            </Link>

            <Link to="/clientes/login" className="text-sm font-semibold text-[#2c6ecb]">
              Iniciar sesión
            </Link>
          </div>

          <div className="mb-8">
            <span className="text-xs font-bold uppercase tracking-[0.18em] text-[#2c6ecb]">
              Cuenta de cliente
            </span>

            <h2 className="mt-2.5 text-3xl font-bold tracking-tight text-[#111] sm:text-4xl">
              Obtén tu código<span className="text-[#2c6ecb]">.</span>
            </h2>

            <p className="mt-2.5 text-sm leading-relaxed text-[#666]">
              Crea tu perfil gratis en segundos y vincula tus vehículos cuando visites el taller.
            </p>
          </div>

          <form onSubmit={handleSubmit} className="space-y-5">
            <div>
              <label className="mb-2 block text-sm font-medium text-[#222]">
                Nombre completo
              </label>

              <input
                type="text"
                name="name"
                value={formData.name}
                onChange={handleChange}
                placeholder="Ej. Carlos Méndez"
                autoComplete="name"
                required
                className={inputClass}
              />
            </div>

            <div>
              <label className="mb-2 block text-sm font-medium text-[#222]">
                Correo electrónico
              </label>

              <input
                type="email"
                name="email"
                value={formData.email}
                onChange={handleChange}
                placeholder="nombre@correo.com"
                autoComplete="email"
                required
                className={inputClass}
              />
            </div>

            <div>
              <label className="mb-2 block text-sm font-medium text-[#222]">
                Contraseña
              </label>

              <div className="relative">
                <input
                  type={showPassword ? 'text' : 'password'}
                  name="password"
                  value={formData.password}
                  onChange={handleChange}
                  placeholder="Mínimo 8 caracteres"
                  autoComplete="new-password"
                  minLength={8}
                  required
                  className={`${inputClass} pr-12`}
                />

                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-4 top-1/2 -translate-y-1/2 text-[#888] transition hover:text-[#111]"
                  aria-label={showPassword ? 'Ocultar contraseña' : 'Mostrar contraseña'}
                >
                  {showPassword ? (
                    <svg viewBox="0 0 24 24" fill="none" className="h-5 w-5">
                      <path
                        d="M3 3l18 18M10.6 10.6a2 2 0 0 0 2.8 2.8M9.9 5.2A11 11 0 0 1 12 5c5 0 9 5 9 7a10 10 0 0 1-3 3.8M6.2 6.2C3.9 7.7 3 10.1 3 12c0 2 4 7 9 7 1.1 0 2.1-.2 3-.6"
                        stroke="currentColor"
                        strokeWidth="1.7"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                      />
                    </svg>
                  ) : (
                    <svg viewBox="0 0 24 24" fill="none" className="h-5 w-5">
                      <path d="M3 12s3.3-7 9-7 9 7 9 7-3.3 7-9 7-9-7-9-7Z" stroke="currentColor" strokeWidth="1.7" />
                      <circle cx="12" cy="12" r="3" stroke="currentColor" strokeWidth="1.7" />
                    </svg>
                  )}
                </button>
              </div>
            </div>

            <div>
              <label className="mb-2 block text-sm font-medium text-[#222]">
                Confirmar contraseña
              </label>

              <input
                type={showPassword ? 'text' : 'password'}
                name="confirmPassword"
                value={formData.confirmPassword}
                onChange={handleChange}
                placeholder="Vuelve a escribir tu contraseña"
                autoComplete="new-password"
                minLength={8}
                required
                className={inputClass}
              />
            </div>

            {error && (
              <p
                role="alert"
                className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700"
              >
                {error}
              </p>
            )}

            <button
              type="submit"
              disabled={loading}
              className="mt-2 flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-[#111] text-sm font-semibold text-white shadow-lg shadow-black/15 transition-all duration-200 hover:bg-neutral-800 active:scale-[0.99] disabled:cursor-not-allowed disabled:opacity-60"
            >
              {loading ? 'Generando tu código...' : 'Crear cuenta y obtener mi código'}
              {!loading && (
                <svg viewBox="0 0 24 24" fill="none" className="h-4 w-4">
                  <path
                    d="M5 12h14m-6-6 6 6-6 6"
                    stroke="currentColor"
                    strokeWidth="1.8"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                </svg>
              )}
            </button>
          </form>

          <div className="my-7 flex items-center gap-4">
            <div className="h-px flex-1 bg-[#e5e5e7]" />
            <span className="text-xs text-[#888]">¿Ya tienes una cuenta?</span>
            <div className="h-px flex-1 bg-[#e5e5e7]" />
          </div>

          <Link
            to="/clientes/login"
            className="flex h-12 w-full items-center justify-center rounded-xl border border-[#e2e2e6] bg-white text-sm font-semibold text-[#222] transition hover:border-[#111] hover:bg-[#fafafa]"
          >
            Iniciar sesión
          </Link>

          <p className="mt-7 text-center text-xs text-[#888]">
            ¿Eres dueño de un taller mecánico?{' '}
            <Link to="/register" className="font-semibold text-[#2c6ecb] hover:underline">
              Registra tu taller aquí
            </Link>
          </p>
        </div>
      </section>
    </main>
  )
}

export default RegisterCustomer