import { useCallback, useEffect, useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { apiRequest, clearSession, getStoredUser } from '../services/api.js'

const STATUS_META = {
  pending: {
    label: 'Recibido',
    pill: 'bg-amber-500/15 text-amber-300 border-amber-400/30',
    badge: 'bg-amber-50 text-amber-700 ring-amber-600/20',
    dot: 'bg-amber-500',
    step: 0,
    note: 'Tu vehículo fue registrado en recepción y pronto será asignado a un mecánico.'
  },
  assigned: {
    label: 'Mecánico asignado',
    pill: 'bg-blue-500/15 text-blue-300 border-blue-400/30',
    badge: 'bg-blue-50 text-blue-700 ring-blue-600/20',
    dot: 'bg-blue-500',
    step: 0,
    note: 'Ya hay un mecánico asignado listo para comenzar la inspección.'
  },
  in_progress: {
    label: 'En reparación',
    pill: 'bg-blue-500/20 text-blue-200 border-blue-400/35',
    badge: 'bg-blue-50 text-blue-700 ring-blue-600/20',
    dot: 'bg-blue-500',
    pulse: true,
    step: 1,
    note: 'Tu vehículo está siendo trabajado activamente en el taller.'
  },
  paused: {
    label: 'En pausa',
    pill: 'bg-amber-500/15 text-amber-300 border-amber-400/30',
    badge: 'bg-amber-50 text-amber-700 ring-amber-600/20',
    dot: 'bg-amber-500',
    step: 1,
    note: 'La reparación está temporalmente en pausa y se retomará en breve.'
  },
  waiting_parts: {
    label: 'Esperando piezas',
    pill: 'bg-amber-500/15 text-amber-300 border-amber-400/30',
    badge: 'bg-amber-50 text-amber-700 ring-amber-600/20',
    dot: 'bg-amber-500',
    step: 1,
    note: 'El taller está esperando la llegada de repuestos para continuar.'
  },
  waiting_approval: {
    label: 'Esperando tu autorización',
    pill: 'bg-amber-500/20 text-amber-200 border-amber-400/40',
    badge: 'bg-amber-50 text-amber-700 ring-amber-600/20',
    dot: 'bg-amber-500',
    pulse: true,
    step: 1,
    note: 'Hay un presupuesto pendiente de tu aprobación para seguir adelante.'
  },
  review: {
    label: 'En revisión final',
    pill: 'bg-indigo-500/20 text-indigo-200 border-indigo-400/35',
    badge: 'bg-indigo-50 text-indigo-700 ring-indigo-600/20',
    dot: 'bg-indigo-500',
    step: 2,
    note: 'El mecánico está realizando pruebas finales antes de entregar tu carro.'
  },
  completed: {
    label: 'Listo para entrega',
    pill: 'bg-emerald-500/20 text-emerald-300 border-emerald-400/35',
    badge: 'bg-emerald-50 text-emerald-700 ring-emerald-600/20',
    dot: 'bg-emerald-500',
    step: 3,
    note: 'Tu reparación finalizó. Ya puedes pasar por el taller a retirar tu vehículo.'
  },
  cancelled: {
    label: 'Cancelada',
    pill: 'bg-rose-500/20 text-rose-300 border-rose-400/35',
    badge: 'bg-rose-50 text-rose-700 ring-rose-600/20',
    dot: 'bg-rose-500',
    step: -1,
    note: 'Esta orden de trabajo fue cancelada.'
  }
}

const ITEM_TYPE_LABELS = {
  part: 'Repuesto',
  labor: 'Mano de obra',
  service: 'Servicio'
}

const PAYMENT_METHOD_LABELS = {
  cash: 'Efectivo',
  transfer: 'Transferencia',
  card: 'Tarjeta'
}

const BUDGET_STATUS_META = {
  pending_client: {
    label: 'Esperando tu respuesta',
    badge: 'bg-amber-50 text-amber-700 ring-amber-600/20'
  },
  approved_client: {
    label: 'Aprobado',
    badge: 'bg-emerald-50 text-emerald-700 ring-emerald-600/20'
  },
  rejected: {
    label: 'Rechazado',
    badge: 'bg-rose-50 text-rose-700 ring-rose-600/20'
  }
}

const formatRD = (amount) =>
  `RD$ ${Number(amount || 0).toLocaleString('es-DO', {
    minimumFractionDigits: 0,
    maximumFractionDigits: 2
  })}`

const formatDate = (value) => {
  if (!value) return 'Reciente'
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return String(value)
  return new Intl.DateTimeFormat('es-DO', {
    day: 'numeric',
    month: 'short',
    hour: 'numeric',
    minute: '2-digit'
  }).format(date)
}

const getInitials = (name) =>
  (name || 'CL')
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() || '')
    .join('')

const getVehicleImageUrl = (brand, model) => {
  if (!brand || !model) return ''
  return `https://carapi.trustcar.info/getImage?make=${encodeURIComponent(brand)}&model=${encodeURIComponent(model)}`
}

const cleanPhoneForWhatsApp = (phone) => {
  const digits = String(phone || '').replace(/\D/g, '')
  if (!digits) return ''
  return digits.length === 10 ? `1${digits}` : digits
}

function Icon({ name, size = 18, className = '' }) {
  const paths = {
    home: (
      <>
        <path d="m3 9 9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z" />
        <polyline points="9 22 9 12 15 12 15 22" />
      </>
    ),
    car: (
      <>
        <path d="M5 11l2-5h10l2 5" />
        <path d="M3 13l2-2h14l2 2v5H3z" />
        <circle cx="7.5" cy="17.5" r="1.5" />
        <circle cx="16.5" cy="17.5" r="1.5" />
      </>
    ),
    history: (
      <>
        <circle cx="12" cy="12" r="10" />
        <polyline points="12 6 12 12 16 14" />
      </>
    ),
    bell: (
      <>
        <path d="M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9" />
        <path d="M10.3 21a1.94 1.94 0 0 0 3.4 0" />
      </>
    ),
    check: <polyline points="20 6 9 17 4 12" />,
    close: (
      <>
        <line x1="18" y1="6" x2="6" y2="18" />
        <line x1="6" y1="6" x2="18" y2="18" />
      </>
    ),
    copy: (
      <>
        <rect x="9" y="9" width="13" height="13" rx="2" ry="2" />
        <path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1" />
      </>
    ),
    logout: (
      <>
        <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" />
        <polyline points="16 17 21 12 16 7" />
        <line x1="21" y1="12" x2="9" y2="12" />
      </>
    ),
    refresh: (
      <>
        <path d="M3 12a9 9 0 0 1 15.5-6.3L21 8" />
        <path d="M21 3v5h-5" />
        <path d="M21 12a9 9 0 0 1-15.5 6.3L3 16" />
        <path d="M8 16H3v5" />
      </>
    ),
    wrench: (
      <path d="M14.7 6.3a5 5 0 0 0-6.4 6.4L3 18l3 3 5.3-5.3a5 5 0 0 0 6.4-6.4L14 13l-3-3z" />
    ),
    shield: (
      <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" />
    ),
    receipt: (
      <>
        <path d="M4 2v20l2-1 2 1 2-1 2 1 2-1 2 1 2-1 2 1V2l-2 1-2-1-2 1-2-1-2 1-2-1-2 1Z" />
        <path d="M8 7h8M8 11h8M8 15h5" />
      </>
    ),
    phone: (
      <path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72 12.84 12.84 0 0 0 .7 2.81 2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45 12.84 12.84 0 0 0 2.81.7A2 2 0 0 1 22 16.92z" />
    ),
    arrowRight: <path d="M5 12h14m-6-6 6 6-6 6" />,
    menu: <path d="M4 6h16M4 12h16M4 18h16" />,
    qr: (
      <>
        <rect x="3" y="3" width="7" height="7" rx="1" />
        <rect x="14" y="3" width="7" height="7" rx="1" />
        <rect x="3" y="14" width="7" height="7" rx="1" />
        <path d="M14 14h3v3h-3zM18 18h3v3h-3zM18 14h3M14 18v3" />
      </>
    )
  }

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden="true"
    >
      {paths[name]}
    </svg>
  )
}

function StatusBadge({ status }) {
  const meta = STATUS_META[status] || STATUS_META.pending
  return (
    <span className={`inline-flex shrink-0 items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold ring-1 ring-inset ${meta.badge}`}>
      <span className={`h-1.5 w-1.5 rounded-full ${meta.dot} ${meta.pulse ? 'animate-pulse' : ''}`} />
      {meta.label}
    </span>
  )
}

function VehicleArtwork({ brand, model, alt, className = 'max-h-44' }) {
  const [failed, setFailed] = useState(false)
  const src = getVehicleImageUrl(brand, model)

  useEffect(() => {
    setFailed(false)
  }, [brand, model])

  if (!src || failed) {
    return (
      <div className="flex h-36 w-full flex-col items-center justify-center rounded-2xl border border-white/10 bg-white/[0.04] text-neutral-400">
        <Icon name="car" size={44} className="opacity-70" />
        <span className="mt-2 text-xs font-medium text-neutral-400">
          {brand} {model}
        </span>
      </div>
    )
  }

  return (
    <img
      src={src}
      alt={alt}
      onError={() => setFailed(true)}
      className={`${className} w-full object-contain drop-shadow-[0_24px_24px_rgba(0,0,0,0.75)] transition-transform duration-300`}
    />
  )
}

function CustomerUI() {
  const navigate = useNavigate()
  const storedUser = useMemo(() => getStoredUser(), [])

  const [orders, setOrders] = useState([])
  const [selectedId, setSelectedId] = useState(null)
  const [budgets, setBudgets] = useState([])
  const [paymentsData, setPaymentsData] = useState({
    summary: { total_authorized: 0, total_paid: 0, balance: 0 },
    payments: []
  })
  const [notifications, setNotifications] = useState([])

  const [page, setPage] = useState('Inicio')
  const [detailTab, setDetailTab] = useState('presupuestos')
  const [mobileMenu, setMobileMenu] = useState(false)
  const [showNotifications, setShowNotifications] = useState(false)
  const [copied, setCopied] = useState(false)
  const [toast, setToast] = useState(null)

  const [loadingOrders, setLoadingOrders] = useState(true)
  const [loadingDetail, setLoadingDetail] = useState(false)
  const [errorMessage, setErrorMessage] = useState('')

  const [confirmModal, setConfirmModal] = useState(null)
  const [decisionComment, setDecisionComment] = useState('')
  const [submittingDecision, setSubmittingDecision] = useState(false)

  const showToast = useCallback((text, tone = 'dark') => {
    setToast({ text, tone })
  }, [])

  useEffect(() => {
    if (!toast) return
    const timer = setTimeout(() => setToast(null), 3200)
    return () => clearTimeout(timer)
  }, [toast])

  const loadOrdersAndNotifications = useCallback(async () => {
    setLoadingOrders(true)
    setErrorMessage('')

    try {
      const [ordersRes, notifRes] = await Promise.all([
        apiRequest('/workOrder/my-orders'),
        apiRequest('/notifications').catch(() => ({ notifications: [] }))
      ])

      const rows = Array.isArray(ordersRes?.data) ? ordersRes.data : []
      setOrders(rows)
      setSelectedId((prev) => {
        if (prev && rows.some((row) => row.id === prev)) return prev
        return rows[0]?.id ?? null
      })
      setNotifications(Array.isArray(notifRes?.notifications) ? notifRes.notifications : [])
    } catch (err) {
      setErrorMessage(err.message || 'No pudimos cargar tus vehículos en este momento.')
    } finally {
      setLoadingOrders(false)
    }
  }, [])

  useEffect(() => {
    loadOrdersAndNotifications()
  }, [loadOrdersAndNotifications])

  const loadOrderDetails = useCallback(async (orderId) => {
    if (!orderId) {
      setBudgets([])
      setPaymentsData({
        summary: { total_authorized: 0, total_paid: 0, balance: 0 },
        payments: []
      })
      return
    }

    setLoadingDetail(true)
    try {
      const [budgetsRes, paymentsRes] = await Promise.all([
        apiRequest(`/budgets/order/${orderId}`),
        apiRequest(`/payments/order/${orderId}`)
      ])

      setBudgets(Array.isArray(budgetsRes?.data) ? budgetsRes.data : [])
      setPaymentsData(
        paymentsRes?.data || {
          summary: { total_authorized: 0, total_paid: 0, balance: 0 },
          payments: []
        }
      )
    } catch (err) {
      showToast(err.message || 'No se pudieron cargar los presupuestos y pagos.', 'error')
    } finally {
      setLoadingDetail(false)
    }
  }, [showToast])

  useEffect(() => {
    if (selectedId) {
      loadOrderDetails(selectedId)
    }
  }, [selectedId, loadOrderDetails])

  const selectedOrder = useMemo(
    () => orders.find((order) => order.id === selectedId) || orders[0] || null,
    [orders, selectedId]
  )

  const activeOrders = useMemo(
    () => orders.filter((order) => !['completed', 'cancelled'].includes(order.status)),
    [orders]
  )

  const historyOrders = useMemo(
    () => orders.filter((order) => ['completed', 'cancelled'].includes(order.status)),
    [orders]
  )

  const pendingBudgets = useMemo(
    () => budgets.filter((rev) => rev.status === 'pending_client'),
    [budgets]
  )

  const unreadCount = useMemo(
    () => notifications.filter((item) => !item.is_read).length,
    [notifications]
  )

  const financials = useMemo(() => {
    if (paymentsData?.summary) {
      const authorized = Number(paymentsData.summary.total_authorized || 0)
      const paid = Number(paymentsData.summary.total_paid || 0)
      const balance = Number(paymentsData.summary.balance || Math.max(0, authorized - paid))
      const percentPaid = authorized > 0 ? Math.min(100, Math.round((paid / authorized) * 100)) : 0
      return { authorized, paid, balance, percentPaid }
    }

    const authorized = Number(selectedOrder?.total_authorized || 0)
    const paid = Number(selectedOrder?.total_paid || 0)
    const balance = Math.max(0, authorized - paid)
    const percentPaid = authorized > 0 ? Math.min(100, Math.round((paid / authorized) * 100)) : 0
    return { authorized, paid, balance, percentPaid }
  }, [paymentsData, selectedOrder])

  const handleCopyCode = async () => {
    if (!storedUser?.customer_code) return
    try {
      await navigator.clipboard.writeText(storedUser.customer_code)
      setCopied(true)
      showToast('Código copiado al portapapeles.')
      setTimeout(() => setCopied(false), 2200)
    } catch {
      showToast('No se pudo copiar automáticamente.', 'error')
    }
  }

  const handleLogout = () => {
    clearSession()
    navigate('/clientes/login', { replace: true })
  }

  const handleMarkNotificationRead = async (notificationId) => {
    try {
      await apiRequest(`/notifications/${notificationId}/read`, { method: 'PATCH' })
      setNotifications((prev) =>
        prev.map((item) => (item.id === notificationId ? { ...item, is_read: true } : item))
      )
    } catch {}
  }

  const handleMarkAllRead = async () => {
    try {
      await apiRequest('/notifications/read-all', { method: 'PATCH' })
      setNotifications((prev) => prev.map((item) => ({ ...item, is_read: true })))
    } catch {}
  }

  const handleConfirmDecision = async () => {
    if (!confirmModal) return
    setSubmittingDecision(true)

    try {
      await apiRequest(`/budgets/${confirmModal.budget.id}/customer-response`, {
        method: 'PATCH',
        body: {
          decision: confirmModal.decision,
          comments: decisionComment.trim() || undefined
        }
      })

      showToast(
        confirmModal.decision === 'approved'
          ? 'Presupuesto aprobado. El taller ya fue notificado.'
          : 'Presupuesto rechazado correctamente.'
      )

      setConfirmModal(null)
      setDecisionComment('')
      await Promise.all([loadOrdersAndNotifications(), loadOrderDetails(selectedOrder?.id)])
    } catch (err) {
      showToast(err.message || 'No se pudo enviar tu respuesta.', 'error')
    } finally {
      setSubmittingDecision(false)
    }
  }

  const navItems = [
    { label: 'Inicio', short: 'Inicio', icon: 'home' },
    { label: 'Mis vehículos', short: 'Vehículos', icon: 'car' },
    { label: 'Historial', short: 'Historial', icon: 'history' },
    { label: 'Mi código', short: 'Código', icon: 'qr' }
  ]

  const userName = storedUser?.name || 'Cliente'
  const firstName = userName.split(' ')[0]
  const customerCode = storedUser?.customer_code || 'SIN-CÓDIGO'

  const statusMeta = STATUS_META[selectedOrder?.status] || STATUS_META.pending
  const currentStep = statusMeta.step
  const timelineSteps = [
    { title: 'Recibido', sub: formatDate(selectedOrder?.created_at) },
    { title: 'En reparación', sub: selectedOrder?.mechanic_name || 'Taller asignado' },
    { title: 'Revisión final', sub: currentStep >= 2 ? 'Control de calidad' : 'Pendiente' },
    { title: 'Entregable', sub: selectedOrder?.status === 'completed' ? 'Listo para retiro' : 'Pendiente' }
  ]

  const whatsappNumber = cleanPhoneForWhatsApp(selectedOrder?.workshop_phone)

  return (
    <div className="flex min-h-screen bg-[#f6f7f9] pb-20 text-[#111] antialiased selection:bg-[#111] selection:text-white md:pb-0">
      {toast && (
        <div
          className={`fixed bottom-20 left-4 right-4 z-[130] flex items-center justify-center gap-2.5 rounded-2xl px-4 py-3 text-xs font-semibold shadow-2xl sm:bottom-6 sm:left-auto sm:right-6 ${
            toast.tone === 'error' ? 'bg-rose-600 text-white' : 'bg-[#131518] text-white'
          }`}
        >
          <span className={`h-2 w-2 rounded-full ${toast.tone === 'error' ? 'bg-white' : 'bg-emerald-400'}`} />
          <span>{toast.text}</span>
        </div>
      )}

      {showNotifications && (
        <div
          className="fixed inset-0 z-30"
          onClick={() => setShowNotifications(false)}
        />
      )}

      {mobileMenu && (
        <button
          type="button"
          onClick={() => setMobileMenu(false)}
          className="fixed inset-0 z-40 bg-black/45 backdrop-blur-[2px] md:hidden"
          aria-label="Cerrar menú"
        />
      )}

      <aside
        className={`fixed inset-y-0 left-0 z-50 flex w-72 shrink-0 flex-col justify-between border-r border-zinc-200/80 bg-white p-5 transition-transform duration-300 md:sticky md:top-0 md:h-screen md:translate-x-0 ${
          mobileMenu ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        <div className="space-y-6">
          <div className="flex items-center justify-between px-2 pt-1">
            <div className="flex items-center gap-2.5">
              <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#131518] text-white shadow-sm">
                <Icon name="car" size={17} />
              </div>
              <div>
                <span className="text-lg font-bold tracking-tight text-[#111]">
                  mechanic<span className="text-[#2c6ecb]">.</span>
                </span>
                <p className="text-[10px] font-medium uppercase tracking-[0.14em] text-zinc-400">
                  Portal cliente
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setMobileMenu(false)}
              className="rounded-lg p-1.5 text-zinc-400 hover:bg-zinc-100 md:hidden"
            >
              <Icon name="close" size={18} />
            </button>
          </div>

          <div className="rounded-2xl bg-[#131518] p-4 text-white shadow-lg shadow-black/10">
            <div className="flex items-center justify-between">
              <span className="text-[10px] font-semibold uppercase tracking-[0.16em] text-neutral-400">
                Tu código de cliente
              </span>
              <span className="h-2 w-2 rounded-full bg-emerald-400" />
            </div>
            <div className="mt-2.5 flex items-center justify-between gap-2">
              <span className="font-mono text-lg font-bold tracking-wider text-white">
                {customerCode}
              </span>
              <button
                type="button"
                onClick={handleCopyCode}
                className="inline-flex items-center gap-1 rounded-lg bg-white/10 px-2.5 py-1.5 text-[11px] font-semibold text-white transition hover:bg-white/20"
              >
                <Icon name={copied ? 'check' : 'copy'} size={13} />
                {copied ? 'Copiado' : 'Copiar'}
              </button>
            </div>
            <p className="mt-2.5 text-[11px] leading-relaxed text-neutral-400">
              Muéstralo en recepción para vincular cualquier vehículo a tu cuenta.
            </p>
          </div>

          <nav className="space-y-1">
            {navItems.map((item) => {
              const active = page === item.label
              return (
                <button
                  key={item.label}
                  type="button"
                  onClick={() => {
                    setPage(item.label)
                    setMobileMenu(false)
                  }}
                  className={`flex w-full items-center justify-between rounded-xl px-3.5 py-2.5 text-sm font-semibold transition ${
                    active
                      ? 'bg-[#131518] text-white shadow-sm'
                      : 'text-zinc-500 hover:bg-zinc-100/80 hover:text-zinc-900'
                  }`}
                >
                  <span className="flex items-center gap-3">
                    <Icon name={item.icon} size={17} />
                    {item.label}
                  </span>
                  {item.label === 'Mis vehículos' && orders.length > 0 && (
                    <span
                      className={`rounded-full px-2 py-0.5 text-[11px] font-bold ${
                        active ? 'bg-white/15 text-white' : 'bg-zinc-100 text-zinc-600'
                      }`}
                    >
                      {orders.length}
                    </span>
                  )}
                </button>
              )
            })}
          </nav>
        </div>

        <div className="space-y-2.5 border-t border-zinc-100 pt-4">
          <div className="flex items-center gap-3 rounded-2xl bg-zinc-50 p-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#eff4fe] text-xs font-bold text-[#2c6ecb]">
              {getInitials(userName)}
            </div>
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-semibold text-zinc-900">{userName}</p>
              <p className="truncate text-xs text-zinc-400">{storedUser?.email}</p>
            </div>
          </div>

          <button
            type="button"
            onClick={handleLogout}
            className="flex w-full items-center justify-center gap-2 rounded-xl border border-zinc-200 bg-white py-2.5 text-xs font-semibold text-zinc-600 transition hover:border-rose-200 hover:bg-rose-50 hover:text-rose-600"
          >
            <Icon name="logout" size={15} />
            Cerrar sesión
          </button>
        </div>
      </aside>

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-30 flex h-16 items-center justify-between border-b border-zinc-200/80 bg-white/90 px-4 backdrop-blur-xl sm:px-8">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setMobileMenu(true)}
              className="rounded-xl border border-zinc-200 p-2 text-zinc-600 hover:bg-zinc-100 md:hidden"
              aria-label="Abrir menú"
            >
              <Icon name="menu" size={18} />
            </button>

            <div>
              <p className="text-[11px] font-medium text-zinc-400">Hola, {firstName}</p>
              <h1 className="text-base font-bold tracking-tight text-zinc-900 sm:text-lg">{page}</h1>
            </div>
          </div>

          <div className="flex items-center gap-2.5">
            {pendingBudgets.length > 0 && (
              <button
                type="button"
                onClick={() => setPage('Inicio')}
                className="hidden items-center gap-1.5 rounded-full border border-amber-200 bg-amber-50 px-3 py-1.5 text-xs font-semibold text-amber-800 transition hover:bg-amber-100 sm:inline-flex"
              >
                <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-amber-500" />
                {pendingBudgets.length} presupuesto{pendingBudgets.length > 1 ? 's' : ''} por aprobar
              </button>
            )}

            <button
              type="button"
              onClick={() => {
                loadOrdersAndNotifications()
                if (selectedId) loadOrderDetails(selectedId)
              }}
              className="flex h-10 w-10 items-center justify-center rounded-xl border border-zinc-200 bg-white text-zinc-500 transition hover:bg-zinc-50 hover:text-zinc-900"
              title="Actualizar datos"
              aria-label="Actualizar datos"
            >
              <Icon name="refresh" size={16} className={loadingOrders || loadingDetail ? 'animate-spin' : ''} />
            </button>

            <div className="relative">
              <button
                type="button"
                onClick={() => setShowNotifications((prev) => !prev)}
                className={`relative flex h-10 w-10 items-center justify-center rounded-xl border transition ${
                  showNotifications
                    ? 'border-[#2c6ecb] bg-[#eff4fe] text-[#2c6ecb]'
                    : 'border-zinc-200 bg-white text-zinc-500 hover:bg-zinc-50 hover:text-zinc-900'
                }`}
                aria-label="Notificaciones"
              >
                <Icon name="bell" size={17} />
                {unreadCount > 0 && (
                  <span className="absolute right-2 top-2 flex h-2 w-2 rounded-full bg-rose-500 ring-2 ring-white" />
                )}
              </button>

              {showNotifications && (
                <div className="fixed inset-x-4 top-20 z-50 rounded-2xl border border-zinc-200 bg-white p-4 shadow-2xl sm:absolute sm:inset-x-auto sm:right-0 sm:top-12 sm:w-80">
                  <div className="flex items-center justify-between border-b border-zinc-100 pb-3">
                    <span className="text-sm font-bold text-zinc-900">Notificaciones</span>
                    {unreadCount > 0 && (
                      <button
                        type="button"
                        onClick={handleMarkAllRead}
                        className="text-xs font-semibold text-[#2c6ecb] hover:underline"
                      >
                        Marcar leídas
                      </button>
                    )}
                  </div>

                  <div className="mt-3 max-h-72 space-y-2 overflow-y-auto">
                    {notifications.length > 0 ? (
                      notifications.map((notif) => (
                        <button
                          key={notif.id}
                          type="button"
                          onClick={() => !notif.is_read && handleMarkNotificationRead(notif.id)}
                          className={`w-full rounded-xl p-3 text-left transition ${
                            notif.is_read ? 'bg-white hover:bg-zinc-50' : 'bg-[#eff4fe]/70 hover:bg-[#eff4fe]'
                          }`}
                        >
                          <div className="flex items-start justify-between gap-2">
                            <p className="text-xs font-bold text-zinc-900">{notif.title}</p>
                            {!notif.is_read && <span className="mt-1 h-2 w-2 shrink-0 rounded-full bg-[#2c6ecb]" />}
                          </div>
                          <p className="mt-1 text-xs leading-relaxed text-zinc-600">{notif.message}</p>
                          <p className="mt-1.5 text-[11px] text-zinc-400">{formatDate(notif.created_at)}</p>
                        </button>
                      ))
                    ) : (
                      <p className="py-6 text-center text-xs text-zinc-400">
                        No tienes notificaciones nuevas.
                      </p>
                    )}
                  </div>
                </div>
              )}
            </div>
          </div>
        </header>

        <main className="mx-auto w-full max-w-6xl space-y-7 p-4 sm:p-8">
      

          {loadingOrders && (
            <div className="space-y-6">
              <div className="h-64 animate-pulse rounded-3xl bg-zinc-200/80" />
              <div className="grid gap-6 lg:grid-cols-[1.65fr_1fr]">
                <div className="h-72 animate-pulse rounded-3xl bg-zinc-200/80" />
                <div className="h-72 animate-pulse rounded-3xl bg-zinc-200/80" />
              </div>
            </div>
          )}

          {!loadingOrders && page === 'Mi código' && (
            <section className="mx-auto max-w-2xl space-y-6">
              <div className="relative overflow-hidden rounded-[2rem] bg-gradient-to-br from-[#12141a] via-[#191d27] to-[#0f1116] p-8 text-white shadow-2xl shadow-black/15 sm:p-10">
                <div className="pointer-events-none absolute -right-20 -top-20 h-64 w-64 rounded-full bg-[#2c6ecb]/25 blur-3xl" />

                <div className="relative flex items-center justify-between">
                  <span className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/10 px-3 py-1 text-xs font-semibold text-blue-200">
                    <Icon name="shield" size={14} />
                    Solo identificación
                  </span>
                  <span className="text-xs font-medium text-neutral-400">{userName}</span>
                </div>

                <p className="relative mt-8 text-xs font-semibold uppercase tracking-[0.2em] text-neutral-400">
                  Tu código personal de cliente
                </p>

                <div className="relative mt-3 flex flex-wrap items-center justify-between gap-4">
                  <p className="font-mono text-4xl font-bold tracking-[0.14em] text-white sm:text-5xl">
                    {customerCode}
                  </p>
                  <button
                    type="button"
                    onClick={handleCopyCode}
                    className="inline-flex items-center gap-2 rounded-2xl bg-white px-5 py-3 text-sm font-semibold text-[#111] transition hover:bg-neutral-200"
                  >
                    <Icon name={copied ? 'check' : 'copy'} size={16} />
                    {copied ? '¡Copiado!' : 'Copiar código'}
                  </button>
                </div>

                <p className="relative mt-6 text-sm leading-relaxed text-neutral-300">
                  Entrega este código en recepción al dejar tu vehículo. El taller confirmará tu nombre en pantalla y conectará la orden con tu cuenta sin que debas compartir tu contraseña.
                </p>
              </div>

              <div className="grid gap-4 sm:grid-cols-3">
                {[
                  {
                    step: '01',
                    title: 'Muestra tu código',
                    text: 'Al ingresar tu carro al taller, dale tu código MEC al encargado de recepción.'
                  },
                  {
                    step: '02',
                    title: 'Confirmación segura',
                    text: 'El taller verifica tu nombre y enlaza el vehículo y la orden a este portal.'
                  },
                  {
                    step: '03',
                    title: 'Control en vivo',
                    text: 'Sigue cada cambio de estado, aprueba presupuestos y revisa tus pagos al instante.'
                  }
                ].map((item) => (
                  <div key={item.step} className="rounded-3xl border border-zinc-200/80 bg-white p-6">
                    <span className="inline-flex h-9 w-9 items-center justify-center rounded-xl bg-[#eff4fe] text-xs font-bold text-[#2c6ecb]">
                      {item.step}
                    </span>
                    <h3 className="mt-4 text-sm font-bold text-zinc-900">{item.title}</h3>
                    <p className="mt-1.5 text-xs leading-6 text-zinc-500">{item.text}</p>
                  </div>
                ))}
              </div>
            </section>
          )}

          {!loadingOrders && page !== 'Mi código' && !selectedOrder && (
            <section className="mx-auto max-w-3xl space-y-6 py-4">
              <div className="relative overflow-hidden rounded-[2rem] bg-gradient-to-br from-[#12141a] via-[#191d27] to-[#0f1116] p-8 text-white shadow-2xl shadow-black/15 sm:p-10">
                <div className="pointer-events-none absolute -right-24 -top-24 h-72 w-72 rounded-full bg-[#2c6ecb]/30 blur-3xl" />


                <h2 className="relative mt-5 text-2xl font-bold tracking-tight sm:text-4xl">
                  Bienvenido, {firstName}. Aún no tienes vehículos vinculados.
                </h2>
                <p className="relative mt-3 max-w-xl text-sm leading-7 text-neutral-300">
                  La próxima vez que lleves tu vehículo a un taller que use mechanic, muestra este código en recepción para empezar a seguir tus reparaciones en tiempo real.
                </p>

                <div className="relative mt-7 flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-white/15 bg-white/5 p-5 backdrop-blur-md">
                  <div>
                    <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-neutral-400">
                      Tu código único de cliente
                    </p>
                    <p className="mt-1 font-mono text-3xl font-bold tracking-[0.14em] text-white">
                      {customerCode}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={handleCopyCode}
                    className="inline-flex items-center gap-2 rounded-xl bg-white px-5 py-3 text-sm font-semibold text-[#111] transition hover:bg-neutral-200"
                  >
                    <Icon name={copied ? 'check' : 'copy'} size={16} />
                    {copied ? 'Copiado' : 'Copiar código'}
                  </button>
                </div>
              </div>

              <div className="grid gap-4 sm:grid-cols-3">
                {[
                  {
                    step: '01',
                    title: 'Lleva tu vehículo',
                    desc: 'Comparte tu código único en recepción al entregar las llaves.'
                  },
                  {
                    step: '02',
                    title: 'Sigue el diagnóstico',
                    desc: 'Verás aquí mismo el estado actual, el mecánico asignado y su reporte.'
                  },
                  {
                    step: '03',
                    title: 'Autoriza con claridad',
                    desc: 'Aprueba o rechaza piezas adicionales y consulta tu balance en RD$.'
                  }
                ].map((card) => (
                  <div key={card.step} className="rounded-3xl border border-zinc-200/80 bg-white p-6">
                    <span className="inline-flex h-9 w-9 items-center justify-center rounded-xl bg-zinc-900 text-xs font-bold text-white">
                      {card.step}
                    </span>
                    <h3 className="mt-4 text-sm font-bold text-zinc-900">{card.title}</h3>
                    <p className="mt-1.5 text-xs leading-6 text-zinc-500">{card.desc}</p>
                  </div>
                ))}
              </div>
            </section>
          )}

          {!loadingOrders && page === 'Inicio' && selectedOrder && (
            <>
              {orders.length > 1 && (
                <div className="flex items-center gap-2 overflow-x-auto pb-1">
                  {orders.map((order) => {
                    const active = order.id === selectedOrder.id
                    return (
                      <button
                        key={order.id}
                        type="button"
                        onClick={() => setSelectedId(order.id)}
                        className={`flex shrink-0 items-center gap-2.5 rounded-2xl border px-4 py-2.5 text-xs font-semibold transition ${
                          active
                            ? 'border-[#131518] bg-[#131518] text-white shadow-md shadow-black/10'
                            : 'border-zinc-200 bg-white text-zinc-600 hover:border-zinc-300 hover:text-zinc-900'
                        }`}
                      >
                        <span className={`h-2 w-2 rounded-full ${(STATUS_META[order.status] || STATUS_META.pending).dot}`} />
                        <span>
                          {order.brand} {order.model}
                        </span>
                        <span className={active ? 'text-neutral-400' : 'text-zinc-400'}>
                          {order.plate}
                        </span>
                      </button>
                    )
                  })}
                </div>
              )}

              <section className="relative overflow-hidden rounded-[2rem] bg-gradient-to-br from-[#12141a] via-[#171b24] to-[#0d0f14] p-6 text-white shadow-2xl shadow-black/15 sm:p-9">
                <div className="pointer-events-none absolute -right-24 -top-24 h-80 w-80 rounded-full bg-[#2c6ecb]/25 blur-3xl" />

                <div className="relative flex flex-wrap items-center justify-between gap-3">
                  <div className="flex flex-wrap items-center gap-2.5">
                    <span className={`inline-flex items-center gap-2 rounded-full border px-3 py-1 text-xs font-semibold ${statusMeta.pill}`}>
                      <span className={`h-2 w-2 rounded-full ${statusMeta.dot} ${statusMeta.pulse ? 'animate-pulse' : ''}`} />
                      {statusMeta.label}
                    </span>
                    <span className="rounded-full border border-white/10 bg-white/5 px-3 py-1 text-xs font-medium text-neutral-300">
                      Orden #{selectedOrder.id}
                    </span>
                  </div>

                  <span className="text-xs font-medium text-neutral-400">
                    {selectedOrder.workshop_name}
                  </span>
                </div>

                <div className="relative mt-6 grid items-center gap-8 lg:grid-cols-[1.15fr_0.85fr]">
                  <div>
                    <h2 className="text-3xl font-bold tracking-tight text-white sm:text-4xl">
                      {selectedOrder.brand} {selectedOrder.model}{' '}
                      {selectedOrder.year && (
                        <span className="font-normal text-neutral-400">{selectedOrder.year}</span>
                      )}
                    </h2>

                    <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-2 text-xs text-neutral-300">
                      <span className="rounded-lg bg-white/10 px-2.5 py-1 font-mono font-semibold text-white">
                        {selectedOrder.plate}
                      </span>
                      <span className="flex items-center gap-1.5">
                        <Icon name="wrench" size={14} className="text-blue-400" />
                        Mecánico: <strong className="text-white">{selectedOrder.mechanic_name || 'Por asignar'}</strong>
                      </span>
                      <span className="text-neutral-400">
                        Ingreso: {formatDate(selectedOrder.created_at)}
                      </span>
                    </div>

                    <p className="mt-5 max-w-xl text-sm leading-relaxed text-neutral-300">
                      {selectedOrder.description}
                    </p>
                  </div>

                  <div className="flex items-center justify-center">
                    <VehicleArtwork
                      brand={selectedOrder.brand}
                      model={selectedOrder.model}
                      alt={`${selectedOrder.brand} ${selectedOrder.model}`}
                      className="max-h-48"
                    />
                  </div>
                </div>
              </section>

              {pendingBudgets.length > 0 && (
                <section className="rounded-3xl border border-amber-200 bg-gradient-to-br from-amber-50 to-white p-6 shadow-sm">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-3">
                      <span className="flex h-10 w-10 items-center justify-center rounded-2xl bg-amber-100 text-amber-700">
                        <Icon name="receipt" size={19} />
                      </span>
                      <div>
                        <h3 className="text-base font-bold text-amber-950">
                          Presupuesto pendiente de tu aprobación
                        </h3>
                        <p className="text-xs text-amber-800/80">
                          Revisa los repuestos y servicios cotizados antes de confirmar.
                        </p>
                      </div>
                    </div>
                  </div>

                  <div className="mt-5 space-y-4">
                    {pendingBudgets.map((rev) => (
                      <div
                        key={rev.id}
                        className="rounded-2xl border border-amber-200/80 bg-white p-5 shadow-sm"
                      >
                        <div className="flex flex-wrap items-start justify-between gap-3 border-b border-zinc-100 pb-4">
                          <div>
                            <div className="flex items-center gap-2">
                              <span className="text-sm font-bold text-zinc-900">
                                Presupuesto v{rev.version}
                              </span>
                              <span className="rounded-full bg-amber-50 px-2.5 py-0.5 text-[11px] font-semibold text-amber-700">
                                Por responder
                              </span>
                            </div>
                            <p className="mt-1 text-xs text-zinc-500">
                              Cotizado por {rev.created_by_name} • {formatDate(rev.created_at)}
                            </p>
                          </div>
                          <p className="text-xl font-bold tracking-tight text-zinc-900">
                            {formatRD(rev.total_amount)}
                          </p>
                        </div>

                        {rev.items?.length > 0 && (
                          <div className="mt-4 divide-y divide-zinc-100">
                            {rev.items.map((item) => (
                              <div key={item.id} className="flex items-center justify-between gap-4 py-2.5 text-sm">
                                <div className="min-w-0">
                                  <p className="font-medium text-zinc-800">{item.description}</p>
                                  <p className="text-xs text-zinc-400">
                                    {ITEM_TYPE_LABELS[item.item_type] || item.item_type} · Cant. {item.quantity} × {formatRD(item.unit_price)}
                                  </p>
                                </div>
                                <span className="shrink-0 font-semibold text-zinc-900">
                                  {formatRD(item.total_price)}
                                </span>
                              </div>
                            ))}
                          </div>
                        )}

                        <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-zinc-100 pt-4">
                          <span className="text-xs text-zinc-500">
                            Nuevo total autorizado si apruebas:{' '}
                            <strong className="text-zinc-900">
                              {formatRD(financials.authorized + Number(rev.total_amount))}
                            </strong>
                          </span>

                          <div className="flex w-full gap-2.5 sm:w-auto">
                            <button
                              type="button"
                              onClick={() => {
                                setDecisionComment('')
                                setConfirmModal({ budget: rev, decision: 'rejected' })
                              }}
                              className="h-11 flex-1 rounded-xl border border-zinc-200 bg-white px-5 text-xs font-semibold text-zinc-600 transition hover:border-rose-200 hover:bg-rose-50 hover:text-rose-600 sm:flex-none"
                            >
                              Rechazar
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                setDecisionComment('')
                                setConfirmModal({ budget: rev, decision: 'approved' })
                              }}
                              className="h-11 flex-1 rounded-xl bg-[#131518] px-6 text-xs font-semibold text-white transition hover:bg-neutral-800 sm:flex-none"
                            >
                              Aprobar presupuesto
                            </button>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                </section>
              )}

              <div className="grid items-start gap-6 lg:grid-cols-[1.65fr_1fr]">
                <div className="space-y-6">
                  <section className="rounded-3xl border border-zinc-200/80 bg-white p-6 shadow-sm">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <h3 className="text-base font-bold text-zinc-900">Progreso de tu reparación</h3>
                      <StatusBadge status={selectedOrder.status} />
                    </div>

                    {statusMeta.note && (
                      <p className="mt-3 rounded-2xl bg-zinc-50 px-4 py-3 text-xs leading-relaxed text-zinc-600">
                        {statusMeta.note}
                      </p>
                    )}

                    <div className="mt-7 grid grid-cols-2 gap-4 sm:grid-cols-4">
                      {timelineSteps.map((step, idx) => {
                        const isDone = currentStep > idx || selectedOrder.status === 'completed'
                        const isCurrent = currentStep === idx && selectedOrder.status !== 'completed'

                        return (
                          <div
                            key={step.title}
                            className={`rounded-2xl border p-4 transition ${
                              isCurrent
                                ? 'border-[#2c6ecb]/40 bg-[#eff4fe]/60'
                                : isDone
                                ? 'border-zinc-200 bg-white'
                                : 'border-zinc-100 bg-zinc-50/70 opacity-70'
                            }`}
                          >
                            <div className="flex items-center justify-between">
                              <span
                                className={`flex h-7 w-7 items-center justify-center rounded-full text-xs font-bold ${
                                  isDone
                                    ? 'bg-[#131518] text-white'
                                    : isCurrent
                                    ? 'bg-[#2c6ecb] text-white ring-4 ring-[#d6e3fb]'
                                    : 'border border-zinc-300 bg-white text-zinc-400'
                                }`}
                              >
                                {isDone ? <Icon name="check" size={13} /> : idx + 1}
                              </span>
                            </div>
                            <p className="mt-3 text-xs font-bold text-zinc-900">{step.title}</p>
                            <p className="mt-0.5 truncate text-[11px] text-zinc-500">{step.sub}</p>
                          </div>
                        )
                      })}
                    </div>

                    <div className="mt-6 rounded-2xl border border-zinc-100 bg-zinc-50/80 p-4">
                      <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-zinc-500">
                        <Icon name="wrench" size={14} />
                        Último reporte técnico
                      </div>
                      <p className="mt-2 text-sm leading-relaxed text-zinc-800">
                        {selectedOrder.diagnosis || 'El mecánico todavía no ha publicado notas técnicas adicionales.'}
                      </p>
                    </div>
                  </section>

                  <section className="overflow-hidden rounded-3xl border border-zinc-200/80 bg-white shadow-sm">
                    <div className="flex items-center justify-between border-b border-zinc-100 px-6 pt-5">
                      <div className="flex gap-6">
                        {[
                          { id: 'presupuestos', label: `Presupuestos (${budgets.length})` },
                          { id: 'pagos', label: `Pagos (${paymentsData.payments?.length || 0})` }
                        ].map((tab) => (
                          <button
                            key={tab.id}
                            type="button"
                            onClick={() => setDetailTab(tab.id)}
                            className={`border-b-2 pb-4 text-sm font-semibold transition ${
                              detailTab === tab.id
                                ? 'border-[#131518] text-zinc-900'
                                : 'border-transparent text-zinc-400 hover:text-zinc-700'
                            }`}
                          >
                            {tab.label}
                          </button>
                        ))}
                      </div>
                    </div>

                    <div className="p-6">
                      {loadingDetail ? (
                        <div className="space-y-3">
                          <div className="h-16 animate-pulse rounded-2xl bg-zinc-100" />
                          <div className="h-16 animate-pulse rounded-2xl bg-zinc-100" />
                        </div>
                      ) : detailTab === 'presupuestos' ? (
                        budgets.length > 0 ? (
                          <div className="space-y-4">
                            {budgets.map((rev) => {
                              const bMeta = BUDGET_STATUS_META[rev.status] || BUDGET_STATUS_META.pending_client
                              return (
                                <div key={rev.id} className="rounded-2xl border border-zinc-200/80 p-4">
                                  <div className="flex flex-wrap items-center justify-between gap-2">
                                    <div className="flex items-center gap-2.5">
                                      <span className="text-sm font-bold text-zinc-900">
                                        Revisión v{rev.version}
                                      </span>
                                      <span className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold ring-1 ring-inset ${bMeta.badge}`}>
                                        {bMeta.label}
                                      </span>
                                    </div>
                                    <span className="text-base font-bold text-zinc-900">
                                      {formatRD(rev.total_amount)}
                                    </span>
                                  </div>

                                  {rev.items?.length > 0 && (
                                    <div className="mt-3 space-y-2 border-t border-zinc-100 pt-3">
                                      {rev.items.map((item) => (
                                        <div key={item.id} className="flex items-center justify-between gap-3 text-xs">
                                          <span className="text-zinc-600">
                                            {item.description}{' '}
                                            <span className="text-zinc-400">
                                              (×{item.quantity})
                                            </span>
                                          </span>
                                          <span className="shrink-0 font-semibold text-zinc-800">
                                            {formatRD(item.total_price)}
                                          </span>
                                        </div>
                                      ))}
                                    </div>
                                  )}
                                </div>
                              )
                            })}
                          </div>
                        ) : (
                          <p className="py-8 text-center text-sm text-zinc-400">
                            Todavía no hay presupuestos enviados para esta orden.
                          </p>
                        )
                      ) : paymentsData.payments?.length > 0 ? (
                        <div className="space-y-3">
                          {paymentsData.payments.map((pay) => (
                            <div
                              key={pay.id}
                              className="flex items-center justify-between rounded-2xl border border-zinc-100 bg-zinc-50/70 p-4"
                            >
                              <div>
                                <p className="text-sm font-bold text-zinc-900">
                                  {PAYMENT_METHOD_LABELS[pay.payment_method] || pay.payment_method}
                                </p>
                                <p className="mt-0.5 text-xs text-zinc-400">
                                  Registrado por {pay.recorded_by_name} · {formatDate(pay.created_at)}
                                </p>
                              </div>
                              <span className="text-sm font-bold text-emerald-700">
                                +{formatRD(pay.amount)}
                              </span>
                            </div>
                          ))}
                        </div>
                      ) : (
                        <p className="py-8 text-center text-sm text-zinc-400">
                          Aún no se han registrado pagos en esta orden.
                        </p>
                      )}
                    </div>
                  </section>
                </div>

                <div className="space-y-6 lg:sticky lg:top-24">
                  <section className="rounded-3xl border border-zinc-200/80 bg-white p-6 shadow-sm">
                    <div className="flex items-center justify-between">
                      <h3 className="text-sm font-bold text-zinc-900">Resumen financiero</h3>
                      <span className="text-xs font-semibold text-[#2c6ecb]">
                        {financials.percentPaid}% saldado
                      </span>
                    </div>

                    <div className="mt-4 h-2.5 w-full overflow-hidden rounded-full bg-zinc-100">
                      <div
                        className="h-full rounded-full bg-gradient-to-r from-[#2c6ecb] to-emerald-500 transition-all duration-500"
                        style={{ width: `${financials.percentPaid}%` }}
                      />
                    </div>

                    <div className="mt-5 space-y-3 text-sm">
                      <div className="flex items-center justify-between text-zinc-500">
                        <span>Total autorizado</span>
                        <span className="font-semibold text-zinc-900">{formatRD(financials.authorized)}</span>
                      </div>
                      <div className="flex items-center justify-between text-emerald-700">
                        <span>Total pagado</span>
                        <span className="font-semibold">{formatRD(financials.paid)}</span>
                      </div>
                      <div className="mt-2 rounded-2xl bg-[#f4f6fb] p-4">
                        <p className="text-xs font-medium text-zinc-500">Balance pendiente</p>
                        <p className="mt-1 text-2xl font-bold tracking-tight text-[#2c6ecb]">
                          {formatRD(financials.balance)}
                        </p>
                      </div>
                    </div>
                  </section>

                  <section className="rounded-3xl border border-zinc-200/80 bg-white p-6 shadow-sm">
                    <div className="flex items-center gap-3">
                      <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-zinc-100 text-zinc-800">
                        <Icon name="phone" size={18} />
                      </div>
                      <div>
                        <p className="text-sm font-bold text-zinc-900">{selectedOrder.workshop_name}</p>
                        <p className="text-xs text-zinc-500">
                          A cargo: {selectedOrder.mechanic_name || 'Recepción del taller'}
                        </p>
                      </div>
                    </div>

                    {whatsappNumber ? (
                      <a
                        href={`https://wa.me/${whatsappNumber}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="mt-5 flex h-11 w-full items-center justify-center gap-2 rounded-xl bg-[#131518] text-xs font-semibold text-white transition hover:bg-neutral-800"
                      >
                        Escribir al taller por WhatsApp
                        <Icon name="arrowRight" size={14} />
                      </a>
                    ) : (
                      <p className="mt-4 rounded-xl bg-zinc-50 px-3.5 py-2.5 text-xs text-zinc-500">
                        Este taller aún no tiene un número de WhatsApp configurado.
                      </p>
                    )}
                  </section>
                </div>
              </div>
            </>
          )}

          {!loadingOrders && page === 'Mis vehículos' && selectedOrder && (
            <section className="space-y-6">
              <div className="flex flex-wrap items-end justify-between gap-2">
                <div>
                  <h2 className="text-2xl font-bold tracking-tight text-zinc-900">Mis vehículos</h2>
                  <p className="mt-1 text-sm text-zinc-500">
                    {activeOrders.length} en servicio activo · {orders.length} en total
                  </p>
                </div>
              </div>

              <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
                {orders.map((order) => {
                  const isSelected = order.id === selectedOrder.id
                  const balance = Math.max(
                    0,
                    Number(order.total_authorized || 0) - Number(order.total_paid || 0)
                  )

                  return (
                    <article
                      key={order.id}
                      className={`flex flex-col justify-between overflow-hidden rounded-3xl border bg-white p-5 transition hover:-translate-y-0.5 hover:shadow-lg ${
                        isSelected ? 'border-[#131518] ring-1 ring-[#131518]' : 'border-zinc-200/80'
                      }`}
                    >
                      <div>
                        <div className="flex h-36 items-center justify-center rounded-2xl bg-[#131518] p-4">
                          <VehicleArtwork
                            brand={order.brand}
                            model={order.model}
                            alt={`${order.brand} ${order.model}`}
                            className="max-h-28"
                          />
                        </div>

                        <div className="mt-4 flex items-center justify-between gap-2">
                          <StatusBadge status={order.status} />
                          <span className="text-xs font-semibold text-zinc-400">#{order.id}</span>
                        </div>

                        <h3 className="mt-3 text-base font-bold text-zinc-900">
                          {order.brand} {order.model} {order.year || ''}
                        </h3>
                        <p className="mt-0.5 text-xs text-zinc-500">
                          {order.plate} · {order.workshop_name}
                        </p>
                        <p className="mt-3 line-clamp-2 text-xs leading-relaxed text-zinc-600">
                          {order.description}
                        </p>
                      </div>

                      <div className="mt-5 border-t border-zinc-100 pt-4">
                        <div className="flex items-center justify-between text-xs">
                          <span className="text-zinc-500">Balance pendiente</span>
                          <span className="font-bold text-zinc-900">{formatRD(balance)}</span>
                        </div>
                        <button
                          type="button"
                          onClick={() => {
                            setSelectedId(order.id)
                            setPage('Inicio')
                          }}
                          className="mt-3.5 flex h-10 w-full items-center justify-center gap-2 rounded-xl bg-[#131518] text-xs font-semibold text-white transition hover:bg-neutral-800"
                        >
                          Ver seguimiento
                          <Icon name="arrowRight" size={13} />
                        </button>
                      </div>
                    </article>
                  )
                })}
              </div>
            </section>
          )}

          {!loadingOrders && page === 'Historial' && selectedOrder && (
            <section className="space-y-6">
              <div>
                <h2 className="text-2xl font-bold tracking-tight text-zinc-900">
                  Historial de reparaciones
                </h2>
                <p className="mt-1 text-sm text-zinc-500">
                  Órdenes completadas o canceladas vinculadas a tu cuenta.
                </p>
              </div>

              {historyOrders.length > 0 ? (
                <div className="space-y-3">
                  {historyOrders.map((order) => (
                    <article
                      key={order.id}
                      onClick={() => {
                        setSelectedId(order.id)
                        setPage('Inicio')
                      }}
                      className="flex cursor-pointer flex-col gap-4 rounded-3xl border border-zinc-200/80 bg-white p-5 transition hover:border-zinc-300 hover:shadow-md sm:flex-row sm:items-center"
                    >
                      <div className="flex h-24 w-full shrink-0 items-center justify-center rounded-2xl bg-[#131518] p-3 sm:w-36">
                        <VehicleArtwork
                          brand={order.brand}
                          model={order.model}
                          alt={`${order.brand} ${order.model}`}
                          className="max-h-20"
                        />
                      </div>

                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <h3 className="text-sm font-bold text-zinc-900">
                            {order.brand} {order.model} {order.year || ''}
                          </h3>
                          <span className="text-xs text-zinc-400">
                            · {order.plate} · Orden #{order.id}
                          </span>
                        </div>
                        <p className="mt-1 text-xs leading-relaxed text-zinc-600">{order.description}</p>
                        <p className="mt-2 text-xs text-zinc-400">
                          {order.workshop_name} · Total autorizado:{' '}
                          <strong className="text-zinc-900">{formatRD(order.total_authorized)}</strong> ·{' '}
                          {formatDate(order.created_at)}
                        </p>
                      </div>

                      <StatusBadge status={order.status} />
                    </article>
                  ))}
                </div>
              ) : (
                <div className="rounded-3xl border border-zinc-200/80 bg-white p-12 text-center">
                  <p className="text-sm font-semibold text-zinc-700">
                    Aún no tienes órdenes finalizadas
                  </p>
                  <p className="mt-1 text-xs text-zinc-400">
                    Cuando el taller complete una reparación, quedará guardada aquí permanentemente.
                  </p>
                </div>
              )}
            </section>
          )}
        </main>
      </div>

      <nav className="fixed inset-x-0 bottom-0 z-30 flex h-16 items-center justify-around border-t border-zinc-200 bg-white/95 px-2 backdrop-blur-lg md:hidden">
        {navItems.map((item) => {
          const active = page === item.label
          return (
            <button
              key={item.label}
              type="button"
              onClick={() => setPage(item.label)}
              className={`flex flex-1 flex-col items-center justify-center gap-1 py-1 text-[11px] font-semibold transition ${
                active ? 'text-[#2c6ecb]' : 'text-zinc-400'
              }`}
            >
              <Icon name={item.icon} size={19} />
              <span>{item.short}</span>
            </button>
          )
        })}
      </nav>

      {confirmModal && (
        <div className="fixed inset-0 z-[110] flex items-end justify-center bg-black/55 p-0 backdrop-blur-sm sm:items-center sm:p-4">
          <div className="w-full max-w-md space-y-5 rounded-t-3xl border border-zinc-200 bg-white p-6 shadow-2xl sm:rounded-3xl">
            <div className="flex items-start justify-between gap-3">
              <div>
                <h3 className="text-base font-bold text-zinc-900">
                  {confirmModal.decision === 'approved'
                    ? 'Confirmar aprobación de presupuesto'
                    : 'Confirmar rechazo de presupuesto'}
                </h3>
                <p className="mt-1 text-xs leading-relaxed text-zinc-500">
                  {confirmModal.decision === 'approved'
                    ? 'Al confirmar, autorizas al taller a realizar este trabajo y el monto se sumará a tu total autorizado.'
                    : 'Si rechazas este presupuesto, el taller no realizará estos trabajos adicionales.'}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setConfirmModal(null)}
                className="rounded-xl bg-zinc-100 p-2 text-zinc-500 hover:bg-zinc-200"
              >
                <Icon name="close" size={16} />
              </button>
            </div>

            <div className="space-y-2 rounded-2xl bg-zinc-50 p-4 text-xs">
              <div className="flex justify-between text-zinc-500">
                <span>Autorizado actual</span>
                <span className="font-semibold text-zinc-900">{formatRD(financials.authorized)}</span>
              </div>
              <div className="flex justify-between text-zinc-500">
                <span>Presupuesto v{confirmModal.budget.version}</span>
                <span className="font-semibold text-zinc-900">
                  {confirmModal.decision === 'approved'
                    ? `+${formatRD(confirmModal.budget.total_amount)}`
                    : 'RD$ 0'}
                </span>
              </div>
              <div className="flex justify-between border-t border-zinc-200 pt-2.5 text-sm font-bold text-zinc-900">
                <span>Nuevo total autorizado</span>
                <span>
                  {formatRD(
                    confirmModal.decision === 'approved'
                      ? financials.authorized + Number(confirmModal.budget.total_amount)
                      : financials.authorized
                  )}
                </span>
              </div>
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-semibold text-zinc-700">
                Comentario para el taller (opcional)
              </label>
              <textarea
                rows={2}
                value={decisionComment}
                onChange={(e) => setDecisionComment(e.target.value)}
                placeholder="Ej. Adelante con el cambio de piezas."
                className="w-full rounded-xl border border-zinc-200 p-3 text-xs outline-none focus:border-[#2c6ecb] focus:ring-4 focus:ring-[#2c6ecb]/10"
              />
            </div>

            <div className="grid grid-cols-2 gap-2.5 pt-1">
              <button
                type="button"
                disabled={submittingDecision}
                onClick={() => setConfirmModal(null)}
                className="h-11 rounded-xl border border-zinc-200 text-xs font-semibold text-zinc-600 hover:bg-zinc-50"
              >
                Cancelar
              </button>
              <button
                type="button"
                disabled={submittingDecision}
                onClick={handleConfirmDecision}
                className={`h-11 rounded-xl text-xs font-semibold text-white transition disabled:opacity-60 ${
                  confirmModal.decision === 'approved'
                    ? 'bg-[#131518] hover:bg-neutral-800'
                    : 'bg-rose-600 hover:bg-rose-700'
                }`}
              >
                {submittingDecision
                  ? 'Enviando...'
                  : confirmModal.decision === 'approved'
                  ? 'Sí, aprobar'
                  : 'Sí, rechazar'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

export default CustomerUI