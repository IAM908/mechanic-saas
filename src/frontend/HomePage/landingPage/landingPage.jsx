import { useEffect, useRef } from 'react'
import { Link } from 'react-router-dom'
import gsap from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import AuthNavActions from '../../components/authNavActions.jsx'

gsap.registerPlugin(ScrollTrigger)

const LandingPage = () => {
  const mainRef = useRef(null)

  useEffect(() => {
    const ctx = gsap.context(() => {
      gsap.from('.hero-content > *', {
        y: 36,
        opacity: 0,
        duration: 0.8,
        stagger: 0.12,
        ease: 'power3.out'
      })

      gsap.from('.hero-preview', {
        x: 50,
        opacity: 0,
        duration: 0.95,
        delay: 0.25,
        ease: 'power3.out'
      })

      gsap.to('.hero-float', {
        y: -8,
        duration: 2.6,
        repeat: -1,
        yoyo: true,
        ease: 'sine.inOut',
        stagger: 0.4
      })

      gsap.utils.toArray('[data-reveal]').forEach((element) => {
        gsap.fromTo(
          element,
          { y: 40, opacity: 0 },
          {
            y: 0,
            opacity: 1,
            duration: 0.8,
            ease: 'power3.out',
            scrollTrigger: {
              trigger: element,
              start: 'top 85%',
              toggleActions: 'play none none reverse'
            }
          }
        )
      })

      gsap.utils.toArray('[data-stagger]').forEach((container) => {
        gsap.fromTo(
          container.children,
          { y: 32, opacity: 0 },
          {
            y: 0,
            opacity: 1,
            duration: 0.7,
            stagger: 0.13,
            ease: 'power3.out',
            scrollTrigger: {
              trigger: container,
              start: 'top 85%',
              toggleActions: 'play none none reverse'
            }
          }
        )
      })
    }, mainRef)

    return () => ctx.revert()
  }, [])

  return (
    <main ref={mainRef} className="min-h-screen overflow-x-clip bg-[#fafafa] text-zinc-900 antialiased">
      <nav className="sticky top-0 z-40 border-b border-zinc-200/70 bg-white/85 backdrop-blur-xl">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-5 py-3.5 sm:px-6 lg:px-10">
          <div className="flex items-center gap-4">
            <Link to="/" className="flex items-center gap-2.5">
              <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-indigo-600 text-white shadow-sm shadow-indigo-600/20">
                <svg viewBox="0 0 24 24" fill="none" className="h-5 w-5" stroke="currentColor" strokeWidth="2">
                  <path d="M14.7 6.3a5 5 0 0 0-6.4 6.4L3 18l3 3 5.3-5.3a5 5 0 0 0 6.4-6.4L14 13l-3-3 3.7-3.7Z" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
              </div>
              <span className="text-xl font-bold tracking-tight">
                mechanic<span className="text-indigo-600">.</span>
              </span>
            </Link>

            <div className="hidden items-center rounded-full border border-zinc-200 bg-zinc-100 p-0.5 sm:inline-flex">
              <span className="rounded-full bg-white px-3 py-1 text-[11px] font-semibold text-zinc-900 shadow-sm">
                Talleres
              </span>
              <Link
                to="/clientes"
                className="rounded-full px-3 py-1 text-[11px] font-semibold text-zinc-500 transition hover:text-zinc-900"
              >
                Clientes
              </Link>
            </div>
          </div>

          <div className="hidden items-center gap-8 text-sm font-medium text-zinc-500 lg:flex">
            <a href="#features" className="transition hover:text-indigo-600">Funcionalidades</a>
            <a href="#how-it-works" className="transition hover:text-indigo-600">Cómo funciona</a>
            <a href="#roles" className="transition hover:text-indigo-600">Roles</a>
          </div>

         <AuthNavActions variant="workshop"/>
        </div>
      </nav>

      <section className="relative overflow-hidden px-5 pb-24 pt-16 sm:px-6 lg:px-10 lg:pb-32 lg:pt-24">
        <div className="pointer-events-none absolute -right-40 -top-40 h-[600px] w-[600px] rounded-full bg-indigo-100/70 blur-3xl" />

        <div className="relative mx-auto grid max-w-7xl items-center gap-16 lg:grid-cols-2">
          <div className="hero-content">
            <div className="mb-7 inline-flex items-center gap-2 rounded-full border border-indigo-100 bg-white px-4 py-2 text-xs font-semibold text-indigo-700 shadow-sm">
              <span className="h-2 w-2 rounded-full bg-emerald-500" />
              Software de gestión para talleres automotrices
            </div>

            <h1 className="max-w-2xl text-4xl font-bold leading-[1.08] tracking-tight sm:text-6xl lg:text-[64px]">
              Tu taller, más organizado.{' '}
              <span className="text-indigo-600">Tus clientes, mejor informados.</span>
            </h1>

            <p className="mt-7 max-w-xl text-base leading-8 text-zinc-500 sm:text-lg">
              Centraliza recepción, asignaciones de mecánicos, aprobaciones de presupuestos y pagos desde un solo panel, mientras cada cliente sigue su reparación en vivo desde su celular.
            </p>

            <div className="mt-9 flex flex-wrap items-center gap-3.5">
              <Link
                to="/register"
                className="rounded-xl bg-indigo-600 px-7 py-4 text-sm font-semibold text-white shadow-xl shadow-indigo-600/20 transition hover:-translate-y-0.5 hover:bg-indigo-700"
              >
                Empieza a gestionar tu taller →
              </Link>
              <Link
                to="/clientes"
                className="rounded-xl border border-zinc-200 bg-white px-7 py-4 text-sm font-semibold text-zinc-700 transition hover:border-indigo-200 hover:text-indigo-600"
              >
                Ver portal de clientes
              </Link>
            </div>

            <div className="mt-10 flex flex-wrap items-center gap-4 text-sm text-zinc-500">
              <div className="flex -space-x-2">
                <div className="flex h-8 w-8 items-center justify-center rounded-full border-2 border-white bg-indigo-100 text-xs font-bold text-indigo-700">D</div>
                <div className="flex h-8 w-8 items-center justify-center rounded-full border-2 border-white bg-emerald-100 text-xs font-bold text-emerald-700">M</div>
                <div className="flex h-8 w-8 items-center justify-center rounded-full border-2 border-white bg-amber-100 text-xs font-bold text-amber-700">C</div>
              </div>
              <span>Dueño, mecánicos y clientes sincronizados con permisos por rol.</span>
            </div>
          </div>

          <div className="hero-preview relative">
            <div className="absolute -inset-5 rounded-[2rem] bg-indigo-200/40 blur-2xl" />

            <div className="hero-float absolute -right-3 -top-6 z-20 hidden rounded-2xl border border-zinc-100 bg-white px-4 py-3 shadow-xl sm:block">
              <p className="text-[10px] font-bold uppercase tracking-wider text-zinc-400">Cliente vinculado</p>
              <div className="mt-1 flex items-center gap-2">
                <span className="font-mono text-xs font-bold text-zinc-900">MEC-8K4P9Q</span>
                <span className="rounded-full bg-emerald-50 px-2 py-0.5 text-[10px] font-semibold text-emerald-700">
                  Verificado
                </span>
              </div>
            </div>

            <div className="relative overflow-hidden rounded-2xl border border-zinc-200 bg-white shadow-2xl shadow-indigo-900/10">
              <div className="flex items-center justify-between border-b border-zinc-100 px-6 py-5">
                <div>
                  <p className="text-sm font-bold">Panel de control</p>
                  <p className="mt-1 text-xs text-zinc-400">Operación diaria del taller</p>
                </div>
                <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600">
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" className="h-5 w-5" strokeWidth="1.8">
                    <path d="M4 13h6V4H4v9Zm10 7h6V11h-6v9ZM4 20h6v-3H4v3Zm10-13h6V4h-6v3Z" strokeLinecap="round" strokeLinejoin="round" />
                  </svg>
                </div>
              </div>

              <div className="grid grid-cols-3 gap-3 p-5">
                {[
                  { label: 'En taller', value: '12', color: 'text-indigo-600', bg: 'bg-indigo-50' },
                  { label: 'Por confirmar', value: '03', color: 'text-amber-600', bg: 'bg-amber-50' },
                  { label: 'Autorizado', value: 'RD$ 64k', color: 'text-emerald-600', bg: 'bg-emerald-50' }
                ].map((item) => (
                  <div key={item.label} className="rounded-xl border border-zinc-100 p-3 sm:p-4">
                    <div className={`mb-3 flex h-8 w-8 items-center justify-center rounded-lg ${item.bg} ${item.color}`}>
                      <span className="text-sm font-bold">↗</span>
                    </div>
                    <p className="text-lg font-bold sm:text-xl">{item.value}</p>
                    <p className="mt-1 text-[10px] text-zinc-400 sm:text-xs">{item.label}</p>
                  </div>
                ))}
              </div>

              <div className="px-5 pb-5">
                <div className="mb-4 flex items-center justify-between">
                  <p className="text-sm font-bold">Órdenes recientes</p>
                  <span className="text-xs font-semibold text-indigo-600">Tiempo real</span>
                </div>

                <div className="space-y-3">
                  {[
                    { name: 'Toyota Corolla 2022', meta: 'A912845 · Mec. Luis García', status: 'En reparación', color: 'bg-indigo-50 text-indigo-700' },
                    { name: 'Honda Civic 2020', meta: 'A784321 · Cotización +RD$ 4,200', status: 'Por confirmar', color: 'bg-amber-50 text-amber-700' },
                    { name: 'Hyundai Tucson 2022', meta: 'G562193 · Pruebas finales', status: 'En revisión', color: 'bg-emerald-50 text-emerald-700' }
                  ].map((vehicle) => (
                    <div key={vehicle.name} className="flex items-center justify-between gap-3 rounded-xl border border-zinc-100 p-3">
                      <div className="flex min-w-0 items-center gap-3">
                        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-zinc-100 text-zinc-500">
                          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" className="h-5 w-5" strokeWidth="1.8">
                            <path d="m5 11 1.5-4.5A2 2 0 0 1 8.4 5h7.2a2 2 0 0 1 1.9 1.5L19 11m-14 0h14l1 2v5h-2v-2H6v2H4v-5l1-2Zm2 0h10" strokeLinecap="round" strokeLinejoin="round" />
                            <circle cx="7.5" cy="14" r="1" />
                            <circle cx="16.5" cy="14" r="1" />
                          </svg>
                        </div>
                        <div className="min-w-0">
                          <p className="truncate text-xs font-semibold sm:text-sm">{vehicle.name}</p>
                          <p className="mt-1 truncate text-[10px] text-zinc-400">{vehicle.meta}</p>
                        </div>
                      </div>
                      <span className={`shrink-0 rounded-full px-2.5 py-1 text-[9px] font-semibold sm:text-[10px] ${vehicle.color}`}>
                        {vehicle.status}
                      </span>
                    </div>
                  ))}
                </div>
              </div>

              <div className="flex items-center justify-between border-t border-zinc-100 bg-zinc-50 px-5 py-4">
                <span className="text-xs text-zinc-400">Sincronizado con el portal del cliente</span>
                <span className="flex items-center gap-2 text-xs font-semibold text-emerald-600">
                  <span className="h-2 w-2 rounded-full bg-emerald-500" />
                  Sistema activo
                </span>
              </div>
            </div>

            <div className="hero-float absolute -bottom-7 -left-6 hidden rounded-2xl border border-zinc-100 bg-white p-4 shadow-xl sm:block">
              <div className="flex items-center gap-3">
                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-50 font-bold text-emerald-600">✓</div>
                <div>
                  <p className="text-xs font-bold">Presupuesto aprobado</p>
                  <p className="mt-1 text-[10px] text-zinc-400">Pastillas cerámicas · RD$ 2,500</p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      <section id="features" className="border-y border-zinc-100 bg-white px-5 py-24 sm:px-6 lg:px-10">
        <div className="mx-auto max-w-7xl">
          <div data-reveal className="mx-auto max-w-2xl text-center">
            <span className="text-xs font-bold uppercase tracking-[0.2em] text-indigo-600">Funcionalidades</span>
            <h2 className="mt-4 text-3xl font-bold tracking-tight sm:text-4xl">Todo tu taller conectado en un solo lugar.</h2>
            <p className="mt-5 leading-7 text-zinc-500">Menos llamadas repetitivas, control real sobre cada cotización y trazabilidad completa de cada vehículo.</p>
          </div>

          <div data-stagger className="mt-16 grid gap-6 md:grid-cols-2 lg:grid-cols-3">
            {[
              {
                icon: '01',
                title: 'Órdenes y sesiones técnicas',
                description: 'Registra ingresos, asigna mecánicos y controla cada transición desde recepción hasta entrega.'
              },
              {
                icon: '02',
                title: 'Presupuestos en dos filtros',
                description: 'El mecánico cotiza piezas adicionales, administración revisa y confirma, y el cliente aprueba desde su celular.'
              },
              {
                icon: '03',
                title: 'Código único de cliente',
                description: 'Vincula al propietario usando su código MEC-XXXXXX sin errores de escritura ni claves compartidas.'
              },
              {
                icon: '04',
                title: 'Control de pagos y balance',
                description: 'Registra abonos en efectivo, transferencia o tarjeta con cálculo automático del saldo pendiente.'
              },
              {
                icon: '05',
                title: 'Permisos estrictos por rol',
                description: 'Dueño, recepción y mecánicos ven únicamente las herramientas y acciones que corresponden a su puesto.'
              },
              {
                icon: '06',
                title: 'Portal dedicado para clientes',
                description: 'Tus clientes consultan el estado real de su vehículo sin interrumpir a los mecánicos ni saturar WhatsApp.'
              }
            ].map((feature) => (
              <article key={feature.title} className="group rounded-2xl border border-zinc-100 bg-[#fafafa] p-7 transition hover:-translate-y-1 hover:border-indigo-200 hover:bg-white hover:shadow-xl hover:shadow-indigo-900/5">
                <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-indigo-50 text-sm font-bold text-indigo-600 transition group-hover:bg-indigo-600 group-hover:text-white">
                  {feature.icon}
                </span>
                <h3 className="mt-6 text-lg font-bold">{feature.title}</h3>
                <p className="mt-3 text-sm leading-7 text-zinc-500">{feature.description}</p>
              </article>
            ))}
          </div>
        </div>
      </section>

      <section id="how-it-works" className="px-5 py-24 sm:px-6 lg:px-10">
        <div className="mx-auto grid max-w-7xl items-center gap-16 lg:grid-cols-2">
          <div>
            <div data-reveal>
              <span className="text-xs font-bold uppercase tracking-[0.2em] text-indigo-600">Flujo real de trabajo</span>
              <h2 className="mt-4 max-w-lg text-3xl font-bold tracking-tight sm:text-4xl">Cada reparación, documentada de inicio a fin.</h2>
              <p className="mt-5 leading-7 text-zinc-500">Elimina malentendidos con los clientes y mantén alineados a recepción y mecánicos en todo momento.</p>
            </div>

            <div data-stagger className="mt-10 space-y-8">
              {[
                ['01', 'Recibe y vincula por código único', 'Pide el código MEC-XXXXXX del cliente en recepción, confirma su nombre en pantalla y crea la orden asignando un mecánico.'],
                ['02', 'Diagnóstico y cotización ordenada', 'El mecánico actualiza el estado técnico y propone piezas adicionales. Administración confirma el envío antes de mostrarlo al cliente.'],
                ['03', 'Aprobación digital y cierre de caja', 'El cliente autoriza desde su portal, el taller completa las pruebas finales y administración registra los pagos sin discrepancias.']
              ].map(([number, title, description]) => (
                <div key={number} className="flex gap-5">
                  <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-indigo-100 bg-white text-sm font-bold text-indigo-600">{number}</span>
                  <div>
                    <h3 className="font-bold">{title}</h3>
                    <p className="mt-2 text-sm leading-6 text-zinc-500">{description}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div data-reveal className="rounded-3xl bg-indigo-600 p-7 text-white shadow-2xl shadow-indigo-600/20 sm:p-11">
            <div className="flex items-center justify-between gap-2">
              <span className="rounded-full border border-white/20 bg-white/10 px-3 py-1.5 text-xs font-semibold">
                Sincronizado con tu cliente
              </span>
              <span className="font-mono text-xs text-indigo-200">MEC-8K4P9Q</span>
            </div>
            <h3 className="mt-8 text-2xl font-bold">Toyota Corolla 2022</h3>
            <p className="mt-1.5 text-sm text-indigo-200">Orden #OT-0248 · Placa A912845</p>

            <div className="mt-8 rounded-2xl bg-white p-6 text-zinc-900">
              <div className="flex items-center justify-between">
                <span className="text-sm font-bold">Lo que ve tu cliente en vivo</span>
                <span className="rounded-full bg-indigo-50 px-3 py-1 text-xs font-semibold text-indigo-700">En reparación</span>
              </div>

              <div className="mt-7 space-y-6">
                {[
                  ['Vehículo recibido', 'Vinculado en recepción y asignado a Luis García.', true],
                  ['Diagnóstico publicado', 'Desgaste en pastillas delanteras y discos.', true],
                  ['Presupuesto autorizado', 'Cliente aprobó juego de pastillas (+RD$ 2,500).', true],
                  ['Listo para entregar', 'Pendiente de revisión final y retiro.', false]
                ].map(([title, description, done], index) => (
                  <div key={title} className="relative flex gap-4">
                    {index !== 3 && <div className={`absolute left-[11px] top-7 h-9 w-px ${done ? 'bg-indigo-200' : 'bg-zinc-200'}`} />}
                    <span className={`relative z-10 flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-xs ${done ? 'bg-indigo-600 text-white' : 'border-2 border-zinc-200 bg-white text-zinc-400'}`}>
                      {done ? '✓' : index + 1}
                    </span>
                    <div>
                      <p className="text-sm font-bold">{title}</p>
                      <p className="mt-1 text-xs leading-5 text-zinc-400">{description}</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div className="mt-6 flex items-center justify-between text-xs text-indigo-100">
              <span>Menos llamadas, más confianza.</span>
              <Link to="/clientes" className="font-semibold text-white underline underline-offset-4 hover:text-indigo-200">
                Ver vista de clientes →
              </Link>
            </div>
          </div>
        </div>
      </section>

      <section id="roles" className="border-t border-zinc-100 bg-white px-5 py-24 sm:px-6 lg:px-10">
        <div className="mx-auto max-w-7xl">
          <div data-reveal className="mx-auto max-w-2xl text-center">
            <span className="text-xs font-bold uppercase tracking-[0.2em] text-indigo-600">Control por roles</span>
            <h2 className="mt-4 text-3xl font-bold tracking-tight sm:text-4xl">Cada persona con el acceso exacto que necesita.</h2>
            <p className="mt-4 leading-7 text-zinc-500">Crea tu taller en segundos y agrega a tu equipo desde el panel interno sin exponer registros públicos.</p>
          </div>

          <div data-stagger className="mt-14 grid gap-6 md:grid-cols-3">
            {[
              {
                role: 'Propietario y Admin',
                tag: 'Acceso desde /login',
                description: 'Gestiona recepción, crea cuentas para mecánicos, confirma presupuestos antes de enviarlos y registra pagos.'
              },
              {
                role: 'Mecánicos del taller',
                tag: 'Creados internamente',
                description: 'Ven sus órdenes asignadas, actualizan diagnósticos, cambian estados técnicos y cotizan piezas nuevas.'
              },
              {
                role: 'Clientes del taller',
                tag: 'Portal en /clientes',
                description: 'Obtienen su código único gratuito, siguen el progreso de sus carros y aprueban presupuestos en un clic.'
              }
            ].map((item) => (
              <article key={item.role} className="rounded-2xl border border-zinc-200/80 bg-[#fafafa] p-7">
                <span className="inline-flex rounded-full bg-indigo-50 px-3 py-1 text-[11px] font-semibold text-indigo-700">
                  {item.tag}
                </span>
                <h3 className="mt-5 text-lg font-bold text-zinc-900">{item.role}</h3>
                <p className="mt-2.5 text-sm leading-6 text-zinc-500">{item.description}</p>
              </article>
            ))}
          </div>
        </div>
      </section>

      <section className="bg-white px-5 pb-24 pt-6 sm:px-6 lg:px-10">
        <div data-reveal className="mx-auto max-w-5xl rounded-3xl bg-zinc-950 px-8 py-16 text-center text-white sm:px-16">
          <span className="text-xs font-bold uppercase tracking-[0.2em] text-indigo-400">Da el siguiente paso</span>
          <h2 className="mx-auto mt-5 max-w-2xl text-3xl font-bold tracking-tight sm:text-5xl">Dedica menos tiempo a organizar y más tiempo a trabajar.</h2>
          <p className="mx-auto mt-6 max-w-xl text-sm leading-7 text-zinc-400">Registra tu taller hoy, crea las cuentas de tus mecánicos y ofrece a tus clientes un seguimiento transparente desde su celular.</p>
          <div className="mt-9 flex flex-wrap items-center justify-center gap-3.5">
            <Link
              to="/register"
              className="inline-flex rounded-xl bg-indigo-600 px-8 py-4 text-sm font-semibold text-white transition hover:bg-indigo-500"
            >
              Registrar mi taller →
            </Link>
            <Link
              to="/clientes"
              className="inline-flex rounded-xl border border-white/15 bg-white/5 px-8 py-4 text-sm font-semibold text-white transition hover:bg-white/10"
            >
              Soy cliente de un taller
            </Link>
          </div>
        </div>
      </section>

      <footer className="border-t border-zinc-100 bg-white px-5 py-8 sm:px-6 lg:px-10">
        <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-4 sm:flex-row">
          <Link to="/" className="text-xl font-bold tracking-tight">
            mechanic<span className="text-indigo-600">.</span>
          </Link>
          <p className="text-xs text-zinc-400">© {new Date().getFullYear()} Mechanic. Gestión inteligente para talleres automotrices.</p>
          <div className="flex items-center gap-5 text-sm font-medium">
            <Link to="/clientes" className="text-indigo-600 transition hover:text-indigo-700">
              Portal de clientes
            </Link>
            <Link to="/login" className="text-zinc-500 transition hover:text-indigo-600">
              Acceder a mi cuenta
            </Link>
          </div>
        </div>
      </footer>
    </main>
  )
}

export default LandingPage