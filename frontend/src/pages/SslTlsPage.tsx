import { useState, type FormEvent } from 'react'
import {
  Lock,
  ShieldCheck,
  ShieldAlert,
  CalendarClock,
  KeyRound,
  Globe,
  Copy,
  Check,
  Radar,
  Search,
  Download,
  Loader2,
  AlertCircle,
  CheckCircle2,
  Code2,
  RefreshCw,
} from 'lucide-react'
import { motion } from 'framer-motion'
import { useScans } from '../context/ScanContext'
import { cn } from '../lib/cn'

type TlsStackTab = 'nginx' | 'apache' | 'caddy' | 'certbot'

function getTlsBlueprints(hostname: string): Record<TlsStackTab, { filename: string; code: string }> {
  const domain = hostname || 'your-authorized-domain.com'
  return {
    nginx: {
      filename: 'tls-hardening.nginx.conf',
      code: `# Nginx Modern TLS 1.2 / TLS 1.3 Hardening for ${domain}
ssl_protocols TLSv1.2 TLSv1.3;
ssl_prefer_server_ciphers off;
ssl_session_timeout 1d;
ssl_session_cache shared:SSL:10m;
ssl_session_tickets off;
ssl_stapling on;
ssl_stapling_verify on;
resolver 1.1.1.1 8.8.8.8 valid=300s;
add_header Strict-Transport-Security "max-age=63072000; includeSubDomains; preload" always;`,
    },
    apache: {
      filename: 'tls-hardening.apache.conf',
      code: `# Apache mod_ssl Modern TLS Configuration for ${domain}
SSLProtocol -all +TLSv1.2 +TLSv1.3
SSLHonorCipherOrder off
SSLSessionTickets off
SSLUseStapling on
SSLStaplingCache "shmcb:logs/ssl_stapling(32768)"
Header always set Strict-Transport-Security "max-age=63072000; includeSubDomains; preload"`,
    },
    caddy: {
      filename: 'Caddyfile',
      code: `# Caddy Automatic HTTPS (TLS 1.3 + Automated ACME Renewal)
${domain} {
    tls {
        protocols tls1.2 tls1.3
    }
    header Strict-Transport-Security "max-age=63072000; includeSubDomains; preload"
    reverse_proxy localhost:8000
}`,
    },
    certbot: {
      filename: 'certbot-renew.sh',
      code: `# Automated Let's Encrypt Provisioning & Renewal for ${domain}
certbot --nginx -d ${domain}
certbot renew --dry-run
# Verify systemd renewal timer
systemctl list-timers | grep certbot`,
    },
  }
}

const PROTOCOL_MATRIX = [
  { version: 'TLSv1.3', status: 'Recommended', note: 'Modern AEAD ciphers & 1-RTT handshake', tier: 'good' },
  { version: 'TLSv1.2', status: 'Acceptable', note: 'Secure when paired with ECDHE + AES-GCM / ChaCha20', tier: 'ok' },
  { version: 'TLSv1.1', status: 'Deprecated', note: 'RFC 8996 deprecated — disable immediately', tier: 'bad' },
  { version: 'TLSv1.0', status: 'Deprecated', note: 'Vulnerable to legacy downgrade attacks — disable', tier: 'bad' },
  { version: 'SSLv3', status: 'Insecure', note: 'Vulnerable to POODLE — must be disabled', tier: 'bad' },
] as const

export function SslTlsPage() {
  const { activeReport, runNewScan, rescanActiveTarget, scanning, scanError, openScanModal } =
    useScans()
  const [sanQuery, setSanQuery] = useState('')
  const [stack, setStack] = useState<TlsStackTab>('nginx')
  const [copiedKey, setCopiedKey] = useState<string | null>(null)
  const [quickUrl, setQuickUrl] = useState('')
  const [quickAuth, setQuickAuth] = useState(false)

  const tlsBlueprints = getTlsBlueprints(activeReport?.hostname ?? '')

  const copyText = (key: string, val: string) => {
    void navigator.clipboard.writeText(val)
    setCopiedKey(key)
    setTimeout(() => setCopiedKey(null), 1800)
  }

  const handleDownloadBlueprint = () => {
    const { filename, code } = tlsBlueprints[stack]
    const blob = new Blob([code], { type: 'text/plain;charset=utf-8' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = filename
    a.click()
    URL.revokeObjectURL(url)
  }

  const handleExportTlsJson = () => {
    if (!activeReport) return
    const payload = {
      hostname: activeReport.hostname,
      target_url: activeReport.target_url,
      scanned_at: activeReport.created_at,
      ssl_tls: activeReport.ssl_tls,
    }
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `securescan-tls-${activeReport.hostname}.json`
    a.click()
    URL.revokeObjectURL(url)
  }

  const handleQuickTlsScan = async (e: FormEvent) => {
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

  const ssl = activeReport?.ssl_tls
  const days = ssl?.days_until_expiry ?? null
  const totalLifespanDays = (() => {
    if (!ssl?.valid_from || !ssl?.valid_until) return 90
    const start = Date.parse(ssl.valid_from)
    const end = Date.parse(ssl.valid_until)
    if (Number.isNaN(start) || Number.isNaN(end) || end <= start) return 90
    return Math.max(1, Math.round((end - start) / (1000 * 60 * 60 * 24)))
  })()
  const expiryPercent =
    days === null ? 0 : Math.max(0, Math.min(100, Math.round((days / totalLifespanDays) * 100)))
  const expiryColor =
    days === null || days < 0
      ? 'bg-rose-500'
      : days <= 14
        ? 'bg-rose-400'
        : days <= 30
          ? 'bg-amber-400'
          : 'bg-emerald-400'

  const filteredSans = (ssl?.san_domains ?? []).filter((d) =>
    d.toLowerCase().includes(sanQuery.trim().toLowerCase()),
  )

  const hasAeadCipher = Boolean(
    ssl?.cipher_suite &&
      (ssl.cipher_suite.includes('GCM') ||
        ssl.cipher_suite.includes('CHACHA20') ||
        ssl.cipher_suite.includes('TLS_AES')),
  )

  return (
    <div className="space-y-6">
      {/* Page Title & Action Bar */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="bg-gradient-to-r from-white via-emerald-200 to-cyan-300 bg-clip-text font-display text-2xl font-extrabold tracking-tight text-transparent sm:text-3xl">
            SSL / TLS Certificate &amp; Protocol Inspector
          </h2>
          <p className="mt-1 text-[13.5px] text-slate-300">
            {activeReport ? (
              <>
                Passive TLS handshake telemetry for{' '}
                <span className="font-mono font-semibold text-emerald-300">
                  {activeReport.hostname}
                </span>
              </>
            ) : (
              'Inspect TLS protocol versions, AEAD cipher suites, X.509 certificate chains, SANs, and expiration windows.'
            )}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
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
                onClick={handleExportTlsJson}
                className="inline-flex items-center gap-2 rounded-xl border border-white/15 bg-slate-900/90 px-4 py-2 text-[13px] font-semibold text-slate-100 transition hover:border-emerald-400/50 hover:text-white"
              >
                <Download className="h-4 w-4 text-emerald-300" /> Export TLS JSON
              </button>
            </>
          )}
          <button
            onClick={openScanModal}
            className="inline-flex items-center gap-2 rounded-xl border border-emerald-400/40 bg-emerald-500/15 px-4 py-2 text-[13px] font-semibold text-emerald-200 transition hover:bg-emerald-500/25"
          >
            <Radar className="h-4 w-4" /> Full Scan Modal
          </button>
        </div>
      </div>

      {/* Inline Quick TLS Audit Bar */}
      <form onSubmit={handleQuickTlsScan} className="glass-panel rounded-2xl p-5">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Lock className="h-4 w-4 text-emerald-300" />
            <h3 className="font-display text-[15px] font-bold text-white">
              Quick Passive SSL / TLS Handshake Audit
            </h3>
          </div>
          <span className="font-mono text-xs text-emerald-300">Port 443 • Certificate &amp; Cipher Check</span>
        </div>

        <div className="flex flex-col gap-3 sm:flex-row">
          <input
            type="text"
            required
            placeholder="https://your-authorized-domain.com"
            value={quickUrl}
            onChange={(e) => setQuickUrl(e.target.value)}
            className="flex-1 rounded-xl border border-white/15 bg-[#060b18] px-4 py-2.5 font-mono text-[13px] text-white placeholder-slate-400 focus:border-emerald-400/60 focus:outline-none focus:ring-2 focus:ring-emerald-500/20"
          />
          <button
            type="submit"
            disabled={scanning || !quickAuth || !quickUrl.trim()}
            className="inline-flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-sky-400 via-cyan-400 to-emerald-400 px-5 py-2.5 text-[13px] font-bold text-slate-950 shadow-[0_0_26px_-6px_rgba(16,185,129,0.8)] transition hover:brightness-110 disabled:cursor-not-allowed disabled:opacity-45"
          >
            {scanning ? <Loader2 className="h-4 w-4 animate-spin" /> : <Radar className="h-4 w-4" />}
            {scanning ? 'Inspecting TLS...' : 'Inspect SSL / TLS'}
          </button>
        </div>

        <label className="mt-3 flex cursor-pointer items-center gap-2 text-xs text-amber-200">
          <input
            type="checkbox"
            checked={quickAuth}
            onChange={(e) => setQuickAuth(e.target.checked)}
            className="h-4 w-4 rounded border-amber-400/50 bg-slate-950 text-emerald-500"
          />
          I confirm I own or have written authorization to inspect the TLS certificate on this host.
        </label>

        {scanError && (
          <div className="mt-3 flex items-center gap-2 rounded-xl border border-rose-500/40 bg-rose-500/15 px-3.5 py-2.5 text-xs text-rose-200">
            <AlertCircle className="h-4 w-4 shrink-0 text-rose-300" />
            {scanError}
          </div>
        )}
      </form>

      {activeReport && ssl && (
        <>
          {/* 4 Executive TLS KPI Cards */}
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {[
              {
                label: 'TLS Score',
                val: `${ssl.score}/100`,
                sub: ssl.https_enabled ? 'HTTPS active on target' : 'HTTPS unavailable',
                icon: ShieldCheck,
                color: ssl.score >= 85 ? 'text-emerald-300' : 'text-amber-300',
              },
              {
                label: 'Protocol Version',
                val: ssl.protocol_version ?? 'N/A',
                sub: ssl.protocol_version === 'TLSv1.3' ? 'Modern TLS 1.3 active' : 'Upgrade to TLS 1.3',
                icon: Lock,
                color: ssl.protocol_version === 'TLSv1.3' ? 'text-emerald-300' : 'text-cyan-300',
              },
              {
                label: 'Certificate Chain',
                val: ssl.certificate_valid ? 'VALID' : 'INVALID',
                sub: ssl.certificate_valid ? 'Trusted CA verified' : 'Verification error',
                icon: KeyRound,
                color: ssl.certificate_valid ? 'text-emerald-300' : 'text-rose-300',
              },
              {
                label: 'Expiry Countdown',
                val: days !== null ? `${days}d` : '—',
                sub:
                  days !== null && days <= 14
                    ? 'Urgent renewal required'
                    : days !== null && days <= 30
                      ? 'Renew within 30 days'
                      : 'Healthy validity window',
                icon: CalendarClock,
                color:
                  days !== null && days <= 14
                    ? 'text-rose-300'
                    : days !== null && days <= 30
                      ? 'text-amber-300'
                      : 'text-emerald-300',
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

          {ssl.error ? (
            <div className="flex items-start gap-3 rounded-2xl border border-rose-500/40 bg-rose-500/15 p-5 text-sm text-rose-100">
              <ShieldAlert className="mt-0.5 h-5 w-5 shrink-0 text-rose-300" />
              <div>
                <div className="font-display font-bold">TLS Handshake / Certificate Alert</div>
                <p className="mt-1 text-[13px]">{ssl.error}</p>
              </div>
            </div>
          ) : (
            <div className="grid gap-6 lg:grid-cols-12">
              {/* Left: X.509 Certificate Telemetry */}
              <div className="glass-panel space-y-5 rounded-2xl p-6 lg:col-span-7">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h3 className="font-display text-lg font-bold text-white">
                    X.509 Certificate Telemetry
                  </h3>
                  {hasAeadCipher && (
                    <span className="inline-flex items-center gap-1 rounded-full border border-emerald-400/35 bg-emerald-500/15 px-3 py-0.5 font-mono text-[11px] font-bold text-emerald-300">
                      <CheckCircle2 className="h-3.5 w-3.5" /> AEAD Cipher Verified
                    </span>
                  )}
                </div>

                {/* Certificate Validity Lifecycle Bar */}
                <div className="rounded-xl border border-white/[0.1] bg-slate-950/80 p-4">
                  <div className="mb-2 flex items-center justify-between text-[13px]">
                    <span className="font-semibold text-white">Certificate Validity Window</span>
                    <span className="font-mono font-bold text-emerald-300">
                      {days !== null ? `${days} days remaining` : 'Unknown'}
                    </span>
                  </div>
                  <div className="h-2.5 w-full overflow-hidden rounded-full bg-slate-800">
                    <motion.div
                      initial={{ width: 0 }}
                      animate={{ width: `${expiryPercent}%` }}
                      transition={{ duration: 0.8 }}
                      className={cn('h-full rounded-full', expiryColor)}
                    />
                  </div>
                  <div className="mt-2.5 flex flex-wrap justify-between gap-2 font-mono text-xs text-slate-300">
                    <span>Issued: {ssl.valid_from ?? '—'}</span>
                    <span>Expires: {ssl.valid_until ?? '—'}</span>
                  </div>
                </div>

                {/* Cipher, Subject, Issuer, Serial cards */}
                <div className="space-y-3">
                  {[
                    {
                      key: 'cipher',
                      label: `Negotiated Cipher Suite${ssl.cipher_bits ? ` (${ssl.cipher_bits}-bit)` : ''}`,
                      value: ssl.cipher_suite ?? '—',
                      accent: 'text-cyan-300',
                    },
                    {
                      key: 'subject',
                      label: `Certificate Subject${ssl.cert_version ? ` • X.509 v${ssl.cert_version}` : ''}`,
                      value: ssl.subject ?? '—',
                      accent: 'text-slate-100',
                    },
                    { key: 'issuer', label: 'Certificate Authority (Issuer)', value: ssl.issuer ?? '—', accent: 'text-slate-100' },
                    ...(ssl.serial_number
                      ? [{ key: 'serial', label: 'Certificate Serial Number', value: ssl.serial_number, accent: 'text-slate-200' }]
                      : []),
                  ].map((row) => (
                    <div
                      key={row.key}
                      className="relative rounded-xl border border-white/[0.08] bg-[#060b18] p-4 pr-12"
                    >
                      <div className="font-mono text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                        {row.label}
                      </div>
                      <div className={cn('mt-1.5 break-all font-mono text-[13px] font-medium', row.accent)}>
                        {row.value}
                      </div>
                      {row.value !== '—' && (
                        <button
                          type="button"
                          onClick={() => copyText(row.key, row.value)}
                          title="Copy value"
                          className="absolute right-3 top-3 rounded-lg border border-white/10 bg-slate-900 p-1.5 text-slate-300 hover:border-emerald-400/50 hover:text-emerald-300"
                        >
                          {copiedKey === row.key ? (
                            <Check className="h-3.5 w-3.5 text-emerald-400" />
                          ) : (
                            <Copy className="h-3.5 w-3.5" />
                          )}
                        </button>
                      )}
                    </div>
                  ))}
                </div>
              </div>

              {/* Right: Searchable SAN Domains Directory */}
              <div className="glass-panel flex flex-col rounded-2xl p-6 lg:col-span-5">
                <div className="mb-3 flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <Globe className="h-5 w-5 text-cyan-300" />
                    <h3 className="font-display text-lg font-bold text-white">
                      SAN Domains ({ssl.san_domains.length})
                    </h3>
                  </div>
                  {ssl.san_domains.length > 0 && (
                    <button
                      type="button"
                      onClick={() => copyText('sans', ssl.san_domains.join('\n'))}
                      className="inline-flex items-center gap-1 rounded-lg border border-white/15 bg-slate-900 px-2.5 py-1 font-mono text-xs text-slate-200 hover:border-cyan-400/50 hover:text-cyan-200"
                    >
                      {copiedKey === 'sans' ? (
                        <Check className="h-3.5 w-3.5 text-emerald-400" />
                      ) : (
                        <Copy className="h-3.5 w-3.5" />
                      )}
                      {copiedKey === 'sans' ? 'Copied' : 'Copy All'}
                    </button>
                  )}
                </div>

                <div className="relative mb-4">
                  <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
                  <input
                    type="text"
                    placeholder="Filter SAN domains..."
                    value={sanQuery}
                    onChange={(e) => setSanQuery(e.target.value)}
                    className="w-full rounded-xl border border-white/15 bg-slate-950/90 py-2 pl-9 pr-3 text-xs text-white placeholder-slate-400 focus:border-cyan-400/60 focus:outline-none"
                  />
                </div>

                <div className="flex flex-wrap gap-2 overflow-y-auto">
                  {filteredSans.length === 0 ? (
                    <p className="text-xs text-slate-400">No matching SAN entries found.</p>
                  ) : (
                    filteredSans.map((domain) => {
                      const isWildcard = domain.startsWith('*.')
                      return (
                        <span
                          key={domain}
                          className={cn(
                            'rounded-lg border px-3 py-1.5 font-mono text-xs font-medium',
                            isWildcard
                              ? 'border-violet-400/40 bg-violet-500/15 text-violet-200'
                              : 'border-cyan-400/30 bg-cyan-500/10 text-cyan-100',
                          )}
                        >
                          {domain}
                        </span>
                      )
                    })
                  )}
                </div>
              </div>
            </div>
          )}
        </>
      )}

      {/* TLS Protocol Support & Security Matrix */}
      <div className="glass-panel rounded-2xl p-6">
        <div className="mb-4">
          <h3 className="font-display text-base font-bold text-white">
            TLS Protocol Security Matrix
          </h3>
          <p className="text-xs text-slate-300">
            Industry standards for transport encryption protocols (RFC 8996 / OWASP TLS Cheat Sheet)
          </p>
        </div>

        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
          {PROTOCOL_MATRIX.map((proto) => {
            const isNegotiated = ssl?.protocol_version === proto.version
            return (
              <div
                key={proto.version}
                className={cn(
                  'rounded-xl border p-4 transition',
                  isNegotiated
                    ? 'border-emerald-400/60 bg-emerald-500/15 shadow-[0_0_20px_-6px_rgba(16,185,129,0.5)]'
                    : 'border-white/[0.08] bg-slate-950/70',
                )}
              >
                <div className="flex items-center justify-between gap-1">
                  <span className="font-mono text-sm font-extrabold text-white">
                    {proto.version}
                  </span>
                  {isNegotiated && (
                    <span className="rounded bg-emerald-400 px-1.5 py-0.5 font-mono text-[10px] font-bold text-slate-950">
                      ACTIVE
                    </span>
                  )}
                </div>
                <div
                  className={cn(
                    'mt-1.5 font-mono text-xs font-bold',
                    proto.tier === 'good'
                      ? 'text-emerald-300'
                      : proto.tier === 'ok'
                        ? 'text-cyan-300'
                        : 'text-rose-300',
                  )}
                >
                  {proto.status}
                </div>
                <p className="mt-1.5 text-xs leading-relaxed text-slate-300">{proto.note}</p>
              </div>
            )
          })}
        </div>
      </div>

      {/* 4-Stack TLS 1.3 & Automated Renewal Blueprint */}
      <div className="glass-panel rounded-2xl p-6">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <Code2 className="h-5 w-5 text-emerald-400" />
            <div>
              <h3 className="font-display text-base font-bold text-white">
                TLS 1.3 &amp; Automated ACME Hardening Blueprints
              </h3>
              <p className="text-xs text-slate-300">
                Production TLS configurations and automated certificate renewal commands
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-1 rounded-xl border border-white/15 bg-slate-950/90 p-1">
            {(['nginx', 'apache', 'caddy', 'certbot'] as const).map((tab) => (
              <button
                key={tab}
                type="button"
                onClick={() => setStack(tab)}
                className={cn(
                  'relative rounded-lg px-3 py-1.5 font-mono text-xs font-semibold uppercase transition',
                  stack === tab ? 'text-emerald-100' : 'text-slate-300 hover:text-white',
                )}
              >
                {stack === tab && (
                  <motion.span
                    layoutId="tls-stack-pill"
                    className="absolute inset-0 rounded-lg border border-emerald-400/45 bg-emerald-500/20"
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
            {tlsBlueprints[stack].code}
          </pre>
          <div className="absolute right-3 top-3 flex items-center gap-2">
            <button
              type="button"
              onClick={() => copyText(`tls-${stack}`, tlsBlueprints[stack].code)}
              className="inline-flex items-center gap-1.5 rounded-lg border border-white/15 bg-slate-900 px-3 py-1.5 font-mono text-xs font-semibold text-slate-200 hover:border-emerald-400/50 hover:text-emerald-300"
            >
              {copiedKey === `tls-${stack}` ? (
                <Check className="h-3.5 w-3.5 text-emerald-400" />
              ) : (
                <Copy className="h-3.5 w-3.5" />
              )}
              {copiedKey === `tls-${stack}` ? 'Copied' : 'Copy'}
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
