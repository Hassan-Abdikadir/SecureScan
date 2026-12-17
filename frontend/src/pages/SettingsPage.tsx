import { useEffect, useState, type FormEvent } from 'react'
import {
  ShieldCheck,
  Plus,
  X,
  Save,
  CheckCircle2,
  AlertCircle,
  Server,
  Clock,
  Lock,
  Globe,
  RefreshCw,
  ShieldAlert,
  RotateCcw,
  Bell,
  Send,
  Copy,
  Check,
  GitBranch,
} from 'lucide-react'
import { motion } from 'framer-motion'
import { api } from '../services/api'
import { GovernancePanels } from '../components/GovernancePanels'
import { cn } from '../lib/cn'

export function SettingsPage() {
  const [timeoutSec, setTimeoutSec] = useState(10)
  const [allowPrivate, setAllowPrivate] = useState(false)
  const [strictAllowlist, setStrictAllowlist] = useState(false)
  const [domains, setDomains] = useState<string[]>([])
  const [newDomain, setNewDomain] = useState('')
  const [webhookUrl, setWebhookUrl] = useState('')
  const [webhookResult, setWebhookResult] = useState<{ ok: boolean; detail: string } | null>(null)
  const [testingWebhook, setTestingWebhook] = useState(false)
  const [copiedCi, setCopiedCi] = useState(false)
  const [updatedAt, setUpdatedAt] = useState<string | null>(null)
  const [savedSnapshot, setSavedSnapshot] = useState<string>('')

  const [health, setHealth] = useState<{ status: string; service: string; version: string } | null>(null)
  const [checkingHealth, setCheckingHealth] = useState(false)
  const [saving, setSaving] = useState(false)
  const [savedNotice, setSavedNotice] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const checkBackendHealth = async () => {
    setCheckingHealth(true)
    try {
      const h = await api.health()
      setHealth(h)
    } catch {
      setHealth(null)
    } finally {
      setCheckingHealth(false)
    }
  }

  useEffect(() => {
    void checkBackendHealth()
    api
      .getSettings()
      .then((cfg) => {
        setTimeoutSec(cfg.request_timeout_seconds)
        setAllowPrivate(cfg.allow_private_networks)
        setStrictAllowlist(cfg.strict_allowlist_mode)
        setDomains(cfg.authorized_domains)
        setWebhookUrl(cfg.webhook_url ?? '')
        setUpdatedAt(cfg.updated_at)
        setSavedSnapshot(
          JSON.stringify({
            t: cfg.request_timeout_seconds,
            p: cfg.allow_private_networks,
            s: cfg.strict_allowlist_mode,
            d: cfg.authorized_domains,
            w: cfg.webhook_url ?? '',
          }),
        )
      })
      .catch((err: Error) => setError(err.message))
  }, [])

  const currentSnapshot = JSON.stringify({
    t: timeoutSec,
    p: allowPrivate,
    s: strictAllowlist,
    d: domains,
    w: webhookUrl,
  })
  const hasUnsavedChanges = savedSnapshot !== '' && currentSnapshot !== savedSnapshot

  const handleResetDefaults = () => {
    setTimeoutSec(10)
    setAllowPrivate(false)
    setStrictAllowlist(false)
    setDomains([])
    setWebhookUrl('')
  }

  const handleTestWebhook = async () => {
    setTestingWebhook(true)
    setWebhookResult(null)
    try {
      const res = await api.testWebhook()
      setWebhookResult({ ok: res.delivered, detail: res.detail })
    } catch (err) {
      setWebhookResult({ ok: false, detail: err instanceof Error ? err.message : 'Test failed' })
    } finally {
      setTestingWebhook(false)
    }
  }

  const handleAddDomains = () => {
    const entries = newDomain
      .split(/[\s,]+/)
      .map((d) =>
        d
          .trim()
          .toLowerCase()
          .replace(/^https?:\/\//, '')
          .split('/')[0],
      )
      .filter(Boolean)

    if (entries.length === 0) return
    setDomains((prev) => Array.from(new Set([...prev, ...entries])).sort())
    setNewDomain('')
  }

  const handleSave = async (e: FormEvent) => {
    e.preventDefault()
    setSaving(true)
    setError(null)
    setSavedNotice(false)
    try {
      const updated = await api.updateSettings({
        request_timeout_seconds: timeoutSec,
        allow_private_networks: allowPrivate,
        authorized_domains: domains,
        strict_allowlist_mode: strictAllowlist,
        webhook_url: webhookUrl,
      })
      setDomains(updated.authorized_domains)
      setWebhookUrl(updated.webhook_url ?? '')
      setUpdatedAt(updated.updated_at)
      setSavedSnapshot(
        JSON.stringify({
          t: updated.request_timeout_seconds,
          p: updated.allow_private_networks,
          s: updated.strict_allowlist_mode,
          d: updated.authorized_domains,
          w: updated.webhook_url ?? '',
        }),
      )
      setSavedNotice(true)
      setTimeout(() => setSavedNotice(false), 3500)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to save settings.')
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="space-y-6">
      {/* Page Title & Live Backend Health Pill */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="bg-gradient-to-r from-white via-cyan-200 to-emerald-300 bg-clip-text font-display text-2xl font-extrabold tracking-tight text-transparent sm:text-3xl">
            Defensive Scope &amp; Scanner Settings
          </h2>
          <p className="mt-1 text-[13.5px] text-slate-300">
            Configure your authorized domain allowlist, SSRF guardrails, and passive scanner runtime controls.
          </p>
        </div>

        <button
          type="button"
          onClick={() => void checkBackendHealth()}
          className="inline-flex items-center gap-2 rounded-xl border border-white/15 bg-slate-900/90 px-4 py-2 font-mono text-xs font-semibold text-slate-100 transition hover:border-cyan-400/50"
        >
          <span
            className={cn(
              'h-2.5 w-2.5 rounded-full',
              health ? 'bg-emerald-400 shadow-[0_0_8px_#34d399]' : 'bg-rose-400',
            )}
          />
          {health ? `${health.service} v${health.version}` : 'Backend Offline'}
          <RefreshCw className={cn('h-3.5 w-3.5 text-cyan-300', checkingHealth && 'animate-spin')} />
        </button>
      </div>

      {/* 4 Live Governance KPI Cards */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {[
          {
            label: 'Allowlisted Domains',
            val: `${domains.length}`,
            sub: 'Subdomains auto-matched',
            icon: Globe,
            color: 'text-cyan-300',
          },
          {
            label: 'Scope Enforcement',
            val: strictAllowlist ? 'STRICT' : 'STANDARD',
            sub: strictAllowlist ? 'Allowlist-only scanning' : 'Per-scan confirmation',
            icon: ShieldCheck,
            color: strictAllowlist ? 'text-emerald-300' : 'text-sky-300',
          },
          {
            label: 'SSRF Guardrails',
            val: allowPrivate ? 'DEV MODE' : 'PROTECTED',
            sub: allowPrivate ? 'Private IPs permitted' : 'Private/localhost blocked',
            icon: Lock,
            color: allowPrivate ? 'text-amber-300' : 'text-emerald-300',
          },
          {
            label: 'Passive Timeout',
            val: `${timeoutSec}s`,
            sub: 'Per-request network cap',
            icon: Clock,
            color: 'text-violet-300',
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
              <div className={`mt-2.5 font-mono text-2xl font-extrabold ${kpi.color}`}>
                {kpi.val}
              </div>
              <p className="mt-1 text-xs text-slate-300">{kpi.sub}</p>
            </motion.div>
          )
        })}
      </div>

      {/* Main 2-Column Governance Grid */}
      <div className="grid gap-6 lg:grid-cols-12">
        {/* Left: Live Configuration Form */}
        <form
          onSubmit={handleSave}
          className="glass-panel space-y-6 rounded-3xl p-6 sm:p-8 lg:col-span-8"
        >
          {/* Authorized Domains Allowlist */}
          <div>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <label className="font-display text-base font-bold text-white">
                Authorized Domains Allowlist
              </label>
              {domains.length > 0 && (
                <button
                  type="button"
                  onClick={() => setDomains([])}
                  className="font-mono text-xs font-semibold text-rose-300 hover:underline"
                >
                  Clear All
                </button>
              )}
            </div>
            <p className="mt-1 text-[13px] text-slate-300">
              Add owned or explicitly authorized domains (comma or space separated). Subdomains such as{' '}
              <code className="text-cyan-300">api.yourdomain.com</code> are automatically covered.
            </p>

            <div className="mt-3 flex flex-col gap-2.5 sm:flex-row">
              <input
                type="text"
                placeholder="yourdomain.com, api.company.org"
                value={newDomain}
                onChange={(e) => setNewDomain(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault()
                    handleAddDomains()
                  }
                }}
                className="flex-1 rounded-xl border border-white/15 bg-[#060b18] px-4 py-2.5 font-mono text-[13px] text-white placeholder-slate-400 focus:border-cyan-400/60 focus:outline-none"
              />
              <button
                type="button"
                onClick={handleAddDomains}
                className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-cyan-400/40 bg-cyan-500/15 px-4 py-2.5 text-xs font-bold text-cyan-100 transition hover:bg-cyan-500/25"
              >
                <Plus className="h-4 w-4" /> Add Domain
              </button>
            </div>

            <div className="mt-3.5 flex flex-wrap gap-2">
              {domains.length === 0 ? (
                <span className="rounded-lg border border-dashed border-slate-700 px-3 py-1.5 text-xs italic text-slate-400">
                  No domains allowlisted yet.
                </span>
              ) : (
                domains.map((domain) => (
                  <span
                    key={domain}
                    className="inline-flex items-center gap-2 rounded-xl border border-emerald-400/35 bg-emerald-500/15 px-3 py-1.5 font-mono text-xs font-semibold text-emerald-200"
                  >
                    <ShieldCheck className="h-3.5 w-3.5 text-emerald-300" />
                    {domain}
                    <button
                      type="button"
                      onClick={() => setDomains((prev) => prev.filter((d) => d !== domain))}
                      className="text-emerald-300/70 transition hover:text-rose-300"
                    >
                      <X className="h-3.5 w-3.5" />
                    </button>
                  </span>
                ))
              )}
            </div>
          </div>

          {/* Toggle 1: Strict Allowlist Mode */}
          <div className="flex items-start justify-between gap-4 rounded-2xl border border-white/[0.1] bg-slate-950/75 p-4">
            <div>
              <div className="font-display text-[15px] font-bold text-white">
                Strict Allowlist Enforcement
              </div>
              <p className="mt-1 text-[13px] leading-relaxed text-slate-300">
                When enabled, the FastAPI backend rejects any scan request whose hostname is not listed in your Authorized Domains Allowlist above.
              </p>
            </div>
            <button
              type="button"
              role="switch"
              aria-checked={strictAllowlist}
              onClick={() => setStrictAllowlist((v) => !v)}
              className={cn(
                'relative mt-1 inline-flex h-6 w-11 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors',
                strictAllowlist ? 'bg-emerald-400' : 'bg-slate-700',
              )}
            >
              <span
                className={cn(
                  'pointer-events-none inline-block h-5 w-5 transform rounded-full bg-white shadow transition',
                  strictAllowlist ? 'translate-x-5' : 'translate-x-0',
                )}
              />
            </button>
          </div>

          {/* Toggle 2: Allow Private Networks */}
          <div className="flex items-start justify-between gap-4 rounded-2xl border border-white/[0.1] bg-slate-950/75 p-4">
            <div>
              <div className="font-display text-[15px] font-bold text-white">
                Allow Local / Private Network Targets (Dev Mode)
              </div>
              <p className="mt-1 text-[13px] leading-relaxed text-slate-300">
                Blocked by default to prevent SSRF against internal infrastructure. Enable only when auditing your own local development servers (e.g., localhost).
              </p>
            </div>
            <button
              type="button"
              role="switch"
              aria-checked={allowPrivate}
              onClick={() => setAllowPrivate((v) => !v)}
              className={cn(
                'relative mt-1 inline-flex h-6 w-11 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors',
                allowPrivate ? 'bg-amber-400' : 'bg-slate-700',
              )}
            >
              <span
                className={cn(
                  'pointer-events-none inline-block h-5 w-5 transform rounded-full bg-white shadow transition',
                  allowPrivate ? 'translate-x-5' : 'translate-x-0',
                )}
              />
            </button>
          </div>

          {/* Webhook Alerts Configuration */}
          <div className="rounded-2xl border border-white/[0.1] bg-slate-950/75 p-4">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Bell className="h-4 w-4 text-emerald-300" />
                <label
                  htmlFor="webhook-url"
                  className="font-display text-[15px] font-bold text-white"
                >
                  24/7 Watchlist Alert Webhook (Slack / Discord / Custom)
                </label>
              </div>
              <button
                type="button"
                onClick={() => void handleTestWebhook()}
                disabled={testingWebhook || !webhookUrl.trim()}
                className="inline-flex items-center gap-1.5 rounded-lg border border-cyan-400/35 bg-cyan-500/15 px-3 py-1 font-mono text-xs font-semibold text-cyan-200 transition hover:bg-cyan-500/25 disabled:opacity-40"
              >
                <Send className="h-3 w-3" />
                {testingWebhook ? 'Sending...' : 'Test Webhook'}
              </button>
            </div>
            <p className="mt-1 text-xs text-slate-300">
              Automatically dispatches alerts when a monitored target drops below its minimum score threshold.
            </p>
            <input
              id="webhook-url"
              type="url"
              placeholder="https://hooks.slack.com/services/... or Discord webhook URL"
              value={webhookUrl}
              onChange={(e) => setWebhookUrl(e.target.value)}
              className="mt-3 w-full rounded-xl border border-white/15 bg-[#060b18] px-3.5 py-2.5 font-mono text-xs text-white placeholder-slate-500 focus:border-cyan-400/60 focus:outline-none"
            />
            {webhookResult && (
              <p
                className={cn(
                  'mt-2 font-mono text-xs font-semibold',
                  webhookResult.ok ? 'text-emerald-300' : 'text-rose-300',
                )}
              >
                {webhookResult.detail}
              </p>
            )}
          </div>

          {/* Timeout Slider */}
          <div className="rounded-2xl border border-white/[0.1] bg-slate-950/75 p-4">
            <div className="flex items-center justify-between">
              <label
                htmlFor="timeout-sec"
                className="font-display text-[15px] font-bold text-white"
              >
                Passive Request Timeout
              </label>
              <span className="rounded-lg border border-cyan-400/35 bg-cyan-500/15 px-2.5 py-0.5 font-mono text-xs font-bold text-cyan-200">
                {timeoutSec} seconds
              </span>
            </div>
            <input
              id="timeout-sec"
              type="range"
              min={3}
              max={25}
              step={1}
              value={timeoutSec}
              onChange={(e) => setTimeoutSec(Number(e.target.value))}
              className="mt-3 w-full accent-cyan-400"
            />
            <div className="mt-1 flex justify-between font-mono text-[11px] text-slate-400">
              <span>3s (Fast)</span>
              <span>10s (Default)</span>
              <span>25s (Slow Hosts)</span>
            </div>
          </div>

          {error && (
            <div className="flex items-center gap-2 rounded-xl border border-rose-500/40 bg-rose-500/15 p-3.5 text-xs text-rose-200">
              <AlertCircle className="h-4 w-4 shrink-0 text-rose-300" />
              {error}
            </div>
          )}

          {savedNotice && (
            <div className="flex items-center gap-2 rounded-xl border border-emerald-500/40 bg-emerald-500/15 p-3.5 text-xs font-semibold text-emerald-200">
              <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-300" />
              Settings saved and immediately enforced by the SecureScan FastAPI backend!
            </div>
          )}

          <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
            <div className="flex flex-wrap items-center gap-2.5">
              <button
                type="submit"
                disabled={saving}
                className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-sky-400 via-cyan-400 to-emerald-400 px-6 py-3 text-[13px] font-bold text-slate-950 shadow-[0_0_28px_-6px_rgba(6,182,212,0.8)] transition hover:brightness-110 disabled:opacity-50"
              >
                <Save className="h-4 w-4" />
                {saving ? 'Saving Configuration...' : 'Save Scope Settings'}
              </button>
              <button
                type="button"
                onClick={handleResetDefaults}
                className="inline-flex items-center gap-1.5 rounded-xl border border-white/15 bg-slate-900/90 px-4 py-3 text-xs font-semibold text-slate-300 transition hover:border-amber-400/50 hover:text-amber-200"
              >
                <RotateCcw className="h-3.5 w-3.5" /> Reset Defaults
              </button>
              {hasUnsavedChanges && (
                <span className="rounded-full border border-amber-400/40 bg-amber-500/15 px-3 py-1 font-mono text-xs font-semibold text-amber-200">
                  Unsaved changes
                </span>
              )}
            </div>
            {updatedAt && (
              <span className="font-mono text-xs text-slate-400">
                Last saved: {new Date(updatedAt).toLocaleString()}
              </span>
            )}
          </div>
        </form>

        {/* Right: Engine Diagnostics & Defensive Charter */}
        <div className="space-y-6 lg:col-span-4">
          <div className="glass-panel rounded-2xl p-6">
            <div className="mb-4 flex items-center gap-2">
              <Server className="h-5 w-5 text-cyan-300" />
              <h3 className="font-display text-base font-bold text-white">Engine Diagnostics</h3>
            </div>
            <div className="space-y-2.5 font-mono text-xs">
              {[
                { k: 'API Service', v: health?.service ?? 'SecureScan API' },
                { k: 'API Version', v: health?.version ?? '1.0.0' },
                { k: 'Scan Mode', v: 'Passive / Non-Intrusive' },
                { k: 'Database', v: 'SQLite (SQLAlchemy 2)' },
                { k: 'HTTP Client', v: 'Async HTTPX + TLS' },
              ].map((row) => (
                <div
                  key={row.k}
                  className="flex items-center justify-between rounded-xl border border-white/[0.08] bg-slate-950/75 px-3.5 py-2.5"
                >
                  <span className="text-slate-400">{row.k}</span>
                  <span className="font-semibold text-slate-100">{row.v}</span>
                </div>
              ))}
            </div>
          </div>

          <div className="glass-panel rounded-2xl p-6">
            <div className="mb-3 flex items-center gap-2">
              <ShieldAlert className="h-5 w-5 text-amber-300" />
              <h3 className="font-display text-base font-bold text-white">
                Defensive Authorization Charter
              </h3>
            </div>
            <p className="text-[13px] leading-relaxed text-slate-300">
              SecureScan performs strictly passive, non-destructive security posture assessments (HTTP headers, TLS handshake inspection, and read-only API metadata). It never sends exploit payloads or mutates target state.
            </p>
            <div className="mt-4 flex items-center gap-3 rounded-xl border border-cyan-400/25 bg-[#060b18] p-3">
              <img
                src="/images/SecureScan.png"
                alt="SecureScan"
                className="h-11 w-11 rounded-lg border border-cyan-400/30 object-cover"
              />
              <div>
                <div className="bg-gradient-to-r from-white via-sky-300 to-emerald-300 bg-clip-text font-display text-sm font-extrabold text-transparent">
                  SecureScan PRO
                </div>
                <div className="font-mono text-[11px] text-slate-300">
                  Engineered by Hassan Abdikadir
                </div>
              </div>
            </div>
          </div>

          {/* GitHub Actions CI/CD Integration Snippet */}
          <div className="glass-panel rounded-2xl p-6">
            <div className="mb-3 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <GitBranch className="h-4 w-4 text-emerald-300" />
                <h3 className="font-display text-sm font-bold text-white">
                  CI/CD Gate (GitHub Actions)
                </h3>
              </div>
              <button
                type="button"
                onClick={() => {
                  void navigator.clipboard.writeText(
                    `- name: SecureScan Posture Gate\n  run: |\n    RES=$(curl -s -X POST http://localhost:8000/api/v1/scans \\\n      -H "Content-Type: application/json" \\\n      -d '{"target_url":"https://yourdomain.com","authorized_confirmation":true}')\n    SCORE=$(echo "$RES" | jq .overall_score)\n    test "$SCORE" -ge 80`,
                  )
                  setCopiedCi(true)
                  setTimeout(() => setCopiedCi(false), 1800)
                }}
                className="inline-flex items-center gap-1 rounded-lg border border-white/15 bg-slate-900 px-2.5 py-1 font-mono text-[11px] text-slate-200 hover:border-emerald-400/50"
              >
                {copiedCi ? <Check className="h-3 w-3 text-emerald-400" /> : <Copy className="h-3 w-3" />}
                {copiedCi ? 'Copied' : 'Copy'}
              </button>
            </div>
            <pre className="overflow-x-auto rounded-xl border border-white/10 bg-[#040710] p-3 font-mono text-[11px] leading-relaxed text-emerald-300">
{`- name: SecureScan Posture Gate
  run: |
    RES=$(curl -s -X POST $SECURESCAN_API/api/v1/scans \\
      -H "Content-Type: application/json" \\
      -d '{"target_url":"https://yourdomain.com","authorized_confirmation":true}')
    SCORE=$(echo "$RES" | jq .overall_score)
    test "$SCORE" -ge 80`}
            </pre>
          </div>
        </div>
      </div>

      {/* Developer API Keys, Live SVG Trust Badge & SOC 2 Audit Trail */}
      <GovernancePanels />
    </div>
  )
}
