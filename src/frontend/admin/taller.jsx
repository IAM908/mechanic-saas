import { useCallback, useEffect, useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { apiRequest, clearSession, getStoredUser } from '../services/api.js'

export const SESSION_STATUS_META = {
  pending: {
    label: 'Pendiente',
    badge: 'bg-zinc-100 text-zinc-700 ring-zinc-500/15',
    dot: 'bg-zinc-400',
    stepIndex: 0,
    description: 'Orden recibida en recepción, pendiente de inicio por el mecánico.'
  },
  assigned: {
    label: 'Asignado',
    badge: 'bg-blue-50 text-blue-700 ring-blue-600/15',
    dot: 'bg-blue-500',
    stepIndex: 1,
    description: 'Mecánico asignado y listo para iniciar diagnóstico.'
  },
  in_progress: {
    label: 'En reparación',
    badge: 'bg-indigo-50 text-indigo-700 ring-indigo-600/15',
    dot: 'bg-indigo-600',
    stepIndex: 2,
    description: 'El mecánico está ejecutando el diagnóstico y reparación.'
  },
  paused: {
    label: 'En pausa',
    badge: 'bg-amber-50 text-amber-700 ring-amber-600/15',
    dot: 'bg-amber-500',
    stepIndex: 2,
    isInterruption: true,
    description: 'Trabajo temporalmente pausado por el mecánico.'
  },
  waiting_parts: {
    label: 'Esperando piezas',
    badge: 'bg-amber-50 text-amber-700 ring-amber-600/15',
    dot: 'bg-amber-500',
    stepIndex: 2,
    isInterruption: true,
    description: 'Estamos esperando las piezas necesarias para continuar.'
  },
  waiting_approval: {
    label: 'Esperando autorización',
    badge: 'bg-amber-50 text-amber-700 ring-amber-600/15',
    dot: 'bg-amber-500',
    stepIndex: 2,
    isInterruption: true,
    description: 'Se requiere aprobación de presupuesto para continuar.'
  },
  review: {
    label: 'En revisión',
    badge: 'bg-violet-50 text-violet-700 ring-violet-600/15',
    dot: 'bg-violet-500',
    stepIndex: 3,
    description: 'Pruebas finales del mecánico antes de marcar como completado.'
  },
  completed: {
    label: 'Completado',
    badge: 'bg-emerald-50 text-emerald-700 ring-emerald-600/15',
    dot: 'bg-emerald-500',
    stepIndex: 4,
    description: 'Reparación finalizada por el mecánico y vehículo listo para entrega.'
  },
  cancelled: {
    label: 'Cancelada',
    badge: 'bg-red-50 text-red-700 ring-red-600/15',
    dot: 'bg-red-500',
    stepIndex: -1,
    description: 'La orden fue cancelada.'
  }
}

export const ALLOWED_TRANSITIONS = {
  pending: ['assigned', 'cancelled'],
  assigned: ['in_progress', 'cancelled'],
  in_progress: ['paused', 'waiting_parts', 'waiting_approval', 'review', 'cancelled'],
  paused: ['in_progress', 'cancelled'],
  waiting_parts: ['in_progress', 'cancelled'],
  waiting_approval: ['in_progress', 'cancelled'],
  review: ['in_progress', 'completed'],
  completed: [],
  cancelled: []
}

const BUDGET_STATUS_META = {
  pending_admin: {
    label: 'Por confirmar (Admin)',
    style: 'bg-amber-50 text-amber-700 ring-amber-600/15'
  },
  pending_client: {
    label: 'Enviado al cliente',
    style: 'bg-blue-50 text-blue-700 ring-blue-600/15'
  },
  approved_client: {
    label: 'Aprobado por cliente',
    style: 'bg-emerald-50 text-emerald-700 ring-emerald-600/15'
  },
  rejected: {
    label: 'Descartado',
    style: 'bg-red-50 text-red-700 ring-red-600/15'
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

const ROLE_LABELS = {
  owner: 'Propietario',
  admin: 'Administración / Recepción',
  mechanic: 'Mecánico'
}

const STEPPER_LABELS = ['Recibida', 'Asignada', 'En proceso', 'Revisión', 'Completada']

export function formatRD(amount) {
  return `RD$ ${Number(amount || 0).toLocaleString('es-DO', {
    minimumFractionDigits: 0,
    maximumFractionDigits: 2
  })}`
}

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
  (name || 'US')
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() || '')
    .join('')

const getVehicleImage = (brand, model) => {
  if (!brand || !model) return ''
  return `https://carapi.trustcar.info/getImage?make=${encodeURIComponent(brand)}&model=${encodeURIComponent(model)}`
}

const cleanWhatsAppPhone = (phone) => {
  const digits = String(phone || '').replace(/\D/g, '').replace(/^0+/, '')
  if (digits.length < 10) return ''
  return digits.length === 10 ? `1${digits}` : digits
}

const buildWhatsAppUrl = (phone, message = '') => {
  const waPhone = cleanWhatsAppPhone(phone)
  if (!waPhone) return ''
  const params = new URLSearchParams({ phone: waPhone })
  if (message) {
    params.set('text', message)
  }
  return `https://api.whatsapp.com/send?${params.toString()}`
}

const buildBudgetWhatsAppMessage = (workshopName, order, revision) => {
  const itemsLines = (revision.items || []).map(
    (item) =>
      `- ${item.description} (${ITEM_TYPE_LABELS[item.item_type] || item.item_type} x${item.quantity}): ${formatRD(item.total_price)}`
  )

  return [
    `Hola ${order.customer_name || ''}, te escribimos de ${workshopName}.`,
    `Te compartimos el presupuesto v${revision.version} de tu ${order.brand || ''} ${order.model || ''} (${order.plate || ''}) - Orden OT-${order.orderId || order.id}:`,
    itemsLines.length > 0 ? itemsLines.join('\n') : '- Diagnóstico y reparación general',
    `Total a autorizar: ${formatRD(revision.total_amount)}`,
    'Por favor respóndenos por este chat si apruebas o rechazas el presupuesto para continuar.'
  ].join('\n\n')
}

const navigation = [
  { name: 'Resumen', shortName: 'Inicio', icon: 'grid' },
  { name: 'Órdenes de trabajo', shortName: 'Órdenes', icon: 'clipboard' },
  { name: 'Presupuestos', shortName: 'Cotizaciones', icon: 'dollar' },
  { name: 'Reparaciones', shortName: 'Taller', icon: 'activity' },
  { name: 'Vehículos', shortName: 'Vehículos', icon: 'car' },
  { name: 'Clientes', shortName: 'Clientes', icon: 'users' },
  { name: 'Mecánicos', shortName: 'Equipo', icon: 'wrench', adminOnly: true }
]

const icons = {
  grid: (
    <>
      <rect x="3" y="3" width="7" height="7" rx="1.5" />
      <rect x="14" y="3" width="7" height="7" rx="1.5" />
      <rect x="3" y="14" width="7" height="7" rx="1.5" />
      <rect x="14" y="14" width="7" height="7" rx="1.5" />
    </>
  ),
  activity: <path d="M3 12h4l3-8 4 16 3-8h4" />,
  clipboard: (
    <>
      <rect x="5" y="4" width="14" height="17" rx="2" />
      <path d="M9 4V3h6v1M9 10h6M9 14h6M9 18h3" />
    </>
  ),
  car: (
    <>
      <path d="m5 11 2-5h10l2 5M3 13l2-2h14l2 2v5H3z" />
      <path d="M6 18v2m12-2v2M6 14h2m8 0h2" />
    </>
  ),
  users: (
    <>
      <path d="M16 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2" />
      <circle cx="10" cy="7" r="4" />
      <path d="M20 21v-2a4 4 0 0 0-3-3.87M16 3.13a4 4 0 0 1 0 7.75" />
    </>
  ),
  wrench: <path d="M14.7 6.3a5 5 0 0 0-6.4 6.4L3 18l3 3 5.3-5.3a5 5 0 0 0 6.4-6.4L14 13l-3-3z" />,
  search: (
    <>
      <circle cx="11" cy="11" r="7" />
      <path d="m20 20-4-4" />
    </>
  ),
  bell: <path d="M18 8a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9M10 21h4" />,
  plus: <path d="M12 5v14m-7-7h14" />,
  clock: (
    <>
      <circle cx="12" cy="12" r="9" />
      <path d="M12 7v5l3 2" />
    </>
  ),
  check: <path d="m5 12 4 4L19 6" />,
  dollar: <path d="M12 2v20m5-15H9a3 3 0 0 0 0 6h6a3 3 0 0 1 0 6H6" />,
  menu: <path d="M4 6h16M4 12h16M4 18h16" />,
  chevron: <path d="m9 18 6-6-6-6" />,
  close: <path d="m18 6-12 12M6 6l12 12" />,
  more: (
    <>
      <circle cx="5" cy="12" r="1" />
      <circle cx="12" cy="12" r="1" />
      <circle cx="19" cy="12" r="1" />
    </>
  ),
  alert: (
    <>
      <circle cx="12" cy="12" r="9" />
      <path d="M12 8v4m0 4h.01" />
    </>
  ),
  lock: (
    <>
      <rect x="3" y="11" width="18" height="11" rx="2" />
      <path d="M7 11V7a5 5 0 0 1 10 0v4" />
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
  logout: (
    <>
      <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" />
      <polyline points="16 17 21 12 16 7" />
      <line x1="21" y1="12" x2="9" y2="12" />
    </>
  ),
  trash: (
    <>
      <polyline points="3 6 5 6 21 6" />
      <path d="M19 6l-1 14H6L5 6m5 0V4h4v2" />
    </>
  ),
  message: (
    <path d="M21 11.5a8.38 8.38 0 0 1-.9 3.8 8.5 8.5 0 0 1-7.6 4.7 8.38 8.38 0 0 1-3.8-.9L3 21l1.9-5.7a8.38 8.38 0 0 1-.9-3.8 8.5 8.5 0 0 1 4.7-7.6 8.38 8.38 0 0 1 3.8-.9h.5a8.48 8.48 0 0 1 8 8v.5z" />
  )
}

function Icon({ name, size = 20, className = '' }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.7"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden="true"
    >
      {icons[name]}
    </svg>
  )
}

function StatusBadge({ status }) {
  const meta = SESSION_STATUS_META[status] || SESSION_STATUS_META.pending
  return (
    <span className={`inline-flex shrink-0 items-center gap-1.5 rounded-full px-2.5 py-1 text-[11px] font-semibold ring-1 ring-inset ${meta.badge}`}>
      <span className={`h-1.5 w-1.5 rounded-full ${meta.dot}`} />
      {meta.label}
    </span>
  )
}

function BudgetBadge({ status }) {
  const meta = BUDGET_STATUS_META[status] || BUDGET_STATUS_META.pending_admin
  return (
    <span className={`inline-flex shrink-0 items-center rounded-full px-2.5 py-0.5 text-[10px] font-semibold ring-1 ring-inset ${meta.style}`}>
      {meta.label}
    </span>
  )
}

function RepairStageStepper({ status }) {
  const meta = SESSION_STATUS_META[status] || SESSION_STATUS_META.pending
  if (status === 'cancelled') {
    return <span className="text-[11px] font-medium text-red-600">Sesión cancelada</span>
  }

  return (
    <div className="flex flex-col gap-1">
      <div className="flex items-center gap-1">
        {STEPPER_LABELS.map((label, idx) => {
          const done = meta.stepIndex > idx || status === 'completed'
          const current = meta.stepIndex === idx && status !== 'completed'
          return (
            <span
              key={label}
              title={label}
              className={`h-1.5 w-5 rounded-full transition-all ${
                done
                  ? 'bg-emerald-500'
                  : current
                  ? meta.isInterruption
                    ? 'bg-amber-500'
                    : 'bg-indigo-600'
                  : 'bg-zinc-200'
              }`}
            />
          )
        })}
      </div>
      <span className="text-[10px] text-zinc-400">
        Etapa {Math.max(1, meta.stepIndex + 1)} de 5 · {STEPPER_LABELS[Math.max(0, meta.stepIndex)]}
      </span>
    </div>
  )
}

function VehicleThumb({ brand, model }) {
  const [failed, setFailed] = useState(false)
  const src = getVehicleImage(brand, model)

  if (!src || failed) {
    return (
      <div className="flex h-full w-full flex-col items-center justify-center text-zinc-400">
        <Icon name="car" size={32} />
        <span className="mt-1 text-[11px] font-medium">
          {brand} {model}
        </span>
      </div>
    )
  }

  return (
    <img
      src={src}
      alt={`${brand} ${model}`}
      onError={() => setFailed(true)}
      className="max-h-24 w-full object-contain"
    />
  )
}

function Main() {
  const navigate = useNavigate()
  const currentUser = useMemo(() => getStoredUser(), [])
  const isAdmin = ['owner', 'admin'].includes(currentUser?.role)
  const isOwner = currentUser?.role === 'owner'
  const isMechanic = currentUser?.role === 'mechanic'

  const [workshop, setWorkshop] = useState(null)
  const [dashboardData, setDashboardData] = useState(null)
  const [rawOrders, setRawOrders] = useState([])
  const [sessions, setSessions] = useState([])
  const [clients, setClients] = useState([])
  const [vehicles, setVehicles] = useState([])
  const [members, setMembers] = useState([])
  const [notifications, setNotifications] = useState([])
  const [budgetsByOrder, setBudgetsByOrder] = useState({})

  const [loading, setLoading] = useState(true)
  const [refreshing, setRefreshing] = useState(false)
  const [loadError, setLoadError] = useState('')

  const [activePage, setActivePage] = useState('Resumen')
  const [search, setSearch] = useState('')
  const [statusFilter, setStatusFilter] = useState('Todos')
  const [mechanicFilter, setMechanicFilter] = useState('Todos')
  const [budgetFilter, setBudgetFilter] = useState('Todos')
  const [mechanicScope, setMechanicScope] = useState('assigned')

  const [mobileMenu, setMobileMenu] = useState(false)
  const [sidebarExpanded, setSidebarExpanded] = useState(false)
  const [showNotifications, setShowNotifications] = useState(false)
  const [showProfile, setShowProfile] = useState(false)
  const [toast, setToast] = useState(null)

  const [selectedOrderId, setSelectedOrderId] = useState(null)
  const [detailTab, setDetailTab] = useState('operativo')
  const [detailLoading, setDetailLoading] = useState(false)
  const [orderBudgets, setOrderBudgets] = useState([])
  const [orderPaymentsData, setOrderPaymentsData] = useState({
    summary: { total_authorized: 0, total_paid: 0, balance: 0 },
    payments: []
  })

  const [noteDraft, setNoteDraft] = useState('')
  const [savingStatus, setSavingStatus] = useState(false)
  const [savingNote, setSavingNote] = useState(false)

  const [quoteItemDraft, setQuoteItemDraft] = useState({
    item_type: 'part',
    description: '',
    quantity: '1',
    unit_price: ''
  })
  const [quoteItemsList, setQuoteItemsList] = useState([])
  const [submittingBudget, setSubmittingBudget] = useState(false)
  const [processingBudgetId, setProcessingBudgetId] = useState(null)

  const [paymentDraft, setPaymentDraft] = useState({
    amount: '',
    payment_method: 'transfer'
  })
  const [submittingPayment, setSubmittingPayment] = useState(false)

  const [showCreateModal, setShowCreateModal] = useState(false)
  const [submittingOrder, setSubmittingOrder] = useState(false)
  const [clientMode, setClientMode] = useState('new')
  const [newClientChannel, setNewClientChannel] = useState('code')
  const [vehicleMode, setVehicleMode] = useState('new')
  const [customerCode, setCustomerCode] = useState('')
  const [newOrderForm, setNewOrderForm] = useState({
    existing_client_id: '',
    existing_vehicle_id: '',
    client_name: '',
    client_phone: '',
    brand: '',
    model: '',
    year: String(new Date().getFullYear()),
    plate: '',
    mechanic_id: '',
    description: ''
  })

  const [showMemberModal, setShowMemberModal] = useState(false)
  const [submittingMember, setSubmittingMember] = useState(false)
  const [newMemberForm, setNewMemberForm] = useState({
    name: '',
    email: '',
    password: '',
    role: 'mechanic'
  })

  const notify = useCallback((text, tone = 'dark') => {
    setToast({ text, tone })
  }, [])

  useEffect(() => {
    if (!toast) return
    const timer = setTimeout(() => setToast(null), 3400)
    return () => clearTimeout(timer)
  }, [toast])

  const loadWorkspaceData = useCallback(
    async (silent = false) => {
      if (silent) {
        setRefreshing(true)
      } else {
        setLoading(true)
      }
      setLoadError('')

      try {
        const requests = [
          apiRequest('/dashboard'),
          apiRequest('/workOrder'),
          apiRequest('/workSessionOrder'),
          apiRequest('/clients'),
          apiRequest('/vehicles'),
          apiRequest('/notifications').catch(() => ({ notifications: [] }))
        ]

        if (isAdmin) {
          requests.push(apiRequest('/member').catch(() => ({ members: [] })))
          requests.push(apiRequest('/workShop').catch(() => ({ data: null })))
        }

        const results = await Promise.all(requests)

        const dashRes = results[0]
        const ordersRes = results[1]
        const sessionsRes = results[2]
        const clientsRes = results[3]
        const vehiclesRes = results[4]
        const notifRes = results[5]
        const membersRes = isAdmin ? results[6] : { members: [] }
        const workshopRes = isAdmin ? results[7] : { data: null }

        const loadedOrders = Array.isArray(ordersRes?.data) ? ordersRes.data : []

        setDashboardData(dashRes?.data || null)
        setRawOrders(loadedOrders)
        setSessions(Array.isArray(sessionsRes?.sessions) ? sessionsRes.sessions : [])
        setClients(Array.isArray(clientsRes?.data) ? clientsRes.data : [])
        setVehicles(Array.isArray(vehiclesRes?.data) ? vehiclesRes.data : [])
        setNotifications(Array.isArray(notifRes?.notifications) ? notifRes.notifications : [])

        if (isAdmin) {
          setMembers(Array.isArray(membersRes?.members) ? membersRes.members : [])
          setWorkshop(workshopRes?.data || null)
        }

        if (loadedOrders.length > 0) {
          const budgetEntries = await Promise.all(
            loadedOrders.map(async (order) => {
              try {
                const res = await apiRequest(`/budgets/order/${order.id}`)
                return [String(order.id), Array.isArray(res?.data) ? res.data : []]
              } catch {
                return [String(order.id), []]
              }
            })
          )
          setBudgetsByOrder(Object.fromEntries(budgetEntries))
        } else {
          setBudgetsByOrder({})
        }
      } catch (err) {
        setLoadError(err.message || 'No se pudieron cargar los datos del taller.')
      } finally {
        setLoading(false)
        setRefreshing(false)
      }
    },
    [isAdmin]
  )

  useEffect(() => {
    loadWorkspaceData(false)
  }, [loadWorkspaceData])

  const loadOrderDetail = useCallback(
    async (orderId) => {
      if (!orderId) return
      setDetailLoading(true)
      try {
        const [budgetsRes, paymentsRes] = await Promise.all([
          apiRequest(`/budgets/order/${orderId}`),
          apiRequest(`/payments/order/${orderId}`)
        ])

        const revs = Array.isArray(budgetsRes?.data) ? budgetsRes.data : []
        setOrderBudgets(revs)
        setBudgetsByOrder((prev) => ({ ...prev, [String(orderId)]: revs }))
        setOrderPaymentsData(
          paymentsRes?.data || {
            summary: { total_authorized: 0, total_paid: 0, balance: 0 },
            payments: []
          }
        )
      } catch (err) {
        notify(err.message || 'No se pudo cargar el detalle financiero de la orden.', 'error')
      } finally {
        setDetailLoading(false)
      }
    },
    [notify]
  )

  useEffect(() => {
    if (selectedOrderId) {
      loadOrderDetail(selectedOrderId)
    }
  }, [selectedOrderId, loadOrderDetail])

  const latestSessionByOrder = useMemo(() => {
    const map = new Map()
    for (const session of sessions) {
      const key = String(session.work_order_id)
      if (!map.has(key)) {
        map.set(key, session)
      }
    }
    return map
  }, [sessions])

  const clientsById = useMemo(() => {
    const map = new Map()
    for (const client of clients) {
      map.set(String(client.id), client)
    }
    return map
  }, [clients])

  const orders = useMemo(() => {
    return rawOrders.map((order) => {
      const latestSession = latestSessionByOrder.get(String(order.id)) || null
      const linkedClient = clientsById.get(String(order.customer_id)) || null
      const customerPhone = order.customer_phone || linkedClient?.phone || ''
      const customerUserId = order.customer_user_id ?? linkedClient?.user_id ?? null
      const revs = budgetsByOrder[String(order.id)] || []
      const approvedTotal = revs
        .filter((r) => r.status === 'approved_client')
        .reduce((sum, r) => sum + Number(r.total_amount || 0), 0)
      const pendingAdminCount = revs.filter((r) => r.status === 'pending_admin').length
      const pendingClientCount = revs.filter((r) => r.status === 'pending_client').length

      return {
        ...order,
        customer_phone: customerPhone,
        customer_user_id: customerUserId,
        hasPortalAccount: Boolean(customerUserId),
        latestSession,
        effectiveStatus: latestSession?.status || order.status,
        diagnosis: latestSession?.description || 'Sin diagnóstico técnico registrado aún.',
        revisions: revs,
        approvedTotal,
        pendingAdminCount,
        pendingClientCount
      }
    })
  }, [rawOrders, latestSessionByOrder, clientsById, budgetsByOrder])

  const selectedOrder = useMemo(
    () => orders.find((o) => o.id === selectedOrderId) || null,
    [orders, selectedOrderId]
  )

  const activeMechanics = useMemo(
    () => members.filter((m) => m.role === 'mechanic' && m.is_active),
    [members]
  )

  const mechanicsForFilter = useMemo(() => {
    const set = new Set()
    activeMechanics.forEach((m) => set.add(m.name))
    orders.forEach((o) => {
      if (o.mechanic_name) set.add(o.mechanic_name)
    })
    return Array.from(set)
  }, [activeMechanics, orders])

  const allRevisions = useMemo(() => {
    const list = []
    orders.forEach((order) => {
      order.revisions.forEach((rev) => {
        list.push({
          ...rev,
          orderId: order.id,
          brand: order.brand,
          model: order.model,
          plate: order.plate,
          customer_name: order.customer_name,
          customer_phone: order.customer_phone,
          hasPortalAccount: order.hasPortalAccount,
          mechanic_name: order.mechanic_name
        })
      })
    })
    return list.sort((a, b) => new Date(b.created_at) - new Date(a.created_at))
  }, [orders])

  const pendingAdminRevisions = useMemo(
    () => allRevisions.filter((r) => r.status === 'pending_admin'),
    [allRevisions]
  )

  const pendingClientRevisions = useMemo(
    () => allRevisions.filter((r) => r.status === 'pending_client'),
    [allRevisions]
  )

  const unreadNotificationsCount = useMemo(
    () => notifications.filter((n) => !n.is_read).length,
    [notifications]
  )

  const canExecuteTechnicalWork = (order) => {
    if (!order || !isMechanic) return false
    const assignedMechanicId = order.latestSession?.mechanic_id ?? order.mechanic_id
    return String(assignedMechanicId) === String(currentUser?.id)
  }

  const canCreateBudget = (order) => {
    if (!order) return false
    if (['completed', 'cancelled'].includes(order.effectiveStatus)) return false
    return isOwner || canExecuteTechnicalWork(order)
  }

  const filteredOrders = useMemo(() => {
    return orders.filter((order) => {
      if (isMechanic && mechanicScope === 'assigned') {
        const assignedId = order.latestSession?.mechanic_id ?? order.mechanic_id
        if (String(assignedId) !== String(currentUser?.id)) return false
      }
      if (mechanicFilter !== 'Todos' && order.mechanic_name !== mechanicFilter) {
        return false
      }
      if (statusFilter !== 'Todos' && order.effectiveStatus !== statusFilter) {
        return false
      }
      const q = search.trim().toLowerCase()
      if (!q) return true
      return [
        `OT-${order.id}`,
        String(order.id),
        order.brand,
        order.model,
        order.plate,
        order.customer_name,
        order.mechanic_name,
        order.description
      ]
        .filter(Boolean)
        .join(' ')
        .toLowerCase()
        .includes(q)
    })
  }, [orders, isMechanic, mechanicScope, currentUser, mechanicFilter, statusFilter, search])

  const dashboardStats = useMemo(() => {
    const stats = dashboardData?.stats || {}

    if (isMechanic) {
      return [
        {
          label: 'Mis asignadas',
          value: stats.assigned_active ?? 0,
          detail: 'Responsabilidad técnica',
          icon: 'wrench',
          color: 'bg-blue-50 text-blue-700'
        },
        {
          label: 'En reparación',
          value: stats.in_progress ?? 0,
          detail: 'En ejecución activa',
          icon: 'activity',
          color: 'bg-indigo-50 text-indigo-700'
        },
        {
          label: 'En espera',
          value: stats.waiting ?? 0,
          detail: 'Piezas o autorización',
          icon: 'alert',
          color: 'bg-amber-50 text-amber-700'
        },
        {
          label: 'En revisión',
          value: stats.in_review ?? 0,
          detail: 'Listas para cierre',
          icon: 'check',
          color: 'bg-emerald-50 text-emerald-700'
        }
      ]
    }

    return [
      {
        label: 'En taller',
        value: stats.active_orders ?? 0,
        detail: `${stats.in_progress ?? 0} en reparación`,
        icon: 'car',
        color: 'bg-blue-50 text-blue-700'
      },
      {
        label: 'Por confirmar',
        value: stats.pending_admin_budgets ?? pendingAdminRevisions.length,
        detail: 'Cotizaciones de mecánicos',
        icon: 'clipboard',
        color: 'bg-amber-50 text-amber-700'
      },
      {
        label: 'En cliente',
        value: stats.pending_client_budgets ?? pendingClientRevisions.length,
        detail: 'Esperando respuesta',
        icon: 'clock',
        color: 'bg-indigo-50 text-indigo-700'
      },
      {
        label: 'Autorizado',
        value: formatRD(stats.total_authorized ?? 0),
        detail: `Pendiente: ${formatRD(stats.pending_balance ?? 0)}`,
        icon: 'dollar',
        color: 'bg-emerald-50 text-emerald-700'
      }
    ]
  }, [dashboardData, isMechanic, pendingAdminRevisions.length, pendingClientRevisions.length])

  const vehiclesForSelectedClient = useMemo(() => {
    if (!newOrderForm.existing_client_id) return []
    return vehicles.filter((v) => String(v.customer_id) === String(newOrderForm.existing_client_id))
  }, [vehicles, newOrderForm.existing_client_id])

  const visibleNavigation = useMemo(
    () => navigation.filter((item) => !item.adminOnly || isAdmin),
    [isAdmin]
  )

  const handleLogout = () => {
    clearSession()
    navigate('/login', { replace: true })
  }

  const openPage = (pageName) => {
    setActivePage(pageName)
    setMobileMenu(false)
    setSearch('')
    setStatusFilter('Todos')
  }

  const ensureOrderSession = async (order) => {
    if (order.latestSession) return order.latestSession
    const created = await apiRequest('/workSessionOrder', {
      method: 'POST',
      body: {
        work_order_id: order.id,
        description: order.description || 'Sesión iniciada.'
      }
    })
    return created.session
  }

  const handleStatusTransition = async (order, nextStatus) => {
    if (!order) return
    setSavingStatus(true)
    try {
      const session = await ensureOrderSession(order)

      if (nextStatus === 'completed') {
        await apiRequest(`/workSessionOrder/${session.id}/finish`, {
          method: 'PATCH'
        })
      } else {
        await apiRequest(`/workSessionOrder/${session.id}`, {
          method: 'PATCH',
          body: { status: nextStatus }
        })
      }

      notify(`Estado actualizado a "${SESSION_STATUS_META[nextStatus]?.label || nextStatus}".`)
      await loadWorkspaceData(true)
    } catch (err) {
      notify(err.message || 'No se pudo cambiar el estado de la sesión.', 'error')
    } finally {
      setSavingStatus(false)
    }
  }

  const handleReassignMechanic = async (order, mechanicIdValue) => {
    if (!order || !isAdmin) return
    setSavingStatus(true)
    try {
      const session = await ensureOrderSession(order)
      await apiRequest(`/workSessionOrder/${session.id}`, {
        method: 'PATCH',
        body: {
          mechanic_id: mechanicIdValue ? Number(mechanicIdValue) : null
        }
      })
      notify('Mecánico asignado correctamente.')
      await loadWorkspaceData(true)
    } catch (err) {
      notify(err.message || 'No se pudo asignar el mecánico.', 'error')
    } finally {
      setSavingStatus(false)
    }
  }

  const handleSaveDiagnosis = async (e) => {
    e.preventDefault()
    if (!selectedOrder || !noteDraft.trim()) return
    setSavingNote(true)
    try {
      const session = await ensureOrderSession(selectedOrder)
      await apiRequest(`/workSessionOrder/${session.id}`, {
        method: 'PATCH',
        body: { description: noteDraft.trim() }
      })
      setNoteDraft('')
      notify('Diagnóstico técnico actualizado.')
      await loadWorkspaceData(true)
    } catch (err) {
      notify(err.message || 'No se pudo guardar el diagnóstico.', 'error')
    } finally {
      setSavingNote(false)
    }
  }

  const handleAddQuoteDraftItem = () => {
    const qty = Number(quoteItemDraft.quantity)
    const price = Number(quoteItemDraft.unit_price)
    if (!quoteItemDraft.description.trim() || !Number.isFinite(qty) || qty <= 0 || !Number.isFinite(price) || price < 0) {
      notify('Completa descripción, cantidad mayor a 0 y precio unitario válido.', 'error')
      return
    }

    setQuoteItemsList((prev) => [
      ...prev,
      {
        id: `TMP-${Date.now()}-${prev.length}`,
        item_type: quoteItemDraft.item_type,
        description: quoteItemDraft.description.trim(),
        quantity: qty,
        unit_price: price
      }
    ])

    setQuoteItemDraft({
      item_type: 'part',
      description: '',
      quantity: '1',
      unit_price: ''
    })
  }

  const handleSubmitBudgetRevision = async (e) => {
    e.preventDefault()
    if (!selectedOrder) return

    const itemsToSend = [...quoteItemsList]
    if (quoteItemDraft.description.trim() && quoteItemDraft.unit_price !== '') {
      const qty = Number(quoteItemDraft.quantity)
      const price = Number(quoteItemDraft.unit_price)
      if (Number.isFinite(qty) && qty > 0 && Number.isFinite(price) && price >= 0) {
        itemsToSend.push({
          item_type: quoteItemDraft.item_type,
          description: quoteItemDraft.description.trim(),
          quantity: qty,
          unit_price: price
        })
      }
    }

    if (itemsToSend.length === 0) {
      notify('Agrega al menos un ítem para crear el presupuesto.', 'error')
      return
    }

    setSubmittingBudget(true)
    try {
      await apiRequest('/budgets', {
        method: 'POST',
        body: {
          work_order_id: selectedOrder.id,
          items: itemsToSend.map(({ item_type, description, quantity, unit_price }) => ({
            item_type,
            description,
            quantity,
            unit_price
          }))
        }
      })

      setQuoteItemsList([])
      setQuoteItemDraft({ item_type: 'part', description: '', quantity: '1', unit_price: '' })
      notify('Presupuesto creado y enviado a revisión de Administración.')
      await Promise.all([loadOrderDetail(selectedOrder.id), loadWorkspaceData(true)])
    } catch (err) {
      notify(err.message || 'No se pudo crear el presupuesto.', 'error')
    } finally {
      setSubmittingBudget(false)
    }
  }

  const handleAdminBudgetReview = async (revisionId, decision, orderIdForRefresh) => {
    if (!isAdmin) return
    setProcessingBudgetId(revisionId)
    try {
      await apiRequest(`/budgets/${revisionId}/admin-review`, {
        method: 'PATCH',
        body: { decision }
      })
      notify(
        decision === 'approved'
          ? 'Presupuesto confirmado y listo para el cliente.'
          : 'Presupuesto rechazado y devuelto.'
      )
      await loadWorkspaceData(true)
      if (selectedOrderId && String(selectedOrderId) === String(orderIdForRefresh)) {
        await loadOrderDetail(selectedOrderId)
      }
    } catch (err) {
      notify(err.message || 'No se pudo procesar la revisión del presupuesto.', 'error')
    } finally {
      setProcessingBudgetId(null)
    }
  }

  const handleExternalBudgetResponse = async (revisionId, decision, orderIdForRefresh) => {
    if (!isAdmin) return
    setProcessingBudgetId(revisionId)
    try {
      await apiRequest(`/budgets/${revisionId}/external-response`, {
        method: 'PATCH',
        body: {
          decision,
          comments:
            decision === 'approved'
              ? 'Aprobado por el cliente vía WhatsApp'
              : 'Rechazado por el cliente vía WhatsApp'
        }
      })
      notify(
        decision === 'approved'
          ? 'Aprobación vía WhatsApp registrada. Ya puedes registrar pagos.'
          : 'Rechazo vía WhatsApp registrado.'
      )
      await loadWorkspaceData(true)
      if (selectedOrderId && String(selectedOrderId) === String(orderIdForRefresh)) {
        await loadOrderDetail(selectedOrderId)
      }
    } catch (err) {
      notify(err.message || 'No se pudo registrar la respuesta por WhatsApp.', 'error')
    } finally {
      setProcessingBudgetId(null)
    }
  }

  const handleRecordPayment = async (e) => {
    e.preventDefault()
    if (!selectedOrder || !isAdmin) return
    const amountNum = Number(paymentDraft.amount)
    if (!Number.isFinite(amountNum) || amountNum <= 0) {
      notify('Ingresa un monto mayor a 0.', 'error')
      return
    }

    setSubmittingPayment(true)
    try {
      await apiRequest('/payments', {
        method: 'POST',
        body: {
          work_order_id: selectedOrder.id,
          amount: amountNum,
          payment_method: paymentDraft.payment_method
        }
      })
      setPaymentDraft({ amount: '', payment_method: 'transfer' })
      notify('Pago registrado correctamente.')
      await Promise.all([loadOrderDetail(selectedOrder.id), loadWorkspaceData(true)])
    } catch (err) {
      notify(err.message || 'No se pudo registrar el pago.', 'error')
    } finally {
      setSubmittingPayment(false)
    }
  }

  const resetCreateOrderModal = () => {
    setShowCreateModal(false)
    setClientMode('new')
    setNewClientChannel('code')
    setVehicleMode('new')
    setCustomerCode('')
    setNewOrderForm({
      existing_client_id: '',
      existing_vehicle_id: '',
      client_name: '',
      client_phone: '',
      brand: '',
      model: '',
      year: String(new Date().getFullYear()),
      plate: '',
      mechanic_id: '',
      description: ''
    })
  }

  const handleCreateOrder = async (e) => {
    e.preventDefault()
    if (!isAdmin) return

    setSubmittingOrder(true)
    try {
      let customerId = null
      let vehicleId = null

      if (clientMode === 'existing') {
        customerId = Number(newOrderForm.existing_client_id)
        if (!customerId) {
          notify('Selecciona un cliente existente.', 'error')
          setSubmittingOrder(false)
          return
        }
      } else {
        const cleanCode = customerCode.trim().toUpperCase()
        const cleanPhone = newOrderForm.client_phone.replace(/\D/g, '')

        if (newClientChannel === 'code' && !cleanCode) {
          notify('Escribe el código único del cliente o cambia a "Sin cuenta (WhatsApp)".', 'error')
          setSubmittingOrder(false)
          return
        }

        if (newClientChannel === 'whatsapp' && (cleanPhone.length < 10 || cleanPhone.length > 15)) {
          notify('Ingresa un número de WhatsApp válido (10 a 15 dígitos).', 'error')
          setSubmittingOrder(false)
          return
        }

        const clientRes = await apiRequest('/clients', {
          method: 'POST',
          body: {
            name: newClientChannel === 'whatsapp' ? newOrderForm.client_name.trim() : '',
            plate: newOrderForm.plate.trim().toUpperCase(),
            phone: newClientChannel === 'whatsapp' ? cleanPhone : null,
            customer_code: newClientChannel === 'code' ? cleanCode : undefined
          }
        })
        customerId = clientRes?.data?.id
      }

      if (clientMode === 'existing' && vehicleMode === 'existing') {
        vehicleId = Number(newOrderForm.existing_vehicle_id)
        if (!vehicleId) {
          notify('Selecciona un vehículo existente.', 'error')
          setSubmittingOrder(false)
          return
        }
      } else {
        const vehicleRes = await apiRequest('/vehicles', {
          method: 'POST',
          body: {
            customer_id: customerId,
            plate: newOrderForm.plate.trim().toUpperCase(),
            brand: newOrderForm.brand.trim(),
            model: newOrderForm.model.trim(),
            year: newOrderForm.year ? Number(newOrderForm.year) : null
          }
        })
        vehicleId = vehicleRes?.data?.id
      }

      const orderRes = await apiRequest('/workOrder', {
        method: 'POST',
        body: {
          customer_id: customerId,
          vehicle_id: vehicleId,
          mechanic_id: newOrderForm.mechanic_id ? Number(newOrderForm.mechanic_id) : null,
          description: newOrderForm.description.trim()
        }
      })

      const createdOrderId = orderRes?.data?.id

      if (createdOrderId) {
        await apiRequest('/workSessionOrder', {
          method: 'POST',
          body: {
            work_order_id: createdOrderId,
            description: 'Vehículo ingresado en recepción. Pendiente de diagnóstico inicial.'
          }
        }).catch(() => {})
      }

      resetCreateOrderModal()
      notify(`Orden #${createdOrderId} registrada correctamente.`)
      await loadWorkspaceData(true)
    } catch (err) {
      notify(err.message || 'No se pudo registrar el ingreso.', 'error')
    } finally {
      setSubmittingOrder(false)
    }
  }

  const handleCreateMember = async (e) => {
    e.preventDefault()
    if (!isAdmin) return

    setSubmittingMember(true)
    try {
      await apiRequest('/member', {
        method: 'POST',
        body: {
          name: newMemberForm.name.trim(),
          email: newMemberForm.email.trim(),
          password: newMemberForm.password,
          role: newMemberForm.role
        }
      })
      setShowMemberModal(false)
      setNewMemberForm({ name: '', email: '', password: '', role: 'mechanic' })
      notify('Miembro del equipo creado correctamente.')
      await loadWorkspaceData(true)
    } catch (err) {
      notify(err.message || 'No se pudo crear el miembro.', 'error')
    } finally {
      setSubmittingMember(false)
    }
  }

  const handleDeactivateMember = async (memberId) => {
    if (!isAdmin) return
    try {
      await apiRequest(`/member/${memberId}/deactivate`, { method: 'PATCH' })
      notify('Miembro desactivado correctamente.')
      await loadWorkspaceData(true)
    } catch (err) {
      notify(err.message || 'No se pudo desactivar el miembro.', 'error')
    }
  }

  const handleMarkNotificationRead = async (notificationId) => {
    try {
      await apiRequest(`/notifications/${notificationId}/read`, { method: 'PATCH' })
      setNotifications((prev) =>
        prev.map((n) => (n.id === notificationId ? { ...n, is_read: true } : n))
      )
    } catch {}
  }

  const handleMarkAllRead = async () => {
    try {
      await apiRequest('/notifications/read-all', { method: 'PATCH' })
      setNotifications((prev) => prev.map((n) => ({ ...n, is_read: true })))
    } catch {}
  }

  const workshopTitle = workshop?.name || 'Mechanic'
  const userName = currentUser?.name || 'Usuario'
  const quoteDraftSubtotal = quoteItemsList.reduce(
    (sum, item) => sum + Number(item.quantity) * Number(item.unit_price),
    0
  )

  const renderOrderTable = (data) => (
    <>
      <div className="hidden overflow-x-auto md:block">
        <table className="w-full min-w-[880px] text-left">
          <thead>
            <tr className="border-y border-zinc-100 bg-zinc-50/70 text-[10px] font-semibold uppercase tracking-wider text-zinc-400">
              <th className="px-6 py-4">Vehículo</th>
              <th className="px-4 py-4">Orden</th>
              <th className="px-4 py-4">Cliente</th>
              <th className="px-4 py-4">Mecánico</th>
              <th className="px-4 py-4">Presupuestos</th>
              <th className="px-4 py-4">Estado Técnico</th>
              <th className="px-4 py-4">Etapa</th>
              <th className="px-6 py-4">Control de Estado</th>
            </tr>
          </thead>

          <tbody className="divide-y divide-zinc-100">
            {data.map((order) => {
              const mechanicCanEdit = canExecuteTechnicalWork(order)
              const allowedNext = ALLOWED_TRANSITIONS[order.effectiveStatus] || []

              return (
                <tr
                  key={order.id}
                  onClick={() => {
                    setSelectedOrderId(order.id)
                    setDetailTab(
                      isAdmin && (order.pendingAdminCount > 0 || (!order.hasPortalAccount && order.pendingClientCount > 0))
                        ? 'presupuesto'
                        : 'operativo'
                    )
                  }}
                  className="cursor-pointer transition hover:bg-zinc-50/80"
                >
                  <td className="px-6 py-4">
                    <p className="text-[13px] font-semibold text-zinc-800">
                      {order.brand} {order.model}{' '}
                      {order.year && <span className="font-normal text-zinc-400">{order.year}</span>}
                    </p>
                    <p className="mt-1 text-[11px] text-zinc-400">{order.plate}</p>
                  </td>
                  <td className="px-4 py-4 text-xs font-medium text-zinc-500">OT-{order.id}</td>
                  <td className="px-4 py-4">
                    <p className="text-xs text-zinc-700">{order.customer_name}</p>
                    <p className="mt-0.5 text-[10px] text-zinc-400">
                      {order.hasPortalAccount ? 'Portal Mechanic' : 'WhatsApp'}
                    </p>
                  </td>
                  <td className="px-4 py-4 text-xs text-zinc-600">
                    {order.mechanic_name || <span className="text-zinc-400">Sin asignar</span>}
                  </td>
                  <td className="px-4 py-4">
                    <p className="text-xs font-semibold text-zinc-900">
                      {formatRD(order.approvedTotal)}
                    </p>
                    {order.pendingAdminCount > 0 ? (
                      <p className="mt-0.5 text-[10px] font-semibold text-amber-600">
                        {order.pendingAdminCount} por confirmar (Admin)
                      </p>
                    ) : order.pendingClientCount > 0 ? (
                      <p className="mt-0.5 text-[10px] font-medium text-blue-600">
                        {order.pendingClientCount}{' '}
                        {order.hasPortalAccount ? 'esperando portal' : 'pendiente vía WhatsApp'}
                      </p>
                    ) : (
                      <p className="mt-0.5 text-[10px] text-zinc-400">
                        {order.revisions.length} revisión(es)
                      </p>
                    )}
                  </td>
                  <td className="px-4 py-4">
                    <StatusBadge status={order.effectiveStatus} />
                  </td>
                  <td className="px-4 py-4">
                    <RepairStageStepper status={order.effectiveStatus} />
                  </td>
                  <td className="px-6 py-4" onClick={(e) => e.stopPropagation()}>
                    {mechanicCanEdit ? (
                      <select
                        value={order.effectiveStatus}
                        disabled={savingStatus || allowedNext.length === 0}
                        onChange={(e) => handleStatusTransition(order, e.target.value)}
                        className="rounded-lg border border-zinc-200 bg-white px-2.5 py-2 text-xs text-zinc-700 outline-none focus:border-indigo-500 disabled:opacity-50"
                        aria-label={`Cambiar estado de OT-${order.id}`}
                      >
                        <option value={order.effectiveStatus}>
                          {SESSION_STATUS_META[order.effectiveStatus]?.label || order.effectiveStatus}
                        </option>
                        {allowedNext.map((nextKey) => (
                          <option key={nextKey} value={nextKey}>
                            → {SESSION_STATUS_META[nextKey]?.label || nextKey}
                          </option>
                        ))}
                      </select>
                    ) : (
                      <span className="inline-flex items-center gap-1.5 rounded-lg bg-zinc-50 px-2.5 py-1.5 text-[11px] font-medium text-zinc-400">
                        <Icon name="lock" size={12} />
                        {isAdmin
                          ? 'Control del mecánico'
                          : order.mechanic_name
                          ? `Asignado a ${order.mechanic_name}`
                          : 'Sin asignar'}
                      </span>
                    )}
                  </td>
                </tr>
              )
            })}
          </tbody>
        </table>
      </div>

      <div className="divide-y divide-zinc-100 md:hidden">
        {data.map((order) => (
          <div
            key={order.id}
            onClick={() => {
              setSelectedOrderId(order.id)
              setDetailTab(
                isAdmin && (order.pendingAdminCount > 0 || (!order.hasPortalAccount && order.pendingClientCount > 0))
                  ? 'presupuesto'
                  : 'operativo'
              )
            }}
            className="flex flex-col gap-2.5 p-4 transition active:bg-zinc-50"
          >
            <div className="flex items-start justify-between gap-2">
              <div className="min-w-0">
                <div className="flex items-center gap-2">
                  <span className="rounded bg-zinc-100 px-1.5 py-0.5 text-[10px] font-bold text-zinc-600">
                    OT-{order.id}
                  </span>
                  <span className="text-[11px] text-zinc-400">{order.plate}</span>
                </div>
                <h4 className="mt-1 truncate text-sm font-semibold text-zinc-900">
                  {order.brand} {order.model}
                </h4>
                <p className="truncate text-xs text-zinc-500">
                  {order.customer_name} · Mec.: {order.mechanic_name || 'Sin asignar'}
                </p>
              </div>
              <StatusBadge status={order.effectiveStatus} />
            </div>

            {order.pendingAdminCount > 0 && isAdmin && (
              <div className="rounded-lg bg-amber-50 px-2.5 py-1.5 text-[11px] font-semibold text-amber-800">
                {order.pendingAdminCount} cotización(es) por confirmar envío
              </div>
            )}

            <div className="flex items-center justify-between border-t border-zinc-100 pt-2 text-xs">
              <span className="text-zinc-500">
                Autorizado: <strong className="text-zinc-900">{formatRD(order.approvedTotal)}</strong>
              </span>
              <span className="inline-flex items-center gap-1 font-semibold text-indigo-600">
                Gestionar <Icon name="chevron" size={14} />
              </span>
            </div>
          </div>
        ))}
      </div>

      {data.length === 0 && (
        <div className="px-6 py-14 text-center">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-zinc-100 text-zinc-400">
            <Icon name="search" size={22} />
          </div>
          <p className="mt-4 text-sm font-semibold text-zinc-700">No encontramos órdenes</p>
          <p className="mt-1 text-xs text-zinc-400">
            {orders.length === 0
              ? 'Registra tu primer vehículo en el taller para comenzar.'
              : 'Prueba con otro término o cambia los filtros activos.'}
          </p>
        </div>
      )}
    </>
  )

  const renderSection = () => {
    if (loading) {
      return (
        <div className="space-y-5">
          <div className="grid grid-cols-2 gap-4 xl:grid-cols-4">
            {[1, 2, 3, 4].map((item) => (
              <div key={item} className="h-32 animate-pulse rounded-2xl bg-zinc-200/70" />
            ))}
          </div>
          <div className="h-80 animate-pulse rounded-2xl bg-zinc-200/70" />
        </div>
      )
    }

    if (activePage === 'Resumen') {
      const priorityItems = dashboardData?.priority_items || []
      const recentActivity = dashboardData?.recent_activity || []

      return (
        <>
          <section className="flex flex-col justify-between gap-3 sm:flex-row sm:items-end">
            <div>
              <p className="text-xs font-medium text-zinc-400 sm:text-sm">
                {ROLE_LABELS[currentUser?.role] || 'Panel del taller'}
              </p>
              <h2 className="mt-0.5 text-xl font-semibold tracking-tight text-zinc-900 sm:text-[28px]">
                Hola, {userName.split(' ')[0]}.
              </h2>
            </div>

            {isMechanic && (
              <div className="grid grid-cols-2 rounded-xl border border-zinc-200 bg-white p-1 sm:inline-flex">
                <button
                  type="button"
                  onClick={() => setMechanicScope('assigned')}
                  className={`rounded-lg px-3 py-2 text-xs font-semibold transition sm:py-1.5 ${
                    mechanicScope === 'assigned'
                      ? 'bg-zinc-900 text-white'
                      : 'text-zinc-500 hover:text-zinc-900'
                  }`}
                >
                  Mis asignadas
                </button>
                <button
                  type="button"
                  onClick={() => setMechanicScope('all')}
                  className={`rounded-lg px-3 py-2 text-xs font-semibold transition sm:py-1.5 ${
                    mechanicScope === 'all'
                      ? 'bg-zinc-900 text-white'
                      : 'text-zinc-500 hover:text-zinc-900'
                  }`}
                >
                  Consultar todas
                </button>
              </div>
            )}
          </section>

          <section className="grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-4">
            {dashboardStats.map((stat) => (
              <article
                key={stat.label}
                className="rounded-2xl border border-zinc-200/80 bg-white p-3.5 transition-all hover:shadow-sm sm:p-5"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="truncate text-xs font-medium text-zinc-500 sm:text-[13px]">
                    {stat.label}
                  </span>
                  <span className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-xl sm:h-10 sm:w-10 ${stat.color}`}>
                    <Icon name={stat.icon} size={17} />
                  </span>
                </div>
                <p className="mt-3 truncate text-lg font-semibold tracking-tight text-zinc-900 sm:mt-5 sm:text-[26px]">
                  {stat.value}
                </p>
                <p className="mt-0.5 truncate text-[11px] text-zinc-400 sm:text-xs">{stat.detail}</p>
              </article>
            ))}
          </section>

          <section className="grid grid-cols-1 gap-5 xl:grid-cols-[minmax(0,1fr)_330px]">
            <article className="min-w-0 overflow-hidden rounded-2xl border border-zinc-200/80 bg-white">
              <div className="flex items-center justify-between gap-3 p-4 sm:p-5 sm:px-6">
                <div>
                  <h3 className="text-sm font-semibold text-zinc-900 sm:text-base">Órdenes recientes</h3>
                  <p className="mt-0.5 text-xs text-zinc-400">
                    Haz clic en una orden para gestionar diagnóstico, presupuestos y pagos.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => openPage('Órdenes de trabajo')}
                  className="flex shrink-0 items-center gap-1 text-xs font-semibold text-indigo-600 hover:text-indigo-800"
                >
                  Ver todas <Icon name="chevron" size={15} />
                </button>
              </div>
              {renderOrderTable(filteredOrders.slice(0, 5))}
            </article>

            <div className="space-y-5">
              <article className="rounded-2xl border border-zinc-200/80 bg-white p-4 sm:p-5">
                <div className="flex items-center justify-between">
                  <div>
                    <h3 className="text-sm font-semibold text-zinc-900 sm:text-base">Atención prioritaria</h3>
                    <p className="mt-0.5 text-xs text-zinc-400">Confirmaciones y avisos</p>
                  </div>
                  <Icon name="alert" className="text-amber-500" />
                </div>

                <div className="mt-4 space-y-2.5">
                  {isAdmin && pendingAdminRevisions.length > 0 && (
                    <div
                      onClick={() => openPage('Presupuestos')}
                      className="cursor-pointer rounded-xl border border-amber-200/80 bg-amber-50/60 p-3 transition hover:bg-amber-50"
                    >
                      <p className="text-xs font-semibold text-amber-900">
                        {pendingAdminRevisions.length} presupuesto(s) por confirmar
                      </p>
                      <p className="mt-0.5 text-[11px] text-amber-700">
                        Autorizar envío al cliente →
                      </p>
                    </div>
                  )}

                  {priorityItems.map((item) => (
                    <div
                      key={item.id}
                      onClick={() => setSelectedOrderId(item.id)}
                      className="flex cursor-pointer items-center justify-between gap-2 rounded-xl border border-zinc-100 p-3 transition hover:bg-zinc-50"
                    >
                      <div className="min-w-0">
                        <p className="truncate text-xs font-semibold text-zinc-800">
                          {item.brand} {item.model} · OT-{item.id}
                        </p>
                        <p className="mt-0.5 text-[11px] text-zinc-400">
                          Mec.: {item.mechanic_name || 'Sin asignar'}
                        </p>
                      </div>
                      <StatusBadge status={item.status} />
                    </div>
                  ))}

                  {priorityItems.length === 0 && pendingAdminRevisions.length === 0 && (
                    <p className="py-4 text-center text-xs text-zinc-400">
                      No hay pendientes prioritarios.
                    </p>
                  )}
                </div>
              </article>

              <article className="rounded-2xl border border-zinc-200/80 bg-white p-4 sm:p-5">
                <div className="flex items-center justify-between">
                  <h3 className="text-sm font-semibold text-zinc-900 sm:text-base">Actividad reciente</h3>
                  <Icon name="clock" className="text-zinc-400" />
                </div>
                <div className="mt-4 space-y-3.5">
                  {recentActivity.slice(0, 6).map((event, idx) => (
                    <div key={`${event.event_type}-${event.work_order_id}-${idx}`} className="flex gap-3">
                      <span className="mt-1.5 h-2 w-2 shrink-0 rounded-full bg-indigo-500" />
                      <div className="min-w-0">
                        <p className="text-xs leading-relaxed text-zinc-700">
                          <strong>{event.actor_name}</strong> · {event.detail}{' '}
                          {event.amount != null && `(${formatRD(event.amount)})`}
                        </p>
                        <p className="mt-0.5 text-[11px] text-zinc-400">
                          OT-{event.work_order_id} · {formatDate(event.occurred_at)}
                        </p>
                      </div>
                    </div>
                  ))}
                  {recentActivity.length === 0 && (
                    <p className="py-4 text-center text-xs text-zinc-400">
                      Sin actividad registrada todavía.
                    </p>
                  )}
                </div>
              </article>
            </div>
          </section>
        </>
      )
    }

    if (activePage === 'Órdenes de trabajo' || activePage === 'Reparaciones') {
      return (
        <section className="overflow-hidden rounded-2xl border border-zinc-200/80 bg-white">
          <div className="flex flex-col justify-between gap-3 p-4 sm:flex-row sm:items-center sm:p-5 sm:px-6">
            <div>
              <h3 className="text-sm font-semibold text-zinc-900 sm:text-base">
                {activePage === 'Reparaciones' ? 'Seguimiento técnico de reparaciones' : 'Órdenes de trabajo'}
              </h3>
              <p className="mt-0.5 text-xs text-zinc-400">
                {filteredOrders.length} resultados encontrados
              </p>
            </div>

            <div className="grid grid-cols-1 gap-2 sm:flex sm:flex-wrap sm:items-center">
              {isMechanic ? (
                <div className="grid grid-cols-2 rounded-xl border border-zinc-200 bg-zinc-50 p-1">
                  <button
                    type="button"
                    onClick={() => setMechanicScope('assigned')}
                    className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                      mechanicScope === 'assigned' ? 'bg-white text-zinc-900 shadow-sm' : 'text-zinc-500'
                    }`}
                  >
                    Mis asignadas
                  </button>
                  <button
                    type="button"
                    onClick={() => setMechanicScope('all')}
                    className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                      mechanicScope === 'all' ? 'bg-white text-zinc-900 shadow-sm' : 'text-zinc-500'
                    }`}
                  >
                    Todas (Consulta)
                  </button>
                </div>
              ) : (
                <select
                  value={mechanicFilter}
                  onChange={(e) => setMechanicFilter(e.target.value)}
                  className="h-10 w-full rounded-xl border border-zinc-200 bg-white px-3 text-xs text-zinc-600 outline-none focus:border-indigo-500 sm:w-auto"
                >
                  <option value="Todos">Todos los mecánicos</option>
                  {mechanicsForFilter.map((name) => (
                    <option key={name} value={name}>
                      {name}
                    </option>
                  ))}
                </select>
              )}

              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                className="h-10 w-full rounded-xl border border-zinc-200 bg-white px-3 text-xs text-zinc-600 outline-none focus:border-indigo-500 sm:w-auto"
              >
                <option value="Todos">Todos los estados</option>
                {Object.entries(SESSION_STATUS_META).map(([key, meta]) => (
                  <option key={key} value={key}>
                    {meta.label}
                  </option>
                ))}
              </select>

              {isAdmin && (
                <button
                  type="button"
                  onClick={() => setShowCreateModal(true)}
                  className="flex h-10 w-full items-center justify-center gap-2 rounded-xl bg-indigo-600 px-4 text-xs font-semibold text-white transition hover:bg-indigo-700 sm:w-auto"
                >
                  <Icon name="plus" size={16} />
                  Registrar ingreso
                </button>
              )}
            </div>
          </div>
          {renderOrderTable(filteredOrders)}
        </section>
      )
    }

    if (activePage === 'Presupuestos') {
      const filteredRevs = allRevisions.filter((rev) => {
        if (budgetFilter !== 'Todos' && rev.status !== budgetFilter) return false
        if (!search.trim()) return true
        return `OT-${rev.orderId} ${rev.brand} ${rev.model} ${rev.customer_name} ${rev.created_by_name} v${rev.version}`
          .toLowerCase()
          .includes(search.toLowerCase())
      })

      return (
        <section className="overflow-hidden rounded-2xl border border-zinc-200/80 bg-white">
          <div className="flex flex-col justify-between gap-3 p-4 sm:flex-row sm:items-center sm:p-5 sm:px-6">
            <div>
              <h3 className="text-sm font-semibold text-zinc-900 sm:text-base">
                Confirmación de presupuestos
              </h3>
              <p className="mt-0.5 text-xs text-zinc-400">
                El mecánico cotiza los ítems; Administración confirma su envío al portal o vía WhatsApp.
              </p>
            </div>

            <select
              value={budgetFilter}
              onChange={(e) => setBudgetFilter(e.target.value)}
              className="h-10 w-full rounded-xl border border-zinc-200 bg-white px-3 text-xs text-zinc-600 outline-none focus:border-indigo-500 sm:w-auto"
            >
              <option value="Todos">Todos los estados ({allRevisions.length})</option>
              <option value="pending_admin">Por confirmar envío ({pendingAdminRevisions.length})</option>
              <option value="pending_client">Enviados al cliente ({pendingClientRevisions.length})</option>
              <option value="approved_client">Aprobados por cliente</option>
              <option value="rejected">Descartados</option>
            </select>
          </div>

          <div className="hidden overflow-x-auto md:block">
            <table className="w-full min-w-[860px] text-left">
              <thead className="border-y border-zinc-100 bg-zinc-50/70 text-[10px] font-semibold uppercase tracking-wider text-zinc-400">
                <tr>
                  <th className="px-6 py-4">Orden / Vehículo</th>
                  <th className="px-4 py-4">Revisión e ítems</th>
                  <th className="px-4 py-4">Cotizado por</th>
                  <th className="px-4 py-4">Total</th>
                  <th className="px-4 py-4">Estado</th>
                  <th className="px-6 py-4 text-right">Acción</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-100">
                {filteredRevs.map((rev) => {
                  const waUrl = buildWhatsAppUrl(
                    rev.customer_phone,
                    buildBudgetWhatsAppMessage(workshopTitle, rev, rev)
                  )
                  const isBusy = processingBudgetId === rev.id

                  return (
                    <tr key={rev.id} className="hover:bg-zinc-50/70">
                      <td className="px-6 py-4">
                        <p className="text-xs font-semibold text-zinc-900">
                          OT-{rev.orderId} · {rev.brand} {rev.model}
                        </p>
                        <p className="mt-0.5 text-[11px] text-zinc-400">
                          {rev.customer_name} ({rev.plate}) ·{' '}
                          {rev.hasPortalAccount ? 'Portal' : 'WhatsApp'}
                        </p>
                      </td>
                      <td className="px-4 py-4">
                        <p className="text-xs font-semibold text-zinc-800">Presupuesto v{rev.version}</p>
                        <p className="mt-0.5 text-[11px] text-zinc-400">
                          {(rev.items || []).map((i) => i.description).join(', ') || 'Sin ítems'}
                        </p>
                      </td>
                      <td className="px-4 py-4 text-xs text-zinc-600">
                        {rev.created_by_name}
                        <p className="text-[10px] text-zinc-400">{formatDate(rev.created_at)}</p>
                      </td>
                      <td className="px-4 py-4 text-xs font-semibold text-zinc-900">
                        {formatRD(rev.total_amount)}
                      </td>
                      <td className="px-4 py-4">
                        <BudgetBadge status={rev.status} />
                      </td>
                      <td className="px-6 py-4 text-right">
                        {rev.status === 'pending_admin' && isAdmin ? (
                          <div className="inline-flex items-center gap-2">
                            <button
                              type="button"
                              disabled={isBusy}
                              onClick={() => handleAdminBudgetReview(rev.id, 'rejected', rev.orderId)}
                              className="rounded-lg border border-zinc-200 px-2.5 py-1.5 text-xs font-semibold text-zinc-600 hover:bg-red-50 hover:text-red-600 disabled:opacity-50"
                            >
                              Devolver
                            </button>
                            <button
                              type="button"
                              disabled={isBusy}
                              onClick={() => handleAdminBudgetReview(rev.id, 'approved', rev.orderId)}
                              className="rounded-lg bg-zinc-900 px-3 py-1.5 text-xs font-semibold text-white hover:bg-indigo-600 disabled:opacity-50"
                            >
                              Confirmar y enviar
                            </button>
                          </div>
                        ) : rev.status === 'pending_client' && isAdmin && !rev.hasPortalAccount ? (
                          <div className="inline-flex flex-wrap items-center justify-end gap-1.5">
                            {waUrl && (
                              <a
                                href={waUrl}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="inline-flex items-center gap-1 rounded-lg bg-emerald-50 px-2.5 py-1.5 text-xs font-semibold text-emerald-700 hover:bg-emerald-100"
                              >
                                <Icon name="message" size={13} />
                                WhatsApp
                              </a>
                            )}
                            <button
                              type="button"
                              disabled={isBusy}
                              onClick={() =>
                                handleExternalBudgetResponse(rev.id, 'rejected', rev.orderId)
                              }
                              className="rounded-lg border border-zinc-200 px-2.5 py-1.5 text-xs font-semibold text-zinc-600 hover:bg-red-50 hover:text-red-600 disabled:opacity-50"
                            >
                              Rechazó
                            </button>
                            <button
                              type="button"
                              disabled={isBusy}
                              onClick={() =>
                                handleExternalBudgetResponse(rev.id, 'approved', rev.orderId)
                              }
                              className="rounded-lg bg-emerald-600 px-2.5 py-1.5 text-xs font-semibold text-white hover:bg-emerald-700 disabled:opacity-50"
                            >
                              Aprobó (WA)
                            </button>
                          </div>
                        ) : (
                          <button
                            type="button"
                            onClick={() => {
                              setSelectedOrderId(rev.orderId)
                              setDetailTab('presupuesto')
                            }}
                            className="text-xs font-semibold text-indigo-600 hover:underline"
                          >
                            Ver orden
                          </button>
                        )}
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>

          <div className="divide-y divide-zinc-100 md:hidden">
            {filteredRevs.map((rev) => {
              const waUrl = buildWhatsAppUrl(
                rev.customer_phone,
                buildBudgetWhatsAppMessage(workshopTitle, rev, rev)
              )
              const isBusy = processingBudgetId === rev.id

              return (
                <div key={rev.id} className="space-y-3 p-4">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <span className="text-[11px] font-bold text-indigo-600">
                        OT-{rev.orderId} · {rev.brand} {rev.model}
                      </span>
                      <h4 className="mt-0.5 text-sm font-semibold text-zinc-900">
                        Presupuesto v{rev.version}
                      </h4>
                      <p className="mt-0.5 text-xs text-zinc-500">
                        {(rev.items || []).map((i) => i.description).join(', ')}
                      </p>
                    </div>
                    <BudgetBadge status={rev.status} />
                  </div>

                  <div className="flex items-center justify-between text-xs text-zinc-500">
                    <span>Por: {rev.created_by_name}</span>
                    <span className="text-sm font-bold text-zinc-900">{formatRD(rev.total_amount)}</span>
                  </div>

                  {rev.status === 'pending_admin' && isAdmin ? (
                    <div className="grid grid-cols-2 gap-2 pt-1">
                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() => handleAdminBudgetReview(rev.id, 'rejected', rev.orderId)}
                        className="h-10 rounded-xl border border-zinc-200 text-xs font-semibold text-zinc-600 disabled:opacity-50"
                      >
                        Devolver
                      </button>
                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() => handleAdminBudgetReview(rev.id, 'approved', rev.orderId)}
                        className="h-10 rounded-xl bg-zinc-900 text-xs font-semibold text-white disabled:opacity-50"
                      >
                        Enviar a cliente
                      </button>
                    </div>
                  ) : rev.status === 'pending_client' && isAdmin && !rev.hasPortalAccount ? (
                    <div className="space-y-2 pt-1">
                      {waUrl && (
                        <a
                          href={waUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="flex h-10 w-full items-center justify-center gap-1.5 rounded-xl bg-emerald-50 text-xs font-semibold text-emerald-700"
                        >
                          <Icon name="message" size={14} />
                          Enviar presupuesto por WhatsApp
                        </a>
                      )}
                      <div className="grid grid-cols-2 gap-2">
                        <button
                          type="button"
                          disabled={isBusy}
                          onClick={() =>
                            handleExternalBudgetResponse(rev.id, 'rejected', rev.orderId)
                          }
                          className="h-10 rounded-xl border border-zinc-200 text-xs font-semibold text-zinc-600 disabled:opacity-50"
                        >
                          Rechazó
                        </button>
                        <button
                          type="button"
                          disabled={isBusy}
                          onClick={() =>
                            handleExternalBudgetResponse(rev.id, 'approved', rev.orderId)
                          }
                          className="h-10 rounded-xl bg-emerald-600 text-xs font-semibold text-white disabled:opacity-50"
                        >
                          Aprobó (WhatsApp)
                        </button>
                      </div>
                    </div>
                  ) : (
                    <button
                      type="button"
                      onClick={() => {
                        setSelectedOrderId(rev.orderId)
                        setDetailTab('presupuesto')
                      }}
                      className="w-full rounded-xl bg-zinc-50 py-2 text-center text-xs font-semibold text-indigo-600"
                    >
                      Abrir orden OT-{rev.orderId} →
                    </button>
                  )}
                </div>
              )
            })}
          </div>

          {filteredRevs.length === 0 && (
            <p className="p-12 text-center text-xs text-zinc-400">
              No hay presupuestos registrados con este filtro.
            </p>
          )}
        </section>
      )
    }

    if (activePage === 'Vehículos') {
      const filtered = vehicles.filter((v) =>
        `${v.brand || ''} ${v.model || ''} ${v.plate || ''} ${v.customer_name || ''}`
          .toLowerCase()
          .includes(search.toLowerCase())
      )

      return (
        <section className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {filtered.map((v) => {
            const latestOrder = orders.find((o) => String(o.vehicle_id) === String(v.id))
            return (
              <article
                key={v.id}
                onClick={() => latestOrder && setSelectedOrderId(latestOrder.id)}
                className={`overflow-hidden rounded-2xl border border-zinc-200/80 bg-white p-4 transition sm:p-5 ${
                  latestOrder ? 'cursor-pointer hover:-translate-y-0.5 hover:shadow-md' : ''
                }`}
              >
                <div className="flex h-32 items-center justify-center rounded-xl bg-zinc-50 p-3">
                  <VehicleThumb brand={v.brand} model={v.model} />
                </div>
                <div className="mt-4 flex items-start justify-between gap-2">
                  <div>
                    <h3 className="text-sm font-semibold text-zinc-900">
                      {v.brand || 'Vehículo'} {v.model || ''} {v.year ? `· ${v.year}` : ''}
                    </h3>
                    <p className="mt-0.5 text-xs text-zinc-400">
                      Matrícula: {v.plate} · {v.customer_name}
                    </p>
                  </div>
                  {latestOrder && <StatusBadge status={latestOrder.effectiveStatus} />}
                </div>
                <div className="mt-4 flex items-center justify-between border-t border-zinc-100 pt-3 text-xs text-zinc-500">
                  <span>{latestOrder ? `Última orden: OT-${latestOrder.id}` : 'Sin órdenes aún'}</span>
                  <span>{formatDate(v.created_at)}</span>
                </div>
              </article>
            )
          })}

          {filtered.length === 0 && (
            <div className="col-span-full rounded-2xl border border-zinc-200/80 bg-white p-12 text-center text-xs text-zinc-400">
              No hay vehículos registrados todavía.
            </div>
          )}
        </section>
      )
    }

    if (activePage === 'Clientes') {
      const filtered = clients.filter((c) =>
        `${c.name || ''} ${c.phone || ''} ${c.plate || ''}`.toLowerCase().includes(search.toLowerCase())
      )

      return (
        <section className="overflow-hidden rounded-2xl border border-zinc-200/80 bg-white">
          <div className="flex items-center justify-between p-4 sm:p-5 sm:px-6">
            <div>
              <h3 className="text-sm font-semibold text-zinc-900 sm:text-base">Directorio de clientes</h3>
              <p className="mt-0.5 text-xs text-zinc-400">{filtered.length} clientes registrados</p>
            </div>
            {isAdmin && (
              <button
                type="button"
                onClick={() => setShowCreateModal(true)}
                className="flex h-9 items-center gap-1.5 rounded-xl bg-zinc-900 px-3.5 text-xs font-semibold text-white hover:bg-indigo-600"
              >
                <Icon name="plus" size={15} />
                Nuevo ingreso
              </button>
            )}
          </div>

          <div className="hidden overflow-x-auto md:block">
            <table className="w-full min-w-[660px] text-left">
              <thead className="bg-zinc-50 text-[10px] font-semibold uppercase tracking-wider text-zinc-400">
                <tr>
                  <th className="px-6 py-4">Cliente</th>
                  <th className="px-4 py-4">Canal</th>
                  <th className="px-4 py-4">Teléfono</th>
                  <th className="px-4 py-4">Matrícula principal</th>
                  <th className="px-4 py-4">Vehículos</th>
                  <th className="px-4 py-4">Órdenes activas</th>
                  <th className="px-6 py-4">Contacto</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-100">
                {filtered.map((client) => {
                  const clientVehiclesCount = vehicles.filter(
                    (v) => String(v.customer_id) === String(client.id)
                  ).length
                  const clientActiveOrders = orders.filter(
                    (o) =>
                      String(o.customer_id) === String(client.id) &&
                      !['completed', 'cancelled'].includes(o.effectiveStatus)
                  ).length
                  const waUrl = buildWhatsAppUrl(
                    client.phone,
                    `Hola ${client.name}, te escribimos desde ${workshopTitle}.`
                  )

                  return (
                    <tr key={client.id} className="hover:bg-zinc-50/70">
                      <td className="px-6 py-4 text-sm font-semibold text-zinc-800">{client.name}</td>
                      <td className="px-4 py-4">
                        <span
                          className={`inline-flex rounded-full px-2.5 py-0.5 text-[10px] font-semibold ring-1 ring-inset ${
                            client.user_id
                              ? 'bg-indigo-50 text-indigo-700 ring-indigo-600/15'
                              : 'bg-emerald-50 text-emerald-700 ring-emerald-600/15'
                          }`}
                        >
                          {client.user_id ? 'Portal Mechanic' : 'Solo WhatsApp'}
                        </span>
                      </td>
                      <td className="px-4 py-4 text-xs text-zinc-500">{client.phone || '—'}</td>
                      <td className="px-4 py-4 text-xs font-mono text-zinc-600">{client.plate}</td>
                      <td className="px-4 py-4 text-xs text-zinc-600">{clientVehiclesCount}</td>
                      <td className="px-4 py-4 text-xs font-semibold text-zinc-800">{clientActiveOrders}</td>
                      <td className="px-6 py-4">
                        {waUrl ? (
                          <a
                            href={waUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-700 hover:text-emerald-800"
                          >
                            <Icon name="message" size={14} />
                            WhatsApp
                          </a>
                        ) : (
                          <span className="text-xs text-zinc-400">Sin número</span>
                        )}
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>

          <div className="divide-y divide-zinc-100 md:hidden">
            {filtered.map((client) => {
              const waUrl = buildWhatsAppUrl(
                client.phone,
                `Hola ${client.name}, te escribimos desde ${workshopTitle}.`
              )
              return (
                <div key={client.id} className="flex items-center justify-between p-4">
                  <div>
                    <div className="flex items-center gap-2">
                      <p className="text-sm font-semibold text-zinc-900">{client.name}</p>
                      <span
                        className={`rounded-full px-2 py-0.5 text-[10px] font-semibold ${
                          client.user_id
                            ? 'bg-indigo-50 text-indigo-700'
                            : 'bg-emerald-50 text-emerald-700'
                        }`}
                      >
                        {client.user_id ? 'Portal' : 'WhatsApp'}
                      </span>
                    </div>
                    <p className="mt-0.5 text-xs text-zinc-500">
                      {client.phone || 'Sin teléfono'} · {client.plate}
                    </p>
                  </div>
                  {waUrl && (
                    <a
                      href={waUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 rounded-xl bg-emerald-50 px-3.5 py-2 text-xs font-semibold text-emerald-700"
                    >
                      <Icon name="message" size={14} />
                      WhatsApp
                    </a>
                  )}
                </div>
              )
            })}
          </div>

          {filtered.length === 0 && (
            <p className="p-12 text-center text-xs text-zinc-400">No hay clientes registrados todavía.</p>
          )}
        </section>
      )
    }

    if (activePage === 'Mecánicos' && isAdmin) {
      const filteredMembers = members.filter((m) =>
        `${m.name} ${m.email} ${m.role}`.toLowerCase().includes(search.toLowerCase())
      )

      return (
        <section className="overflow-hidden rounded-2xl border border-zinc-200/80 bg-white">
          <div className="flex flex-col justify-between gap-3 p-4 sm:flex-row sm:items-center sm:p-5 sm:px-6">
            <div>
              <h3 className="text-sm font-semibold text-zinc-900 sm:text-base">Miembros del taller</h3>
              <p className="mt-0.5 text-xs text-zinc-400">
                Crea cuentas para tus mecánicos o personal de recepción y controla su acceso.
              </p>
            </div>
            <button
              type="button"
              onClick={() => setShowMemberModal(true)}
              className="flex h-10 items-center justify-center gap-2 rounded-xl bg-indigo-600 px-4 text-xs font-semibold text-white transition hover:bg-indigo-700"
            >
              <Icon name="plus" size={16} />
              Agregar miembro
            </button>
          </div>

          <div className="hidden overflow-x-auto md:block">
            <table className="w-full min-w-[660px] text-left">
              <thead className="bg-zinc-50 text-[10px] font-semibold uppercase tracking-wider text-zinc-400">
                <tr>
                  <th className="px-6 py-4">Nombre</th>
                  <th className="px-4 py-4">Correo</th>
                  <th className="px-4 py-4">Rol</th>
                  <th className="px-4 py-4">Órdenes activas</th>
                  <th className="px-4 py-4">Estado</th>
                  <th className="px-6 py-4 text-right">Acciones</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-100">
                {filteredMembers.map((m) => {
                  const assignedCount = orders.filter(
                    (o) =>
                      String(o.mechanic_id) === String(m.id) &&
                      !['completed', 'cancelled'].includes(o.effectiveStatus)
                  ).length
                  const isSelf = String(m.id) === String(currentUser?.id)

                  return (
                    <tr key={m.id} className="hover:bg-zinc-50/70">
                      <td className="px-6 py-4 text-sm font-semibold text-zinc-800">{m.name}</td>
                      <td className="px-4 py-4 text-xs text-zinc-500">{m.email}</td>
                      <td className="px-4 py-4 text-xs text-zinc-600">
                        {ROLE_LABELS[m.role] || m.role}
                      </td>
                      <td className="px-4 py-4 text-xs text-zinc-600">
                        {m.role === 'mechanic' ? `${assignedCount} activas` : '—'}
                      </td>
                      <td className="px-4 py-4">
                        <span
                          className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
                            m.is_active
                              ? 'bg-emerald-50 text-emerald-700'
                              : 'bg-zinc-100 text-zinc-500'
                          }`}
                        >
                          {m.is_active ? 'Activo' : 'Desactivado'}
                        </span>
                      </td>
                      <td className="px-6 py-4 text-right">
                        {m.is_active && !isSelf && m.role !== 'owner' ? (
                          <button
                            type="button"
                            onClick={() => handleDeactivateMember(m.id)}
                            className="rounded-lg border border-zinc-200 px-3 py-1.5 text-xs font-semibold text-zinc-600 transition hover:border-red-200 hover:bg-red-50 hover:text-red-600"
                          >
                            Desactivar
                          </button>
                        ) : (
                          <span className="text-[11px] text-zinc-400">{isSelf ? 'Tu cuenta' : '—'}</span>
                        )}
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>

          <div className="divide-y divide-zinc-100 md:hidden">
            {filteredMembers.map((m) => {
              const isSelf = String(m.id) === String(currentUser?.id)
              return (
                <div key={m.id} className="flex items-center justify-between gap-3 p-4">
                  <div className="min-w-0">
                    <p className="truncate text-sm font-semibold text-zinc-900">{m.name}</p>
                    <p className="truncate text-xs text-zinc-500">
                      {ROLE_LABELS[m.role] || m.role} · {m.email}
                    </p>
                  </div>
                  <div className="flex shrink-0 items-center gap-2">
                    <span
                      className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
                        m.is_active
                          ? 'bg-emerald-50 text-emerald-700'
                          : 'bg-zinc-100 text-zinc-500'
                      }`}
                    >
                      {m.is_active ? 'Activo' : 'Inactivo'}
                    </span>
                    {m.is_active && !isSelf && m.role !== 'owner' && (
                      <button
                        type="button"
                        onClick={() => handleDeactivateMember(m.id)}
                        className="rounded-lg border border-zinc-200 px-2.5 py-1 text-[11px] font-semibold text-red-600"
                      >
                        Baja
                      </button>
                    )}
                  </div>
                </div>
              )
            })}
          </div>
        </section>
      )
    }

    return null
  }

  return (
    <div className="min-h-screen w-full bg-[#f7f8fa] pb-20 text-zinc-800 md:flex md:pb-0">
      {toast && (
        <div
          className={`fixed bottom-20 left-4 right-4 z-[120] flex items-center justify-center gap-2 rounded-xl px-4 py-3 text-xs font-semibold text-white shadow-xl sm:bottom-5 sm:left-auto sm:right-5 ${
            toast.tone === 'error' ? 'bg-red-600' : 'bg-zinc-900'
          }`}
        >
          <Icon name={toast.tone === 'error' ? 'alert' : 'check'} size={16} className={toast.tone === 'error' ? 'text-white' : 'text-emerald-400'} />
          {toast.text}
        </div>
      )}

      {(showNotifications || showProfile) && (
        <div
          className="fixed inset-0 z-20"
          onClick={() => {
            setShowNotifications(false)
            setShowProfile(false)
          }}
        />
      )}

      {mobileMenu && (
        <button
          type="button"
          aria-label="Cerrar menú"
          onClick={() => setMobileMenu(false)}
          className="fixed inset-0 z-40 bg-zinc-950/40 backdrop-blur-[2px] md:hidden"
        />
      )}

      <aside
        onMouseEnter={() => setSidebarExpanded(true)}
        onMouseLeave={() => setSidebarExpanded(false)}
        className={`fixed inset-y-0 left-0 z-50 flex flex-col border-r border-zinc-200/80 bg-white transition-all duration-300 md:sticky md:top-0 md:h-screen ${
          mobileMenu ? 'w-[260px] translate-x-0' : 'w-[260px] -translate-x-full md:translate-x-0'
        } ${!mobileMenu && !sidebarExpanded ? 'md:w-[76px]' : 'md:w-[260px]'}`}
      >
        <div className="flex h-[72px] shrink-0 items-center justify-between border-b border-zinc-100 px-5">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-zinc-900 text-white">
              <Icon name="wrench" size={21} />
            </div>
            {(sidebarExpanded || mobileMenu) && (
              <div className="overflow-hidden whitespace-nowrap">
                <h1 className="truncate text-[17px] font-bold tracking-tight text-zinc-900">
                  {workshopTitle}
                </h1>
                <p className="text-[10px] font-medium tracking-[0.14em] text-zinc-400">
                  WORKSHOP MANAGEMENT
                </p>
              </div>
            )}
          </div>
          {mobileMenu && (
            <button
              type="button"
              onClick={() => setMobileMenu(false)}
              className="rounded-lg p-1.5 text-zinc-400 hover:bg-zinc-100 md:hidden"
            >
              <Icon name="close" size={18} />
            </button>
          )}
        </div>

        <div className="px-3 pt-6">
          {(sidebarExpanded || mobileMenu) && (
            <p className="mb-3 px-3 text-[10px] font-semibold uppercase tracking-[0.16em] text-zinc-400">
              Menú principal
            </p>
          )}

          <nav className="space-y-1">
            {visibleNavigation.map((item) => {
              const active = activePage === item.name
              const expanded = sidebarExpanded || mobileMenu

              return (
                <button
                  key={item.name}
                  type="button"
                  onClick={() => openPage(item.name)}
                  title={!expanded ? item.name : undefined}
                  className={`flex w-full items-center gap-3 rounded-xl px-3 py-3 text-left text-[13px] font-medium transition-all ${
                    active
                      ? 'bg-zinc-900 text-white shadow-sm'
                      : 'text-zinc-500 hover:bg-zinc-50 hover:text-zinc-900'
                  }`}
                >
                  <Icon name={item.icon} size={19} className="shrink-0" />
                  {expanded && <span className="whitespace-nowrap">{item.name}</span>}
                  {item.name === 'Presupuestos' && pendingAdminRevisions.length > 0 && expanded && (
                    <span className="ml-auto rounded-full bg-amber-500 px-2 py-0.5 text-[10px] font-bold text-white">
                      {pendingAdminRevisions.length}
                    </span>
                  )}
                  {active && expanded && item.name !== 'Presupuestos' && (
                    <span className="ml-auto h-1.5 w-1.5 rounded-full bg-indigo-400" />
                  )}
                </button>
              )
            })}
          </nav>
        </div>

        <div className="relative mt-auto p-3">
          {showProfile && (sidebarExpanded || mobileMenu) && (
            <div className="mb-2 rounded-2xl border border-zinc-200 bg-white p-3 shadow-lg">
              <p className="px-1 text-[10px] font-semibold uppercase tracking-wider text-zinc-400">
                Sesión activa
              </p>
              <p className="mt-1 truncate px-1 text-xs font-medium text-zinc-700">
                {currentUser?.email}
              </p>
              <button
                type="button"
                onClick={handleLogout}
                className="mt-3 flex w-full items-center justify-center gap-2 rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-xs font-semibold text-red-600 transition hover:bg-red-100"
              >
                <Icon name="logout" size={14} />
                Cerrar sesión
              </button>
            </div>
          )}

          <button
            type="button"
            onClick={() => setShowProfile((prev) => !prev)}
            className="flex w-full items-center gap-3 rounded-xl p-2 text-left transition hover:bg-zinc-50"
          >
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-indigo-50 text-xs font-bold text-indigo-700">
              {getInitials(userName)}
            </div>
            {(sidebarExpanded || mobileMenu) && (
              <>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-xs font-semibold text-zinc-800">{userName}</p>
                  <p className="truncate text-[11px] text-zinc-400">
                    {ROLE_LABELS[currentUser?.role] || currentUser?.role}
                  </p>
                </div>
                <Icon name="more" size={17} className="text-zinc-400" />
              </>
            )}
          </button>
        </div>
      </aside>

      <div className="min-w-0 flex-1">
        <header className="sticky top-0 z-30 flex h-16 items-center justify-between gap-2 border-b border-zinc-200/80 bg-white/95 px-4 backdrop-blur-xl sm:h-[76px] sm:px-8">
          <div className="flex min-w-0 items-center gap-2.5">
            <button
              type="button"
              onClick={() => setMobileMenu(true)}
              className="rounded-xl border border-zinc-200/80 p-2 text-zinc-600 hover:bg-zinc-100 md:hidden"
              aria-label="Abrir menú"
            >
              <Icon name="menu" size={19} />
            </button>
            <div className="min-w-0">
              <p className="truncate text-[10px] font-medium text-zinc-400 sm:text-[11px]">
                {ROLE_LABELS[currentUser?.role] || 'Taller'} · {userName}
              </p>
              <h2 className="truncate text-base font-semibold tracking-tight text-zinc-900 sm:text-xl">
                {activePage}
              </h2>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <label className="flex h-9 items-center gap-2 rounded-xl border border-zinc-200 bg-zinc-50/70 px-2.5 transition focus-within:border-indigo-400 focus-within:bg-white sm:h-10 sm:px-3">
              <Icon name="search" size={15} className="text-zinc-400" />
              <input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Buscar..."
                className="w-20 bg-transparent text-xs outline-none placeholder:text-zinc-400 sm:w-36 lg:w-44"
              />
              {search && (
                <button type="button" onClick={() => setSearch('')} aria-label="Limpiar búsqueda">
                  <Icon name="close" size={13} className="text-zinc-400" />
                </button>
              )}
            </label>

            <button
              type="button"
              onClick={() => loadWorkspaceData(true)}
              aria-label="Actualizar datos"
              className="flex h-9 w-9 items-center justify-center rounded-xl border border-zinc-200 text-zinc-500 transition hover:bg-zinc-50 sm:h-10 sm:w-10"
            >
              <Icon name="refresh" size={16} className={refreshing ? 'animate-spin' : ''} />
            </button>

            <div className="relative">
              <button
                type="button"
                onClick={() => {
                  setShowNotifications((prev) => !prev)
                  setShowProfile(false)
                }}
                aria-label="Notificaciones"
                className={`relative flex h-9 w-9 items-center justify-center rounded-xl border transition sm:h-10 sm:w-10 ${
                  showNotifications
                    ? 'border-indigo-200 bg-indigo-50 text-indigo-600'
                    : 'border-zinc-200 text-zinc-500 hover:bg-zinc-50'
                }`}
              >
                <Icon name="bell" size={17} />
                {(unreadNotificationsCount > 0 || (isAdmin && pendingAdminRevisions.length > 0)) && (
                  <span className="absolute right-2 top-2 h-1.5 w-1.5 rounded-full bg-red-500 ring-2 ring-white" />
                )}
              </button>

              {showNotifications && (
                <div className="fixed inset-x-4 top-20 z-50 rounded-2xl border border-zinc-200 bg-white p-4 shadow-xl sm:absolute sm:inset-x-auto sm:right-0 sm:top-12 sm:w-[320px]">
                  <div className="flex items-center justify-between border-b border-zinc-100 pb-2.5">
                    <h3 className="text-sm font-semibold">Notificaciones</h3>
                    {unreadNotificationsCount > 0 && (
                      <button
                        type="button"
                        onClick={handleMarkAllRead}
                        className="text-[11px] font-semibold text-indigo-600 hover:underline"
                      >
                        Marcar leídas
                      </button>
                    )}
                  </div>
                  <div className="mt-3 max-h-72 space-y-2 overflow-y-auto">
                    {isAdmin &&
                      pendingAdminRevisions.map((rev) => (
                        <div
                          key={`rev-${rev.id}`}
                          onClick={() => {
                            setShowNotifications(false)
                            openPage('Presupuestos')
                          }}
                          className="flex cursor-pointer gap-3 rounded-lg bg-amber-50/70 p-2.5 hover:bg-amber-50"
                        >
                          <span className="mt-1 h-2 w-2 shrink-0 rounded-full bg-amber-500" />
                          <div>
                            <p className="text-xs font-semibold text-zinc-800">
                              Presupuesto v{rev.version} por confirmar
                            </p>
                            <p className="mt-0.5 text-[11px] text-zinc-500">
                              OT-{rev.orderId} · {formatRD(rev.total_amount)}
                            </p>
                          </div>
                        </div>
                      ))}

                    {notifications.map((n) => (
                      <button
                        key={n.id}
                        type="button"
                        onClick={() => !n.is_read && handleMarkNotificationRead(n.id)}
                        className={`w-full rounded-lg p-2.5 text-left transition ${
                          n.is_read ? 'hover:bg-zinc-50' : 'bg-indigo-50/60 hover:bg-indigo-50'
                        }`}
                      >
                        <p className="text-xs font-semibold text-zinc-800">{n.title}</p>
                        <p className="mt-0.5 text-[11px] text-zinc-500">{n.message}</p>
                        <p className="mt-1 text-[10px] text-zinc-400">{formatDate(n.created_at)}</p>
                      </button>
                    ))}

                    {notifications.length === 0 && (!isAdmin || pendingAdminRevisions.length === 0) && (
                      <p className="py-4 text-center text-xs text-zinc-400">
                        Sin notificaciones pendientes.
                      </p>
                    )}
                  </div>
                </div>
              )}
            </div>

            {isAdmin && (
              <button
                type="button"
                onClick={() => setShowCreateModal(true)}
                className="flex h-9 items-center gap-1.5 rounded-xl bg-zinc-900 px-3 text-xs font-semibold text-white transition hover:bg-indigo-700 sm:h-10 sm:px-4"
              >
                <Icon name="plus" size={16} />
                <span className="hidden sm:inline">Registrar ingreso</span>
              </button>
            )}
          </div>
        </header>

        <main className="mx-auto max-w-[1600px] space-y-5 p-4 sm:space-y-7 sm:p-8">
          {loadError && (
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-red-200 bg-red-50 p-4 text-xs text-red-700">
              <span className="font-medium">{loadError}</span>
              <button
                type="button"
                onClick={() => loadWorkspaceData(false)}
                className="rounded-lg bg-red-600 px-3 py-1.5 font-semibold text-white hover:bg-red-700"
              >
                Reintentar
              </button>
            </div>
          )}

          {renderSection()}

          <footer className="hidden justify-between border-t border-zinc-200/70 pt-5 text-[11px] text-zinc-400 sm:flex">
            <span>{workshopTitle} · Gestión inteligente del taller</span>
            <span>Panel operativo · {new Date().getFullYear()}</span>
          </footer>
        </main>
      </div>

      <nav className="fixed inset-x-0 bottom-0 z-30 flex h-16 items-center justify-around border-t border-zinc-200 bg-white/95 px-2 backdrop-blur-lg md:hidden">
        {[
          { name: 'Resumen', label: 'Inicio', icon: 'grid' },
          { name: 'Órdenes de trabajo', label: 'Órdenes', icon: 'clipboard' },
          { name: 'Presupuestos', label: 'Cotizaciones', icon: 'dollar', badge: pendingAdminRevisions.length },
          { name: 'Vehículos', label: 'Vehículos', icon: 'car' }
        ].map((item) => {
          const active = activePage === item.name
          return (
            <button
              key={item.name}
              type="button"
              onClick={() => openPage(item.name)}
              className={`relative flex flex-1 flex-col items-center justify-center gap-1 py-1 text-[10px] font-semibold transition ${
                active ? 'text-indigo-600' : 'text-zinc-400'
              }`}
            >
              <Icon name={item.icon} size={19} />
              <span>{item.label}</span>
              {item.badge > 0 && (
                <span className="absolute right-4 top-0.5 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-amber-500 px-1 text-[9px] font-bold text-white">
                  {item.badge}
                </span>
              )}
            </button>
          )
        })}
        <button
          type="button"
          onClick={() => setMobileMenu(true)}
          className="flex flex-1 flex-col items-center justify-center gap-1 py-1 text-[10px] font-semibold text-zinc-400"
        >
          <Icon name="menu" size={19} />
          <span>Más</span>
        </button>
      </nav>

      {selectedOrder && (
        <div className="fixed inset-0 z-[100] flex items-end justify-center bg-zinc-950/50 backdrop-blur-sm sm:items-center sm:p-4">
          <div className="flex max-h-[92vh] w-full max-w-2xl flex-col overflow-hidden rounded-t-3xl border border-zinc-200 bg-white shadow-2xl sm:max-h-[90vh] sm:rounded-2xl">
            <div className="flex items-start justify-between gap-3 border-b border-zinc-100 p-4 sm:p-6">
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-xs font-bold uppercase tracking-wider text-indigo-600">
                    OT-{selectedOrder.id}
                  </span>
                  <StatusBadge status={selectedOrder.effectiveStatus} />
                  <span
                    className={`rounded-full px-2 py-0.5 text-[10px] font-semibold ${
                      selectedOrder.hasPortalAccount
                        ? 'bg-indigo-50 text-indigo-700'
                        : 'bg-emerald-50 text-emerald-700'
                    }`}
                  >
                    {selectedOrder.hasPortalAccount ? 'Portal Mechanic' : 'Canal WhatsApp'}
                  </span>
                </div>
                <h2 className="mt-1.5 truncate text-base font-semibold tracking-tight text-zinc-900 sm:text-xl">
                  {selectedOrder.brand} {selectedOrder.model}{' '}
                  {selectedOrder.year ? `(${selectedOrder.year})` : ''} · {selectedOrder.plate}
                </h2>
                <p className="mt-0.5 truncate text-xs text-zinc-400">
                  {selectedOrder.customer_name}
                  {selectedOrder.customer_phone ? ` (${selectedOrder.customer_phone})` : ''} · Mecánico:{' '}
                  {selectedOrder.mechanic_name || 'Sin asignar'}
                </p>
              </div>
              <button
                type="button"
                onClick={() => {
                  setSelectedOrderId(null)
                  setQuoteItemsList([])
                  setNoteDraft('')
                }}
                className="shrink-0 rounded-xl bg-zinc-100 p-2 text-zinc-500 transition hover:bg-zinc-200"
              >
                <Icon name="close" size={18} />
              </button>
            </div>

            <div className="grid grid-cols-3 border-b border-zinc-100 bg-zinc-50/70 px-2 sm:px-6">
              {[
                { id: 'operativo', label: 'Diagnóstico' },
                { id: 'presupuesto', label: `Presupuesto (${orderBudgets.length})` },
                { id: 'pagos', label: `Pagos (${orderPaymentsData.payments?.length || 0})` }
              ].map((t) => (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => setDetailTab(t.id)}
                  className={`border-b-2 py-3 text-center text-xs font-semibold transition ${
                    detailTab === t.id
                      ? 'border-indigo-600 text-indigo-600'
                      : 'border-transparent text-zinc-500 hover:text-zinc-800'
                  }`}
                >
                  {t.label}
                </button>
              ))}
            </div>

            <div className="flex-1 space-y-4 overflow-y-auto p-4 sm:space-y-5 sm:p-6">
              {detailTab === 'operativo' && (
                <>
                  <div className="rounded-2xl border border-zinc-200/80 bg-zinc-50/60 p-4">
                    <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
                      <div>
                        <p className="text-xs font-semibold text-zinc-800">Estado técnico del vehículo</p>
                        <p className="mt-0.5 text-[11px] text-zinc-500">
                          {SESSION_STATUS_META[selectedOrder.effectiveStatus]?.description}
                        </p>
                      </div>
                      <RepairStageStepper status={selectedOrder.effectiveStatus} />
                    </div>

                    {canExecuteTechnicalWork(selectedOrder) ? (
                      (ALLOWED_TRANSITIONS[selectedOrder.effectiveStatus] || []).length > 0 && (
                        <div className="mt-4 border-t border-zinc-200/70 pt-3">
                          <p className="mb-2 text-[11px] font-semibold text-zinc-500">
                            Cambiar etapa del vehículo:
                          </p>
                          <div className="grid grid-cols-2 gap-2 sm:flex sm:flex-wrap">
                            {ALLOWED_TRANSITIONS[selectedOrder.effectiveStatus].map((nextSt) => (
                              <button
                                key={nextSt}
                                type="button"
                                disabled={savingStatus}
                                onClick={() => handleStatusTransition(selectedOrder, nextSt)}
                                className="h-10 rounded-xl border border-zinc-200 bg-white px-3 text-xs font-semibold text-zinc-700 transition hover:border-indigo-300 hover:bg-indigo-50 hover:text-indigo-700 disabled:opacity-50"
                              >
                                → {SESSION_STATUS_META[nextSt]?.label}
                              </button>
                            ))}
                          </div>
                        </div>
                      )
                    ) : (
                      <div className="mt-3 space-y-3 border-t border-zinc-200/60 pt-3">
                        <div className="flex items-center gap-1.5 text-[11px] text-zinc-400">
                          <Icon name="lock" size={12} />
                          <span>
                            Control técnico exclusivo del mecánico asignado ({selectedOrder.mechanic_name || 'Sin asignar'}).
                          </span>
                        </div>

                        {isAdmin && !['completed', 'cancelled'].includes(selectedOrder.effectiveStatus) && (
                          <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
                            <select
                              value={selectedOrder.latestSession?.mechanic_id ?? selectedOrder.mechanic_id ?? ''}
                              disabled={savingStatus}
                              onChange={(e) => handleReassignMechanic(selectedOrder, e.target.value)}
                              className="h-10 flex-1 rounded-xl border border-zinc-200 bg-white px-3 text-xs outline-none focus:border-indigo-500"
                            >
                              <option value="">Asignar mecánico...</option>
                              {activeMechanics.map((m) => (
                                <option key={m.id} value={m.id}>
                                  {m.name}
                                </option>
                              ))}
                            </select>

                            {ALLOWED_TRANSITIONS[selectedOrder.effectiveStatus]?.includes('cancelled') && (
                              <button
                                type="button"
                                disabled={savingStatus}
                                onClick={() => handleStatusTransition(selectedOrder, 'cancelled')}
                                className="h-10 rounded-xl border border-red-200 bg-red-50 px-4 text-xs font-semibold text-red-600 hover:bg-red-100"
                              >
                                Cancelar orden
                              </button>
                            )}
                          </div>
                        )}
                      </div>
                    )}
                  </div>

                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                    <div className="rounded-xl border border-zinc-200/80 p-3.5">
                      <p className="text-[10px] font-semibold uppercase tracking-wider text-zinc-400">
                        Solicitud de ingreso (Recepción)
                      </p>
                      <p className="mt-1.5 text-xs leading-relaxed text-zinc-700">
                        {selectedOrder.description}
                      </p>
                    </div>
                    <div className="rounded-xl border border-zinc-200/80 p-3.5">
                      <p className="text-[10px] font-semibold uppercase tracking-wider text-zinc-400">
                        Diagnóstico técnico ({selectedOrder.mechanic_name || 'Sin asignar'})
                      </p>
                      <p className="mt-1.5 text-xs leading-relaxed text-zinc-700">
                        {selectedOrder.diagnosis}
                      </p>
                    </div>
                  </div>

                  {(canExecuteTechnicalWork(selectedOrder) || isAdmin) &&
                    !['completed', 'cancelled'].includes(selectedOrder.effectiveStatus) && (
                      <form onSubmit={handleSaveDiagnosis} className="space-y-2">
                        <label className="block text-xs font-semibold text-zinc-700">
                          Actualizar diagnóstico o nota técnica
                        </label>
                        <div className="flex flex-col gap-2 sm:flex-row">
                          <input
                            type="text"
                            value={noteDraft}
                            onChange={(e) => setNoteDraft(e.target.value)}
                            placeholder="Describe el diagnóstico encontrado..."
                            className="h-11 flex-1 rounded-xl border border-zinc-200 px-3 text-xs outline-none focus:border-indigo-500"
                          />
                          <button
                            type="submit"
                            disabled={savingNote || !noteDraft.trim()}
                            className="h-11 rounded-xl bg-zinc-900 px-4 text-xs font-semibold text-white hover:bg-indigo-600 disabled:opacity-50"
                          >
                            {savingNote ? 'Guardando...' : 'Guardar diagnóstico'}
                          </button>
                        </div>
                      </form>
                    )}
                </>
              )}

              {detailTab === 'presupuesto' && (
                <>
                  <div className="grid grid-cols-3 gap-2.5 rounded-2xl bg-zinc-50 p-3.5">
                    <div>
                      <p className="text-[11px] font-semibold text-indigo-600">Total autorizado</p>
                      <p className="mt-0.5 text-sm font-bold text-indigo-600">
                        {formatRD(orderPaymentsData.summary?.total_authorized)}
                      </p>
                    </div>
                    <div>
                      <p className="text-[11px] text-zinc-500">Pagado</p>
                      <p className="mt-0.5 text-sm font-semibold text-zinc-800">
                        {formatRD(orderPaymentsData.summary?.total_paid)}
                      </p>
                    </div>
                    <div>
                      <p className="text-[11px] text-emerald-700">Balance pend.</p>
                      <p className="mt-0.5 text-sm font-bold text-emerald-700">
                        {formatRD(orderPaymentsData.summary?.balance)}
                      </p>
                    </div>
                  </div>

                  {detailLoading ? (
                    <div className="space-y-2">
                      <div className="h-20 animate-pulse rounded-xl bg-zinc-100" />
                      <div className="h-20 animate-pulse rounded-xl bg-zinc-100" />
                    </div>
                  ) : (
                    <div className="space-y-3">
                      <p className="text-xs font-semibold text-zinc-800">
                        Revisiones de presupuesto
                      </p>
                      {orderBudgets.map((rev) => {
                        const waUrl = buildWhatsAppUrl(
                          selectedOrder.customer_phone,
                          buildBudgetWhatsAppMessage(workshopTitle, selectedOrder, rev)
                        )
                        const isBusy = processingBudgetId === rev.id

                        return (
                          <div key={rev.id} className="rounded-xl border border-zinc-200/80 p-4 text-xs">
                            <div className="flex flex-wrap items-center justify-between gap-2">
                              <div className="flex items-center gap-2">
                                <span className="font-bold text-zinc-900">Presupuesto v{rev.version}</span>
                                <BudgetBadge status={rev.status} />
                              </div>
                              <span className="text-sm font-bold text-zinc-900">
                                {formatRD(rev.total_amount)}
                              </span>
                            </div>
                            <p className="mt-1 text-[11px] text-zinc-400">
                              Por {rev.created_by_name} · {formatDate(rev.created_at)}
                            </p>

                            {(rev.items || []).length > 0 && (
                              <div className="mt-3 divide-y divide-zinc-100 border-t border-zinc-100 pt-2">
                                {rev.items.map((item) => (
                                  <div key={item.id} className="flex items-center justify-between py-1.5">
                                    <span className="text-zinc-700">
                                      {item.description}{' '}
                                      <span className="text-zinc-400">
                                        ({ITEM_TYPE_LABELS[item.item_type] || item.item_type} × {item.quantity})
                                      </span>
                                    </span>
                                    <span className="font-semibold text-zinc-900">
                                      {formatRD(item.total_price)}
                                    </span>
                                  </div>
                                ))}
                              </div>
                            )}

                            {isAdmin && rev.status === 'pending_admin' && (
                              <div className="mt-3 grid grid-cols-2 gap-2 border-t border-zinc-100 pt-3 sm:flex sm:justify-end">
                                <button
                                  type="button"
                                  disabled={isBusy}
                                  onClick={() => handleAdminBudgetReview(rev.id, 'rejected', selectedOrder.id)}
                                  className="h-9 rounded-lg border border-zinc-200 px-3 text-[11px] font-semibold text-zinc-600 hover:bg-red-50 hover:text-red-600 disabled:opacity-50"
                                >
                                  Devolver
                                </button>
                                <button
                                  type="button"
                                  disabled={isBusy}
                                  onClick={() => handleAdminBudgetReview(rev.id, 'approved', selectedOrder.id)}
                                  className="h-9 rounded-lg bg-zinc-900 px-3 text-[11px] font-semibold text-white hover:bg-indigo-600 disabled:opacity-50"
                                >
                                  Confirmar y enviar al cliente
                                </button>
                              </div>
                            )}

                            {isAdmin && rev.status === 'pending_client' && (
                              <div className="mt-3 border-t border-zinc-100 pt-3">
                                {!selectedOrder.hasPortalAccount ? (
                                  <div className="space-y-2.5 rounded-xl border border-emerald-200/80 bg-emerald-50/50 p-3">
                                    <div className="flex flex-wrap items-center justify-between gap-2">
                                      <div>
                                        <p className="text-[11px] font-semibold text-emerald-950">
                                          Cliente sin cuenta (Canal WhatsApp)
                                        </p>
                                        <p className="text-[10px] text-emerald-800">
                                          Envía el desglose por WhatsApp y registra aquí su decisión.
                                        </p>
                                      </div>
                                      {waUrl ? (
                                        <a
                                          href={waUrl}
                                          target="_blank"
                                          rel="noopener noreferrer"
                                          className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-emerald-600 px-3 text-[11px] font-semibold text-white hover:bg-emerald-700"
                                        >
                                          <Icon name="message" size={14} />
                                          Enviar por WhatsApp
                                        </a>
                                      ) : (
                                        <span className="text-[11px] font-medium text-amber-700">
                                          Sin número válido
                                        </span>
                                      )}
                                    </div>

                                    <div className="grid grid-cols-2 gap-2 sm:flex sm:justify-end">
                                      <button
                                        type="button"
                                        disabled={isBusy}
                                        onClick={() =>
                                          handleExternalBudgetResponse(rev.id, 'rejected', selectedOrder.id)
                                        }
                                        className="h-9 rounded-lg border border-red-200 bg-white px-3 text-[11px] font-semibold text-red-600 hover:bg-red-50 disabled:opacity-50"
                                      >
                                        Registrar rechazo
                                      </button>
                                      <button
                                        type="button"
                                        disabled={isBusy}
                                        onClick={() =>
                                          handleExternalBudgetResponse(rev.id, 'approved', selectedOrder.id)
                                        }
                                        className="h-9 rounded-lg bg-zinc-900 px-3 text-[11px] font-semibold text-white hover:bg-emerald-700 disabled:opacity-50"
                                      >
                                        Cliente aprobó (WhatsApp)
                                      </button>
                                    </div>
                                  </div>
                                ) : (
                                  <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-blue-50/70 px-3 py-2 text-[11px] text-blue-800">
                                    <span>Esperando aprobación del cliente desde su portal Mechanic.</span>
                                    {waUrl && (
                                      <a
                                        href={waUrl}
                                        target="_blank"
                                        rel="noopener noreferrer"
                                        className="inline-flex items-center gap-1 font-semibold text-emerald-700 hover:underline"
                                      >
                                        <Icon name="message" size={13} />
                                        Avisar por WhatsApp
                                      </a>
                                    )}
                                  </div>
                                )}
                              </div>
                            )}
                          </div>
                        )
                      })}

                      {orderBudgets.length === 0 && (
                        <p className="py-4 text-center text-xs text-zinc-400">
                          Aún no hay presupuestos creados para esta orden.
                        </p>
                      )}
                    </div>
                  )}

                  {canCreateBudget(selectedOrder) && (
                    <form
                      onSubmit={handleSubmitBudgetRevision}
                      className="space-y-3 rounded-xl border border-zinc-200/80 bg-zinc-50/50 p-4"
                    >
                      <p className="text-xs font-semibold text-zinc-800">
                        Crear nueva revisión de presupuesto
                      </p>

                      <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-12">
                        <select
                          value={quoteItemDraft.item_type}
                          onChange={(e) =>
                            setQuoteItemDraft((p) => ({ ...p, item_type: e.target.value }))
                          }
                          className="h-10 rounded-xl border border-zinc-200 bg-white px-3 text-xs outline-none sm:col-span-3"
                        >
                          <option value="part">Repuesto</option>
                          <option value="labor">Mano de obra</option>
                          <option value="service">Servicio</option>
                        </select>
                        <input
                          type="text"
                          placeholder="Descripción del ítem"
                          value={quoteItemDraft.description}
                          onChange={(e) =>
                            setQuoteItemDraft((p) => ({ ...p, description: e.target.value }))
                          }
                          className="h-10 rounded-xl border border-zinc-200 bg-white px-3 text-xs outline-none focus:border-indigo-500 sm:col-span-5"
                        />
                        <input
                          type="number"
                          min="1"
                          step="1"
                          placeholder="Cant."
                          value={quoteItemDraft.quantity}
                          onChange={(e) =>
                            setQuoteItemDraft((p) => ({ ...p, quantity: e.target.value }))
                          }
                          className="h-10 rounded-xl border border-zinc-200 bg-white px-3 text-xs outline-none focus:border-indigo-500 sm:col-span-2"
                        />
                        <input
                          type="number"
                          min="0"
                          step="0.01"
                          placeholder="Precio"
                          value={quoteItemDraft.unit_price}
                          onChange={(e) =>
                            setQuoteItemDraft((p) => ({ ...p, unit_price: e.target.value }))
                          }
                          className="h-10 rounded-xl border border-zinc-200 bg-white px-3 text-xs outline-none focus:border-indigo-500 sm:col-span-2"
                        />
                      </div>

                      <button
                        type="button"
                        onClick={handleAddQuoteDraftItem}
                        className="h-9 rounded-xl border border-zinc-200 bg-white px-3 text-xs font-semibold text-zinc-700 hover:bg-zinc-100"
                      >
                        + Agregar ítem a la lista
                      </button>

                      {quoteItemsList.length > 0 && (
                        <div className="space-y-1.5 rounded-xl border border-zinc-200 bg-white p-3 text-xs">
                          {quoteItemsList.map((item) => (
                            <div key={item.id} className="flex items-center justify-between gap-2">
                              <span className="truncate text-zinc-700">
                                {item.description} ({ITEM_TYPE_LABELS[item.item_type]} × {item.quantity})
                              </span>
                              <div className="flex shrink-0 items-center gap-2">
                                <span className="font-semibold text-zinc-900">
                                  {formatRD(item.quantity * item.unit_price)}
                                </span>
                                <button
                                  type="button"
                                  onClick={() =>
                                    setQuoteItemsList((prev) => prev.filter((x) => x.id !== item.id))
                                  }
                                  className="text-zinc-400 hover:text-red-600"
                                >
                                  <Icon name="trash" size={14} />
                                </button>
                              </div>
                            </div>
                          ))}
                          <div className="flex justify-between border-t border-zinc-100 pt-2 font-bold text-zinc-900">
                            <span>Subtotal lista</span>
                            <span>{formatRD(quoteDraftSubtotal)}</span>
                          </div>
                        </div>
                      )}

                      <button
                        type="submit"
                        disabled={submittingBudget}
                        className="h-10 w-full rounded-xl bg-indigo-600 text-xs font-semibold text-white transition hover:bg-indigo-700 disabled:opacity-50"
                      >
                        {submittingBudget
                          ? 'Enviando presupuesto...'
                          : 'Enviar presupuesto a Administración'}
                      </button>
                    </form>
                  )}
                </>
              )}

              {detailTab === 'pagos' && (
                <>
                  <div className="grid grid-cols-3 gap-2.5 rounded-2xl bg-zinc-50 p-3.5">
                    <div>
                      <p className="text-[11px] text-zinc-500">Autorizado</p>
                      <p className="mt-0.5 text-sm font-bold text-zinc-900">
                        {formatRD(orderPaymentsData.summary?.total_authorized)}
                      </p>
                    </div>
                    <div>
                      <p className="text-[11px] text-emerald-700">Pagado</p>
                      <p className="mt-0.5 text-sm font-bold text-emerald-700">
                        {formatRD(orderPaymentsData.summary?.total_paid)}
                      </p>
                    </div>
                    <div>
                      <p className="text-[11px] text-indigo-600">Pendiente</p>
                      <p className="mt-0.5 text-sm font-bold text-indigo-600">
                        {formatRD(orderPaymentsData.summary?.balance)}
                      </p>
                    </div>
                  </div>

                  {isAdmin && Number(orderPaymentsData.summary?.balance || 0) > 0 && (
                    <form onSubmit={handleRecordPayment} className="space-y-2 rounded-xl border border-zinc-200/80 p-4">
                      <p className="text-xs font-semibold text-zinc-800">
                        Registrar pago recibido del cliente
                      </p>
                      <div className="grid grid-cols-1 gap-2 sm:flex">
                        <input
                          type="number"
                          min="0.01"
                          step="0.01"
                          max={orderPaymentsData.summary?.balance}
                          required
                          placeholder="Monto recibido (RD$)"
                          value={paymentDraft.amount}
                          onChange={(e) => setPaymentDraft((p) => ({ ...p, amount: e.target.value }))}
                          className="h-10 flex-1 rounded-xl border border-zinc-200 px-3 text-xs outline-none focus:border-indigo-500"
                        />
                        <select
                          value={paymentDraft.payment_method}
                          onChange={(e) =>
                            setPaymentDraft((p) => ({ ...p, payment_method: e.target.value }))
                          }
                          className="h-10 rounded-xl border border-zinc-200 bg-white px-3 text-xs outline-none"
                        >
                          <option value="transfer">Transferencia</option>
                          <option value="cash">Efectivo</option>
                          <option value="card">Tarjeta</option>
                        </select>
                        <button
                          type="submit"
                          disabled={submittingPayment}
                          className="h-10 rounded-xl bg-zinc-900 px-4 text-xs font-semibold text-white hover:bg-emerald-600 disabled:opacity-50"
                        >
                          {submittingPayment ? 'Guardando...' : 'Confirmar pago'}
                        </button>
                      </div>
                    </form>
                  )}

                  <div className="space-y-2.5">
                    {(orderPaymentsData.payments || []).map((pay) => (
                      <div
                        key={pay.id}
                        className="flex items-center justify-between rounded-xl border border-zinc-100 p-3.5 text-xs"
                      >
                        <div>
                          <p className="font-semibold text-zinc-800">
                            {PAYMENT_METHOD_LABELS[pay.payment_method] || pay.payment_method}
                          </p>
                          <p className="mt-0.5 text-[11px] text-zinc-400">
                            Por {pay.recorded_by_name} · {formatDate(pay.created_at)}
                          </p>
                        </div>
                        <span className="text-sm font-bold text-emerald-700">
                          +{formatRD(pay.amount)}
                        </span>
                      </div>
                    ))}
                    {(orderPaymentsData.payments || []).length === 0 && (
                      <p className="py-6 text-center text-xs text-zinc-400">
                        Sin pagos registrados en esta orden todavía.
                      </p>
                    )}
                  </div>
                </>
              )}
            </div>
          </div>
        </div>
      )}

      {showCreateModal && isAdmin && (
        <div className="fixed inset-0 z-[100] flex items-end justify-center bg-zinc-950/50 backdrop-blur-sm sm:items-center sm:p-4">
          <div className="max-h-[92vh] w-full max-w-lg overflow-y-auto rounded-t-3xl border border-zinc-200 bg-white p-5 shadow-2xl sm:rounded-2xl sm:p-8">
            <div className="flex items-start justify-between">
              <div>
                <p className="text-xs font-semibold uppercase tracking-wider text-indigo-600">
                  Recepción de vehículo
                </p>
                <h2 className="mt-1 text-lg font-semibold tracking-tight text-zinc-900 sm:text-xl">
                  Registrar ingreso y asignar mecánico
                </h2>
              </div>
              <button
                type="button"
                onClick={resetCreateOrderModal}
                className="rounded-xl bg-zinc-100 p-2 text-zinc-500 transition hover:bg-zinc-200"
              >
                <Icon name="close" size={18} />
              </button>
            </div>

            <form onSubmit={handleCreateOrder} className="mt-5 space-y-4">
              {clients.length > 0 && (
                <div className="grid grid-cols-2 rounded-xl border border-zinc-200 bg-zinc-50 p-1">
                  <button
                    type="button"
                    onClick={() => {
                      setClientMode('new')
                      setVehicleMode('new')
                    }}
                    className={`rounded-lg py-2 text-xs font-semibold transition ${
                      clientMode === 'new' ? 'bg-white text-zinc-900 shadow-sm' : 'text-zinc-500'
                    }`}
                  >
                    Cliente nuevo
                  </button>
                  <button
                    type="button"
                    onClick={() => setClientMode('existing')}
                    className={`rounded-lg py-2 text-xs font-semibold transition ${
                      clientMode === 'existing' ? 'bg-white text-zinc-900 shadow-sm' : 'text-zinc-500'
                    }`}
                  >
                    Cliente registrado
                  </button>
                </div>
              )}

              {clientMode === 'new' ? (
                <div className="space-y-3.5">
                  <div>
                    <p className="mb-1.5 text-xs font-semibold text-zinc-700">
                      ¿Cómo recibirá notificaciones y presupuestos?
                    </p>
                    <div className="grid grid-cols-2 gap-2">
                      <button
                        type="button"
                        onClick={() => setNewClientChannel('code')}
                        className={`rounded-xl border px-3 py-2.5 text-left transition ${
                          newClientChannel === 'code'
                            ? 'border-indigo-600 bg-indigo-50/70 text-indigo-950'
                            : 'border-zinc-200 bg-white text-zinc-600 hover:bg-zinc-50'
                        }`}
                      >
                        <p className="text-xs font-semibold">Con código Mechanic</p>
                        <p className="mt-0.5 text-[10px] text-zinc-500">Aprueba desde su portal</p>
                      </button>

                      <button
                        type="button"
                        onClick={() => {
                          setNewClientChannel('whatsapp')
                          setCustomerCode('')
                        }}
                        className={`rounded-xl border px-3 py-2.5 text-left transition ${
                          newClientChannel === 'whatsapp'
                            ? 'border-emerald-600 bg-emerald-50/70 text-emerald-950'
                            : 'border-zinc-200 bg-white text-zinc-600 hover:bg-zinc-50'
                        }`}
                      >
                        <p className="text-xs font-semibold">Sin cuenta (WhatsApp)</p>
                        <p className="mt-0.5 text-[10px] text-zinc-500">Envío directo por chat</p>
                      </button>
                    </div>
                  </div>

                  {newClientChannel === 'code' ? (
                    <div className="rounded-xl border border-indigo-100 bg-indigo-50/40 p-3.5">
                      <label className="mb-1.5 block text-xs font-semibold text-indigo-950">
                        Código único del cliente
                      </label>
                      <input
                        type="text"
                        required
                        value={customerCode}
                        onChange={(e) => setCustomerCode(e.target.value.toUpperCase())}
                        placeholder="Ej. MEC-8K4P9Q"
                        className="h-10 w-full rounded-xl border border-zinc-200 bg-white px-3 font-mono text-xs uppercase outline-none focus:border-indigo-500"
                      />
                      <p className="mt-1.5 text-[11px] text-zinc-500">
                        Se validará y vinculará automáticamente al registrar el ingreso.
                      </p>
                    </div>
                  ) : (
                    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                      <div>
                        <label className="mb-1 block text-xs font-semibold text-zinc-700">
                          Nombre del cliente
                        </label>
                        <input
                          type="text"
                          required
                          placeholder="Nombre completo"
                          value={newOrderForm.client_name}
                          onChange={(e) =>
                            setNewOrderForm((p) => ({ ...p, client_name: e.target.value }))
                          }
                          className="h-11 w-full rounded-xl border border-zinc-200 px-3 text-xs outline-none focus:border-indigo-500"
                        />
                      </div>
                      <div>
                        <label className="mb-1 block text-xs font-semibold text-zinc-700">
                          WhatsApp del cliente
                        </label>
                        <input
                          type="tel"
                          required
                          placeholder="Ej. 8095551234"
                          value={newOrderForm.client_phone}
                          onChange={(e) =>
                            setNewOrderForm((p) => ({ ...p, client_phone: e.target.value }))
                          }
                          className="h-11 w-full rounded-xl border border-zinc-200 px-3 text-xs outline-none focus:border-indigo-500"
                        />
                      </div>
                    </div>
                  )}
                </div>
              ) : (
                <div className="space-y-3">
                  <div>
                    <label className="mb-1 block text-xs font-semibold text-zinc-700">
                      Selecciona el cliente
                    </label>
                    <select
                      required
                      value={newOrderForm.existing_client_id}
                      onChange={(e) => {
                        const cid = e.target.value
                        const hasVehicles = vehicles.some((v) => String(v.customer_id) === String(cid))
                        setNewOrderForm((p) => ({
                          ...p,
                          existing_client_id: cid,
                          existing_vehicle_id: ''
                        }))
                        setVehicleMode(hasVehicles ? 'existing' : 'new')
                      }}
                      className="h-11 w-full rounded-xl border border-zinc-200 bg-white px-3 text-xs outline-none focus:border-indigo-500"
                    >
                      <option value="">Elegir cliente...</option>
                      {clients.map((c) => (
                        <option key={c.id} value={c.id}>
                          {c.name} ({c.plate})
                        </option>
                      ))}
                    </select>
                  </div>

                  {vehiclesForSelectedClient.length > 0 && (
                    <div className="flex items-center gap-4 text-xs">
                      <label className="flex cursor-pointer items-center gap-1.5 font-medium text-zinc-700">
                        <input
                          type="radio"
                          checked={vehicleMode === 'existing'}
                          onChange={() => setVehicleMode('existing')}
                        />
                        Vehículo existente
                      </label>
                      <label className="flex cursor-pointer items-center gap-1.5 font-medium text-zinc-700">
                        <input
                          type="radio"
                          checked={vehicleMode === 'new'}
                          onChange={() => setVehicleMode('new')}
                        />
                        Agregar nuevo vehículo
                      </label>
                    </div>
                  )}
                </div>
              )}

              {clientMode === 'existing' && vehicleMode === 'existing' ? (
                <div>
                  <label className="mb-1 block text-xs font-semibold text-zinc-700">Vehículo</label>
                  <select
                    required
                    value={newOrderForm.existing_vehicle_id}
                    onChange={(e) =>
                      setNewOrderForm((p) => ({ ...p, existing_vehicle_id: e.target.value }))
                    }
                    className="h-11 w-full rounded-xl border border-zinc-200 bg-white px-3 text-xs outline-none focus:border-indigo-500"
                  >
                    <option value="">Seleccionar vehículo...</option>
                    {vehiclesForSelectedClient.map((v) => (
                      <option key={v.id} value={v.id}>
                        {v.brand} {v.model} ({v.plate})
                      </option>
                    ))}
                  </select>
                </div>
              ) : (
                <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                  <div>
                    <label className="mb-1 block text-xs font-semibold text-zinc-700">Marca</label>
                    <input
                      type="text"
                      required
                      placeholder="Toyota"
                      value={newOrderForm.brand}
                      onChange={(e) => setNewOrderForm((p) => ({ ...p, brand: e.target.value }))}
                      className="h-11 w-full rounded-xl border border-zinc-200 px-3 text-xs outline-none focus:border-indigo-500"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-semibold text-zinc-700">Modelo</label>
                    <input
                      type="text"
                      required
                      placeholder="Corolla"
                      value={newOrderForm.model}
                      onChange={(e) => setNewOrderForm((p) => ({ ...p, model: e.target.value }))}
                      className="h-11 w-full rounded-xl border border-zinc-200 px-3 text-xs outline-none focus:border-indigo-500"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-semibold text-zinc-700">Año</label>
                    <input
                      type="number"
                      min="1950"
                      max={new Date().getFullYear() + 1}
                      placeholder="2022"
                      value={newOrderForm.year}
                      onChange={(e) => setNewOrderForm((p) => ({ ...p, year: e.target.value }))}
                      className="h-11 w-full rounded-xl border border-zinc-200 px-3 text-xs outline-none focus:border-indigo-500"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-semibold text-zinc-700">Matrícula</label>
                    <input
                      type="text"
                      required
                      placeholder="A912845"
                      value={newOrderForm.plate}
                      onChange={(e) => setNewOrderForm((p) => ({ ...p, plate: e.target.value }))}
                      className="h-11 w-full rounded-xl border border-zinc-200 px-3 text-xs uppercase outline-none focus:border-indigo-500"
                    />
                  </div>
                </div>
              )}

              <div>
                <label className="mb-1 block text-xs font-semibold text-zinc-700">
                  Mecánico asignado (opcional)
                </label>
                <select
                  value={newOrderForm.mechanic_id}
                  onChange={(e) => setNewOrderForm((p) => ({ ...p, mechanic_id: e.target.value }))}
                  className="h-11 w-full rounded-xl border border-zinc-200 bg-white px-3 text-xs outline-none focus:border-indigo-500"
                >
                  <option value="">Dejar pendiente de asignación</option>
                  {activeMechanics.map((m) => (
                    <option key={m.id} value={m.id}>
                      {m.name}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold text-zinc-700">
                  Síntoma o solicitud reportada por el cliente
                </label>
                <input
                  type="text"
                  required
                  placeholder="Ej. Ruido al frenar y revisión general..."
                  value={newOrderForm.description}
                  onChange={(e) => setNewOrderForm((p) => ({ ...p, description: e.target.value }))}
                  className="h-11 w-full rounded-xl border border-zinc-200 px-3 text-xs outline-none focus:border-indigo-500"
                />
              </div>

              <div className="grid grid-cols-2 gap-2 pt-3 sm:flex sm:justify-end">
                <button
                  type="button"
                  onClick={resetCreateOrderModal}
                  className="h-11 rounded-xl border border-zinc-200 px-5 text-xs font-semibold text-zinc-600 hover:bg-zinc-50"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={submittingOrder}
                  className="h-11 rounded-xl bg-indigo-600 px-5 text-xs font-semibold text-white hover:bg-indigo-700 disabled:opacity-50"
                >
                  {submittingOrder ? 'Registrando...' : 'Registrar ingreso'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {showMemberModal && isAdmin && (
        <div className="fixed inset-0 z-[100] flex items-end justify-center bg-zinc-950/50 backdrop-blur-sm sm:items-center sm:p-4">
          <div className="w-full max-w-md rounded-t-3xl border border-zinc-200 bg-white p-6 shadow-2xl sm:rounded-2xl">
            <div className="flex items-start justify-between">
              <div>
                <p className="text-xs font-semibold uppercase tracking-wider text-indigo-600">
                  Equipo del taller
                </p>
                <h2 className="mt-1 text-lg font-semibold text-zinc-900">Agregar miembro</h2>
              </div>
              <button
                type="button"
                onClick={() => setShowMemberModal(false)}
                className="rounded-xl bg-zinc-100 p-2 text-zinc-500 hover:bg-zinc-200"
              >
                <Icon name="close" size={18} />
              </button>
            </div>

            <form onSubmit={handleCreateMember} className="mt-5 space-y-3.5">
              <div>
                <label className="mb-1 block text-xs font-semibold text-zinc-700">Nombre completo</label>
                <input
                  type="text"
                  required
                  placeholder="Ej. Luis García"
                  value={newMemberForm.name}
                  onChange={(e) => setNewMemberForm((p) => ({ ...p, name: e.target.value }))}
                  className="h-11 w-full rounded-xl border border-zinc-200 px-3 text-xs outline-none focus:border-indigo-500"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold text-zinc-700">Correo electrónico</label>
                <input
                  type="email"
                  required
                  placeholder="mecanico@taller.com"
                  value={newMemberForm.email}
                  onChange={(e) => setNewMemberForm((p) => ({ ...p, email: e.target.value }))}
                  className="h-11 w-full rounded-xl border border-zinc-200 px-3 text-xs outline-none focus:border-indigo-500"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold text-zinc-700">
                  Contraseña inicial (mínimo 8 caracteres)
                </label>
                <input
                  type="password"
                  required
                  minLength={8}
                  placeholder="••••••••"
                  value={newMemberForm.password}
                  onChange={(e) => setNewMemberForm((p) => ({ ...p, password: e.target.value }))}
                  className="h-11 w-full rounded-xl border border-zinc-200 px-3 text-xs outline-none focus:border-indigo-500"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold text-zinc-700">Rol</label>
                <select
                  value={newMemberForm.role}
                  onChange={(e) => setNewMemberForm((p) => ({ ...p, role: e.target.value }))}
                  className="h-11 w-full rounded-xl border border-zinc-200 bg-white px-3 text-xs outline-none focus:border-indigo-500"
                >
                  <option value="mechanic">Mecánico</option>
                  <option value="admin">Administración / Recepción</option>
                </select>
              </div>

              <div className="grid grid-cols-2 gap-2 pt-3 sm:flex sm:justify-end">
                <button
                  type="button"
                  onClick={() => setShowMemberModal(false)}
                  className="h-11 rounded-xl border border-zinc-200 px-5 text-xs font-semibold text-zinc-600 hover:bg-zinc-50"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={submittingMember}
                  className="h-11 rounded-xl bg-indigo-600 px-5 text-xs font-semibold text-white hover:bg-indigo-700 disabled:opacity-50"
                >
                  {submittingMember ? 'Creando...' : 'Crear miembro'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  )
}

export default Main