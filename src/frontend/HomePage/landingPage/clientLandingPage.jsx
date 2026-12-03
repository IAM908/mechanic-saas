import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import gsap from 'gsap'
import corollaImg from '../../../assets/corolla.png'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import AuthNavActions from '../../components/authNavActions'


gsap.registerPlugin(ScrollTrigger)

const previewTabs = [
  {
    id: 'tracking',
    label: 'Seguimiento en vivo',
    eyebrow: 'Estado en tiempo real',
    title: 'Mira cada etapa sin tener que llamar al taller.',
    description:
      'Desde la recepción del vehículo hasta las pruebas finales del mecánico, consultas la etapa exacta y el diagnóstico técnico directo desde tu cuenta.'
  },
  {
    id: 'budgets',
    label: 'Aprobación de gastos',
    eyebrow: 'Control financiero',
    title: 'Ningún trabajo extra se hace sin tu autorización.',
    description:
      'Si el mecánico detecta una pieza adicional, recibes el motivo técnico y el monto exacto en RD$. Tú decides si apruebas o rechazas antes de continuar.'
  },
  {
    id: 'code',
    label: 'Tu código único',
    eyebrow: 'Vinculación sin errores',
    title: 'Un solo código personal para todos tus vehículos.',
    description:
      'Al registrarte recibes un código único tipo MEC-8K4P9Q. Solo muéstralo en recepción para enlazar tus reparaciones sin compartir contraseñas ni dictar correos.'
  }
]

const liveTimeline = [
  {
    time: '09:24 a. m.',
    title: 'Vehículo ingresado con código MEC-8K4P9Q',
    detail: 'Recepción vinculó tu Toyota Corolla 2022 a tu cuenta y asignó a Luis García.',
    tag: 'Recibido',
    tagStyle: 'bg-white/10 text-neutral-200 border-white/15',
    dot: 'bg-neutral-400'
  },
  {
    time: '09:50 a. m.',
    title: 'Diagnóstico técnico publicado',
    detail: 'Desgaste severo en pastillas delanteras y discos con alabeo detectados en inspección.',
    tag: 'Diagnóstico',
    tagStyle: 'bg-blue-500/15 text-blue-300 border-blue-400/25',
    dot: 'bg-blue-400'
  },
  {
    time: '10:35 a. m.',
    title: 'Presupuesto adicional enviado a tu celular',
    detail: 'Rectificación de discos delanteros (+RD$ 1,800) esperando tu confirmación.',
    tag: 'Tu decisión',
    tagStyle: 'bg-amber-500/15 text-amber-300 border-amber-400/25',
    dot: 'bg-amber-400'
  },
  {
    time: '02:15 p. m.',
    title: 'Reparación completada y probada',
    detail: 'Pruebas de frenado superadas. Tu vehículo está listo para retiro en taller.',
    tag: 'Listo',
    tagStyle: 'bg-emerald-500/15 text-emerald-300 border-emerald-400/25',
    dot: 'bg-emerald-400'
  }
]

const ClientLandingPage = () => {
  const mainRef = useRef(null)
  const [activePreview, setActivePreview] = useState('tracking')
  const [heroProposalState, setHeroProposalState] = useState('pending')
  const [demoApproved, setDemoApproved] = useState(false)

  useEffect(() => {
    const ctx = gsap.context(() => {
      gsap.from('.client-hero-content > *', {
        y: 32,
        opacity: 0,
        duration: 0.8,
        stagger: 0.1,
        ease: 'power3.out'
      })

      gsap.from('.client-phone-stage', {
        y: 48,
        opacity: 0,
        scale: 0.96,
        duration: 1,
        delay: 0.15,
        ease: 'power3.out'
      })

      gsap.to('.float-card', {
        y: -9,
        duration: 2.8,
        repeat: -1,
        yoyo: true,
        ease: 'sine.inOut',
        stagger: 0.5
      })

      gsap.utils.toArray('[data-reveal]').forEach((element) => {
        gsap.fromTo(
          element,
          { y: 36, opacity: 0 },
          {
            y: 0,
            opacity: 1,
            duration: 0.8,
            ease: 'power3.out',
            scrollTrigger: {
              trigger: element,
              start: 'top 86%',
              toggleActions: 'play none none reverse'
            }
          }
        )
      })

      gsap.utils.toArray('[data-stagger]').forEach((container) => {
        gsap.fromTo(
          container.children,
          { y: 28, opacity: 0 },
          {
            y: 0,
            opacity: 1,
            duration: 0.65,
            stagger: 0.12,
            ease: 'power3.out',
            scrollTrigger: {
              trigger: container,
              start: 'top 86%',
              toggleActions: 'play none none reverse'
            }
          }
        )
      })
    }, mainRef)

    return () => ctx.revert()
  }, [])

  const heroTotal = heroProposalState === 'approved' ? 'RD$ 19,300' : 'RD$ 17,500'
  const heroBalance = heroProposalState === 'approved' ? 'RD$ 9,300' : 'RD$ 7,500'

  return (
    <main
      ref={mainRef}
      className="min-h-screen overflow-x-clip bg-[#fcfcfd] text-[#111] antialiased selection:bg-[#111] selection:text-white"
    >
      <nav className="sticky top-0 z-40 border-b border-[#ededed]/80 bg-white/85 backdrop-blur-xl">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-5 py-3.5 sm:px-6 lg:px-10">
          <div className="flex items-center gap-4">
            <Link to="/clientes" className="flex items-center gap-2.5">
              <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#111] text-white shadow-sm">
                <svg viewBox="0 0 24 24" fill="none" className="h-4 w-4" stroke="currentColor" strokeWidth="2">
                  <path d="M5 11l2-5h10l2 5M3 13l2-2h14l2 2v5H3z" strokeLinecap="round" strokeLinejoin="round" />
                  <circle cx="7.5" cy="17.5" r="1.5" />
                  <circle cx="16.5" cy="17.5" r="1.5" />
                </svg>
              </div>
              <span className="text-xl font-bold tracking-tight text-[#111]">
                mechanic<span className="text-[#2c6ecb]">.</span>
              </span>
            </Link>

            <div className="hidden items-center rounded-full border border-[#ededed] bg-[#f5f5f7] p-0.5 sm:inline-flex">
              <Link
                to="/"
                className="rounded-full px-3 py-1 text-[11px] font-semibold text-[#666] transition hover:text-[#111]"
              >
                Talleres
              </Link>
              <span className="rounded-full bg-white px-3 py-1 text-[11px] font-semibold text-[#111] shadow-sm">
                Clientes
              </span>
            </div>
          </div>

          <div className="hidden items-center gap-8 text-sm font-medium text-[#666] lg:flex">
            <a href="#en-vivo" className="transition hover:text-[#111]">Seguimiento</a>
            <a href="#preview" className="transition hover:text-[#111]">Explorar portal</a>
            <a href="#pasos" className="transition hover:text-[#111]">Cómo funciona</a>
          </div>

          <div className="flex items-center gap-3">
            <Link
              to="/clientes/login"
              className="hidden text-sm font-semibold text-[#555] transition hover:text-[#111] sm:block"
            >
              Iniciar sesión
            </Link>
            <Link
              to="/clientes/register-customer"
              className="rounded-xl bg-[#111] px-4 py-2.5 text-xs font-semibold text-white shadow-md shadow-black/10 transition hover:bg-neutral-800 sm:px-5 sm:text-sm"
            >
              Crear cuenta
            </Link>
          </div>
        </div>
      </nav>

      <section className="relative px-5 pb-24 pt-12 sm:px-6 lg:px-10 lg:pb-32 lg:pt-16">
        <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(#e4e4e7_1px,transparent_1px)] [background-size:24px_24px] [mask-image:radial-gradient(ellipse_75%_65%_at_50%_30%,#000_40%,transparent_100%)] opacity-60" />
        <div className="pointer-events-none absolute -right-24 top-10 h-[520px] w-[520px] rounded-full bg-[#2c6ecb]/10 blur-3xl" />

        <div className="relative mx-auto grid max-w-7xl items-center gap-14 lg:grid-cols-[1.02fr_0.98fr] lg:gap-12">
          <div className="client-hero-content">
            <div className="mb-6 inline-flex items-center gap-2 rounded-full border border-[#d6e3fb] bg-[#eff4fe] px-4 py-1.5 text-xs font-semibold text-[#2c6ecb]">
              <span className="h-2 w-2 rounded-full bg-[#2c6ecb]" />
              Portal gratuito para propietarios de vehículos
            </div>

            <h1 className="max-w-xl text-4xl font-bold leading-[1.05] tracking-tight text-[#111] sm:text-6xl lg:text-[62px]">
              Tu carro en el taller,{' '}
              <span className="bg-gradient-to-r from-[#2c6ecb] to-[#1d4ed8] bg-clip-text text-transparent">
                siempre bajo tu control.
              </span>
            </h1>

            <p className="mt-6 max-w-lg text-base leading-7 text-[#555] sm:text-lg">
              Mira en qué etapa está tu reparación en tiempo real, lee el diagnóstico del mecánico y autoriza cualquier trabajo adicional desde tu celular antes de que lo realicen.
            </p>

            <article className='mt-12'>
            <AuthNavActions variant="customer" placement='hero'/>
            </article>
            <div className="mt-12 grid max-w-lg grid-cols-3 gap-5 border-t border-[#e8e8ec] pt-7">
              <div>
                <p className="text-2xl font-bold tracking-tight text-[#111]">100%</p>
                <p className="mt-1 text-xs text-[#777]">Gratis para conductores</p>
              </div>
              <div>
                <p className="text-2xl font-bold tracking-tight text-[#111]">En vivo</p>
                <p className="mt-1 text-xs text-[#777]">Progreso y diagnóstico</p>
              </div>
              <div>
                <p className="text-2xl font-bold tracking-tight text-[#111]">RD$ 0</p>
                <p className="mt-1 text-xs text-[#777]">Sorpresas al pagar</p>
              </div>
            </div>
          </div>

          <div className="client-phone-stage relative mx-auto flex w-full max-w-[540px] items-center justify-center">
            <div className="float-card absolute -left-4 top-14 z-20 hidden rounded-2xl border border-[#e6e6ea] bg-white/95 p-4 shadow-2xl shadow-black/10 backdrop-blur-md xl:block">
              <div className="flex items-center gap-3">
                <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#131518] font-mono text-xs font-bold text-white">
                  ID
                </span>
                <div>
                  <p className="text-[10px] font-bold uppercase tracking-wider text-[#888]">Tu código personal</p>
                  <p className="mt-0.5 font-mono text-sm font-bold tracking-wider text-[#111]">MEC-8K4P9Q</p>
                </div>
              </div>
            </div>

            <div className="relative w-full max-w-[390px] sm:w-[408px]">
              <div className="absolute -left-[3px] top-28 h-10 w-[3px] rounded-l bg-[#2c2f36]" />
              <div className="absolute -left-[3px] top-44 h-14 w-[3px] rounded-l bg-[#2c2f36]" />
              <div className="absolute -left-[3px] top-62 h-14 w-[3px] rounded-l bg-[#2c2f36]" />
              <div className="absolute -right-[3px] top-40 h-20 w-[3px] rounded-r bg-[#2c2f36]" />

              <div className="rounded-[3.4rem] bg-gradient-to-b from-[#2f333a] via-[#17191e] to-[#0f1115] p-[11px] shadow-[0_40px_90px_-20px_rgba(17,17,17,0.38)] ring-1 ring-white/15">
                <div className="overflow-hidden rounded-[2.75rem] bg-[#fcfcfd]">
                  <div className="flex items-center justify-between px-7 pb-2 pt-3.5">
                    <span className="text-xs font-bold tracking-tight text-[#111]">9:41</span>
                    <div className="h-6 w-28 rounded-full bg-[#111]" />
                    <div className="flex items-center gap-1.5 text-[#111]">
                      <svg viewBox="0 0 24 24" className="h-3.5 w-3.5" fill="currentColor">
                        <rect x="2" y="14" width="3" height="6" rx="1" />
                        <rect x="7" y="10" width="3" height="10" rx="1" />
                        <rect x="12" y="6" width="3" height="14" rx="1" />
                        <rect x="17" y="2" width="3" height="18" rx="1" />
                      </svg>
                      <div className="flex h-3 w-5 items-center rounded-[3px] border border-[#111] p-[1.5px]">
                        <div className="h-full w-full rounded-[1px] bg-[#111]" />
                      </div>
                    </div>
                  </div>

                  <div className="space-y-3.5 px-4 pb-4 pt-1">
                    <div className="flex items-center justify-between px-1">
                      <span className="text-base font-bold tracking-tight text-[#111]">
                        mechanic<span className="text-[#888]">.</span>
                      </span>
                      <div className="flex items-center gap-2">
                        {heroProposalState === 'pending' && (
                          <span className="rounded-full border border-amber-200 bg-amber-50 px-2.5 py-0.5 text-[10px] font-semibold text-amber-700">
                            1 por aprobar
                          </span>
                        )}
                        <div className="flex h-7 w-7 items-center justify-center rounded-full bg-[#ebebeb] text-[10px] font-bold text-[#444]">
                          CM
                        </div>
                      </div>
                    </div>

                    <div className="relative overflow-hidden rounded-[1.5rem] bg-[#131518] p-4 text-white">
                      <div className="flex items-center justify-between">
                        <span className="inline-flex items-center gap-1.5 rounded-full border border-blue-400/30 bg-[#1c2438] px-2.5 py-1 text-[10px] font-semibold text-blue-300">
                          <span className="h-1.5 w-1.5 rounded-full bg-blue-400" />
                          En reparación
                        </span>
                        <span className="text-[11px] font-medium text-neutral-400">Orden #OT-0248</span>
                      </div>

                      <div className="mt-3 grid grid-cols-[1fr_1.05fr] items-center gap-2">
                        <div>
                          <p className="text-lg font-bold leading-tight text-white">Toyota Corolla</p>
                          <p className="mt-1 text-[11px] text-neutral-400">A912845 • 2022</p>
                          <p className="mt-2.5 text-[10px] leading-relaxed text-neutral-300">
                            Ruido al frenar y mantenimiento preventivo.
                          </p>
                        </div>
                        <div className="flex justify-center">
                          <img
                            src = {corollaImg}
                            alt="Toyota Corolla en seguimiento"
                            className="h-24 w-full object-contain drop-shadow-[0_14px_14px_rgba(0,0,0,0.85)]"
                          />
                        </div>
                      </div>
                    </div>

                    <div className="rounded-2xl border border-[#ededed] bg-white p-4 shadow-sm">
                      <div className="flex items-center justify-between">
                        <p className="text-xs font-bold text-[#111]">Estado de la reparación</p>
                        <span className="text-[10px] font-medium text-[#2c6ecb]">Etapa 2 de 3</span>
                      </div>
                      <div className="relative mt-4 flex items-center justify-between px-3">
                        <div className="absolute left-7 right-7 top-3 h-[2px] bg-[#ededed]" />
                        <div className="absolute left-7 top-3 h-[2px] w-1/2 bg-[#2c6ecb]" />

                        {[
                          { label: 'Recibido', sub: '9:24 a. m.', state: 'done' },
                          { label: 'En taller', sub: 'Frenos', state: 'current' },
                          { label: 'Listo', sub: 'Pendiente', state: 'todo' }
                        ].map((st) => (
                          <div key={st.label} className="relative z-10 flex flex-col items-center">
                            <span
                              className={`flex h-6 w-6 items-center justify-center rounded-full text-[10px] font-bold ${
                                st.state === 'done'
                                  ? 'bg-[#111] text-white'
                                  : st.state === 'current'
                                  ? 'bg-[#2c6ecb] text-white ring-4 ring-[#e7efff]'
                                  : 'border border-[#ddd] bg-white text-[#aaa]'
                              }`}
                            >
                              {st.state === 'done' ? '✓' : st.state === 'current' ? '•' : ''}
                            </span>
                            <span className="mt-1.5 text-[11px] font-bold text-[#111]">{st.label}</span>
                            <span className="text-[10px] text-[#888]">{st.sub}</span>
                          </div>
                        ))}
                      </div>
                    </div>

                    <div
                      className={`rounded-2xl border p-4 transition ${
                        heroProposalState === 'approved'
                          ? 'border-emerald-200 bg-emerald-50/70'
                          : heroProposalState === 'rejected'
                          ? 'border-[#ededed] bg-[#f7f7f8]'
                          : 'border-amber-200 bg-amber-50/70'
                      }`}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <p
                            className={`text-[10px] font-bold uppercase tracking-wider ${
                              heroProposalState === 'approved'
                                ? 'text-emerald-700'
                                : heroProposalState === 'rejected'
                                ? 'text-[#777]'
                                : 'text-amber-800'
                            }`}
                          >
                            {heroProposalState === 'approved'
                              ? 'Autorizado por ti'
                              : heroProposalState === 'rejected'
                              ? 'Trabajo descartado'
                              : 'Requiere tu aprobación'}
                          </p>
                          <p className="mt-1 text-xs font-bold text-[#111]">
                            Rectificación de discos delanteros
                          </p>
                          <p className="mt-0.5 text-[11px] text-[#555]">
                            Superficie irregular detectada por Luis García.
                          </p>
                        </div>
                        <span className="shrink-0 text-xs font-bold text-[#111]">+RD$ 1,800</span>
                      </div>

                      {heroProposalState === 'pending' ? (
                        <div className="mt-3 grid grid-cols-2 gap-2">
                          <button
                            type="button"
                            onClick={() => setHeroProposalState('rejected')}
                            className="rounded-xl border border-[#e2e2e6] bg-white py-2 text-[11px] font-semibold text-[#555] transition hover:bg-rose-50 hover:text-rose-600"
                          >
                            Rechazar
                          </button>
                          <button
                            type="button"
                            onClick={() => setHeroProposalState('approved')}
                            className="rounded-xl bg-[#111] py-2 text-[11px] font-semibold text-white transition hover:bg-neutral-800"
                          >
                            Aprobar trabajo
                          </button>
                        </div>
                      ) : (
                        <button
                          type="button"
                          onClick={() => setHeroProposalState('pending')}
                          className="mt-2.5 text-[11px] font-semibold text-[#2c6ecb] hover:underline"
                        >
                          Restablecer demostración
                        </button>
                      )}
                    </div>

                    <div className="grid grid-cols-2 gap-2.5">
                      <div className="rounded-2xl border border-[#ededed] bg-white p-3">
                        <p className="text-[10px] font-medium text-[#888]">Total autorizado</p>
                        <p className="mt-0.5 text-sm font-bold text-[#111]">{heroTotal}</p>
                      </div>
                      <div className="rounded-2xl border border-[#ededed] bg-white p-3">
                        <p className="text-[10px] font-medium text-[#888]">Balance pendiente</p>
                        <p className="mt-0.5 text-sm font-bold text-[#2c6ecb]">{heroBalance}</p>
                      </div>
                    </div>

                    <div className="mx-auto mt-1 h-1.5 w-32 rounded-full bg-[#111]/15" />
                  </div>
                </div>
              </div>
            </div>

            <div className="float-card absolute -right-4 bottom-16 z-20 hidden rounded-2xl border border-emerald-200/80 bg-white/95 p-4 shadow-2xl shadow-black/10 backdrop-blur-md xl:block">
              <div className="flex items-center gap-3">
                <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-50 text-sm font-bold text-emerald-600">
                  ✓
                </span>
                <div>
                  <p className="text-xs font-bold text-[#111]">Sin cargos sorpresa</p>
                  <p className="mt-0.5 text-[11px] text-[#777]">Cada extra requiere tu clic</p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      <section id="en-vivo" className="border-y border-[#ededed] bg-white px-5 py-24 sm:px-6 lg:px-10">
        <div className="mx-auto grid max-w-7xl items-center gap-14 lg:grid-cols-[1.08fr_0.92fr]">
          <div
            data-reveal
            className="relative overflow-hidden rounded-[2rem] bg-[#131518] p-6 text-white shadow-2xl shadow-black/15 sm:p-8"
          >
            <div className="pointer-events-none absolute -right-24 -top-24 h-72 w-72 rounded-full bg-[#2c6ecb]/25 blur-3xl" />

            <div className="relative flex flex-wrap items-center justify-between gap-3 border-b border-white/10 pb-5">
              <div className="flex items-center gap-3">
                <span className="relative flex h-2.5 w-2.5">
                  <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-75" />
                  <span className="relative inline-flex h-2.5 w-2.5 rounded-full bg-emerald-400" />
                </span>
                <div>
                  <p className="text-xs font-bold text-white">Actividad en vivo del taller</p>
                  <p className="text-[11px] text-neutral-400">Orden #OT-0248 • Toyota Corolla 2022</p>
                </div>
              </div>
              <span className="rounded-full border border-white/10 bg-white/5 px-3 py-1 font-mono text-[11px] font-semibold text-neutral-200">
                MEC-8K4P9Q
              </span>
            </div>

            <div data-stagger className="relative mt-6 space-y-4">
              {liveTimeline.map((item, idx) => (
                <div
                  key={item.time}
                  className="relative flex gap-4 rounded-2xl border border-white/10 bg-white/[0.04] p-4 transition hover:bg-white/[0.07]"
                >
                  <div className="flex flex-col items-center pt-1">
                    <span className={`h-2.5 w-2.5 shrink-0 rounded-full ${item.dot}`} />
                    {idx !== liveTimeline.length - 1 && (
                      <span className="mt-2 h-full w-px bg-white/10" />
                    )}
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <p className="text-xs font-bold text-white sm:text-sm">{item.title}</p>
                      <span className={`rounded-full border px-2.5 py-0.5 text-[10px] font-semibold ${item.tagStyle}`}>
                        {item.tag}
                      </span>
                    </div>
                    <p className="mt-1 text-xs leading-relaxed text-neutral-400">{item.detail}</p>
                    <p className="mt-2 text-[10px] font-medium text-neutral-500">{item.time}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div data-reveal className="space-y-6">
            <span className="text-xs font-bold uppercase tracking-[0.2em] text-[#2c6ecb]">
              Sin llamadas ni incertidumbre
            </span>
            <h2 className="text-3xl font-bold tracking-tight text-[#111] sm:text-4xl lg:text-[42px] lg:leading-[1.12]">
              Deja de preguntar “¿ya está listo mi carro?”.
            </h2>
            <p className="text-sm leading-7 text-[#555] sm:text-base">
              En lugar de depender de mensajes sin responder o presupuestos verbales, recibes cada avance registrado directamente por el taller con hora, diagnóstico y desglose financiero.
            </p>

            <div className="space-y-3.5 pt-2">
              {[
                {
                  title: 'Diagnóstico técnico por escrito',
                  desc: 'Sabes exactamente qué revisó el mecánico y por qué recomienda cada cambio de pieza.'
                },
                {
                  title: 'Decisiones claras antes de gastar',
                  desc: 'Cada presupuesto adicional muestra el nuevo total antes de que confirmes con un clic.'
                },
                {
                  title: 'Historial permanente de tus vehículos',
                  desc: 'Conserva tus reparaciones pasadas, abonos realizados y recibos ordenados por matrícula.'
                }
              ].map((benefit) => (
                <div
                  key={benefit.title}
                  className="flex items-start gap-3.5 rounded-2xl border border-[#ededed] bg-[#fcfcfd] p-4"
                >
                  <span className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-lg bg-[#eff4fe] text-xs font-bold text-[#2c6ecb]">
                    ✓
                  </span>
                  <div>
                    <p className="text-sm font-bold text-[#111]">{benefit.title}</p>
                    <p className="mt-1 text-xs leading-5 text-[#666]">{benefit.desc}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      <section id="preview" className="px-5 py-24 sm:px-6 lg:px-10">
        <div className="mx-auto max-w-7xl">
          <div data-reveal className="mx-auto max-w-2xl text-center">
            <span className="text-xs font-bold uppercase tracking-[0.2em] text-[#2c6ecb]">
              Así se ve tu portal
            </span>
            <h2 className="mt-3 text-3xl font-bold tracking-tight text-[#111] sm:text-4xl">
              Explora la aplicación antes de registrarte.
            </h2>
            <p className="mt-4 text-sm leading-7 text-[#666] sm:text-base">
              Alterna entre las pantallas principales que verás desde tu computadora o teléfono.
            </p>
          </div>

          <div data-reveal className="mt-9 flex justify-center">
            <div className="inline-flex flex-wrap justify-center gap-1.5 rounded-2xl border border-[#ededed] bg-white p-1.5 shadow-sm">
              {previewTabs.map((tab) => (
                <button
                  key={tab.id}
                  onClick={() => setActivePreview(tab.id)}
                  className={`rounded-xl px-5 py-2.5 text-xs font-semibold transition sm:text-sm ${
                    activePreview === tab.id
                      ? 'bg-[#111] text-white shadow-sm'
                      : 'text-[#666] hover:bg-[#f5f5f7] hover:text-[#111]'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>
          </div>

          <div
            data-reveal
            className="mt-10 grid items-center gap-8 rounded-[2rem] border border-[#ededed] bg-white p-6 shadow-sm sm:p-10 lg:grid-cols-[0.82fr_1.18fr]"
          >
            <div>
              <span className="inline-flex rounded-full bg-[#eff4fe] px-3 py-1 text-[11px] font-semibold text-[#2c6ecb]">
                {previewTabs.find((t) => t.id === activePreview)?.eyebrow}
              </span>
              <h3 className="mt-4 text-2xl font-bold tracking-tight text-[#111] sm:text-3xl">
                {previewTabs.find((t) => t.id === activePreview)?.title}
              </h3>
              <p className="mt-4 text-sm leading-7 text-[#666]">
                {previewTabs.find((t) => t.id === activePreview)?.description}
              </p>

              <Link
                to="/register-customer"
                className="mt-8 inline-flex items-center gap-2 rounded-xl bg-[#111] px-5 py-3 text-xs font-semibold text-white transition hover:bg-neutral-800 sm:text-sm"
              >
                Crear mi cuenta gratis →
              </Link>
            </div>

            <div className="overflow-hidden rounded-3xl border border-[#e6e6ea] bg-[#fcfcfd] shadow-inner">
              <div className="flex items-center justify-between border-b border-[#ededed] bg-white px-4 py-3">
                <div className="flex items-center gap-1.5">
                  <span className="h-2.5 w-2.5 rounded-full bg-[#e4e4e7]" />
                  <span className="h-2.5 w-2.5 rounded-full bg-[#e4e4e7]" />
                  <span className="h-2.5 w-2.5 rounded-full bg-[#e4e4e7]" />
                </div>
                <span className="rounded-lg bg-[#f5f5f7] px-3 py-1 text-[11px] font-medium text-[#777]">
                  portal.mechanic.app/usuario
                </span>
                <span className="text-[11px] font-semibold text-[#111]">CM</span>
              </div>

              <div className="p-4 sm:p-6">
                {activePreview === 'tracking' && (
                  <div className="space-y-4">
                    <div className="rounded-3xl bg-[#131518] p-6 text-white">
                      <div className="flex items-center justify-between">
                        <span className="inline-flex items-center gap-1.5 rounded-full border border-blue-400/30 bg-[#1c2438] px-2.5 py-1 text-[11px] font-medium text-blue-300">
                          <span className="h-1.5 w-1.5 rounded-full bg-blue-400" />
                          En reparación
                        </span>
                        <span className="text-xs text-neutral-400">Orden #OT-0248</span>
                      </div>

                      <div className="mt-4 grid items-center gap-4 sm:grid-cols-2">
                        <div>
                          <h4 className="text-xl font-bold">Toyota Corolla</h4>
                          <p className="mt-1 text-xs text-neutral-400">A912845 • 2022</p>
                          <p className="mt-3 text-xs leading-relaxed text-neutral-300">
                            Cliente reporta ruido al frenar y solicita mantenimiento general.
                          </p>
                        </div>
                        <img
                          src="https://carapi.trustcar.info/getImage?make=Toyota&model=Corolla"
                          alt="Vista previa Toyota Corolla"
                          className="mx-auto max-h-36 object-contain drop-shadow-[0_18px_18px_rgba(0,0,0,0.75)]"
                        />
                      </div>
                    </div>

                    <div className="rounded-2xl border border-[#ededed] bg-white p-4">
                      <p className="text-xs font-bold text-[#111]">Diagnóstico y última actualización</p>
                      <p className="mt-2 text-xs font-semibold text-[#222]">
                        Desgaste severo en pastillas delanteras y discos con alabeo.
                      </p>
                      <p className="mt-1 text-xs text-[#666]">
                        Mecánico Luis García inició el cambio de juego cerámico delantero (Hoy, 10:45 a. m.).
                      </p>
                    </div>
                  </div>
                )}

                {activePreview === 'budgets' && (
                  <div className="space-y-4">
                    <div className="rounded-2xl border border-amber-200 bg-amber-50/60 p-4">
                      <div className="flex items-center justify-between gap-2">
                        <p className="text-xs font-bold text-amber-950">Trabajo adicional por aprobar</p>
                        <span className="rounded-full bg-amber-100 px-2.5 py-0.5 text-[10px] font-semibold text-amber-800">
                          Prueba interactiva
                        </span>
                      </div>

                      <div className="mt-3 rounded-xl border border-amber-200/80 bg-white p-4">
                        <div className="flex items-start justify-between gap-3">
                          <div>
                            <p className="text-xs font-bold text-[#111]">Rectificación de discos delanteros</p>
                            <p className="mt-1 text-[11px] text-[#666]">
                              Superficie irregular detectada durante el desmontaje.
                            </p>
                          </div>
                          <span className="shrink-0 text-sm font-bold text-[#111]">+RD$ 1,800</span>
                        </div>

                        <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-[#f0f0f2] pt-3">
                          <span className="text-[11px] text-[#666]">
                            Total autorizado:{' '}
                            <strong className="text-[#111]">
                              {demoApproved ? 'RD$ 19,300' : 'RD$ 17,500'}
                            </strong>
                          </span>
                          <button
                            onClick={() => setDemoApproved((prev) => !prev)}
                            className={`rounded-xl px-4 py-2 text-xs font-semibold transition ${
                              demoApproved
                                ? 'bg-emerald-600 text-white'
                                : 'bg-[#111] text-white hover:bg-neutral-800'
                            }`}
                          >
                            {demoApproved ? '✓ Aprobado (tocar para revertir)' : 'Simular aprobación'}
                          </button>
                        </div>
                      </div>
                    </div>

                    <div className="rounded-2xl border border-[#ededed] bg-white p-4 text-xs">
                      <div className="flex justify-between py-1 text-[#666]">
                        <span>Presupuesto inicial</span>
                        <span className="font-semibold text-[#111]">RD$ 15,000</span>
                      </div>
                      <div className="flex justify-between py-1 text-[#666]">
                        <span>Adicionales aprobados</span>
                        <span className="font-semibold text-[#111]">
                          {demoApproved ? 'RD$ 4,300' : 'RD$ 2,500'}
                        </span>
                      </div>
                      <div className="mt-2 flex justify-between rounded-xl bg-[#f5f5f7] px-3 py-2.5 font-bold text-[#111]">
                        <span>Balance pendiente</span>
                        <span className="text-[#2c6ecb]">
                          {demoApproved ? 'RD$ 9,300' : 'RD$ 7,500'}
                        </span>
                      </div>
                    </div>
                  </div>
                )}

                {activePreview === 'code' && (
                  <div className="space-y-4">
                    <div className="rounded-2xl bg-[#131518] p-6 text-white">
                      <p className="text-[11px] font-semibold uppercase tracking-widest text-neutral-400">
                        Identificador personal de cliente
                      </p>
                      <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
                        <span className="font-mono text-2xl font-bold tracking-widest text-white sm:text-3xl">
                          MEC-8K4P9Q
                        </span>
                        <span className="rounded-xl border border-white/15 bg-white/10 px-3 py-1.5 text-xs font-semibold text-white">
                          Solo identificación
                        </span>
                      </div>
                      <p className="mt-3 text-xs leading-relaxed text-neutral-400">
                        Muestra este código en el taller al entregar tu vehículo. Tu acceso sigue protegido exclusivamente con tu correo y contraseña.
                      </p>
                    </div>

                    <div className="grid gap-3 sm:grid-cols-2">
                      {[
                        {
                          name: 'Toyota Corolla 2022',
                          plate: 'A912845',
                          status: 'En reparación',
                          badge: 'bg-[#eff4fe] text-[#2c6ecb]'
                        },
                        {
                          name: 'Mazda CX-5 2021',
                          plate: 'C732190',
                          status: 'Completado',
                          badge: 'bg-emerald-50 text-emerald-700'
                        }
                      ].map((car) => (
                        <div key={car.plate} className="rounded-2xl border border-[#ededed] bg-white p-4">
                          <p className="text-xs font-bold text-[#111]">{car.name}</p>
                          <p className="mt-0.5 text-[11px] text-[#888]">{car.plate}</p>
                          <span className={`mt-3 inline-flex rounded-full px-2.5 py-0.5 text-[10px] font-semibold ${car.badge}`}>
                            {car.status}
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      </section>

      <section id="pasos" className="border-t border-[#ededed] bg-white px-5 py-24 sm:px-6 lg:px-10">
        <div className="mx-auto max-w-7xl">
          <div data-reveal className="mx-auto max-w-2xl text-center">
            <span className="text-xs font-bold uppercase tracking-[0.2em] text-[#2c6ecb]">
              En 3 pasos simples
            </span>
            <h2 className="mt-3 text-3xl font-bold tracking-tight text-[#111] sm:text-4xl">
              Listo en menos de un minuto.
            </h2>
          </div>

          <div data-stagger className="mt-14 grid gap-6 md:grid-cols-3">
            {[
              {
                step: '01',
                title: 'Crea tu cuenta gratis',
                desc: 'Regístrate con tu nombre, correo y contraseña. Generamos al instante tu código único personal.',
                chip: 'MEC-8K4P9Q',
                chipStyle: 'bg-[#131518] font-mono text-white'
              },
              {
                step: '02',
                title: 'Muestra tu código en el taller',
                desc: 'En recepción escriben tu código, confirman tu nombre en pantalla y vinculan tu vehículo a tu perfil.',
                chip: 'Cliente verificado ✓',
                chipStyle: 'bg-[#eff4fe] text-[#2c6ecb]'
              },
              {
                step: '03',
                title: 'Sigue y aprueba desde tu celular',
                desc: 'Consulta avances, aprueba o rechaza piezas extras y revisa tu balance antes de retirar tu carro.',
                chip: 'Listo para entrega',
                chipStyle: 'bg-emerald-50 text-emerald-700'
              }
            ].map((item) => (
              <article
                key={item.step}
                className="flex flex-col justify-between rounded-3xl border border-[#ededed] bg-[#fcfcfd] p-7 transition hover:-translate-y-1 hover:border-[#d6e3fb] hover:bg-white hover:shadow-xl hover:shadow-black/5"
              >
                <div>
                  <div className="flex items-center justify-between">
                    <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-[#111] text-xs font-bold text-white">
                      {item.step}
                    </span>
                    <span className={`rounded-full px-3 py-1 text-[11px] font-semibold ${item.chipStyle}`}>
                      {item.chip}
                    </span>
                  </div>
                  <h3 className="mt-6 text-lg font-bold text-[#111]">{item.title}</h3>
                  <p className="mt-2.5 text-sm leading-6 text-[#666]">{item.desc}</p>
                </div>
              </article>
            ))}
          </div>
        </div>
      </section>

      <section className="px-5 py-24 sm:px-6 lg:px-10">
        <div
          data-reveal
          className="relative mx-auto max-w-5xl overflow-hidden rounded-[2.25rem] bg-[#131518] px-8 py-16 text-center text-white shadow-2xl shadow-black/15 sm:px-16"
        >
          <div className="pointer-events-none absolute -top-32 left-1/2 h-64 w-[480px] -translate-x-1/2 rounded-full bg-[#2c6ecb]/30 blur-3xl" />

          <span className="relative text-xs font-bold uppercase tracking-[0.2em] text-blue-300">
            Tu vehículo, tu tranquilidad
          </span>
          <h2 className="relative mx-auto mt-4 max-w-2xl text-3xl font-bold tracking-tight sm:text-5xl">
            Obtén tu código de cliente hoy y úsalo en tu próxima visita al taller.
          </h2>
          <p className="relative mx-auto mt-5 max-w-xl text-sm leading-7 text-neutral-400">
            Sin descargar aplicaciones pesadas ni compartir contraseñas. Entra desde cualquier navegador.
          </p>
          <div className="relative mt-9 flex flex-wrap items-center justify-center gap-3.5">
            <Link
              to="/register-customer"
              className="rounded-2xl bg-white px-8 py-4 text-sm font-semibold text-[#111] transition hover:bg-neutral-200"
            >
              Obtener mi código de cliente →
            </Link>
            <Link
              to="/clientes/login"
              className="rounded-2xl border border-white/15 bg-white/5 px-8 py-4 text-sm font-semibold text-white transition hover:bg-white/10"
            >
              Iniciar sesión
            </Link>
          </div>
        </div>
      </section>

      <footer className="border-t border-[#ededed] bg-white px-5 py-8 sm:px-6 lg:px-10">
        <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-4 sm:flex-row">
          <Link to="/clientes" className="text-xl font-bold tracking-tight text-[#111]">
            mechanic<span className="text-[#2c6ecb]">.</span>
          </Link>
          <p className="text-xs text-[#888]">
            © {new Date().getFullYear()} Mechanic. Seguimiento transparente para propietarios de vehículos.
          </p>
          <div className="flex items-center gap-5 text-xs font-semibold">
            <Link to="/" className="text-[#2c6ecb] transition hover:underline">
              Soy dueño de taller
            </Link>
            <Link to="/clientes/login" className="text-[#555] transition hover:text-[#111]">
              Acceder
            </Link>
          </div>
        </div>
      </footer>
    </main>
  )
}

export default ClientLandingPage