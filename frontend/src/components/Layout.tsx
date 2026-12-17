import { useEffect, useState, type ReactNode } from 'react'
import { NavLink } from 'react-router-dom'
import {
  Shield,
  FileCode2,
  Lock,
  Network,
  Bug,
  Lightbulb,
  History,
  Settings,
  Download,
  Radar,
  Menu,
  X,
  ChevronDown,
  ShieldCheck,
  Bell,
  FileDown,
  LogOut,
  Command,
  Sun,
  Moon,
  PanelLeftClose,
  PanelLeftOpen,
} from 'lucide-react'
import { AnimatePresence, motion } from 'framer-motion'
import { useAuth } from '../context/AuthContext'
import { useLang } from '../context/LanguageContext'
import { useScans } from '../context/ScanContext'
import { useTheme } from '../context/ThemeContext'
import { exportExecutivePdf } from '../utils/pdfReport'
import { RunScanModal } from './RunScanModal'
import { CommandPalette } from './CommandPalette'
import { cn } from '../lib/cn'

export function Layout({ children }: { children: ReactNode }) {
  const [mobileOpen, setMobileOpen] = useState(false)
  const [cmdOpen, setCmdOpen] = useState(false)
  const [sidebarCollapsed, setSidebarCollapsed] = useState(() => {
    return localStorage.getItem('securescan_sidebar_collapsed') === 'true'
  })
  const [hoveredTip, setHoveredTip] = useState<{
    label: string
    badge?: number
    top: number
  } | null>(null)
  const { user, logout } = useAuth()

  const showTip = (e: React.MouseEvent<HTMLElement>, label: string, badge?: number) => {
    if (!sidebarCollapsed) return
    const rect = e.currentTarget.getBoundingClientRect()
    setHoveredTip({ label, badge, top: rect.top + rect.height / 2 })
  }
  const hideTip = () => setHoveredTip(null)
  const { lang, toggleLang, t } = useLang()
  const { theme, toggleTheme } = useTheme()

  const toggleSidebar = () => {
    setSidebarCollapsed((prev) => {
      const next = !prev
      localStorage.setItem('securescan_sidebar_collapsed', String(next))
      return next
    })
  }

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault()
        setCmdOpen((v) => !v)
      }
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [])
  const {
    scans,
    activeReport,
    backendHealth,
    selectScan,
    openScanModal,
    exportActiveReport,
    apiError,
  } = useScans()

  const vulnCount = activeReport?.findings.length ?? 0

  const navItems = [
    { to: '/dashboard', label: t('nav_overview'), icon: Shield, end: true },
    { to: '/headers', label: t('nav_headers'), icon: FileCode2 },
    { to: '/ssl', label: t('nav_ssl'), icon: Lock },
    { to: '/api-endpoints', label: t('nav_api'), icon: Network },
    { to: '/vulnerabilities', label: t('nav_vulns'), icon: Bug, badge: vulnCount },
    { to: '/recommendations', label: t('nav_recs'), icon: Lightbulb },
    { to: '/watchlist', label: t('nav_watchlist'), icon: Bell },
    { to: '/history', label: t('nav_history'), icon: History },
    { to: '/settings', label: t('nav_settings'), icon: Settings },
  ]

  const renderSidebarContent = (collapsed: boolean) => (
    <div
      className={cn(
        'flex h-full flex-col justify-between overflow-y-auto bg-[#080e1d]/95 py-4 backdrop-blur-xl transition-all duration-300',
        collapsed ? 'px-2.5' : 'px-4',
      )}
    >
      <div>
        {/* Brand Logo Header + Collapse Button */}
        <div
          className={cn(
            'mb-5 flex items-center',
            collapsed ? 'flex-col gap-3' : 'justify-between gap-2 px-1',
          )}
        >
          <NavLink
            to="/"
            onClick={() => setMobileOpen(false)}
            className="group flex min-w-0 items-center gap-3"
          >
            <div className="relative h-10 w-10 shrink-0 overflow-hidden rounded-xl border border-cyan-400/40 bg-slate-950 shadow-[0_0_24px_-4px_rgba(6,182,212,0.55)] transition group-hover:scale-105">
              <img
                src="/images/SecureScan.png"
                alt="SecureScan Logo"
                className="h-full w-full object-cover"
              />
            </div>
            {!collapsed && (
              <div className="min-w-0">
                <span className="block truncate bg-gradient-to-r from-white via-sky-300 to-emerald-400 bg-clip-text font-display text-lg font-extrabold tracking-tight text-transparent">
                  SecureScan
                </span>
                <p className="truncate font-mono text-[10px] font-semibold uppercase tracking-[0.14em] text-cyan-300">
                  DEFENSIVE TELEMETRY
                </p>
              </div>
            )}
          </NavLink>

          <button
            type="button"
            onClick={() => {
              hideTip()
              toggleSidebar()
            }}
            onMouseEnter={(e) => showTip(e, collapsed ? 'Expand Sidebar' : 'Collapse Sidebar')}
            onMouseLeave={hideTip}
            aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
            className="hidden rounded-lg border border-white/15 bg-slate-900/80 p-1.5 text-slate-300 transition hover:border-cyan-400/50 hover:text-cyan-300 lg:inline-flex"
          >
            {collapsed ? (
              <PanelLeftOpen className="h-4 w-4" />
            ) : (
              <PanelLeftClose className="h-4 w-4" />
            )}
          </button>
        </div>

        {/* Sidebar Nav Links */}
        <nav className="space-y-1">
          {navItems.map(({ to, label, icon: Icon, badge, end }) => (
            <NavLink
              key={to}
              to={to}
              end={end}
              aria-label={label}
              onMouseEnter={(e) => showTip(e, label, badge)}
              onMouseLeave={hideTip}
              onClick={() => {
                hideTip()
                setMobileOpen(false)
              }}
              className={({ isActive }) =>
                cn(
                  'group relative flex items-center rounded-xl py-2.5 text-[13.5px] font-semibold transition-all duration-200',
                  collapsed ? 'justify-center px-2' : 'justify-between px-3.5',
                  isActive
                    ? 'text-white'
                    : 'text-slate-300 hover:bg-white/[0.05] hover:text-white',
                )
              }
            >
              {({ isActive }) => (
                <>
                  {isActive && (
                    <motion.span
                      layoutId="sidebar-active-pill"
                      className="absolute inset-0 rounded-xl border border-cyan-400/35 bg-gradient-to-r from-blue-500/20 via-cyan-500/15 to-emerald-500/15 shadow-[0_0_22px_-6px_rgba(6,182,212,0.6)]"
                      transition={{ type: 'spring', bounce: 0.2, duration: 0.35 }}
                    />
                  )}
                  <span className="relative z-10 flex items-center gap-3">
                    <Icon
                      className={cn(
                        'h-4 w-4 shrink-0 transition-colors',
                        isActive ? 'text-cyan-300' : 'text-slate-400 group-hover:text-cyan-300',
                      )}
                    />
                    {!collapsed && <span className="truncate">{label}</span>}
                  </span>
                  {!collapsed && typeof badge === 'number' && badge > 0 && (
                    <span className="relative z-10 rounded-full border border-cyan-400/40 bg-cyan-500/20 px-2 py-0.5 font-mono text-[11px] font-bold text-cyan-200">
                      {badge}
                    </span>
                  )}
                  {collapsed && typeof badge === 'number' && badge > 0 && (
                    <span className="absolute right-1.5 top-1.5 z-10 h-2 w-2 rounded-full bg-cyan-400" />
                  )}
                </>
              )}
            </NavLink>
          ))}
        </nav>
      </div>

      {/* Bottom Defensive Scope Card & User Controls */}
      <div className="mt-4 space-y-2.5 pt-3">
        {!collapsed ? (
          <>
            <div className="rounded-2xl border border-emerald-500/25 bg-gradient-to-b from-emerald-500/[0.08] to-slate-950/90 p-3.5">
              <div className="flex items-center gap-2">
                <span className="relative flex h-2.5 w-2.5">
                  <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-75" />
                  <span className="relative inline-flex h-2.5 w-2.5 rounded-full bg-emerald-400" />
                </span>
                <span className="font-mono text-[11px] font-bold uppercase tracking-widest text-emerald-300">
                  {t('defensive_scope')}
                </span>
              </div>
              <p className="mt-1.5 text-xs leading-relaxed text-slate-300">
                {t('defensive_desc')}
              </p>
            </div>
            <div className="px-2 text-center font-mono text-[11px] text-slate-400">
              Crafted by{' '}
              <span className="bg-gradient-to-r from-sky-300 to-emerald-300 bg-clip-text font-bold text-transparent">
                Hassan Abdikadir
              </span>
            </div>
          </>
        ) : (
          <div
            className="flex justify-center py-1"
            onMouseEnter={(e) => showTip(e, t('defensive_scope'))}
            onMouseLeave={hideTip}
          >
            <span className="relative flex h-3 w-3">
              <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-75" />
              <span className="relative inline-flex h-3 w-3 rounded-full bg-emerald-400" />
            </span>
          </div>
        )}

        {user && (
          <div
            className={cn(
              'flex items-center rounded-xl border border-white/10 bg-slate-950/80 py-2',
              collapsed ? 'justify-center px-1.5' : 'justify-between px-3',
            )}
          >
            {!collapsed && (
              <div className="min-w-0">
                <div className="truncate text-xs font-bold text-white">{user.full_name}</div>
                <div className="font-mono text-[10px] uppercase text-cyan-300">{user.role}</div>
              </div>
            )}
            <button
              type="button"
              onClick={logout}
              onMouseEnter={(e) => showTip(e, `Sign Out (${user.full_name})`)}
              onMouseLeave={hideTip}
              aria-label="Sign out"
              className="rounded-lg border border-white/10 p-1.5 text-slate-300 transition hover:border-rose-400/50 hover:text-rose-300"
            >
              <LogOut className="h-3.5 w-3.5" />
            </button>
          </div>
        )}
      </div>
    </div>
  )

  return (
    <div className="cyber-grid flex min-h-screen bg-[#050914] text-slate-100">
      {/* Desktop Collapsible Sidebar */}
      <aside
        className={cn(
          'no-print hidden shrink-0 border-r border-white/[0.08] transition-all duration-300 lg:sticky lg:top-0 lg:block lg:h-screen',
          sidebarCollapsed ? 'w-[78px]' : 'w-64',
        )}
      >
        {renderSidebarContent(sidebarCollapsed)}
      </aside>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="no-print fixed inset-0 z-50 flex lg:hidden">
          <div
            onClick={() => setMobileOpen(false)}
            className="fixed inset-0 bg-black/75 backdrop-blur-sm"
          />
          <div className="relative z-10 w-64 border-r border-white/10">
            <button
              onClick={() => setMobileOpen(false)}
              className="absolute right-3 top-4 z-20 rounded-lg p-1.5 text-slate-300 hover:text-white"
            >
              <X className="h-5 w-5" />
            </button>
            {renderSidebarContent(false)}
          </div>
        </div>
      )}

      {/* Main Command Workspace */}
      <div className="flex min-w-0 flex-1 flex-col">
        {/* Top Command Header */}
        <header className="no-print border-b border-white/[0.08] bg-[#060c1b]/85 px-4 py-4 backdrop-blur-xl sm:px-8">
          <div className="mx-auto max-w-7xl space-y-3.5">
            <div className="flex flex-wrap items-center justify-between gap-3 xl:flex-nowrap">
              <div className="flex min-w-0 items-start gap-2.5">
                <button
                  onClick={() => setMobileOpen(true)}
                  className="mt-0.5 rounded-xl border border-white/15 bg-slate-900 p-2 text-slate-200 lg:hidden"
                >
                  <Menu className="h-5 w-5" />
                </button>
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <h1 className="truncate bg-gradient-to-r from-white via-sky-100 to-cyan-200 bg-clip-text font-display text-lg font-extrabold tracking-tight text-transparent sm:text-xl 2xl:text-2xl">
                      {t('cmd_title')}
                    </h1>
                    <span className="inline-flex shrink-0 items-center rounded-full border border-emerald-400/40 bg-emerald-500/15 px-2.5 py-0.5 font-mono text-[10px] font-bold uppercase tracking-wider text-emerald-300">
                      {t('authorized_owner')}
                    </span>
                  </div>
                  <p className="mt-0.5 truncate text-xs text-slate-300">
                    Passive &amp; defensive posture assessment for{' '}
                    <span className="font-mono font-medium text-cyan-300">
                      {activeReport ? activeReport.target_url : 'no target selected yet'}
                    </span>
                  </p>
                </div>
              </div>

              <div className="flex shrink-0 flex-wrap items-center gap-2">
                {/* Compact Segmented Utility Pill (Cmd+K | Theme | Lang) */}
                <div className="inline-flex items-center rounded-xl border border-white/15 bg-slate-900/90 p-0.5">
                  <button
                    type="button"
                    onClick={() => setCmdOpen(true)}
                    aria-label="Command Palette (Ctrl+K)"
                    className="inline-flex items-center gap-1 rounded-lg px-2 py-1.5 font-mono text-[11px] font-semibold text-slate-300 transition hover:bg-white/[0.06] hover:text-white"
                  >
                    <Command className="h-3.5 w-3.5 text-cyan-300" />
                    <span className="hidden 2xl:inline">Ctrl+K</span>
                  </button>
                  <button
                    type="button"
                    onClick={toggleTheme}
                    aria-label={theme === 'dark' ? 'Switch to Light Theme' : 'Switch to Dark Theme'}
                    className="inline-flex items-center rounded-lg px-2 py-1.5 transition hover:bg-white/[0.06]"
                  >
                    {theme === 'dark' ? (
                      <Sun className="h-3.5 w-3.5 text-amber-300" />
                    ) : (
                      <Moon className="h-3.5 w-3.5 text-sky-600" />
                    )}
                  </button>
                  <button
                    type="button"
                    onClick={toggleLang}
                    aria-label="Switch Language"
                    className="rounded-lg px-2 py-1.5 font-mono text-[11px] font-bold text-cyan-200 transition hover:bg-white/[0.06]"
                  >
                    {lang.toUpperCase()}
                  </button>
                </div>

                <button
                  onClick={() => activeReport && exportExecutivePdf(activeReport)}
                  disabled={!activeReport}
                  className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-xl border border-emerald-400/35 bg-emerald-500/15 px-3 py-2 text-xs font-semibold text-emerald-200 transition hover:bg-emerald-500/25 disabled:cursor-not-allowed disabled:opacity-45"
                >
                  <FileDown className="h-3.5 w-3.5" />
                  <span>{t('pdf_report')}</span>
                </button>
                <button
                  onClick={exportActiveReport}
                  disabled={!activeReport}
                  className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-xl border border-white/15 bg-slate-900/90 px-3 py-2 text-xs font-semibold text-slate-100 transition hover:border-cyan-400/50 hover:bg-slate-800 hover:text-white disabled:cursor-not-allowed disabled:opacity-45"
                >
                  <Download className="h-3.5 w-3.5 text-cyan-300" />
                  <span>{t('export_json')}</span>
                </button>
                <button
                  onClick={openScanModal}
                  className="group inline-flex items-center gap-1.5 whitespace-nowrap rounded-xl bg-gradient-to-r from-sky-400 via-cyan-400 to-emerald-400 px-3.5 py-2 text-xs font-bold text-slate-950 shadow-[0_0_24px_-6px_rgba(6,182,212,0.8)] transition hover:scale-[1.02] hover:brightness-110"
                >
                  <Radar className="h-3.5 w-3.5 transition-transform group-hover:rotate-45" />
                  <span>{t('run_scan')}</span>
                </button>
              </div>
            </div>

            {/* Active Target Telemetry Bar */}
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-white/[0.1] bg-[#0b1224]/95 px-4 py-2.5">
              <div className="flex min-w-0 flex-1 items-center gap-3">
                <ShieldCheck className="h-4 w-4 shrink-0 text-cyan-300" />
                <div className="relative w-full max-w-md">
                  <select
                    aria-label="Select assessed target"
                    value={activeReport?.id ?? ''}
                    onChange={(e) => {
                      if (e.target.value) void selectScan(e.target.value)
                    }}
                    className="w-full appearance-none rounded-xl border border-white/15 bg-slate-950 py-2 pl-3.5 pr-9 font-mono text-[12.5px] text-slate-100 focus:border-cyan-400/60 focus:outline-none"
                  >
                    {scans.length === 0 ? (
                      <option value="">No targets scanned yet — click Run Authorized Scan</option>
                    ) : (
                      scans.map((s) => (
                        <option key={s.id} value={s.id}>
                          {s.target_url} ({s.grade} • {s.overall_score}/100)
                        </option>
                      ))
                    )}
                  </select>
                  <ChevronDown className="pointer-events-none absolute right-3 top-2.5 h-4 w-4 text-slate-300" />
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-4 font-mono text-xs text-slate-300">
                {activeReport && (
                  <span>
                    Last assessed:{' '}
                    <span className="font-semibold text-white">
                      {new Date(activeReport.created_at).toLocaleString()}
                    </span>
                    {activeReport.header_analysis.response_time_ms !== null
                      ? ` • ${activeReport.header_analysis.response_time_ms}ms`
                      : ''}
                  </span>
                )}
                <span>
                  Engine:{' '}
                  <span className="font-semibold text-white">
                    {backendHealth ? `FastAPI v${backendHealth.version}` : 'Offline'}
                  </span>
                </span>
                <span>
                  Mode:{' '}
                  <span
                    className={cn(
                      'font-bold',
                      backendHealth ? 'text-emerald-300' : 'text-rose-300',
                    )}
                  >
                    {backendHealth ? 'Non-Intrusive' : 'Disconnected'}
                  </span>
                </span>
              </div>
            </div>

            {apiError && (
              <div className="rounded-xl border border-amber-500/40 bg-amber-500/15 px-4 py-2.5 text-[13px] text-amber-100">
                Backend connection notice: {apiError}. Start FastAPI on port 8000 (`uvicorn app.main:app --reload`).
              </div>
            )}
          </div>
        </header>

        {/* Page Content */}
        <motion.main
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.28 }}
          className="mx-auto w-full max-w-7xl flex-1 px-4 py-6 sm:px-8"
        >
          {children}
        </motion.main>
      </div>

      <RunScanModal />
      <CommandPalette open={cmdOpen} onClose={() => setCmdOpen(false)} />

      {/* Custom Floating Sidebar Tooltip (zero clipping, replaces default browser title) */}
      <AnimatePresence>
        {sidebarCollapsed && hoveredTip && (
          <motion.div
            initial={{ opacity: 0, x: -6, scale: 0.96 }}
            animate={{ opacity: 1, x: 0, scale: 1 }}
            exit={{ opacity: 0, x: -4, scale: 0.96 }}
            transition={{ duration: 0.14, ease: 'easeOut' }}
            style={{ top: hoveredTip.top }}
            className="sidebar-tooltip pointer-events-none fixed left-[88px] z-50 hidden -translate-y-1/2 items-center gap-2 rounded-xl border border-cyan-400/45 bg-[#0a1224]/95 px-3.5 py-2 shadow-[0_12px_32px_-8px_rgba(6,182,212,0.55)] backdrop-blur-xl lg:flex"
          >
            <span className="absolute -left-1.5 top-1/2 h-2.5 w-2.5 -translate-y-1/2 rotate-45 border-b border-l border-cyan-400/45 bg-[#0a1224]" />
            <span className="whitespace-nowrap font-display text-[13px] font-bold text-white">
              {hoveredTip.label}
            </span>
            {typeof hoveredTip.badge === 'number' && hoveredTip.badge > 0 && (
              <span className="rounded-full border border-cyan-400/40 bg-cyan-500/20 px-2 py-0.5 font-mono text-[10.5px] font-bold text-cyan-200">
                {hoveredTip.badge}
              </span>
            )}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}
