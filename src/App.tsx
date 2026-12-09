import { useEffect, useMemo, useState, type FormEvent } from 'react'
import type { Session } from '@supabase/supabase-js'
import {
  ArrowDownRight,
  ArrowUpRight,
  Bell,
  ChevronDown,
  ChevronRight,
  CircleHelp,
  Command,
  LayoutDashboard,
  LoaderCircle,
  LogOut,
  Menu,
  PackageCheck,
  Plus,
  Search,
  ShieldCheck,
  Sparkles,
  X,
} from 'lucide-react'
import { ModulePage } from './components/ModulePage'
import { RecordDialog } from './components/RecordDialog'
import { moduleByKey, type ModuleKey } from './lib/modules'
import { isSupabaseConfigured, supabase } from './lib/supabase'

interface CompanyMembership {
  id: string
  name: string
  currency: string
  role: string
}

type ViewKey = 'dashboard' | ModuleKey
type RecordRow = Record<string, unknown>

const navGroups: Array<{ label: string; items: ModuleKey[] }> = [
  { label: 'OPERACIONES', items: ['inventory', 'materials', 'stock', 'warehouses', 'purchases', 'sales', 'production', 'formulas'] },
  { label: 'RELACIONES', items: ['customers', 'suppliers'] },
  { label: 'ADMINISTRACIÓN', items: ['finance'] },
]

function currency(value: number, code: string) {
  return new Intl.NumberFormat('es-ES', { style: 'currency', currency: code, maximumFractionDigits: 0 }).format(value)
}

function dateLabel(value: string) {
  const date = new Date(`${value.slice(0, 10)}T12:00:00`)
  return Number.isNaN(date.getTime()) ? value : date.toLocaleDateString('es-ES', { day: '2-digit', month: 'short' })
}

function localDateKey(date: Date) {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`
}

function SetupScreen() {
  return (
    <main className="setup-screen">
      <section className="setup-card">
        <div className="brand-mark brand-mark-large">B</div>
        <p className="eyebrow">BOSVEL MANAGEMENT</p>
        <h1>Conecta tu espacio de trabajo</h1>
        <p className="setup-copy">Añade la URL del proyecto Supabase y su clave publicable para iniciar sesión. Estos valores se guardan en tu entorno local.</p>
        <div className="setup-steps">
          <div><span>1</span><p>Copia <code>.env.example</code> como <code>.env.local</code>.</p></div>
          <div><span>2</span><p>Completa <code>VITE_SUPABASE_URL</code> y <code>VITE_SUPABASE_PUBLISHABLE_KEY</code>.</p></div>
          <div><span>3</span><p>Reinicia la aplicación con <code>pnpm dev</code>.</p></div>
        </div>
        <div className="secure-note"><ShieldCheck size={18} /><span>La aplicación usa una clave publicable. Las políticas RLS de Supabase controlan el acceso a los datos.</span></div>
      </section>
    </main>
  )
}

function LoginScreen({ onLogin }: { onLogin: (email: string, password: string) => Promise<string | null> }) {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setLoading(true)
    setError('')
    const message = await onLogin(email, password)
    setLoading(false)
    if (message) setError(message)
  }

  return (
    <main className="login-screen">
      <section className="login-aside">
        <div className="login-brand"><div className="brand-mark">B</div><span>BOSVEL</span></div>
        <div className="login-message">
          <p className="eyebrow">GESTIÓN, EN ORDEN</p>
          <h1>Todo el negocio.<br /><em>En una misma vista.</em></h1>
          <p>Inventario, compras, ventas y producción conectados para que el trabajo siga avanzando.</p>
        </div>
        <div className="login-aside-foot"><span>Control claro, cada día.</span><span>© BOSVEL</span></div>
      </section>
      <section className="login-form-area">
        <div className="login-form-wrap">
          <p className="eyebrow">BIENVENIDO DE NUEVO</p>
          <h2>Inicia sesión</h2>
          <p className="login-subtitle">Accede a tu espacio de gestión BOSVEL.</p>
          <form onSubmit={submit} className="login-form">
            <label className="field"><span>Correo electrónico</span><input autoComplete="username" type="email" value={email} onChange={(event) => setEmail(event.target.value)} required placeholder="nombre@empresa.es" /></label>
            <label className="field"><span>Contraseña</span><input autoComplete="current-password" type="password" value={password} onChange={(event) => setPassword(event.target.value)} required placeholder="••••••••••" /></label>
            {error && <div className="form-error" role="alert">{error}</div>}
            <button className="button button-primary login-submit" disabled={loading} type="submit">
              {loading ? <><LoaderCircle className="spin" size={17} /> Verificando…</> : <>Entrar al panel <ChevronRight size={17} /></>}
            </button>
          </form>
          <p className="login-footnote"><ShieldCheck size={15} /> Acceso seguro mediante Supabase Auth</p>
        </div>
      </section>
    </main>
  )
}

function Dashboard({ company, userName }: { company: CompanyMembership; userName: string }) {
  const client = supabase
  const [counts, setCounts] = useState({ products: 0, customers: 0, sales: 0, expenses: 0 })
  const [orders, setOrders] = useState<RecordRow[]>([])
  const [weekSales, setWeekSales] = useState<RecordRow[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const now = new Date()
  const monthStart = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-01`
  const today = now.toLocaleDateString('es-ES', { weekday: 'long', day: 'numeric', month: 'long' })

  useEffect(() => {
    if (!client) return
    let active = true
    setLoading(true)
    setError('')
    const lastWeek = new Date()
    lastWeek.setHours(0, 0, 0, 0)
    lastWeek.setDate(lastWeek.getDate() - 6)
    const weekStart = localDateKey(lastWeek)
    void Promise.all([
      client.from('products').select('id', { count: 'exact', head: true }).eq('company_id', company.id),
      client.from('customers').select('id', { count: 'exact', head: true }).eq('company_id', company.id).eq('is_active', true),
      client.from('sales_orders').select('id', { count: 'exact', head: true }).eq('company_id', company.id).gte('order_date', monthStart),
      client.from('expenses').select('id', { count: 'exact', head: true }).eq('company_id', company.id).eq('status', 'pending'),
      client.from('sales_orders').select('id, order_number, status, order_date, total').eq('company_id', company.id).order('created_at', { ascending: false }).limit(5),
      client.from('sales_orders').select('order_date, total').eq('company_id', company.id).gte('order_date', weekStart).order('order_date'),
    ]).then(([products, customers, sales, expenses, recent, week]) => {
      if (!active) return
      const firstError = products.error ?? customers.error ?? sales.error ?? expenses.error ?? recent.error ?? week.error
      if (firstError) setError(firstError.message)
      setCounts({
        products: products.count ?? 0,
        customers: customers.count ?? 0,
        sales: sales.count ?? 0,
        expenses: expenses.count ?? 0,
      })
      setOrders((recent.data ?? []) as RecordRow[])
      setWeekSales((week.data ?? []) as RecordRow[])
      setLoading(false)
    })
    return () => { active = false }
  }, [client, company.id, monthStart])

  const dailySales = useMemo(() => {
    const firstDay = new Date()
    firstDay.setHours(0, 0, 0, 0)
    firstDay.setDate(firstDay.getDate() - 6)
    const result = Array.from({ length: 7 }, (_, index) => {
      const day = new Date(firstDay)
      day.setDate(firstDay.getDate() + index)
      const key = localDateKey(day)
      const total = weekSales.reduce((sum, order) => String(order.order_date ?? '').slice(0, 10) === key ? sum + Number(order.total ?? 0) : sum, 0)
      return { key, label: day.toLocaleDateString('es-ES', { weekday: 'short' }).replace('.', ''), total }
    })
    const max = Math.max(...result.map((item) => item.total), 1)
    return result.map((item) => ({ ...item, height: item.total ? Math.max(12, (item.total / max) * 100) : 0 }))
  }, [weekSales])

  const stats = [
    { label: 'Productos', value: counts.products, detail: 'Referencias registradas', icon: PackageCheck, tone: 'sage' },
    { label: 'Clientes activos', value: counts.customers, detail: 'Relaciones comerciales', icon: Sparkles, tone: 'sand' },
    { label: 'Pedidos este mes', value: counts.sales, detail: 'Pedidos de venta', icon: ArrowUpRight, tone: 'blue' },
    { label: 'Gastos pendientes', value: counts.expenses, detail: 'Por revisar o pagar', icon: ArrowDownRight, tone: 'peach' },
  ]

  return (
    <div className="dashboard-page">
      <div className="welcome-row">
        <div><p className="eyebrow">{today.toLocaleUpperCase('es-ES')}</p><h1>Buenos días, {userName.split(' ')[0] || 'equipo'} <span>✦</span></h1><p className="page-description">Aquí tienes el pulso de {company.name}.</p></div>
        <div className="welcome-company"><span className="company-dot" /> Espacio activo <strong>{company.name}</strong></div>
      </div>
      {error && <div className="inline-error" role="alert">No se pudieron cargar algunos datos: {error}</div>}
      <div className="stats-grid">
        {stats.map((stat) => {
          const Icon = stat.icon
          return <article className="stat-card" key={stat.label}>
            <div className={`stat-icon ${stat.tone}`}><Icon size={19} /></div>
            <div className="stat-content"><span>{stat.label}</span><strong>{loading ? '—' : stat.value.toLocaleString('es-ES')}</strong><small>{stat.detail}</small></div>
            <div className="stat-decoration" />
          </article>
        })}
      </div>

      <div className="dashboard-grid">
        <section className="chart-panel panel">
          <div className="panel-heading"><div><p className="eyebrow">SEGUIMIENTO</p><h2>Ventas recientes</h2></div><span className="period-tag">Últimos 7 días</span></div>
          {loading ? <div className="chart-empty">Cargando actividad…</div> : weekSales.length ? (
            <div className="chart-area">
              <div className="chart-total">{currency(weekSales.reduce((sum, order) => sum + Number(order.total ?? 0), 0), company.currency || 'EUR')} <span>en pedidos</span></div>
              <div className="bar-chart" aria-label="Ventas de los últimos siete días">
                {dailySales.map((day) => <div className="bar-column" key={day.key}>
                  <div className="bar-track"><div className="bar-fill" style={{ height: `${day.height}%` }} title={currency(day.total, company.currency || 'EUR')} /></div>
                  <span>{day.label}</span>
                </div>)}
              </div>
            </div>
          ) : <div className="chart-empty"><div className="empty-icon"><ShoppingBagIcon /></div><strong>La actividad aparecerá aquí</strong><span>Cuando registres pedidos de venta, verás su evolución semanal.</span></div>}
        </section>

        <section className="orders-panel panel">
          <div className="panel-heading"><div><p className="eyebrow">MOVIMIENTO</p><h2>Pedidos recientes</h2></div><span className="panel-count">{orders.length}</span></div>
          {orders.length ? <div className="order-list">{orders.map((order) => <div className="order-row" key={String(order.id)}>
            <div className="order-avatar">{String(order.order_number ?? 'P').slice(0, 1).toUpperCase()}</div>
            <div className="order-info"><strong>{String(order.order_number ?? 'Pedido')}</strong><span>{dateLabel(String(order.order_date ?? ''))}</span></div>
            <div className="order-amount"><strong>{currency(Number(order.total ?? 0), company.currency || 'EUR')}</strong><span className={`mini-status ${String(order.status ?? 'draft')}`}>{String(order.status ?? 'draft').replaceAll('_', ' ')}</span></div>
          </div>)}</div> : <div className="orders-empty"><span className="empty-dot" /><p>{loading ? 'Cargando pedidos…' : 'Todavía no hay pedidos registrados.'}</p></div>}
          <div className="panel-footnote"><span className="live-dot" /> Datos actualizados al consultar</div>
        </section>
      </div>

      <section className="quick-actions panel">
        <div><p className="eyebrow">ACCESO RÁPIDO</p><h2>¿Qué necesitas gestionar?</h2></div>
        <div className="quick-action-list">
          {[
            { title: 'Añadir producto', subtitle: 'Registrar una nueva referencia', key: 'inventory' as const },
            { title: 'Crear pedido de venta', subtitle: 'Preparar un pedido para un cliente', key: 'sales' as const },
            { title: 'Registrar gasto', subtitle: 'Añadir un gasto a finanzas', key: 'finance' as const },
          ].map((item) => <button key={item.key} className="quick-action" onClick={() => window.dispatchEvent(new CustomEvent('bosvel:create', { detail: item.key }))}>
            <span className="quick-plus"><Plus size={17} /></span><span><strong>{item.title}</strong><small>{item.subtitle}</small></span><ChevronRight size={17} />
          </button>)}
        </div>
      </section>
    </div>
  )
}

function ShoppingBagIcon() {
  return <span className="shopping-bag-glyph">▱</span>
}

export default function App() {
  const [session, setSession] = useState<Session | null>(null)
  const [authLoading, setAuthLoading] = useState(true)
  const [companies, setCompanies] = useState<CompanyMembership[]>([])
  const [companyId, setCompanyId] = useState('')
  const [membershipLoading, setMembershipLoading] = useState(false)
  const [membershipError, setMembershipError] = useState('')
  const [activeView, setActiveView] = useState<ViewKey>('dashboard')
  const [records, setRecords] = useState<RecordRow[]>([])
  const [recordsLoading, setRecordsLoading] = useState(false)
  const [recordsError, setRecordsError] = useState('')
  const [refreshKey, setRefreshKey] = useState(0)
  const [dialogModule, setDialogModule] = useState<ModuleKey | null>(null)
  const [mobileNavOpen, setMobileNavOpen] = useState(false)
  const [signingOut, setSigningOut] = useState(false)

  useEffect(() => {
    const client = supabase
    if (!client) return
    void client.auth.getSession().then(({ data }) => {
      setSession(data.session)
      setAuthLoading(false)
    })
    const { data: { subscription } } = client.auth.onAuthStateChange((_event, nextSession) => {
      setSession(nextSession)
      setAuthLoading(false)
    })
    return () => subscription.unsubscribe()
  }, [])

  useEffect(() => {
    const client = supabase
    if (!client || !session) {
      setCompanies([])
      setCompanyId('')
      return
    }
    let active = true
    setMembershipLoading(true)
    setMembershipError('')
    void (async () => {
      const { data: memberships, error: membershipsError } = await client
        .from('company_memberships')
        .select('company_id, role')
        .eq('user_id', session.user.id)
        .eq('is_active', true)
      if (!active) return
      if (membershipsError) {
        setMembershipError(membershipsError.message)
        setMembershipLoading(false)
        return
      }
      const companyIds = (memberships ?? []).map((membership) => membership.company_id)
      if (!companyIds.length) {
        setCompanies([])
        setMembershipLoading(false)
        return
      }
      const { data: companyRows, error: companiesError } = await client.from('companies').select('id, name, currency').in('id', companyIds)
      if (!active) return
      if (companiesError) setMembershipError(companiesError.message)
      const roleByCompany = new Map((memberships ?? []).map((membership) => [membership.company_id, membership.role]))
      const nextCompanies = (companyRows ?? []).map((company) => ({
        id: company.id,
        name: company.name,
        currency: company.currency?.trim() || 'EUR',
        role: roleByCompany.get(company.id) ?? 'viewer',
      }))
      setCompanies(nextCompanies)
      setCompanyId((current) => nextCompanies.some((company) => company.id === current) ? current : nextCompanies[0]?.id ?? '')
      setMembershipLoading(false)
    })()
    return () => { active = false }
  }, [session])

  const activeCompany = companies.find((company) => company.id === companyId)
  const activeModule = activeView === 'dashboard' ? null : moduleByKey[activeView]

  useEffect(() => {
    const client = supabase
    if (!client || !activeCompany || !activeModule) return
    let active = true
    setRecordsLoading(true)
    setRecordsError('')
    void client
      .from(activeModule.table)
      .select('*')
      .eq('company_id', activeCompany.id)
      .order(activeModule.sortBy, { ascending: false })
      .limit(100)
      .then(({ data, error }) => {
        if (!active) return
        setRecords((data ?? []) as RecordRow[])
        setRecordsError(error?.message ?? '')
        setRecordsLoading(false)
      })
    return () => { active = false }
  }, [activeCompany, activeModule, refreshKey])

  useEffect(() => {
    function onQuickCreate(event: Event) {
      const key = (event as CustomEvent<ModuleKey>).detail
      if (!key) return
      setActiveView(key)
      setDialogModule(key)
    }
    window.addEventListener('bosvel:create', onQuickCreate)
    return () => window.removeEventListener('bosvel:create', onQuickCreate)
  }, [])

  const userName = useMemo(() => {
    const metadata = session?.user.user_metadata
    return String(metadata?.full_name ?? metadata?.name ?? session?.user.email?.split('@')[0] ?? 'Equipo BOSVEL')
  }, [session])

  async function login(email: string, password: string) {
    const client = supabase
    if (!client) return 'Falta configurar la conexión con Supabase.'
    const { error } = await client.auth.signInWithPassword({ email, password })
    return error?.message ?? null
  }

  async function logout() {
    const client = supabase
    if (!client) return
    setSigningOut(true)
    await client.auth.signOut()
    setSigningOut(false)
  }

  if (!isSupabaseConfigured) return <SetupScreen />
  if (authLoading) return <div className="loading-screen"><div className="brand-mark">B</div><LoaderCircle className="spin" size={20} /></div>
  if (!session) return <LoginScreen onLogin={login} />
  if (membershipLoading) return <div className="loading-screen"><div className="brand-mark">B</div><LoaderCircle className="spin" size={20} /><span>Preparando tu espacio…</span></div>
  if (membershipError || !companies.length || !activeCompany) {
    return <main className="membership-screen"><div className="membership-card"><div className="brand-mark">B</div><p className="eyebrow">ACCESO A BOSVEL</p><h1>{membershipError ? 'No pudimos cargar tu empresa' : 'No hay una empresa activa'}</h1><p>{membershipError || 'Tu usuario no tiene una membresía activa. Pide a un administrador que revise el acceso de tu cuenta.'}</p><button className="button button-muted" onClick={logout}><LogOut size={16} /> Cerrar sesión</button></div></main>
  }

  const activeInitials = userName.split(' ').map((part) => part[0]).slice(0, 2).join('').toUpperCase()
  const dialogDefinition = dialogModule ? moduleByKey[dialogModule] : null
  const currentHeading = activeView === 'dashboard' ? 'Resumen' : moduleByKey[activeView].label

  return (
    <div className="app-shell">
      {mobileNavOpen && <button className="mobile-scrim" aria-label="Cerrar navegación" onClick={() => setMobileNavOpen(false)} />}
      <aside className={`sidebar ${mobileNavOpen ? 'sidebar-open' : ''}`}>
        <div className="sidebar-brand"><div className="brand-mark">B</div><div><strong>BOSVEL</strong><span>MANAGEMENT</span></div><button className="mobile-close icon-button" aria-label="Cerrar menú" onClick={() => setMobileNavOpen(false)}><X size={18} /></button></div>
        <button className="company-switcher" onClick={() => companies.length > 1 && setCompanyId(companies[(companies.findIndex((company) => company.id === companyId) + 1) % companies.length].id)}>
          <span className="company-avatar">{activeCompany.name.slice(0, 1)}</span><span className="company-text"><strong>{activeCompany.name}</strong><small>Plan de gestión</small></span>{companies.length > 1 && <ChevronDown size={16} />}
        </button>
        <nav className="side-nav" aria-label="Navegación principal">
          <button className={`nav-link dashboard-link ${activeView === 'dashboard' ? 'active' : ''}`} onClick={() => { setActiveView('dashboard'); setMobileNavOpen(false) }}><LayoutDashboard size={18} /><span>Resumen</span>{activeView === 'dashboard' && <span className="nav-active-mark" />}</button>
          {navGroups.map((group) => <div className="nav-group" key={group.label}>
            <p className="nav-group-label">{group.label}</p>
            {group.items.map((key) => {
              const module = moduleByKey[key]
              const Icon = module.icon
              return <button key={key} className={`nav-link ${activeView === key ? 'active' : ''}`} onClick={() => { setActiveView(key); setMobileNavOpen(false) }}><Icon size={18} /><span>{module.label}</span>{activeView === key && <span className="nav-active-mark" />}</button>
            })}
          </div>)}
        </nav>
        <div className="sidebar-bottom">
          <div className="help-card"><div className="help-icon"><CircleHelp size={17} /></div><strong>¿Necesitas ayuda?</strong><span>Consulta con tu administrador de BOSVEL.</span></div>
          <div className="sidebar-user"><div className="user-avatar">{activeInitials}</div><div className="user-meta"><strong>{userName}</strong><span>{activeCompany.role}</span></div><button className="icon-button logout-button" onClick={logout} aria-label="Cerrar sesión" disabled={signingOut}>{signingOut ? <LoaderCircle className="spin" size={17} /> : <LogOut size={17} />}</button></div>
        </div>
      </aside>

      <main className="main-area">
        <header className="topbar">
          <div className="topbar-left"><button className="mobile-menu icon-button" onClick={() => setMobileNavOpen(true)} aria-label="Abrir navegación"><Menu size={20} /></button><div className="breadcrumb"><span>Workspace</span><ChevronRight size={14} /><strong>{currentHeading}</strong></div></div>
          <div className="topbar-actions"><div className="topbar-date">{new Date().toLocaleDateString('es-ES', { day: '2-digit', month: 'short', year: 'numeric' })}</div><button className="topbar-search" onClick={() => document.querySelector<HTMLInputElement>('.search-box input')?.focus()}><Search size={15} /><span>Buscar</span><kbd><Command size={11} /> K</kbd></button><button className="notification-button icon-button" aria-label="Notificaciones"><Bell size={18} /><i /></button><div className="topbar-avatar">{activeInitials}</div></div>
        </header>
        <div className="content-area">
          {activeView === 'dashboard' ? <Dashboard company={activeCompany} userName={userName} /> : activeModule ? <ModulePage module={activeModule} records={records} currency={activeCompany.currency || 'EUR'} loading={recordsLoading} error={recordsError} onCreate={() => setDialogModule(activeModule.key)} /> : null}
          <footer className="page-footer"><span><ShieldCheck size={14} /> Sesión protegida · Datos aislados por empresa</span><span>BOSVEL Management <i>·</i> v0.1</span></footer>
        </div>
      </main>
      {dialogDefinition && <RecordDialog module={dialogDefinition} companyId={activeCompany.id} userId={session.user.id} onClose={() => setDialogModule(null)} onCreated={() => { setDialogModule(null); setRefreshKey((key) => key + 1) }} />}
    </div>
  )
}

