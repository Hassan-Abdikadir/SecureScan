import { useMemo, useState, type FormEvent } from 'react'
import {
  ShieldCheck,
  ShieldAlert,
  AlertTriangle,
  EyeOff,
  Search,
  Copy,
  Check,
  Radar,
  Code2,
  Download,
  Globe,
  Loader2,
  AlertCircle,
  ChevronDown,
  ChevronUp,
  ExternalLink,
  CheckCircle2,
  RefreshCw,
  FileSpreadsheet,
  Terminal,
} from 'lucide-react'
import { AnimatePresence, motion } from 'framer-motion'
import { useScans } from '../context/ScanContext'
import { SeverityBadge, StatusBadge } from '../components/SeverityBadge'
import { cn } from '../lib/cn'

type HeaderFilter = 'all' | 'pass' | 'warn' | 'fail'
type StackTab = 'nginx' | 'fastapi' | 'express' | 'apache' | 'cloudflare'
type GeneratorMode = 'missing_only' | 'full_baseline'

const RECOMMENDED_HEADER_VALUES: Record<string, string> = {
  'Strict-Transport-Security': 'max-age=31536000; includeSubDomains; preload',
  'Content-Security-Policy': "default-src 'self'; script-src 'self'; object-src 'none'; frame-ancestors 'none'",
  'X-Frame-Options': 'DENY',
  'X-Content-Type-Options': 'nosniff',
  'Referrer-Policy': 'strict-origin-when-cross-origin',
  'Permissions-Policy': 'camera=(), microphone=(), geolocation=()',
  'Cross-Origin-Opener-Policy': 'same-origin',
  'Cross-Origin-Resource-Policy': 'same-origin',
}

function generateStackConfig(
  stack: StackTab,
  targetHeaders: string[],
  disclosureKeys: string[],
  hostname?: string,
): { filename: string; code: string } {
  const label = hostname ? `for ${hostname}` : '(OWASP Baseline)'
  const pairs = targetHeaders.map((name) => [name, RECOMMENDED_HEADER_VALUES[name] ?? ''] as const)

  if (pairs.length === 0 && disclosureKeys.length === 0) {
    return {
      filename: `security-headers.${stack}.txt`,
      code: `# All 8 OWASP security headers are already enforced ${label}!\n# No additional hardening directives required.`,
    }
  }

  if (stack === 'nginx') {
    const lines = [
      `# Nginx Defensive Security Headers ${label}`,
      ...pairs.map(([k, v]) => `add_header ${k} "${v}" always;`),
      ...(disclosureKeys.length > 0
        ? [
            'server_tokens off;',
            ...disclosureKeys
              .filter((k) => k.toLowerCase() !== 'server')
              .map((k) => `proxy_hide_header ${k};`),
          ]
        : ['server_tokens off;']),
    ]
    return { filename: 'security-headers.nginx.conf', code: lines.join('\n') }
  }

  if (stack === 'fastapi') {
    const lines = [
      `# FastAPI Defensive Security Headers Middleware ${label}`,
      'from fastapi import FastAPI, Request',
      '',
      'app = FastAPI()',
      '',
      '@app.middleware("http")',
      'async def add_security_headers(request: Request, call_next):',
      '    response = await call_next(request)',
      ...pairs.map(([k, v]) => `    response.headers["${k}"] = "${v}"`),
      ...disclosureKeys.map((k) => `    response.headers.pop("${k.toLowerCase()}", None)`),
      '    return response',
    ]
    return { filename: 'security_headers_middleware.py', code: lines.join('\n') }
  }

  if (stack === 'express') {
    const lines = [
      `// Express.js Defensive Security Headers Middleware ${label}`,
      'import express from "express";',
      'const app = express();',
      'app.disable("x-powered-by");',
      '',
      'app.use((_req, res, next) => {',
      ...pairs.map(([k, v]) => `  res.setHeader("${k}", "${v}");`),
      ...disclosureKeys.map((k) => `  res.removeHeader("${k}");`),
      '  next();',
      '});',
    ]
    return { filename: 'security-headers.express.ts', code: lines.join('\n') }
  }

  if (stack === 'apache') {
    const lines = [
      `# Apache (.htaccess / VirtualHost) Security Headers ${label}`,
      '<IfModule mod_headers.c>',
      ...pairs.map(([k, v]) => `  Header always set ${k} "${v}"`),
      ...disclosureKeys.map((k) => `  Header always unset ${k}`),
      '</IfModule>',
      'ServerTokens Prod',
      'ServerSignature Off',
    ]
    return { filename: 'security-headers.htaccess', code: lines.join('\n') }
  }

  const cfLines = [
    `// Cloudflare Worker — Edge Security Headers ${label}`,
    'export default {',
    '  async fetch(request) {',
    '    const response = await fetch(request);',
    '    const headers = new Headers(response.headers);',
    ...pairs.map(([k, v]) => `    headers.set("${k}", "${v}");`),
    ...disclosureKeys.map((k) => `    headers.delete("${k}");`),
    '    return new Response(response.body, { status: response.status, headers });',
    '  },',
    '};',
  ]
  return { filename: 'security-headers-worker.js', code: cfLines.join('\n') }
}

export function HeadersPage() {
  const { activeReport, runNewScan, rescanActiveTarget, scanning, scanError, openScanModal } =
    useScans()
  const [filter, setFilter] = useState<HeaderFilter>('all')
  const [search, setSearch] = useState('')
  const [stack, setStack] = useState<StackTab>('nginx')
  const [genMode, setGenMode] = useState<GeneratorMode>('missing_only')
  const [copiedKey, setCopiedKey] = useState<string | null>(null)
  const [expandedHeader, setExpandedHeader] = useState<string | null>(null)
  const [showRawHeaders, setShowRawHeaders] = useState(false)
  const [quickUrl, setQuickUrl] = useState('')
  const [quickAuth, setQuickAuth] = useState(false)

  const data = activeReport?.header_analysis
  const headers = data?.headers ?? []
  const disclosures = data?.disclosure_headers ?? {}
  const rawHeaders = data?.raw_headers ?? {}

  const stats = useMemo(() => {
    const passed = headers.filter((h) => h.status === 'pass').length
    const warned = headers.filter((h) => h.status === 'warn').length
    const failed = headers.filter((h) => h.status === 'fail').length
    const total = headers.length
    return {
      passed,
      warned,
      failed,
      total,
      passPct: total ? Math.round((passed / total) * 100) : 0,
      warnPct: total ? Math.round((warned / total) * 100) : 0,
      failPct: total ? Math.round((failed / total) * 100) : 0,
    }
  }, [headers])

  const filteredHeaders = useMemo(() => {
    const q = search.trim().toLowerCase()
    return headers.filter((h) => {
      const matchFilter = filter === 'all' || h.status === filter
      const matchQ =
        !q ||
        h.name.toLowerCase().includes(q) ||
        h.description.toLowerCase().includes(q) ||
        (h.value ?? '').toLowerCase().includes(q)
      return matchFilter && matchQ
    })
  }, [headers, filter, search])

  const activeConfig = useMemo(() => {
    const allNames = Object.keys(RECOMMENDED_HEADER_VALUES)
    const missingOrWeakNames = headers
      .filter((h) => h.status !== 'pass')
      .map((h) => h.name)

    const targetNames =
      activeReport && genMode === 'missing_only' ? missingOrWeakNames : allNames
    const disclosureKeys = activeReport ? Object.keys(disclosures) : ['X-Powered-By']

    return generateStackConfig(stack, targetNames, disclosureKeys, activeReport?.hostname)
  }, [stack, genMode, headers, disclosures, activeReport])

  const copyText = (key: string, value: string) => {
    void navigator.clipboard.writeText(value)
    setCopiedKey(key)
    setTimeout(() => setCopiedKey(null), 1800)
  }

  const handleDownloadStackConfig = () => {
    const blob = new Blob([activeConfig.code], { type: 'text/plain;charset=utf-8' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = activeConfig.filename
    a.click()
    URL.revokeObjectURL(url)
  }

  const handleExportHeadersJson = () => {
    if (!activeReport) return
    const payload = {
      target_url: activeReport.target_url,
      hostname: activeReport.hostname,
      scanned_at: activeReport.created_at,
      header_analysis: activeReport.header_analysis,
    }
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `securescan-headers-${activeReport.hostname}.json`
    a.click()
    URL.revokeObjectURL(url)
  }

  const handleExportHeadersCsv = () => {
    if (!activeReport) return
    const rows = [
      ['Header', 'Present', 'Status', 'Severity', 'Observed Value', 'Recommendation'],
      ...headers.map((h) => [
        h.name,
        h.present ? 'Yes' : 'No',
        h.status,
        h.severity,
        h.value ?? '',
        h.recommendation ?? '',
      ]),
    ]
    const csv = rows
      .map((r) => r.map((cell) => `"${String(cell).replace(/"/g, '""')}"`).join(','))
      .join('\n')
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `securescan-headers-${activeReport.hostname}.csv`
    a.click()
    URL.revokeObjectURL(url)
  }

  const handleQuickHeaderScan = async (e: FormEvent) => {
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

  const rawEntries = Object.entries(rawHeaders)

  return (
    <div className="space-y-6">
      {/* Page Title & Action Bar */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="bg-gradient-to-r from-white via-sky-200 to-cyan-300 bg-clip-text font-display text-2xl font-extrabold tracking-tight text-transparent sm:text-3xl">
            HTTP Security Headers Inspector
          </h2>
          <p className="mt-1 text-[13.5px] text-slate-300">
            {activeReport ? (
              <>
                Target:{' '}
                <span className="font-mono font-semibold text-cyan-300">
                  {data?.final_url ?? activeReport.target_url}
                </span>
                {data?.status_code ? (
                  <span className="ml-2 rounded-md border border-emerald-400/35 bg-emerald-500/15 px-2 py-0.5 font-mono text-xs font-bold text-emerald-300">
                    HTTP {data.status_code}
                  </span>
                ) : null}
                {data?.response_time_ms !== null && data?.response_time_ms !== undefined ? (
                  <span className="ml-2 font-mono text-xs text-slate-300">
                    • {data.response_time_ms}ms
                  </span>
                ) : null}
              </>
            ) : (
              'Analyze OWASP security headers, HSTS, CSP, clickjacking defenses, and server banner disclosures.'
            )}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {activeReport && (
            <>
              <button
                type="button"
                onClick={() => void rescanActiveTarget()}
                disabled={scanning}
                className="inline-flex items-center gap-1.5 rounded-xl border border-emerald-400/40 bg-emerald-500/15 px-3.5 py-2 font-mono text-xs font-bold text-emerald-200 transition hover:bg-emerald-500/25 disabled:opacity-50"
              >
                <RefreshCw className={cn('h-3.5 w-3.5', scanning && 'animate-spin')} />
                {scanning ? 'Re-Scanning...' : 'Re-Scan'}
              </button>
              <button
                onClick={handleExportHeadersCsv}
                className="inline-flex items-center gap-1.5 rounded-xl border border-white/15 bg-slate-900/90 px-3.5 py-2 text-xs font-semibold text-slate-100 transition hover:border-emerald-400/50 hover:text-white"
              >
                <FileSpreadsheet className="h-4 w-4 text-emerald-300" /> CSV
              </button>
              <button
                onClick={handleExportHeadersJson}
                className="inline-flex items-center gap-1.5 rounded-xl border border-white/15 bg-slate-900/90 px-3.5 py-2 text-xs font-semibold text-slate-100 transition hover:border-cyan-400/50 hover:text-white"
              >
                <Download className="h-4 w-4 text-cyan-300" /> JSON
              </button>
            </>
          )}
          <button
            onClick={openScanModal}
            className="inline-flex items-center gap-1.5 rounded-xl border border-cyan-400/40 bg-cyan-500/15 px-3.5 py-2 text-xs font-semibold text-cyan-200 transition hover:bg-cyan-500/25"
          >
            <Radar className="h-4 w-4" /> Full Scan Modal
          </button>
        </div>
      </div>

      {/* Inline Quick Header Audit Console */}
      <form onSubmit={handleQuickHeaderScan} className="glass-panel rounded-2xl p-5">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Globe className="h-4 w-4 text-cyan-300" />
            <h3 className="font-display text-[15px] font-bold text-white">
              Quick Passive HTTP Header Audit
            </h3>
          </div>
          <span className="font-mono text-xs text-emerald-300">Single Non-Intrusive GET</span>
        </div>

        <div className="flex flex-col gap-3 sm:flex-row">
          <input
            type="text"
            required
            placeholder="https://your-authorized-domain.com"
            value={quickUrl}
            onChange={(e) => setQuickUrl(e.target.value)}
            className="flex-1 rounded-xl border border-white/15 bg-[#060b18] px-4 py-2.5 font-mono text-[13px] text-white placeholder-slate-400 focus:border-cyan-400/60 focus:outline-none focus:ring-2 focus:ring-cyan-500/20"
          />
          <button
            type="submit"
            disabled={scanning || !quickAuth || !quickUrl.trim()}
            className="inline-flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-sky-400 via-cyan-400 to-emerald-400 px-5 py-2.5 text-[13px] font-bold text-slate-950 shadow-[0_0_26px_-6px_rgba(6,182,212,0.8)] transition hover:brightness-110 disabled:cursor-not-allowed disabled:opacity-45"
          >
            {scanning ? <Loader2 className="h-4 w-4 animate-spin" /> : <Radar className="h-4 w-4" />}
            {scanning ? 'Inspecting Headers...' : 'Inspect Headers'}
          </button>
        </div>

        <label className="mt-3 flex cursor-pointer items-center gap-2 text-xs text-amber-200">
          <input
            type="checkbox"
            checked={quickAuth}
            onChange={(e) => setQuickAuth(e.target.checked)}
            className="h-4 w-4 rounded border-amber-400/50 bg-slate-950 text-emerald-500"
          />
          I confirm I own or have written authorization to inspect HTTP headers on this target.
        </label>

        {scanError && (
          <div className="mt-3 flex items-center gap-2 rounded-xl border border-rose-500/40 bg-rose-500/15 px-3.5 py-2.5 text-xs text-rose-200">
            <AlertCircle className="h-4 w-4 shrink-0 text-rose-300" />
            {scanError}
          </div>
        )}
      </form>

      {activeReport && data ? (
        <>
          {/* 4 Executive Header KPI Cards */}
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {[
              {
                label: 'Header Score',
                val: `${data.score}/100`,
                sub: 'Weighted OWASP posture',
                icon: ShieldCheck,
                color:
                  data.score >= 85
                    ? 'text-emerald-300'
                    : data.score >= 65
                      ? 'text-cyan-300'
                      : 'text-amber-300',
              },
              {
                label: 'Enforced Headers',
                val: `${stats.passed} / ${stats.total}`,
                sub: `${stats.passPct}% baseline compliance`,
                icon: CheckCircle2,
                color: 'text-emerald-300',
              },
              {
                label: 'Missing / Weak',
                val: `${stats.failed + stats.warned}`,
                sub: `${stats.failed} missing • ${stats.warned} warnings`,
                icon: AlertTriangle,
                color: stats.failed > 0 ? 'text-rose-300' : 'text-amber-300',
              },
              {
                label: 'Banner Disclosures',
                val: `${Object.keys(disclosures).length}`,
                sub: 'Server / X-Powered-By leaks',
                icon: EyeOff,
                color: Object.keys(disclosures).length > 0 ? 'text-amber-300' : 'text-emerald-300',
              },
            ].map((kpi, idx) => {
              const Icon = kpi.icon
              return (
                <motion.div
                  key={kpi.label}
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: idx * 0.05 }}
                  className="glass-panel glass-panel-hover rounded-2xl p-5"
                >
                  <div className="flex items-center justify-between">
                    <span className="font-mono text-xs font-semibold uppercase tracking-wider text-slate-300">
                      {kpi.label}
                    </span>
                    <Icon className={`h-4 w-4 ${kpi.color}`} />
                  </div>
                  <div className={`mt-2.5 font-mono text-3xl font-extrabold ${kpi.color}`}>
                    {kpi.val}
                  </div>
                  <p className="mt-1 text-xs text-slate-300">{kpi.sub}</p>
                </motion.div>
              )
            })}
          </div>

          {/* Segmented OWASP Header Compliance Bar */}
          <div className="glass-panel rounded-2xl p-6">
            <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
              <div>
                <h3 className="font-display text-base font-bold text-white">
                  OWASP Secure Headers Distribution
                </h3>
                <p className="text-xs text-slate-300">
                  Visual ratio of enforced, warning, and missing security headers
                </p>
              </div>
              <div className="flex flex-wrap gap-3 font-mono text-xs">
                <span className="text-emerald-300">PASS {stats.passPct}%</span>
                <span className="text-amber-300">WARN {stats.warnPct}%</span>
                <span className="text-rose-300">FAIL {stats.failPct}%</span>
              </div>
            </div>
            <div className="flex h-3 w-full overflow-hidden rounded-full bg-slate-800">
              {stats.passPct > 0 && (
                <motion.div
                  initial={{ width: 0 }}
                  animate={{ width: `${stats.passPct}%` }}
                  transition={{ duration: 0.7 }}
                  className="h-full bg-emerald-400"
                />
              )}
              {stats.warnPct > 0 && (
                <motion.div
                  initial={{ width: 0 }}
                  animate={{ width: `${stats.warnPct}%` }}
                  transition={{ duration: 0.7, delay: 0.1 }}
                  className="h-full bg-amber-400"
                />
              )}
              {stats.failPct > 0 && (
                <motion.div
                  initial={{ width: 0 }}
                  animate={{ width: `${stats.failPct}%` }}
                  transition={{ duration: 0.7, delay: 0.2 }}
                  className="h-full bg-rose-500"
                />
              )}
            </div>
          </div>

          {/* Filterable Expandable Header Matrix */}
          <div className="glass-panel rounded-2xl p-6">
            <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
              <div className="flex flex-wrap gap-2">
                {(
                  [
                    { key: 'all', label: `All (${stats.total})` },
                    { key: 'pass', label: `Passed (${stats.passed})` },
                    { key: 'warn', label: `Warnings (${stats.warned})` },
                    { key: 'fail', label: `Failed (${stats.failed})` },
                  ] as const
                ).map((btn) => (
                  <button
                    key={btn.key}
                    onClick={() => setFilter(btn.key)}
                    className={cn(
                      'rounded-full border px-3.5 py-1.5 font-mono text-xs font-semibold transition',
                      filter === btn.key
                        ? 'border-cyan-400/60 bg-cyan-500/20 text-cyan-100'
                        : 'border-white/15 bg-slate-950/70 text-slate-300 hover:border-white/30 hover:text-white',
                    )}
                  >
                    {btn.label}
                  </button>
                ))}
              </div>

              <div className="relative w-full sm:w-72">
                <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
                <input
                  type="text"
                  placeholder="Search header name or value..."
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  className="w-full rounded-xl border border-white/15 bg-slate-950/90 py-2 pl-9 pr-3 text-xs text-white placeholder-slate-400 focus:border-cyan-400/60 focus:outline-none"
                />
              </div>
            </div>

            {data.error ? (
              <div className="flex items-center gap-2.5 rounded-xl border border-rose-500/40 bg-rose-500/15 p-4 text-sm text-rose-200">
                <ShieldAlert className="h-5 w-5 shrink-0 text-rose-300" />
                {data.error}
              </div>
            ) : filteredHeaders.length === 0 ? (
              <div className="flex flex-col items-center justify-center gap-2 rounded-2xl border border-white/10 bg-slate-950/60 p-8 text-center">
                <p className="text-sm font-medium text-slate-300">
                  No headers match your current search or filter.
                </p>
                <button
                  type="button"
                  onClick={() => {
                    setFilter('all')
                    setSearch('')
                  }}
                  className="rounded-lg border border-cyan-400/40 bg-cyan-500/15 px-3 py-1 font-mono text-xs font-semibold text-cyan-200 hover:bg-cyan-500/25"
                >
                  Clear Filters
                </button>
              </div>
            ) : (
              <div className="space-y-3.5">
                {filteredHeaders.map((item) => {
                  const isOpen = expandedHeader === item.name
                  const recommendedVal = RECOMMENDED_HEADER_VALUES[item.name]
                  const singleFix = recommendedVal
                    ? `add_header ${item.name} "${recommendedVal}" always;`
                    : null
                  return (
                    <div
                      key={item.name}
                      className="rounded-2xl border border-white/[0.1] bg-[#0b1224]/90 p-5 transition hover:border-cyan-400/40"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex flex-wrap items-center gap-2.5">
                          <span className="font-mono text-[15px] font-bold text-white">
                            {item.name}
                          </span>
                          <StatusBadge status={item.status} />
                        </div>
                        <div className="flex items-center gap-2">
                          <SeverityBadge severity={item.severity} />
                          <button
                            type="button"
                            onClick={() => setExpandedHeader(isOpen ? null : item.name)}
                            className="inline-flex items-center gap-1 rounded-lg border border-cyan-400/30 bg-cyan-500/10 px-2.5 py-1 font-mono text-xs font-semibold text-cyan-200 transition hover:bg-cyan-500/20"
                          >
                            {isOpen ? 'Hide Fix' : 'Fix Snippet'}
                            {isOpen ? (
                              <ChevronUp className="h-3.5 w-3.5" />
                            ) : (
                              <ChevronDown className="h-3.5 w-3.5" />
                            )}
                          </button>
                        </div>
                      </div>

                      <p className="mt-2.5 text-[13.5px] leading-relaxed text-slate-300">
                        {item.description}
                      </p>

                      {/* Raw Observed Value */}
                      <div className="relative mt-3 rounded-xl border border-white/[0.08] bg-[#040710] px-3.5 py-2.5 pr-11 font-mono text-xs">
                        <span className="text-slate-400">Observed: </span>
                        {item.value ? (
                          <>
                            <span className="break-all text-emerald-300">{item.value}</span>
                            <button
                              type="button"
                              onClick={() => copyText(`val-${item.name}`, item.value!)}
                              title="Copy header value"
                              className="absolute right-2.5 top-2 rounded-md border border-white/10 bg-slate-900 p-1 text-slate-300 hover:text-emerald-300"
                            >
                              {copiedKey === `val-${item.name}` ? (
                                <Check className="h-3.5 w-3.5 text-emerald-400" />
                              ) : (
                                <Copy className="h-3.5 w-3.5" />
                              )}
                            </button>
                          </>
                        ) : (
                          <span className="italic text-rose-300">
                            Not present in HTTP response
                          </span>
                        )}
                      </div>

                      <AnimatePresence>
                        {isOpen && (
                          <motion.div
                            initial={{ opacity: 0, height: 0 }}
                            animate={{ opacity: 1, height: 'auto' }}
                            exit={{ opacity: 0, height: 0 }}
                            className="overflow-hidden"
                          >
                            <div className="mt-3 space-y-2.5 rounded-xl border border-emerald-500/30 bg-slate-950/95 p-4">
                              <p className="text-[13px] text-slate-200">
                                <strong className="text-emerald-300">Recommended Action: </strong>
                                {item.recommendation ??
                                  'Header is properly enforced. Maintain strict policy across all subdomains.'}
                              </p>
                              {singleFix && (
                                <div className="relative">
                                  <pre className="overflow-x-auto rounded-lg border border-white/10 bg-[#040710] p-3 pr-10 font-mono text-xs text-emerald-300">
                                    {singleFix}
                                  </pre>
                                  <button
                                    type="button"
                                    onClick={() => copyText(`fix-${item.name}`, singleFix)}
                                    className="absolute right-2 top-2 rounded-md border border-white/10 bg-slate-900 p-1.5 text-slate-300 hover:text-emerald-300"
                                  >
                                    {copiedKey === `fix-${item.name}` ? (
                                      <Check className="h-3.5 w-3.5 text-emerald-400" />
                                    ) : (
                                      <Copy className="h-3.5 w-3.5" />
                                    )}
                                  </button>
                                </div>
                              )}
                              <a
                                href="https://owasp.org/www-project-secure-headers/"
                                target="_blank"
                                rel="noreferrer"
                                className="inline-flex items-center gap-1 font-mono text-xs text-cyan-300 hover:underline"
                              >
                                OWASP Secure Headers Project <ExternalLink className="h-3.5 w-3.5" />
                              </a>
                            </div>
                          </motion.div>
                        )}
                      </AnimatePresence>
                    </div>
                  )
                })}
              </div>
            )}
          </div>

          {/* Technology Banner Disclosure Inspector */}
          {Object.keys(disclosures).length > 0 ? (
            <div className="rounded-2xl border border-amber-400/35 bg-amber-500/[0.08] p-6">
              <div className="flex items-center gap-2">
                <EyeOff className="h-5 w-5 text-amber-300" />
                <h3 className="font-display text-base font-bold text-amber-200">
                  Technology Disclosure Banners Detected ({Object.keys(disclosures).length})
                </h3>
              </div>
              <p className="mt-1.5 text-[13px] text-amber-100/90">
                These response headers reveal server software or runtime versions. Suppress them at your reverse proxy or application middleware.
              </p>
              <div className="mt-4 flex flex-wrap gap-2.5">
                {Object.entries(disclosures).map(([k, v]) => (
                  <span
                    key={k}
                    className="rounded-xl border border-amber-400/35 bg-slate-950/90 px-3.5 py-2 font-mono text-xs font-semibold text-amber-200"
                  >
                    {k}: <span className="text-white">{v}</span>
                  </span>
                ))}
              </div>
            </div>
          ) : (
            <div className="flex items-center gap-3 rounded-2xl border border-emerald-400/30 bg-emerald-500/[0.08] p-5">
              <CheckCircle2 className="h-5 w-5 shrink-0 text-emerald-400" />
              <div>
                <div className="font-display text-sm font-bold text-emerald-200">
                  Clean Server Footprint — No Disclosure Banners Found
                </div>
                <p className="text-xs text-slate-300">
                  No Server, X-Powered-By, or X-AspNet-Version headers were leaked in the HTTP response.
                </p>
              </div>
            </div>
          )}

          {/* Collapsible Raw HTTP Response Headers Viewer */}
          {rawEntries.length > 0 && (
            <div className="glass-panel rounded-2xl p-6">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <button
                  type="button"
                  onClick={() => setShowRawHeaders((v) => !v)}
                  className="flex items-center gap-2.5 text-left"
                >
                  <Terminal className="h-5 w-5 text-cyan-300" />
                  <div>
                    <h3 className="font-display text-base font-bold text-white">
                      Raw HTTP Response Headers ({rawEntries.length})
                    </h3>
                    <p className="text-xs text-slate-300">
                      Complete sanitized response header dump captured from {activeReport.hostname}
                    </p>
                  </div>
                </button>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() =>
                      copyText(
                        'raw-all',
                        rawEntries.map(([k, v]) => `${k}: ${v}`).join('\n'),
                      )
                    }
                    className="inline-flex items-center gap-1.5 rounded-lg border border-white/15 bg-slate-900 px-3 py-1.5 font-mono text-xs font-semibold text-slate-200 hover:border-cyan-400/50 hover:text-cyan-200"
                  >
                    {copiedKey === 'raw-all' ? (
                      <Check className="h-3.5 w-3.5 text-emerald-400" />
                    ) : (
                      <Copy className="h-3.5 w-3.5" />
                    )}
                    {copiedKey === 'raw-all' ? 'Copied' : 'Copy All'}
                  </button>
                  <button
                    type="button"
                    onClick={() => setShowRawHeaders((v) => !v)}
                    className="inline-flex items-center gap-1 rounded-lg border border-cyan-400/35 bg-cyan-500/15 px-3 py-1.5 font-mono text-xs font-semibold text-cyan-200"
                  >
                    {showRawHeaders ? 'Hide Raw' : 'Inspect Raw'}
                    {showRawHeaders ? (
                      <ChevronUp className="h-3.5 w-3.5" />
                    ) : (
                      <ChevronDown className="h-3.5 w-3.5" />
                    )}
                  </button>
                </div>
              </div>

              <AnimatePresence>
                {showRawHeaders && (
                  <motion.div
                    initial={{ opacity: 0, height: 0 }}
                    animate={{ opacity: 1, height: 'auto' }}
                    exit={{ opacity: 0, height: 0 }}
                    className="overflow-hidden"
                  >
                    <div className="mt-4 max-h-72 overflow-y-auto rounded-xl border border-white/[0.1] bg-[#040710] p-4 font-mono text-xs">
                      {rawEntries.map(([k, v]) => (
                        <div
                          key={k}
                          className="flex flex-wrap gap-2 border-b border-white/[0.05] py-1.5 last:border-b-0"
                        >
                          <span className="font-semibold text-cyan-300">{k}:</span>
                          <span className="break-all text-slate-200">{v}</span>
                        </div>
                      ))}
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          )}
        </>
      ) : null}

      {/* Dynamic 5-Stack Hardening Config Generator */}
      <div className="glass-panel rounded-2xl p-6">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <Code2 className="h-5 w-5 text-emerald-400" />
            <div>
              <h3 className="font-display text-base font-bold text-white">
                Dynamic 5-Stack Hardening Config Generator
              </h3>
              <p className="text-xs text-slate-300">
                Tailored to your active target’s missing/weak headers or full OWASP baseline
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {activeReport && (
              <div className="flex items-center rounded-xl border border-white/15 bg-slate-950/90 p-1 font-mono text-xs">
                <button
                  type="button"
                  onClick={() => setGenMode('missing_only')}
                  className={cn(
                    'rounded-lg px-2.5 py-1 font-semibold transition',
                    genMode === 'missing_only'
                      ? 'bg-emerald-500/20 text-emerald-200'
                      : 'text-slate-400 hover:text-white',
                  )}
                >
                  Missing &amp; Weak Only
                </button>
                <button
                  type="button"
                  onClick={() => setGenMode('full_baseline')}
                  className={cn(
                    'rounded-lg px-2.5 py-1 font-semibold transition',
                    genMode === 'full_baseline'
                      ? 'bg-cyan-500/20 text-cyan-200'
                      : 'text-slate-400 hover:text-white',
                  )}
                >
                  Full Baseline
                </button>
              </div>
            )}

            <div className="flex flex-wrap items-center gap-1 rounded-xl border border-white/15 bg-slate-950/90 p-1">
              {(['nginx', 'fastapi', 'express', 'apache', 'cloudflare'] as const).map((tab) => (
                <button
                  key={tab}
                  type="button"
                  onClick={() => setStack(tab)}
                  className={cn(
                    'relative rounded-lg px-3 py-1.5 font-mono text-xs font-semibold uppercase transition',
                    stack === tab ? 'text-cyan-100' : 'text-slate-300 hover:text-white',
                  )}
                >
                  {stack === tab && (
                    <motion.span
                      layoutId="header-stack-pill"
                      className="absolute inset-0 rounded-lg border border-cyan-400/45 bg-cyan-500/20"
                      transition={{ type: 'spring', bounce: 0.2, duration: 0.35 }}
                    />
                  )}
                  <span className="relative z-10">{tab}</span>
                </button>
              ))}
            </div>
          </div>
        </div>

        <div className="relative">
          <pre className="overflow-x-auto rounded-xl border border-white/[0.1] bg-[#040710] p-4 pr-36 font-mono text-[12.5px] leading-relaxed text-emerald-300">
            {activeConfig.code}
          </pre>
          <div className="absolute right-3 top-3 flex items-center gap-2">
            <button
              type="button"
              onClick={() => copyText(`stack-${stack}-${genMode}`, activeConfig.code)}
              className="inline-flex items-center gap-1.5 rounded-lg border border-white/15 bg-slate-900 px-3 py-1.5 font-mono text-xs font-semibold text-slate-200 hover:border-emerald-400/50 hover:text-emerald-300"
            >
              {copiedKey === `stack-${stack}-${genMode}` ? (
                <Check className="h-3.5 w-3.5 text-emerald-400" />
              ) : (
                <Copy className="h-3.5 w-3.5" />
              )}
              {copiedKey === `stack-${stack}-${genMode}` ? 'Copied' : 'Copy'}
            </button>
            <button
              type="button"
              onClick={handleDownloadStackConfig}
              className="inline-flex items-center gap-1.5 rounded-lg border border-white/15 bg-slate-900 px-3 py-1.5 font-mono text-xs font-semibold text-slate-200 hover:border-cyan-400/50 hover:text-cyan-300"
            >
              <Download className="h-3.5 w-3.5" /> File
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}
