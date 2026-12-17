import { useMemo, useState, type FormEvent } from 'react'
import { Link } from 'react-router-dom'
import {
  ShieldCheck,
  Network,
  Radar,
  ArrowUpRight,
  ArrowRight,
  Loader2,
  Lock,
  FileCode2,
  Bug,
  Lightbulb,
  History,
  Activity,
  Gauge,
  AlertTriangle,
  CheckCircle2,
  Search,
  Globe,
  AlertCircle,
  RefreshCw,
  Sparkles,
} from 'lucide-react'
import { motion } from 'framer-motion'
import { Area, AreaChart, ResponsiveContainer, Tooltip } from 'recharts'
import { api } from '../services/api'
import { useScans } from '../context/ScanContext'
import type { Severity } from '../types/scan'
import { FindingCard } from '../components/FindingCard'
import { cn } from '../lib/cn'

function scoreColorText(score: number): string {
  if (score >= 85) return 'text-emerald-300'
  if (score >= 70) return 'text-cyan-300'
  if (score >= 55) return 'text-amber-300'
  return 'text-rose-300'
}

const CAPABILITY_PILLARS = [
  {
    title: 'Security Assessment',
    desc: 'Weighted 0–100 posture scoring & letter grading',
    icon: ShieldCheck,
    to: '/dashboard',
    accent: 'text-sky-300 border-sky-400/30 bg-sky-500/10',
  },
  {
    title: 'Header Analysis',
    desc: 'HSTS, CSP, XFO, CORP & banner leak checks',
    icon: FileCode2,
    to: '/headers',
    accent: 'text-emerald-300 border-emerald-400/30 bg-emerald-500/10',
  },
  {
    title: 'SSL / TLS Checks',
    desc: 'TLS 1.3 ciphers, SANs & certificate expiry',
    icon: Lock,
    to: '/ssl',
    accent: 'text-violet-300 border-violet-400/30 bg-violet-500/10',
  },
  {
    title: 'API Security',
    desc: 'Passive CORS, OPTIONS & rate-limit auditing',
    icon: Network,
    to: '/api-endpoints',
    accent: 'text-cyan-300 border-cyan-400/30 bg-cyan-500/10',
  },
  {
    title: 'Vulnerabilities',
    desc: 'Severity-ranked findings & CSV/JSON export',
    icon: Bug,
    to: '/vulnerabilities',
    accent: 'text-rose-300 border-rose-400/30 bg-rose-500/10',
  },
  {
    title: 'Recommendations',
    desc: 'OWASP playbooks & copyable server configs',
    icon: Lightbulb,
    to: '/recommendations',
    accent: 'text-amber-300 border-amber-400/30 bg-amber-500/10',
  },
  {
    title: 'Scan History',
    desc: 'SQLite audit archive & posture trend tracking',
    icon: History,
    to: '/history',
    accent: 'text-teal-300 border-teal-400/30 bg-teal-500/10',
  },
]

export function DashboardPage() {
  const {
    scans,
    activeReport,
    backendHealth,
    loadingList,
    loadingReport,
    selectScan,
    openScanModal,
    runNewScan,
    rescanActiveTarget,
    refreshScans,
    scanning,
    scanError,
  } = useScans()
  const [seedingDemo, setSeedingDemo] = useState(false)

  const [severityFilter, setSeverityFilter] = useState<'all' | Severity>('all')
  const [findingQuery, setFindingQuery] = useState('')
  const [quickUrl, setQuickUrl] = useState('')
  const [quickAuth, setQuickAuth] = useState(false)

  const trendData = useMemo(() => {
    return [...scans]
      .slice(0, 7)
      .reverse()
      .map((s) => ({
        name: s.hostname,
        score: s.overall_score,
      }))
  }, [scans])

  const trendDelta = useMemo(() => {
    if (trendData.length < 2) return null
    return trendData[trendData.length - 1].score - trendData[0].score
  }, [trendData])

  const handleQuickScan = async (e: FormEvent) => {
    e.preventDefault()
    if (!quickUrl.trim() || !quickAuth) return
    await runNewScan({
      target_url: quickUrl.trim(),
      api_endpoint: null,
      authorized_confirmation: true,
      check_headers: true,
      check_ssl: true,
      check_api: false,
    })
    setQuickUrl('')
  }

  if (loadingList || loadingReport) {
    return (
      <div className="flex h-80 items-center justify-center gap-3 text-sm font-medium text-slate-300">
        <Loader2 className="h-5 w-5 animate-spin text-cyan-400" />
        Loading defensive security telemetry...
      </div>
    )
  }

  // Rich Visitor Overview when no scan has been run yet
  if (!activeReport) {
    return (
      <div className="space-y-7">
        {/* Hero Command Center Welcome */}
        <motion.section
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          className="glass-panel relative overflow-hidden rounded-3xl p-7 sm:p-10"
        >
          <div className="pointer-events-none absolute -right-24 -top-24 h-80 w-80 rounded-full bg-cyan-500/15 blur-3xl" />
          <div className="pointer-events-none absolute -bottom-24 left-12 h-72 w-72 rounded-full bg-emerald-500/15 blur-3xl" />

          <div className="relative grid items-center gap-8 lg:grid-cols-12">
            <div className="space-y-5 lg:col-span-7">
              <div className="inline-flex items-center gap-2 rounded-full border border-cyan-400/35 bg-cyan-500/15 px-3.5 py-1 font-mono text-xs font-semibold uppercase tracking-widest text-cyan-200">
                <span className="h-2 w-2 rounded-full bg-emerald-400" />
                Scan • Analyze • Secure
              </div>

              <h2 className="bg-gradient-to-r from-white via-sky-200 to-emerald-300 bg-clip-text font-display text-3xl font-extrabold leading-tight tracking-tight text-transparent sm:text-4xl">
                Advanced Web &amp; API Security Assessment Command Center
              </h2>

              <p className="text-[15px] leading-relaxed text-slate-200">
                Run passive, non-destructive security audits on your authorized websites and APIs. Inspect HTTP security headers, validate SSL/TLS certificates, detect misconfigurations, and get copy-ready OWASP hardening playbooks in seconds.
              </p>

              {/* Inline Quick Scan Form right on Overview */}
              <form
                onSubmit={handleQuickScan}
                className="space-y-3 rounded-2xl border border-white/15 bg-slate-950/85 p-4"
              >
                <div className="flex flex-col gap-3 sm:flex-row">
                  <div className="relative flex-1">
                    <Globe className="pointer-events-none absolute left-3.5 top-3 h-4 w-4 text-cyan-300" />
                    <input
                      type="text"
                      required
                      placeholder="https://your-authorized-domain.com"
                      value={quickUrl}
                      onChange={(e) => setQuickUrl(e.target.value)}
                      className="w-full rounded-xl border border-white/15 bg-[#060b18] py-2.5 pl-10 pr-4 font-mono text-[13px] text-white placeholder-slate-400 focus:border-cyan-400/60 focus:outline-none focus:ring-2 focus:ring-cyan-500/20"
                    />
                  </div>
                  <button
                    type="submit"
                    disabled={scanning || !quickAuth || !quickUrl.trim()}
                    className="inline-flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-sky-400 via-cyan-400 to-emerald-400 px-5 py-2.5 text-[13px] font-bold text-slate-950 shadow-[0_0_28px_-6px_rgba(6,182,212,0.8)] transition hover:scale-[1.01] hover:brightness-110 disabled:cursor-not-allowed disabled:opacity-45"
                  >
                    {scanning ? (
                      <Loader2 className="h-4 w-4 animate-spin" />
                    ) : (
                      <Radar className="h-4 w-4" />
                    )}
                    {scanning ? 'Scanning...' : 'Quick Scan'}
                  </button>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2">
                  <label className="flex cursor-pointer items-center gap-2 text-xs text-amber-200">
                    <input
                      type="checkbox"
                      checked={quickAuth}
                      onChange={(e) => setQuickAuth(e.target.checked)}
                      className="h-4 w-4 rounded border-amber-400/50 bg-slate-900 text-emerald-500"
                    />
                    I own or have written authorization to assess this target.
                  </label>
                  <div className="flex flex-wrap items-center gap-3">
                    <button
                      type="button"
                      disabled={seedingDemo}
                      onClick={async () => {
                        setSeedingDemo(true)
                        try {
                          await api.seedDemoScans()
                          await refreshScans()
                        } finally {
                          setSeedingDemo(false)
                        }
                      }}
                      className="inline-flex items-center gap-1 font-mono text-xs font-bold text-emerald-300 hover:underline disabled:opacity-50"
                    >
                      <Sparkles className="h-3.5 w-3.5" />
                      {seedingDemo ? 'Loading Demo...' : 'Load Demo Audits'}
                    </button>
                    <button
                      type="button"
                      onClick={openScanModal}
                      className="font-mono text-xs font-semibold text-cyan-300 hover:underline"
                    >
                      + Advanced options (API / Batch)
                    </button>
                  </div>
                </div>

                {scanError && (
                  <div className="flex items-center gap-2 rounded-xl border border-rose-500/40 bg-rose-500/15 px-3 py-2 text-xs text-rose-200">
                    <AlertCircle className="h-4 w-4 shrink-0 text-rose-300" />
                    {scanError}
                  </div>
                )}
              </form>
            </div>

            <div className="lg:col-span-5">
              <div className="overflow-hidden rounded-2xl border border-cyan-400/25 shadow-[0_24px_65px_-20px_rgba(6,182,212,0.45)]">
                <img
                  src="/images/SecureScan.png"
                  alt="SecureScan — Scan, Analyze, Secure"
                  className="w-full object-cover"
                />
              </div>
              <p className="mt-3 text-center font-serif text-xs italic text-slate-300">
                “Defensive security visibility built for modern engineering teams — by Hassan Abdikadir.”
              </p>
            </div>
          </div>
        </motion.section>

        {/* System Readiness Telemetry Strip */}
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {[
            {
              label: 'Scanner Engine',
              value: backendHealth ? `Online • v${backendHealth.version}` : 'Offline',
              sub: backendHealth ? 'FastAPI Async Passive Core' : 'Start backend on port 8000',
              icon: Activity,
              color: backendHealth ? 'text-emerald-300' : 'text-rose-300',
            },
            { label: 'SSRF Protection', value: 'Enforced', sub: 'Private IPs blocked by default', icon: ShieldCheck, color: 'text-cyan-300' },
            { label: 'OWASP Coverage', value: '8 Headers + TLS', sub: 'HSTS, CSP, XFO, TLS 1.3', icon: Lock, color: 'text-sky-300' },
            { label: 'Audit Storage', value: 'SQLite Ready', sub: 'Instant history & CSV/JSON', icon: Gauge, color: 'text-violet-300' },
          ].map((item) => {
            const Icon = item.icon
            return (
              <div key={item.label} className="glass-panel glass-panel-hover rounded-2xl p-5">
                <div className="flex items-center justify-between">
                  <span className="font-mono text-xs font-semibold uppercase tracking-wider text-slate-300">
                    {item.label}
                  </span>
                  <Icon className={`h-4 w-4 ${item.color}`} />
                </div>
                <div className={`mt-2 font-display text-xl font-extrabold ${item.color}`}>
                  {item.value}
                </div>
                <p className="mt-1 text-xs text-slate-300">{item.sub}</p>
              </div>
            )
          })}
        </div>

        {/* 7 Defensive Platform Pillars */}
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="font-display text-lg font-bold text-white">
                Platform Assessment Capabilities
              </h3>
              <p className="text-[13px] text-slate-300">
                Explore all 7 defensive security modules built into SecureScan
              </p>
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {CAPABILITY_PILLARS.map((pillar, idx) => {
              const Icon = pillar.icon
              return (
                <motion.div
                  key={pillar.title}
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: idx * 0.04 }}
                >
                  <Link
                    to={pillar.to}
                    className="glass-panel glass-panel-hover group flex h-full flex-col justify-between rounded-2xl p-5"
                  >
                    <div>
                      <div
                        className={cn(
                          'inline-flex rounded-xl border p-2.5',
                          pillar.accent,
                        )}
                      >
                        <Icon className="h-5 w-5" />
                      </div>
                      <h4 className="mt-3.5 font-display text-[15px] font-bold text-white group-hover:text-cyan-200">
                        {pillar.title}
                      </h4>
                      <p className="mt-1 text-[13px] leading-relaxed text-slate-300">
                        {pillar.desc}
                      </p>
                    </div>
                    <span className="mt-4 inline-flex items-center gap-1 font-mono text-xs font-semibold text-cyan-300 group-hover:translate-x-0.5 transition-transform">
                      Open Module <ArrowRight className="h-3.5 w-3.5" />
                    </span>
                  </Link>
                </motion.div>
              )
            })}
          </div>
        </div>
      </div>
    )
  }

  // Active Scan Command Center Metrics
  const headerEnforced = activeReport.header_analysis.headers.filter((h) => h.status === 'pass').length
  const headerTotal = activeReport.header_analysis.headers.length
  const hstsCheck = activeReport.header_analysis.headers.find(
    (h) => h.name === 'Strict-Transport-Security',
  )
  const cspCheck = activeReport.header_analysis.headers.find(
    (h) => h.name === 'Content-Security-Policy',
  )

  const apiPassed = activeReport.api_security.checks.filter((c) => c.status === 'pass').length
  const apiTotal = activeReport.api_security.checks.length
  const hasRateLimit = Object.keys(activeReport.api_security.rate_limit_headers).length > 0
  const hasWildcardCors = activeReport.api_security.cors_allow_origin === '*' ? 1 : 0
  const disclosureCount = Object.keys(activeReport.header_analysis.disclosure_headers).length

  const filteredFindings = activeReport.findings.filter((f) => {
    const matchesSev = severityFilter === 'all' || f.severity === severityFilter
    const q = findingQuery.trim().toLowerCase()
    const matchesQ =
      !q ||
      f.title.toLowerCase().includes(q) ||
      f.description.toLowerCase().includes(q) ||
      (f.evidence ?? '').toLowerCase().includes(q)
    return matchesSev && matchesQ
  })

  // Radial gauge math
  const radius = 44
  const circumference = 2 * Math.PI * radius
  const dashOffset = circumference - (activeReport.overall_score / 100) * circumference

  const allFilterButtons: { key: 'all' | Severity; label: string; count: number }[] = [
    { key: 'all', label: 'All', count: activeReport.findings.length },
    { key: 'critical', label: 'Critical', count: activeReport.severity_summary.critical },
    { key: 'high', label: 'High', count: activeReport.severity_summary.high },
    { key: 'medium', label: 'Medium', count: activeReport.severity_summary.medium },
    { key: 'low', label: 'Low', count: activeReport.severity_summary.low },
  ]
  const filterButtons = allFilterButtons.filter((b) => b.key === 'all' || b.count > 0)

  const criticalAndHigh =
    activeReport.severity_summary.critical + activeReport.severity_summary.high

  return (
    <div className="space-y-6">
      {/* Executive Quick-Glance Telemetry Strip + 1-Click Re-Scan */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="text-xs font-mono text-slate-300">
          Active Assessment:{' '}
          <span className="font-bold text-cyan-300">{activeReport.hostname}</span>
        </div>
        <button
          type="button"
          onClick={() => void rescanActiveTarget()}
          disabled={scanning}
          className="inline-flex items-center gap-2 rounded-xl border border-emerald-400/40 bg-emerald-500/15 px-3.5 py-1.5 font-mono text-xs font-bold text-emerald-200 transition hover:bg-emerald-500/25 disabled:opacity-50"
        >
          <RefreshCw className={cn('h-3.5 w-3.5', scanning && 'animate-spin')} />
          {scanning ? 'Re-Scanning Target...' : 'Re-Scan Active Target'}
        </button>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {[
          {
            label: 'Active Grade & Score',
            val: `${activeReport.grade} • ${activeReport.overall_score}/100`,
            sub: activeReport.hostname,
            icon: ShieldCheck,
            color: scoreColorText(activeReport.overall_score),
          },
          {
            label: 'Priority Findings',
            val: `${criticalAndHigh}`,
            sub: `${activeReport.severity_summary.critical} critical • ${activeReport.severity_summary.high} high`,
            icon: AlertTriangle,
            color: criticalAndHigh > 0 ? 'text-rose-300' : 'text-emerald-300',
          },
          {
            label: 'Response Latency',
            val:
              activeReport.header_analysis.response_time_ms !== null
                ? `${activeReport.header_analysis.response_time_ms} ms`
                : 'N/A',
            sub: `HTTP ${activeReport.header_analysis.status_code ?? '—'} • Passive GET`,
            icon: Gauge,
            color: 'text-cyan-300',
          },
          {
            label: 'Total Audits Logged',
            val: `${scans.length}`,
            sub: 'Persisted in SQLite archive',
            icon: Activity,
            color: 'text-sky-300',
          },
        ].map((kpi, idx) => {
          const Icon = kpi.icon
          return (
            <motion.div
              key={kpi.label}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: idx * 0.04 }}
              className="glass-panel glass-panel-hover rounded-2xl p-4 sm:p-5"
            >
              <div className="flex items-center justify-between">
                <span className="font-mono text-xs font-semibold uppercase tracking-wider text-slate-300">
                  {kpi.label}
                </span>
                <Icon className={`h-4 w-4 ${kpi.color}`} />
              </div>
              <div className={`mt-2 truncate font-display text-2xl font-extrabold ${kpi.color}`}>
                {kpi.val}
              </div>
              <p className="mt-1 truncate text-xs text-slate-300">{kpi.sub}</p>
            </motion.div>
          )
        })}
      </div>

      {/* TOP ROW: 3 Signature Command Cards matching sample */}
      <div className="grid gap-5 lg:grid-cols-3">
        {/* Card 1: Security Posture */}
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.3 }}
          className="glass-panel glass-panel-hover flex flex-col justify-between rounded-2xl p-6"
        >
          <div className="flex items-start justify-between gap-2">
            <div>
              <h2 className="font-display text-lg font-bold text-white">Security Posture</h2>
              <p className="text-[13px] text-slate-300">Weighted defensive index</p>
            </div>
            <span className="rounded-full border border-emerald-400/40 bg-emerald-500/20 px-3.5 py-1 font-mono text-xs font-bold text-emerald-200">
              Grade {activeReport.grade}
            </span>
          </div>

          <div className="mt-6 flex items-center gap-6">
            <div className="relative h-32 w-32 shrink-0">
              <svg className="h-full w-full -rotate-90" viewBox="0 0 100 100">
                <circle
                  cx="50"
                  cy="50"
                  r={radius}
                  fill="none"
                  stroke="rgba(30, 41, 59, 0.95)"
                  strokeWidth="8"
                />
                <motion.circle
                  cx="50"
                  cy="50"
                  r={radius}
                  fill="none"
                  stroke="url(#postureGrad)"
                  strokeWidth="8"
                  strokeLinecap="round"
                  strokeDasharray={circumference}
                  initial={{ strokeDashoffset: circumference }}
                  animate={{ strokeDashoffset: dashOffset }}
                  transition={{ duration: 0.85, ease: 'easeOut' }}
                />
                <defs>
                  <linearGradient id="postureGrad" x1="0%" y1="0%" x2="100%" y2="0%">
                    <stop offset="0%" stopColor="#38bdf8" />
                    <stop offset="100%" stopColor="#10b981" />
                  </linearGradient>
                </defs>
              </svg>
              <div className="absolute inset-0 flex flex-col items-center justify-center">
                <span className="font-display text-3xl font-extrabold text-white">
                  {activeReport.overall_score}
                </span>
                <span className="font-mono text-xs font-medium text-slate-300">/ 100</span>
              </div>
            </div>

            <div className="flex-1 space-y-3.5">
              {[
                {
                  label: 'SSL / TLS',
                  val: activeReport.ssl_tls.checked ? activeReport.ssl_tls.score : 0,
                  bar: 'bg-emerald-400',
                  text: 'text-emerald-300',
                },
                {
                  label: 'HTTP Headers',
                  val: activeReport.header_analysis.checked ? activeReport.header_analysis.score : 0,
                  bar: 'bg-sky-400',
                  text: 'text-sky-300',
                },
                {
                  label: 'API Security',
                  val: activeReport.api_security.checked ? activeReport.api_security.score : 100,
                  bar: 'bg-violet-400',
                  text: 'text-violet-300',
                },
              ].map((m) => (
                <div key={m.label}>
                  <div className="mb-1.5 flex items-center justify-between text-[13px]">
                    <span className="font-medium text-slate-200">{m.label}</span>
                    <span className={`font-mono font-bold ${m.text}`}>{m.val}%</span>
                  </div>
                  <div className="h-2 w-full overflow-hidden rounded-full bg-slate-800">
                    <motion.div
                      initial={{ width: 0 }}
                      animate={{ width: `${m.val}%` }}
                      transition={{ duration: 0.75, ease: 'easeOut' }}
                      className={`h-full rounded-full ${m.bar}`}
                    />
                  </div>
                </div>
              ))}
            </div>
          </div>
        </motion.div>

        {/* Card 2: Headers & SSL/TLS */}
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.3, delay: 0.06 }}
          className="glass-panel glass-panel-hover flex flex-col justify-between rounded-2xl p-6"
        >
          <div className="flex items-start justify-between gap-2">
            <div>
              <h2 className="font-display text-lg font-bold text-white">Headers &amp; SSL/TLS</h2>
              <p className="text-[13px] text-slate-300">
                {activeReport.ssl_tls.protocol_version ?? 'TLS N/A'} • {headerEnforced}/{headerTotal}{' '}
                Headers Enforced
              </p>
            </div>
            <ShieldCheck className="h-5 w-5 text-emerald-400" />
          </div>

          <div className="mt-5 divide-y divide-white/[0.08] font-mono text-[12.5px]">
            <div className="flex items-center justify-between py-2.5">
              <span className="truncate pr-2 text-slate-100">
                {activeReport.ssl_tls.protocol_version ?? 'TLS'} •{' '}
                {activeReport.ssl_tls.cipher_suite?.slice(0, 14) ?? 'No Cipher'}
              </span>
              <span
                className={cn(
                  'rounded-md border px-2.5 py-0.5 text-[11px] font-bold uppercase',
                  activeReport.ssl_tls.https_enabled && !activeReport.ssl_tls.error
                    ? 'border-emerald-400/35 bg-emerald-500/15 text-emerald-300'
                    : 'border-rose-400/35 bg-rose-500/15 text-rose-300',
                )}
              >
                {activeReport.ssl_tls.https_enabled && !activeReport.ssl_tls.error ? 'PASS' : 'FAIL'}
              </span>
            </div>

            <div className="flex items-center justify-between py-2.5">
              <span className="text-slate-100">Strict-Transport-Security</span>
              <span
                className={cn(
                  'rounded-md border px-2.5 py-0.5 text-[11px] font-bold uppercase',
                  hstsCheck?.status === 'pass'
                    ? 'border-emerald-400/35 bg-emerald-500/15 text-emerald-300'
                    : 'border-rose-400/35 bg-rose-500/15 text-rose-300',
                )}
              >
                {hstsCheck?.status === 'pass' ? 'PASS' : 'FAIL'}
              </span>
            </div>

            <div className="flex items-center justify-between py-2.5">
              <span className="text-slate-100">Content-Security-Policy</span>
              <span
                className={cn(
                  'rounded-md border px-2.5 py-0.5 text-[11px] font-bold uppercase',
                  cspCheck?.status === 'pass'
                    ? 'border-emerald-400/35 bg-emerald-500/15 text-emerald-300'
                    : cspCheck?.status === 'warn'
                      ? 'border-amber-400/35 bg-amber-500/15 text-amber-300'
                      : 'border-rose-400/35 bg-rose-500/15 text-rose-300',
                )}
              >
                {cspCheck?.status?.toUpperCase() ?? 'FAIL'}
              </span>
            </div>

            <div className="flex items-center justify-between py-2.5">
              <span className="text-slate-100">
                TLS Cert •{' '}
                {activeReport.ssl_tls.days_until_expiry !== null
                  ? `${activeReport.ssl_tls.days_until_expiry}d left`
                  : 'N/A'}
              </span>
              <span
                className={cn(
                  'rounded-md border px-2.5 py-0.5 text-[11px] font-bold uppercase',
                  activeReport.ssl_tls.certificate_valid
                    ? 'border-emerald-400/35 bg-emerald-500/15 text-emerald-300'
                    : 'border-rose-400/35 bg-rose-500/15 text-rose-300',
                )}
              >
                {activeReport.ssl_tls.certificate_valid ? 'VALID' : 'INVALID'}
              </span>
            </div>
          </div>

          <div className="mt-3 flex items-center justify-between border-t border-white/[0.06] pt-3">
            <Link
              to="/headers"
              className="font-mono text-xs font-semibold text-cyan-300 hover:underline"
            >
              Inspect Headers →
            </Link>
            <Link
              to="/ssl"
              className="font-mono text-xs font-semibold text-emerald-300 hover:underline"
            >
              Inspect TLS →
            </Link>
          </div>
        </motion.div>

        {/* Card 3: API Endpoint Checks */}
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.3, delay: 0.12 }}
          className="glass-panel glass-panel-hover flex flex-col justify-between rounded-2xl p-6"
        >
          <div className="flex items-start justify-between gap-2">
            <div>
              <h2 className="font-display text-lg font-bold text-white">API Endpoint Checks</h2>
              <p className="text-[13px] text-slate-300">
                {activeReport.api_security.checked
                  ? `${apiTotal} passive API checks audited`
                  : 'Attach an API URL to audit endpoints'}
              </p>
            </div>
            <Network className="h-5 w-5 text-cyan-400" />
          </div>

          <div className="mt-5 grid grid-cols-2 gap-3">
            <div className="rounded-xl border border-white/[0.08] bg-slate-950/80 p-4">
              <div className="font-mono text-2xl font-extrabold text-emerald-300">
                {activeReport.api_security.checked ? `${apiPassed}/${apiTotal}` : '—'}
              </div>
              <div className="mt-1 text-xs font-medium text-slate-300">API Checks Passed</div>
            </div>

            <div className="rounded-xl border border-white/[0.08] bg-slate-950/80 p-4">
              <div
                className={cn(
                  'font-mono text-2xl font-extrabold',
                  hasRateLimit ? 'text-emerald-300' : 'text-amber-300',
                )}
              >
                {activeReport.api_security.checked ? (hasRateLimit ? 'Active' : 'None') : '—'}
              </div>
              <div className="mt-1 text-xs font-medium text-slate-300">Rate Limit Headers</div>
            </div>

            <div className="rounded-xl border border-white/[0.08] bg-slate-950/80 p-4">
              <div className="font-mono text-2xl font-extrabold text-white">
                {activeReport.api_security.checked ? hasWildcardCors : 0}
              </div>
              <div className="mt-1 text-xs font-medium text-slate-300">Open CORS Wildcards</div>
            </div>

            <div className="rounded-xl border border-white/[0.08] bg-slate-950/80 p-4">
              <div
                className={cn(
                  'font-mono text-2xl font-extrabold',
                  disclosureCount > 0 ? 'text-rose-300' : 'text-emerald-300',
                )}
              >
                {disclosureCount}
              </div>
              <div className="mt-1 text-xs font-medium text-slate-300">Banner Disclosures</div>
            </div>
          </div>

          <div className="mt-3 border-t border-white/[0.06] pt-3">
            <Link
              to="/api-endpoints"
              className="font-mono text-xs font-semibold text-cyan-300 hover:underline"
            >
              Open API Endpoint Auditor →
            </Link>
          </div>
        </motion.div>
      </div>

      {/* BOTTOM GRID: 8 cols Findings / 4 cols Trend + Scan History + Compliance */}
      <div className="grid gap-6 lg:grid-cols-12">
        {/* Left: Vulnerability Findings & Recommendations */}
        <div className="glass-panel rounded-2xl p-6 lg:col-span-8">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="font-display text-lg font-bold text-white">
                Vulnerability Findings &amp; Recommendations
              </h2>
              <p className="text-[13px] text-slate-300">
                Prioritized defensive remediations for active target
              </p>
            </div>
            <Link
              to="/vulnerabilities"
              className="font-mono text-xs font-semibold text-cyan-300 hover:underline"
            >
              Full Findings Manager →
            </Link>
          </div>

          <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap gap-2">
              {filterButtons.map((btn) => (
                <button
                  key={btn.key}
                  onClick={() => setSeverityFilter(btn.key)}
                  className={cn(
                    'rounded-full border px-3.5 py-1.5 font-mono text-xs font-semibold transition',
                    severityFilter === btn.key
                      ? 'border-cyan-400/60 bg-cyan-500/20 text-cyan-100'
                      : 'border-white/15 bg-slate-950/70 text-slate-300 hover:border-white/30 hover:text-white',
                  )}
                >
                  {btn.label} ({btn.count})
                </button>
              ))}
            </div>

            <div className="relative w-full sm:w-56">
              <Search className="pointer-events-none absolute left-3 top-2.5 h-3.5 w-3.5 text-slate-400" />
              <input
                type="text"
                placeholder="Search findings..."
                value={findingQuery}
                onChange={(e) => setFindingQuery(e.target.value)}
                className="w-full rounded-xl border border-white/15 bg-slate-950/90 py-1.5 pl-9 pr-3 text-xs text-white placeholder-slate-400 focus:border-cyan-400/60 focus:outline-none"
              />
            </div>
          </div>

          <div className="space-y-3.5">
            {filteredFindings.length === 0 ? (
              <div className="flex flex-col items-center justify-center gap-2 rounded-2xl border border-emerald-500/30 bg-emerald-500/10 p-6 text-center text-sm font-medium text-emerald-200">
                <div className="flex items-center gap-2">
                  <CheckCircle2 className="h-5 w-5 text-emerald-400" />
                  No findings match your current filter.
                </div>
                {(severityFilter !== 'all' || findingQuery.trim() !== '') && (
                  <button
                    type="button"
                    onClick={() => {
                      setSeverityFilter('all')
                      setFindingQuery('')
                    }}
                    className="mt-1 rounded-lg border border-cyan-400/40 bg-cyan-500/15 px-3 py-1 font-mono text-xs font-semibold text-cyan-200 hover:bg-cyan-500/25"
                  >
                    Clear Filters
                  </button>
                )}
              </div>
            ) : (
              filteredFindings.map((finding) => {
                const rec =
                  activeReport.recommendations.find(
                    (r) =>
                      r.category === finding.category &&
                      finding.title
                        .toLowerCase()
                        .includes(r.title.split(' ').slice(-1)[0].toLowerCase()),
                  ) ?? activeReport.recommendations.find((r) => r.category === finding.category)
                return <FindingCard key={finding.id} finding={finding} matchingRecommendation={rec} />
              })
            )}
          </div>
        </div>

        {/* Right: Posture Trend + Scan History + OWASP Readiness */}
        <div className="space-y-6 lg:col-span-4">
          {/* Posture Trend Card */}
          <div className="glass-panel rounded-2xl p-6">
            <div className="mb-4 flex items-start justify-between">
              <div>
                <h2 className="font-display text-lg font-bold text-white">Posture Trend</h2>
                <p className="text-[13px] text-slate-300">
                  Last {trendData.length} authorized assessments
                </p>
              </div>
              {trendDelta !== null && (
                <span
                  className={cn(
                    'inline-flex items-center gap-0.5 rounded-full border px-2.5 py-0.5 font-mono text-xs font-bold',
                    trendDelta >= 0
                      ? 'border-emerald-400/35 bg-emerald-500/15 text-emerald-300'
                      : 'border-rose-400/35 bg-rose-500/15 text-rose-300',
                  )}
                >
                  {trendDelta >= 0 ? `+${trendDelta}` : trendDelta} pts
                  <ArrowUpRight className="h-3.5 w-3.5" />
                </span>
              )}
            </div>

            <div className="h-40 w-full rounded-xl border border-white/[0.08] bg-slate-950/80 p-2">
              {trendData.length < 2 ? (
                <div className="flex h-full flex-col items-center justify-center text-center">
                  <div className="font-mono text-2xl font-extrabold text-emerald-300">
                    {activeReport.overall_score}/100
                  </div>
                  <p className="mt-1 text-xs text-slate-300">
                    Baseline recorded — run another scan to plot trend delta
                  </p>
                </div>
              ) : (
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={trendData} margin={{ top: 10, right: 10, left: 10, bottom: 4 }}>
                    <defs>
                      <linearGradient id="trendArea" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="#06b6d4" stopOpacity={0.45} />
                        <stop offset="95%" stopColor="#10b981" stopOpacity={0.03} />
                      </linearGradient>
                    </defs>
                    <Tooltip
                      contentStyle={{
                        backgroundColor: '#070c18',
                        border: '1px solid rgba(34,211,238,0.45)',
                        borderRadius: '10px',
                        fontSize: '12px',
                        color: '#f8fafc',
                      }}
                    />
                    <Area
                      type="monotone"
                      dataKey="score"
                      stroke="#22d3ee"
                      strokeWidth={2.5}
                      fill="url(#trendArea)"
                      dot={{ r: 3.5, fill: '#34d399', strokeWidth: 0 }}
                    />
                  </AreaChart>
                </ResponsiveContainer>
              )}
            </div>
          </div>

          {/* Compact Scan History Card */}
          <div className="glass-panel rounded-2xl p-6">
            <div className="mb-4 flex items-center justify-between">
              <h2 className="font-display text-lg font-bold text-white">Scan History</h2>
              <span className="font-mono text-[11px] font-semibold uppercase tracking-wider text-slate-300">
                UTC TIMESTAMPS
              </span>
            </div>

            <div className="overflow-hidden rounded-xl border border-white/[0.08] bg-slate-950/75">
              <table className="w-full text-left font-mono text-[12.5px]">
                <thead>
                  <tr className="border-b border-white/[0.08] text-[11px] uppercase tracking-wider text-slate-400">
                    <th className="px-3.5 py-2.5">Target</th>
                    <th className="px-3.5 py-2.5">Score</th>
                    <th className="px-3.5 py-2.5 text-right">Time</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/[0.06]">
                  {scans.slice(0, 6).map((scan) => {
                    const isSelected = scan.id === activeReport.id
                    return (
                      <tr
                        key={scan.id}
                        onClick={() => void selectScan(scan.id)}
                        className={cn(
                          'cursor-pointer transition',
                          isSelected ? 'bg-cyan-500/15' : 'hover:bg-white/[0.04]',
                        )}
                      >
                        <td className="max-w-[135px] truncate px-3.5 py-3 font-medium text-slate-100">
                          {scan.hostname}
                        </td>
                        <td className={cn('px-3.5 py-3 font-bold', scoreColorText(scan.overall_score))}>
                          {scan.overall_score}/100
                        </td>
                        <td className="px-3.5 py-3 text-right text-xs text-slate-300">
                          {new Date(scan.created_at).toLocaleTimeString([], {
                            hour: '2-digit',
                            minute: '2-digit',
                          })}
                        </td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            </div>

            <div className="mt-3 text-right">
              <Link
                to="/history"
                className="font-mono text-xs font-semibold text-cyan-300 hover:underline"
              >
                View Full Archive →
              </Link>
            </div>
          </div>

          {/* OWASP Compliance Readiness Mini-Card */}
          <div className="glass-panel rounded-2xl p-6">
            <h2 className="font-display text-base font-bold text-white">
              OWASP Baseline Readiness
            </h2>
            <p className="mt-0.5 text-xs text-slate-300">
              Passive defensive posture alignment
            </p>
            <div className="mt-4 space-y-3">
              {[
                {
                  label: 'OWASP Secure Headers',
                  pct: activeReport.header_analysis.score,
                  color: 'bg-sky-400',
                },
                {
                  label: 'Transport Security (TLS)',
                  pct: activeReport.ssl_tls.score,
                  color: 'bg-emerald-400',
                },
                {
                  label: 'API Configuration Hygiene',
                  pct: activeReport.api_security.checked ? activeReport.api_security.score : 100,
                  color: 'bg-violet-400',
                },
                ...(activeReport.domain_security?.checked
                  ? [
                      {
                        label: 'DNS & HTTPS Redirect (SPF/DMARC/CAA)',
                        pct: activeReport.domain_security.score,
                        color: 'bg-cyan-400',
                      },
                    ]
                  : []),
                ...(activeReport.web_hygiene?.checked
                  ? [
                      {
                        label: 'Web Hygiene (Cookies, SRI & Mixed Content)',
                        pct: activeReport.web_hygiene.score,
                        color: 'bg-teal-400',
                      },
                    ]
                  : []),
              ].map((row) => (
                <div key={row.label}>
                  <div className="mb-1 flex items-center justify-between text-xs">
                    <span className="font-medium text-slate-200">{row.label}</span>
                    <span className="font-mono font-bold text-white">{row.pct}%</span>
                  </div>
                  <div className="h-2 w-full overflow-hidden rounded-full bg-slate-800">
                    <div
                      className={`h-full rounded-full ${row.color}`}
                      style={{ width: `${row.pct}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
