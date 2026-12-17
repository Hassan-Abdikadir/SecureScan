import { useMemo, useState, type FormEvent } from 'react'
import {
  Network,
  ShieldCheck,
  Gauge,
  GlobeLock,
  Server,
  Radar,
  Loader2,
  AlertCircle,
  Download,
  Copy,
  Check,
  Search,
  Code2,
  ExternalLink,
  CheckCircle2,
  RefreshCw,
  FileSpreadsheet,
} from 'lucide-react'
import { motion } from 'framer-motion'
import { useScans } from '../context/ScanContext'
import { SeverityBadge, StatusBadge } from '../components/SeverityBadge'
import { cn } from '../lib/cn'

type ApiCheckFilter = 'all' | 'pass' | 'warn' | 'fail'
type ApiStackTab = 'fastapi' | 'express' | 'nginx'

function getApiBlueprints(hostname: string): Record<ApiStackTab, { filename: string; code: string }> {
  const origin = hostname ? `https://${hostname}` : 'https://app.your-authorized-domain.com'
  return {
    fastapi: {
      filename: 'api_hardening_fastapi.py',
      code: `# FastAPI Defensive API Hardening (CORS Allowlist + Rate Limiting + Headers)
from fastapi import FastAPI, Request
from fastapi.middleware.cors import CORSMiddleware
from slowapi import Limiter
from slowapi.util import get_remote_address

app = FastAPI()
limiter = Limiter(key_func=get_remote_address)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["${origin}"],
    allow_credentials=True,
    allow_methods=["GET", "POST", "PUT", "DELETE"],
    allow_headers=["Authorization", "Content-Type"],
)

@app.middleware("http")
async def api_security_headers(request: Request, call_next):
    response = await call_next(request)
    response.headers["X-Content-Type-Options"] = "nosniff"
    response.headers["Cache-Control"] = "no-store"
    return response`,
    },
    express: {
      filename: 'api-hardening.express.ts',
      code: `// Express.js API Hardening (Strict CORS + Rate Limit + Cache Control)
import express from "express";
import cors from "cors";
import rateLimit from "express-rate-limit";

const app = express();
app.disable("x-powered-by");

app.use(cors({
  origin: ["${origin}"],
  credentials: true,
  methods: ["GET", "POST", "PUT", "DELETE"],
}));

app.use(rateLimit({
  windowMs: 60 * 1000,
  max: 60,
  standardHeaders: true,
  legacyHeaders: false,
}));

app.use((_req, res, next) => {
  res.setHeader("X-Content-Type-Options", "nosniff");
  res.setHeader("Cache-Control", "no-store");
  next();
});`,
    },
    nginx: {
      filename: 'api-gateway.nginx.conf',
      code: `# Nginx API Gateway Rate Limiting & Method Filtering
limit_req_zone $binary_remote_addr zone=api_limit:10m rate=10r/s;

location /api/ {
    limit_req zone=api_limit burst=20 nodelay;
    limit_except GET POST PUT DELETE OPTIONS { deny all; }
    add_header X-Content-Type-Options "nosniff" always;
    add_header Cache-Control "no-store" always;
    proxy_pass http://127.0.0.1:8000;
}`,
    },
  }
}

export function ApiEndpointsPage() {
  const { activeReport, runNewScan, rescanActiveTarget, scanning, scanError, openScanModal } =
    useScans()
  const [endpointInput, setEndpointInput] = useState('')
  const [authorized, setAuthorized] = useState(false)
  const [filter, setFilter] = useState<ApiCheckFilter>('all')
  const [search, setSearch] = useState('')
  const [stack, setStack] = useState<ApiStackTab>('fastapi')
  const [copiedKey, setCopiedKey] = useState<string | null>(null)

  const apiBlueprints = getApiBlueprints(activeReport?.hostname ?? '')

  const handleQuickApiAudit = async (e: FormEvent) => {
    e.preventDefault()
    if (!endpointInput.trim() || !authorized) return
    await runNewScan({
      target_url: activeReport?.target_url ?? endpointInput.trim(),
      api_endpoint: endpointInput.trim(),
      authorized_confirmation: true,
      check_headers: true,
      check_ssl: true,
      check_api: true,
    })
    setEndpointInput('')
  }

  const copyText = (key: string, val: string) => {
    void navigator.clipboard.writeText(val)
    setCopiedKey(key)
    setTimeout(() => setCopiedKey(null), 1800)
  }

  const handleDownloadBlueprint = () => {
    const { filename, code } = apiBlueprints[stack]
    const blob = new Blob([code], { type: 'text/plain;charset=utf-8' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = filename
    a.click()
    URL.revokeObjectURL(url)
  }

  const handleExportApiCsv = () => {
    if (!activeReport?.api_security.checked) return
    const rows = [
      ['Check', 'Status', 'Severity', 'Detail', 'Recommendation'],
      ...activeReport.api_security.checks.map((c) => [
        c.check_name,
        c.status,
        c.severity,
        c.detail,
        c.recommendation ?? '',
      ]),
    ]
    const csv = rows
      .map((r) => r.map((cell) => `"${String(cell).replace(/"/g, '""')}"`).join(','))
      .join('\n')
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `securescan-api-${activeReport.hostname}.csv`
    a.click()
    URL.revokeObjectURL(url)
  }

  const handleExportApiJson = () => {
    if (!activeReport) return
    const payload = {
      target_url: activeReport.target_url,
      scanned_at: activeReport.created_at,
      api_security: activeReport.api_security,
    }
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `securescan-api-${activeReport.hostname}.json`
    a.click()
    URL.revokeObjectURL(url)
  }

  const apiData = activeReport?.api_security
  const checks = apiData?.checks ?? []

  const stats = useMemo(() => {
    const passed = checks.filter((c) => c.status === 'pass').length
    const warned = checks.filter((c) => c.status === 'warn').length
    const failed = checks.filter((c) => c.status === 'fail').length
    const total = checks.length
    return {
      passed,
      warned,
      failed,
      total,
      passPct: total ? Math.round((passed / total) * 100) : 0,
      warnPct: total ? Math.round((warned / total) * 100) : 0,
      failPct: total ? Math.round((failed / total) * 100) : 0,
    }
  }, [checks])

  const filteredChecks = useMemo(() => {
    const q = search.trim().toLowerCase()
    return checks.filter((c) => {
      const matchFilter = filter === 'all' || c.status === filter
      const matchQ =
        !q ||
        c.check_name.toLowerCase().includes(q) ||
        c.detail.toLowerCase().includes(q) ||
        (c.recommendation ?? '').toLowerCase().includes(q)
      return matchFilter && matchQ
    })
  }, [checks, filter, search])

  const rateLimitEntries = Object.entries(apiData?.rate_limit_headers ?? {})

  return (
    <div className="space-y-6">
      {/* Page Title & Action Bar */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="bg-gradient-to-r from-white via-violet-200 to-cyan-300 bg-clip-text font-display text-2xl font-extrabold tracking-tight text-transparent sm:text-3xl">
            API Endpoint Security Auditor
          </h2>
          <p className="mt-1 text-[13.5px] text-slate-300">
            Passive, non-destructive verification of HTTPS transport, CORS policy, OPTIONS methods, Content-Type hygiene, Cache-Control, and Rate-Limit headers.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {apiData?.checked && (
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
                onClick={handleExportApiCsv}
                className="inline-flex items-center gap-1.5 rounded-xl border border-white/15 bg-slate-900/90 px-3.5 py-2 text-xs font-semibold text-slate-100 transition hover:border-emerald-400/50 hover:text-white"
              >
                <FileSpreadsheet className="h-4 w-4 text-emerald-300" /> CSV
              </button>
              <button
                onClick={handleExportApiJson}
                className="inline-flex items-center gap-1.5 rounded-xl border border-white/15 bg-slate-900/90 px-3.5 py-2 text-xs font-semibold text-slate-100 transition hover:border-cyan-400/50 hover:text-white"
              >
                <Download className="h-4 w-4 text-cyan-300" /> JSON
              </button>
            </>
          )}
          <button
            onClick={openScanModal}
            className="inline-flex items-center gap-2 rounded-xl border border-cyan-400/40 bg-cyan-500/15 px-4 py-2 text-[13px] font-semibold text-cyan-200 transition hover:bg-cyan-500/25"
          >
            <Radar className="h-4 w-4" /> Full Scan Modal
          </button>
        </div>
      </div>

      {/* Inline Quick Authorized API Audit Console */}
      <form onSubmit={handleQuickApiAudit} className="glass-panel rounded-2xl p-5">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Server className="h-4 w-4 text-cyan-300" />
            <h3 className="font-display text-[15px] font-bold text-white">
              Quick Passive API Endpoint Audit
            </h3>
          </div>
          <span className="font-mono text-xs text-emerald-300">GET + OPTIONS • Zero Mutation</span>
        </div>

        <div className="flex flex-col gap-3 sm:flex-row">
          <input
            type="text"
            required
            placeholder="https://api.your-authorized-domain.com/v1/health"
            value={endpointInput}
            onChange={(e) => setEndpointInput(e.target.value)}
            className="flex-1 rounded-xl border border-white/15 bg-[#060b18] px-4 py-2.5 font-mono text-[13px] text-white placeholder-slate-400 focus:border-cyan-400/60 focus:outline-none focus:ring-2 focus:ring-cyan-500/20"
          />
          <button
            type="submit"
            disabled={scanning || !authorized || !endpointInput.trim()}
            className="inline-flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-sky-400 via-cyan-400 to-emerald-400 px-5 py-2.5 text-[13px] font-bold text-slate-950 shadow-[0_0_26px_-6px_rgba(6,182,212,0.8)] transition hover:brightness-110 disabled:cursor-not-allowed disabled:opacity-45"
          >
            {scanning ? <Loader2 className="h-4 w-4 animate-spin" /> : <Radar className="h-4 w-4" />}
            {scanning ? 'Auditing API...' : 'Audit API Endpoint'}
          </button>
        </div>

        <label className="mt-3 flex cursor-pointer items-center gap-2 text-xs text-amber-200">
          <input
            type="checkbox"
            checked={authorized}
            onChange={(e) => setAuthorized(e.target.checked)}
            className="h-4 w-4 rounded border-amber-400/50 bg-slate-950 text-emerald-500"
          />
          I confirm I own or have written authorization to passively assess this API endpoint.
        </label>

        {scanError && (
          <div className="mt-3 flex items-center gap-2 rounded-xl border border-rose-500/40 bg-rose-500/15 px-3.5 py-2.5 text-xs text-rose-200">
            <AlertCircle className="h-4 w-4 shrink-0 text-rose-300" />
            {scanError}
          </div>
        )}
      </form>

      {!apiData || !apiData.checked ? (
        <div className="glass-panel rounded-2xl p-10 text-center">
          <Network className="mx-auto mb-3 h-10 w-10 text-cyan-400/70" />
          <p className="font-display text-base font-bold text-white">
            No API endpoint audited for the active target yet
          </p>
          <p className="mx-auto mt-1.5 max-w-lg text-[13px] text-slate-300">
            Enter an authorized API endpoint above to inspect CORS headers, allowed HTTP methods via OPTIONS, Content-Type enforcement, Cache-Control, and rate-limit headers.
          </p>
        </div>
      ) : (
        <>
          {/* 4 Executive API KPI Cards */}
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {[
              {
                label: 'API Security Score',
                val: `${apiData.score}/100`,
                sub: `${stats.passed}/${stats.total} checks passing`,
                icon: ShieldCheck,
                color: apiData.score >= 85 ? 'text-emerald-300' : 'text-amber-300',
              },
              {
                label: 'HTTP Response',
                val: apiData.status_code ? `HTTP ${apiData.status_code}` : 'N/A',
                sub: `${apiData.content_type?.split(';')[0] ?? 'No Content-Type'}${
                  apiData.response_time_ms !== null && apiData.response_time_ms !== undefined
                    ? ` • ${apiData.response_time_ms}ms`
                    : ''
                }`,
                icon: Server,
                color: 'text-cyan-300',
              },
              {
                label: 'CORS Allow-Origin',
                val: apiData.cors_allow_origin ?? 'Restricted',
                sub: `Credentials: ${apiData.cors_allow_credentials ?? 'false'}`,
                icon: GlobeLock,
                color: apiData.cors_allow_origin === '*' ? 'text-amber-300' : 'text-emerald-300',
              },
              {
                label: 'Rate-Limit Headers',
                val: rateLimitEntries.length > 0 ? `${rateLimitEntries.length} Active` : 'None',
                sub:
                  rateLimitEntries.length > 0
                    ? rateLimitEntries.map(([k]) => k).join(', ')
                    : 'Not advertised in response',
                icon: Gauge,
                color: rateLimitEntries.length > 0 ? 'text-emerald-300' : 'text-amber-300',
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
                  <div className={`mt-2.5 truncate font-mono text-2xl font-extrabold ${kpi.color}`}>
                    {kpi.val}
                  </div>
                  <p className="mt-1 truncate text-xs text-slate-300">{kpi.sub}</p>
                </motion.div>
              )
            })}
          </div>

          {/* Segmented API Compliance Bar */}
          <div className="glass-panel rounded-2xl p-6">
            <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
              <div>
                <h3 className="font-display text-base font-bold text-white">
                  API Security Checks Distribution
                </h3>
                <p className="font-mono text-xs text-cyan-300">{apiData.endpoint_url}</p>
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

          {/* Endpoint Telemetry: OPTIONS Methods & Rate-Limit Headers */}
          <div className="grid gap-6 lg:grid-cols-2">
            <div className="glass-panel rounded-2xl p-6">
              <h3 className="font-display text-base font-bold text-white">
                Advertised HTTP Methods (OPTIONS)
              </h3>
              <p className="mt-1 text-xs text-slate-300">
                Methods reported by the endpoint via Allow / Access-Control-Allow-Methods
              </p>
              <div className="mt-4 flex flex-wrap gap-2">
                {apiData.allowed_methods.length === 0 ? (
                  <span className="inline-flex items-center gap-1.5 rounded-lg border border-emerald-400/30 bg-emerald-500/10 px-3 py-1.5 font-mono text-xs text-emerald-200">
                    <CheckCircle2 className="h-3.5 w-3.5" /> No risky methods advertised
                  </span>
                ) : (
                  apiData.allowed_methods.map((method) => {
                    const risky = ['TRACE', 'TRACK', 'DEBUG'].includes(method)
                    return (
                      <span
                        key={method}
                        className={cn(
                          'rounded-lg border px-3 py-1 font-mono text-xs font-bold',
                          risky
                            ? 'border-rose-400/50 bg-rose-500/20 text-rose-200'
                            : 'border-cyan-400/35 bg-cyan-500/15 text-cyan-200',
                        )}
                      >
                        {method}
                      </span>
                    )
                  })
                )}
              </div>
            </div>

            <div className="glass-panel rounded-2xl p-6">
              <h3 className="font-display text-base font-bold text-white">
                Observed Rate-Limit &amp; CORS Headers
              </h3>
              <p className="mt-1 text-xs text-slate-300">
                Raw transport metadata captured during passive inspection
              </p>
              <div className="mt-4 space-y-2 font-mono text-xs">
                <div className="flex items-center justify-between rounded-lg border border-white/[0.08] bg-[#060b18] px-3 py-2">
                  <span className="text-slate-400">Access-Control-Allow-Origin</span>
                  <span className="font-semibold text-cyan-300">
                    {apiData.cors_allow_origin ?? 'Not set (same-origin)'}
                  </span>
                </div>
                <div className="flex items-center justify-between rounded-lg border border-white/[0.08] bg-[#060b18] px-3 py-2">
                  <span className="text-slate-400">Content-Type</span>
                  <span className="truncate pl-3 font-semibold text-slate-100">
                    {apiData.content_type ?? 'Missing'}
                  </span>
                </div>
                {rateLimitEntries.map(([k, v]) => (
                  <div
                    key={k}
                    className="flex items-center justify-between rounded-lg border border-emerald-400/25 bg-emerald-500/[0.06] px-3 py-2"
                  >
                    <span className="text-emerald-200">{k}</span>
                    <span className="font-semibold text-white">{v}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Filterable API Security Checks */}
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
                  placeholder="Search API security checks..."
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  className="w-full rounded-xl border border-white/15 bg-slate-950/90 py-2 pl-9 pr-3 text-xs text-white placeholder-slate-400 focus:border-cyan-400/60 focus:outline-none"
                />
              </div>
            </div>

            {apiData.error ? (
              <div className="rounded-xl border border-rose-500/40 bg-rose-500/15 p-4 text-sm text-rose-200">
                {apiData.error}
              </div>
            ) : filteredChecks.length === 0 ? (
              <div className="flex flex-col items-center justify-center gap-2 rounded-2xl border border-white/10 bg-slate-950/60 p-8 text-center">
                <p className="text-sm font-medium text-slate-300">
                  No API checks match your current filter.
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
                {filteredChecks.map((check) => (
                  <div
                    key={check.check_name}
                    className="rounded-2xl border border-white/[0.1] bg-[#0b1224]/90 p-5 transition hover:border-cyan-400/40"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="font-display text-[15px] font-bold text-white">
                        {check.check_name}
                      </span>
                      <div className="flex items-center gap-2">
                        <StatusBadge status={check.status} />
                        <SeverityBadge severity={check.severity} />
                      </div>
                    </div>
                    <p className="mt-2.5 text-[13.5px] leading-relaxed text-slate-300">
                      {check.detail}
                    </p>
                    {check.recommendation && (
                      <div className="mt-3 rounded-xl border border-emerald-500/25 bg-slate-950/85 p-3.5 text-[13px] text-emerald-200">
                        <strong className="text-emerald-300">Recommended Fix: </strong>
                        {check.recommendation}
                      </div>
                    )}
                  </div>
                ))}
              </div>
            )}

            <div className="mt-4 pt-2">
              <a
                href="https://owasp.org/API-Security/"
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1.5 font-mono text-xs text-cyan-300 hover:underline"
              >
                OWASP API Security Top 10 Reference <ExternalLink className="h-3.5 w-3.5" />
              </a>
            </div>
          </div>
        </>
      )}

      {/* 3-Stack API Hardening Blueprints */}
      <div className="glass-panel rounded-2xl p-6">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <Code2 className="h-5 w-5 text-cyan-400" />
            <div>
              <h3 className="font-display text-base font-bold text-white">
                API Security Hardening Blueprints
              </h3>
              <p className="text-xs text-slate-300">
                Strict CORS allowlist, rate limiting, and no-store cache headers
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-1 rounded-xl border border-white/15 bg-slate-950/90 p-1">
            {(['fastapi', 'express', 'nginx'] as const).map((tab) => (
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
                    layoutId="api-stack-pill"
                    className="absolute inset-0 rounded-lg border border-cyan-400/45 bg-cyan-500/20"
                    transition={{ type: 'spring', bounce: 0.2, duration: 0.35 }}
                  />
                )}
                <span className="relative z-10">{tab}</span>
              </button>
            ))}
          </div>
        </div>

        <div className="relative">
          <pre className="overflow-x-auto rounded-xl border border-white/[0.1] bg-[#040710] p-4 pr-36 font-mono text-[12.5px] leading-relaxed text-emerald-300">
            {apiBlueprints[stack].code}
          </pre>
          <div className="absolute right-3 top-3 flex items-center gap-2">
            <button
              type="button"
              onClick={() => copyText(`api-${stack}`, apiBlueprints[stack].code)}
              className="inline-flex items-center gap-1.5 rounded-lg border border-white/15 bg-slate-900 px-3 py-1.5 font-mono text-xs font-semibold text-slate-200 hover:border-emerald-400/50 hover:text-emerald-300"
            >
              {copiedKey === `api-${stack}` ? (
                <Check className="h-3.5 w-3.5 text-emerald-400" />
              ) : (
                <Copy className="h-3.5 w-3.5" />
              )}
              {copiedKey === `api-${stack}` ? 'Copied' : 'Copy'}
            </button>
            <button
              type="button"
              onClick={handleDownloadBlueprint}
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
