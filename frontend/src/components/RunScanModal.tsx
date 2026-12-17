import { useState, type FormEvent } from 'react'
import { X, Layers, Radar, Loader2, CheckCircle2, AlertCircle } from 'lucide-react'
import { AnimatePresence, motion } from 'framer-motion'
import { useScans } from '../context/ScanContext'
import { api } from '../services/api'
import type { BatchScanResultItem } from '../types/scan'
import { ScanForm } from './ScanForm'
import { cn } from '../lib/cn'

export function RunScanModal() {
  const { isScanModalOpen, closeScanModal, runNewScan, refreshScans, scanning, scanError } =
    useScans()
  const [mode, setMode] = useState<'single' | 'batch'>('single')
  const [batchText, setBatchText] = useState('')
  const [batchAuth, setBatchAuth] = useState(false)
  const [batchLoading, setBatchLoading] = useState(false)
  const [batchError, setBatchError] = useState<string | null>(null)
  const [batchResults, setBatchResults] = useState<BatchScanResultItem[] | null>(null)

  const handleBatchSubmit = async (e: FormEvent) => {
    e.preventDefault()
    const urls = batchText
      .split(/[\r\n,]+/)
      .map((u) => u.trim())
      .filter(Boolean)
      .slice(0, 10)
    if (urls.length === 0 || !batchAuth) return
    setBatchLoading(true)
    setBatchError(null)
    setBatchResults(null)
    try {
      const res = await api.createBatchScan({
        target_urls: urls,
        authorized_confirmation: true,
        check_headers: true,
        check_ssl: true,
      })
      setBatchResults(res)
      await refreshScans()
    } catch (err) {
      setBatchError(err instanceof Error ? err.message : 'Batch scan failed.')
    } finally {
      setBatchLoading(false)
    }
  }

  return (
    <AnimatePresence>
      {isScanModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => !scanning && !batchLoading && closeScanModal()}
            className="absolute inset-0 bg-[#020612]/80 backdrop-blur-md"
          />
          <motion.div
            initial={{ opacity: 0, scale: 0.95, y: 16 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.96, y: 12 }}
            transition={{ duration: 0.22, ease: 'easeOut' }}
            className="relative z-10 max-h-[90vh] w-full max-w-2xl overflow-y-auto"
          >
            <div className="mb-3 flex flex-wrap items-center justify-between gap-2 px-1">
              <div>
                <h2 className="bg-gradient-to-r from-white via-cyan-200 to-emerald-300 bg-clip-text font-display text-xl font-extrabold text-transparent">
                  Run Authorized Defensive Scan
                </h2>
                <p className="text-xs text-slate-300">
                  Single-target deep audit or multi-target batch assessment (up to 10 URLs)
                </p>
              </div>
              <div className="flex items-center gap-2">
                <div className="flex rounded-xl border border-white/15 bg-slate-900/90 p-1 font-mono text-xs">
                  <button
                    type="button"
                    onClick={() => setMode('single')}
                    className={cn(
                      'rounded-lg px-2.5 py-1 font-semibold transition',
                      mode === 'single' ? 'bg-cyan-500/20 text-cyan-200' : 'text-slate-400 hover:text-white',
                    )}
                  >
                    Single
                  </button>
                  <button
                    type="button"
                    onClick={() => setMode('batch')}
                    className={cn(
                      'inline-flex items-center gap-1 rounded-lg px-2.5 py-1 font-semibold transition',
                      mode === 'batch' ? 'bg-emerald-500/20 text-emerald-200' : 'text-slate-400 hover:text-white',
                    )}
                  >
                    <Layers className="h-3 w-3" /> Batch
                  </button>
                </div>
                <button
                  onClick={closeScanModal}
                  disabled={scanning || batchLoading}
                  className="rounded-xl border border-white/15 bg-slate-900/80 p-2 text-slate-300 transition hover:border-white/30 hover:text-white disabled:opacity-40"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
            </div>

            {mode === 'single' ? (
              <ScanForm
                onSubmit={async (payload) => {
                  await runNewScan(payload)
                }}
                loading={scanning}
                error={scanError}
              />
            ) : (
              <form
                onSubmit={handleBatchSubmit}
                className="glass-panel space-y-4 rounded-3xl p-6"
              >
                <div>
                  <label className="mb-2 block font-mono text-xs font-semibold uppercase tracking-wider text-slate-300">
                    Authorized Target URLs (1 per line, max 10)
                  </label>
                  <textarea
                    rows={5}
                    required
                    placeholder={'https://example.com\nhttps://api.example.com\nhttps://docs.example.com'}
                    value={batchText}
                    onChange={(e) => setBatchText(e.target.value)}
                    className="w-full rounded-2xl border border-white/15 bg-[#060b18] p-3.5 font-mono text-xs text-white placeholder-slate-500 focus:border-cyan-400/60 focus:outline-none"
                  />
                </div>

                <label className="flex cursor-pointer items-start gap-3 rounded-xl border border-amber-500/35 bg-amber-500/[0.07] p-3.5 text-xs text-amber-100">
                  <input
                    type="checkbox"
                    required
                    checked={batchAuth}
                    onChange={(e) => setBatchAuth(e.target.checked)}
                    className="mt-0.5 h-4 w-4 rounded border-amber-400/50 bg-slate-950 text-emerald-500"
                  />
                  I confirm I own or have written authorization to passively assess all listed URLs.
                </label>

                {batchError && (
                  <div className="flex items-center gap-2 rounded-xl border border-rose-500/40 bg-rose-500/15 p-3 text-xs text-rose-200">
                    <AlertCircle className="h-4 w-4 shrink-0 text-rose-300" />
                    {batchError}
                  </div>
                )}

                {batchResults && (
                  <div className="space-y-2 rounded-2xl border border-emerald-400/30 bg-slate-950/90 p-4">
                    <div className="font-mono text-xs font-bold text-emerald-300">
                      Batch Assessment Complete ({batchResults.length} targets)
                    </div>
                    {batchResults.map((r) => (
                      <div
                        key={r.target_url}
                        className="flex items-center justify-between rounded-lg border border-white/[0.07] px-3 py-2 font-mono text-xs"
                      >
                        <span className="truncate pr-2 text-slate-200">{r.target_url}</span>
                        {r.report ? (
                          <span className="inline-flex items-center gap-1 font-bold text-emerald-300">
                            <CheckCircle2 className="h-3.5 w-3.5" />
                            {r.report.grade} ({r.report.overall_score}/100)
                          </span>
                        ) : (
                          <span className="text-rose-300">{r.error ?? 'Failed'}</span>
                        )}
                      </div>
                    ))}
                  </div>
                )}

                <button
                  type="submit"
                  disabled={batchLoading || !batchAuth || !batchText.trim()}
                  className="inline-flex w-full items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-sky-400 via-cyan-400 to-emerald-400 px-5 py-3 text-sm font-bold text-slate-950 shadow-[0_0_28px_-6px_rgba(6,182,212,0.8)] transition hover:brightness-110 disabled:opacity-45"
                >
                  {batchLoading ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin" /> Scanning Batch Concurrently...
                    </>
                  ) : (
                    <>
                      <Radar className="h-4 w-4" /> Execute Batch Assessment
                    </>
                  )}
                </button>
              </form>
            )}
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  )
}
