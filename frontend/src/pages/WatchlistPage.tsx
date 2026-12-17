import { useEffect, useState, type FormEvent } from 'react'
import { Link } from 'react-router-dom'
import {
  Bell,
  Plus,
  RefreshCw,
  Trash2,
  ShieldCheck,
  AlertTriangle,
  Clock,
  ExternalLink,
  Loader2,
  AlertCircle,
} from 'lucide-react'
import { motion } from 'framer-motion'
import { api } from '../services/api'
import { useScans } from '../context/ScanContext'
import type { WatchlistItem } from '../types/scan'
import { cn } from '../lib/cn'

export function WatchlistPage() {
  const { refreshScans } = useScans()
  const [items, setItems] = useState<WatchlistItem[]>([])
  const [loading, setLoading] = useState(true)
  const [checkingId, setCheckingId] = useState<string | null>(null)
  const [targetUrl, setTargetUrl] = useState('')
  const [intervalMin, setIntervalMin] = useState(60)
  const [minScore, setMinScore] = useState(80)
  const [authorized, setAuthorized] = useState(false)
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const loadWatchlist = async () => {
    setLoading(true)
    try {
      const data = await api.listWatchlist()
      setItems(data)
      setError(null)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load monitoring watchlist.')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    void loadWatchlist()
  }, [])

  const handleAdd = async (e: FormEvent) => {
    e.preventDefault()
    if (!targetUrl.trim() || !authorized) return
    setSubmitting(true)
    setError(null)
    try {
      const created = await api.addWatchlist({
        target_url: targetUrl.trim(),
        interval_minutes: intervalMin,
        min_score_threshold: minScore,
        authorized_confirmation: true,
      })
      setItems((prev) => [created, ...prev])
      setTargetUrl('')
      setAuthorized(false)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to add target to watchlist.')
    } finally {
      setSubmitting(false)
    }
  }

  const handleCheckNow = async (id: string) => {
    setCheckingId(id)
    setError(null)
    try {
      const updated = await api.checkWatchlistNow(id)
      setItems((prev) => prev.map((item) => (item.id === id ? updated : item)))
      await refreshScans()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to run watchlist check.')
    } finally {
      setCheckingId(null)
    }
  }

  const handleDelete = async (id: string) => {
    try {
      await api.deleteWatchlist(id)
      setItems((prev) => prev.filter((item) => item.id !== id))
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to remove watchlist target.')
    }
  }

  const alertCount = items.filter((i) => i.alert_status === 'alert').length
  const healthyCount = items.filter((i) => i.alert_status === 'healthy').length

  return (
    <div className="space-y-6">
      <div>
        <h2 className="bg-gradient-to-r from-white via-cyan-200 to-emerald-300 bg-clip-text font-display text-2xl font-extrabold tracking-tight text-transparent sm:text-3xl">
          Scheduled Monitoring Watchlist
        </h2>
        <p className="mt-1 text-[13.5px] text-slate-300">
          Track owned &amp; authorized targets with posture score thresholds and instant drift alerts.
        </p>
      </div>

      {/* 3 Watchlist KPIs */}
      <div className="grid gap-4 sm:grid-cols-3">
        <div className="glass-panel rounded-2xl p-5">
          <div className="flex items-center justify-between">
            <span className="font-mono text-xs font-semibold uppercase tracking-wider text-slate-300">
              Monitored Assets
            </span>
            <Bell className="h-4 w-4 text-cyan-300" />
          </div>
          <div className="mt-2 font-mono text-3xl font-extrabold text-cyan-300">{items.length}</div>
        </div>
        <div className="glass-panel rounded-2xl p-5">
          <div className="flex items-center justify-between">
            <span className="font-mono text-xs font-semibold uppercase tracking-wider text-slate-300">
              Healthy Targets
            </span>
            <ShieldCheck className="h-4 w-4 text-emerald-300" />
          </div>
          <div className="mt-2 font-mono text-3xl font-extrabold text-emerald-300">
            {healthyCount}
          </div>
        </div>
        <div className="glass-panel rounded-2xl p-5">
          <div className="flex items-center justify-between">
            <span className="font-mono text-xs font-semibold uppercase tracking-wider text-slate-300">
              Score-Drop Alerts
            </span>
            <AlertTriangle className="h-4 w-4 text-rose-300" />
          </div>
          <div className="mt-2 font-mono text-3xl font-extrabold text-rose-300">{alertCount}</div>
        </div>
      </div>

      {/* Add Target Form */}
      <form onSubmit={handleAdd} className="glass-panel space-y-4 rounded-2xl p-6">
        <h3 className="font-display text-base font-bold text-white">
          Add Authorized Target to Watchlist
        </h3>
        <div className="grid gap-3 md:grid-cols-12">
          <input
            type="text"
            required
            placeholder="https://your-authorized-domain.com"
            value={targetUrl}
            onChange={(e) => setTargetUrl(e.target.value)}
            className="rounded-xl border border-white/15 bg-[#060b18] px-4 py-2.5 font-mono text-[13px] text-white placeholder-slate-400 focus:border-cyan-400/60 focus:outline-none md:col-span-6"
          />
          <select
            aria-label="Monitoring interval"
            value={intervalMin}
            onChange={(e) => setIntervalMin(Number(e.target.value))}
            className="rounded-xl border border-white/15 bg-[#060b18] px-3 py-2.5 font-mono text-xs text-slate-100 md:col-span-2"
          >
            <option value={15}>Every 15m</option>
            <option value={60}>Every 1h</option>
            <option value={360}>Every 6h</option>
            <option value={1440}>Daily (24h)</option>
          </select>
          <div className="flex items-center gap-2 rounded-xl border border-white/15 bg-[#060b18] px-3 md:col-span-2">
            <span className="font-mono text-[11px] text-slate-400">Min:</span>
            <input
              type="number"
              min={0}
              max={100}
              value={minScore}
              onChange={(e) => setMinScore(Number(e.target.value))}
              className="w-full bg-transparent font-mono text-xs font-bold text-emerald-300 focus:outline-none"
            />
          </div>
          <button
            type="submit"
            disabled={submitting || !authorized || !targetUrl.trim()}
            className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-gradient-to-r from-sky-400 via-cyan-400 to-emerald-400 px-4 py-2.5 text-xs font-bold text-slate-950 transition hover:brightness-110 disabled:opacity-45 md:col-span-2"
          >
            {submitting ? <Loader2 className="h-4 w-4 animate-spin" /> : <Plus className="h-4 w-4" />}
            Add Target
          </button>
        </div>

        <label className="flex cursor-pointer items-center gap-2 text-xs text-amber-200">
          <input
            type="checkbox"
            checked={authorized}
            onChange={(e) => setAuthorized(e.target.checked)}
            className="h-4 w-4 rounded border-amber-400/50 bg-slate-950 text-emerald-500"
          />
          I confirm I own or have written authorization to continuously monitor this target.
        </label>

        {error && (
          <div className="flex items-center gap-2 rounded-xl border border-rose-500/40 bg-rose-500/15 p-3 text-xs text-rose-200">
            <AlertCircle className="h-4 w-4 shrink-0 text-rose-300" />
            {error}
          </div>
        )}
      </form>

      {/* Watchlist Items */}
      {loading ? (
        <div className="flex items-center justify-center gap-2 py-12 text-sm text-slate-300">
          <Loader2 className="h-5 w-5 animate-spin text-cyan-400" /> Loading watchlist...
        </div>
      ) : items.length === 0 ? (
        <div className="glass-panel rounded-2xl p-10 text-center">
          <Bell className="mx-auto mb-3 h-10 w-10 text-slate-500" />
          <p className="font-display text-base font-bold text-white">No monitored targets yet</p>
          <p className="mt-1 text-xs text-slate-300">
            Add an authorized domain above to monitor its security score and receive threshold alerts.
          </p>
        </div>
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {items.map((item, idx) => (
            <motion.div
              key={item.id}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: idx * 0.04 }}
              className="glass-panel glass-panel-hover rounded-2xl p-5"
            >
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <h4 className="truncate font-display text-base font-bold text-white">
                      {item.hostname}
                    </h4>
                    <span
                      className={cn(
                        'rounded-full border px-2.5 py-0.5 font-mono text-[10px] font-bold uppercase',
                        item.alert_status === 'alert'
                          ? 'border-rose-400/45 bg-rose-500/20 text-rose-200'
                          : item.alert_status === 'healthy'
                            ? 'border-emerald-400/45 bg-emerald-500/20 text-emerald-200'
                            : 'border-slate-500/40 bg-slate-500/15 text-slate-300',
                      )}
                    >
                      {item.alert_status === 'alert'
                        ? 'SCORE ALERT'
                        : item.alert_status === 'healthy'
                          ? 'HEALTHY'
                          : 'PENDING'}
                    </span>
                  </div>
                  <p className="mt-0.5 truncate font-mono text-xs text-slate-300">
                    {item.target_url}
                  </p>
                </div>

                {item.last_score !== null && (
                  <div className="text-right font-mono">
                    <div className="text-lg font-extrabold text-white">
                      {item.last_grade} • {item.last_score}
                    </div>
                    <div className="text-[11px] text-slate-400">
                      Threshold: {item.min_score_threshold}
                    </div>
                  </div>
                )}
              </div>

              <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-white/[0.08] pt-3.5 text-xs">
                <span className="inline-flex items-center gap-1.5 font-mono text-slate-300">
                  <Clock className="h-3.5 w-3.5 text-cyan-300" />
                  Every {item.interval_minutes}m
                  {item.last_checked_at
                    ? ` • Checked ${new Date(item.last_checked_at).toLocaleTimeString([], {
                        hour: '2-digit',
                        minute: '2-digit',
                      })}`
                    : ''}
                </span>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => void handleCheckNow(item.id)}
                    disabled={checkingId === item.id}
                    className="inline-flex items-center gap-1 rounded-lg border border-cyan-400/35 bg-cyan-500/15 px-3 py-1.5 font-mono text-xs font-semibold text-cyan-200 transition hover:bg-cyan-500/25 disabled:opacity-50"
                  >
                    <RefreshCw
                      className={cn('h-3.5 w-3.5', checkingId === item.id && 'animate-spin')}
                    />
                    {checkingId === item.id ? 'Checking...' : 'Check Now'}
                  </button>
                  {item.last_scan_id && (
                    <Link
                      to={`/reports/${item.last_scan_id}`}
                      className="inline-flex items-center gap-1 rounded-lg border border-emerald-400/35 bg-emerald-500/15 px-2.5 py-1.5 font-mono text-xs font-semibold text-emerald-200 hover:bg-emerald-500/25"
                    >
                      Report <ExternalLink className="h-3 w-3" />
                    </Link>
                  )}
                  <button
                    type="button"
                    onClick={() => void handleDelete(item.id)}
                    title="Remove target"
                    className="rounded-lg border border-white/15 p-1.5 text-slate-300 hover:border-rose-400/50 hover:text-rose-300"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            </motion.div>
          ))}
        </div>
      )}
    </div>
  )
}
