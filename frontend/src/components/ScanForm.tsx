import { useState, type FormEvent } from 'react'
import {
  Globe,
  Lock,
  Server,
  ShieldCheck,
  AlertCircle,
  Radar,
  CheckCircle2,
  Shield,
} from 'lucide-react'
import { motion, AnimatePresence } from 'framer-motion'
import type { ScanRequest } from '../types/scan'
import { cn } from '../lib/cn'

interface ScanFormProps {
  onSubmit: (payload: ScanRequest) => Promise<void>
  loading: boolean
  error: string | null
}

export function ScanForm({ onSubmit, loading, error }: ScanFormProps) {
  const [targetUrl, setTargetUrl] = useState('')
  const [apiEndpoint, setApiEndpoint] = useState('')
  const [checkHeaders, setCheckHeaders] = useState(true)
  const [checkSsl, setCheckSsl] = useState(true)
  const [checkApi, setCheckApi] = useState(true)
  const [authorized, setAuthorized] = useState(false)

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault()
    if (!targetUrl.trim() || !authorized) return
    await onSubmit({
      target_url: targetUrl.trim(),
      api_endpoint: apiEndpoint.trim() ? apiEndpoint.trim() : null,
      authorized_confirmation: authorized,
      check_headers: checkHeaders,
      check_ssl: checkSsl,
      check_api: checkApi && Boolean(apiEndpoint.trim()),
    })
  }

  const modules = [
    {
      key: 'headers',
      title: 'HTTP Headers',
      subtitle: 'HSTS, CSP, XFO, CORP',
      icon: Shield,
      checked: checkHeaders,
      toggle: () => setCheckHeaders((v) => !v),
    },
    {
      key: 'ssl',
      title: 'SSL / TLS Audit',
      subtitle: 'Protocol, cipher & expiry',
      icon: Lock,
      checked: checkSsl,
      toggle: () => setCheckSsl((v) => !v),
    },
    {
      key: 'api',
      title: 'API Security',
      subtitle: 'CORS, OPTIONS, Rate-Limit',
      icon: Server,
      checked: checkApi,
      toggle: () => setCheckApi((v) => !v),
    },
  ]

  return (
    <div className="relative">
      <AnimatePresence>
        {loading && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="absolute inset-0 z-20 flex flex-col items-center justify-center rounded-3xl bg-[#030712]/90 backdrop-blur-md"
          >
            <div className="relative flex h-28 w-28 items-center justify-center">
              <span className="absolute inset-0 animate-ping rounded-full border border-emerald-400/40" />
              <span className="absolute inset-3 animate-pulse rounded-full border border-cyan-400/40" />
              <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-emerald-500/20 text-emerald-300 ring-1 ring-emerald-400/50">
                <Radar className="h-8 w-8 animate-spin" />
              </div>
            </div>
            <p className="mt-5 font-mono text-sm font-semibold text-emerald-300">
              ANALYZING TARGET SECURITY POSTURE...
            </p>
            <p className="mt-1 text-xs text-slate-400">
              Inspecting headers, TLS handshake, and passive API configuration
            </p>
          </motion.div>
        )}
      </AnimatePresence>

      <form onSubmit={handleSubmit} className="glass-panel space-y-6 rounded-3xl p-6 sm:p-8">
        <div>
          <label
            className="mb-2 block font-mono text-xs font-semibold uppercase tracking-wider text-slate-300"
            htmlFor="target-url"
          >
            Target Website URL <span className="text-rose-400">*</span>
          </label>
          <div className="relative">
            <Globe className="pointer-events-none absolute left-4 top-3.5 h-4 w-4 text-emerald-400" />
            <input
              id="target-url"
              type="text"
              required
              placeholder="https://your-authorized-domain.com"
              value={targetUrl}
              onChange={(e) => setTargetUrl(e.target.value)}
              className="w-full rounded-2xl border border-white/10 bg-slate-950/90 py-3 pl-11 pr-4 font-mono text-sm text-white placeholder-slate-500 transition focus:border-emerald-400/60 focus:outline-none focus:ring-4 focus:ring-emerald-500/15"
            />
          </div>
        </div>

        <div>
          <label
            className="mb-2 block font-mono text-xs font-semibold uppercase tracking-wider text-slate-300"
            htmlFor="api-endpoint"
          >
            Optional API Endpoint URL
          </label>
          <div className="relative">
            <Server className="pointer-events-none absolute left-4 top-3.5 h-4 w-4 text-cyan-400" />
            <input
              id="api-endpoint"
              type="text"
              placeholder="https://api.your-authorized-domain.com/v1/health"
              value={apiEndpoint}
              onChange={(e) => setApiEndpoint(e.target.value)}
              className="w-full rounded-2xl border border-white/10 bg-slate-950/90 py-3 pl-11 pr-4 font-mono text-sm text-white placeholder-slate-500 transition focus:border-cyan-400/60 focus:outline-none focus:ring-4 focus:ring-cyan-500/15"
            />
          </div>
          <p className="mt-2 text-xs text-slate-400">
            Non-destructive passive checks for CORS policy, OPTIONS methods, Content-Type, Cache-Control, and RateLimit headers.
          </p>
        </div>

        <div>
          <span className="mb-2.5 block font-mono text-xs font-semibold uppercase tracking-wider text-slate-300">
            Assessment Modules
          </span>
          <div className="grid gap-3 sm:grid-cols-3">
            {modules.map(({ key, title, subtitle, icon: Icon, checked, toggle }) => (
              <button
                key={key}
                type="button"
                onClick={toggle}
                className={cn(
                  'group flex flex-col items-start rounded-2xl border p-4 text-left transition-all',
                  checked
                    ? 'border-emerald-400/45 bg-emerald-500/[0.08] shadow-[0_0_24px_-10px_rgba(16,185,129,0.5)]'
                    : 'border-white/[0.08] bg-slate-950/50 hover:border-white/20',
                )}
              >
                <div className="flex w-full items-center justify-between">
                  <div
                    className={cn(
                      'rounded-lg p-2',
                      checked
                        ? 'bg-emerald-500/20 text-emerald-300'
                        : 'bg-slate-800/80 text-slate-400',
                    )}
                  >
                    <Icon className="h-4 w-4" />
                  </div>
                  <CheckCircle2
                    className={cn(
                      'h-4 w-4 transition',
                      checked ? 'text-emerald-400' : 'text-slate-700',
                    )}
                  />
                </div>
                <div className="mt-3 text-sm font-semibold text-white">{title}</div>
                <div className="mt-0.5 text-xs text-slate-400">{subtitle}</div>
              </button>
            ))}
          </div>
        </div>

        <label className="flex cursor-pointer items-start gap-3.5 rounded-2xl border border-amber-500/30 bg-amber-500/[0.06] p-4 transition hover:border-amber-400/50">
          <input
            type="checkbox"
            required
            checked={authorized}
            onChange={(e) => setAuthorized(e.target.checked)}
            className="mt-0.5 h-4 w-4 rounded border-amber-400/50 bg-slate-950 text-emerald-500 focus:ring-emerald-500"
          />
          <span className="text-xs leading-relaxed text-amber-100/90">
            I confirm that I <strong className="text-amber-200">own</strong> this target or have{' '}
            <strong className="text-amber-200">explicit written authorization</strong> to perform a passive defensive security assessment.
          </span>
        </label>

        {error && (
          <div className="flex items-start gap-2.5 rounded-2xl border border-rose-500/40 bg-rose-500/10 p-4 text-sm text-rose-200">
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-400" />
            <span>{error}</span>
          </div>
        )}

        <button
          type="submit"
          disabled={loading || !authorized || !targetUrl.trim()}
          className="inline-flex w-full items-center justify-center gap-2.5 rounded-2xl bg-gradient-to-r from-emerald-400 via-teal-400 to-cyan-400 px-6 py-3.5 text-sm font-bold text-slate-950 shadow-[0_0_32px_-8px_rgba(16,185,129,0.7)] transition hover:brightness-110 disabled:cursor-not-allowed disabled:opacity-45"
        >
          <ShieldCheck className="h-4 w-4" />
          Execute Defensive Security Assessment
        </button>
      </form>
    </div>
  )
}
