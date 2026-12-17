import { useEffect, useMemo, useState } from 'react'
import {
  CheckCircle2,
  Circle,
  Copy,
  Check,
  ExternalLink,
  Radar,
  Lightbulb,
  FileText,
  RotateCcw,
  CheckCheck,
  Search,
  BookOpen,
  RefreshCw,
  Download,
} from 'lucide-react'
import { motion } from 'framer-motion'
import { useScans } from '../context/ScanContext'
import type { RecommendationItem } from '../types/scan'
import { SeverityBadge } from '../components/SeverityBadge'
import { cn } from '../lib/cn'

type CatFilter = 'all' | RecommendationItem['category']
type StatusFilter = 'all' | 'pending' | 'completed'
type PriorityFilter = 'all' | 'urgent' | 'medium' | 'low'

const OWASP_LIBRARY = [
  {
    title: 'OWASP Secure Headers Project',
    desc: 'Authoritative reference for HSTS, CSP, X-Frame-Options, Referrer-Policy, and Permissions-Policy.',
    url: 'https://owasp.org/www-project-secure-headers/',
    tag: 'HEADERS',
  },
  {
    title: 'Transport Layer Security Cheat Sheet',
    desc: 'Best practices for TLS 1.3, AEAD cipher suites, HSTS preload, and certificate lifecycle automation.',
    url: 'https://cheatsheetseries.owasp.org/cheatsheets/Transport_Layer_Security_Cheat_Sheet.html',
    tag: 'SSL / TLS',
  },
  {
    title: 'OWASP API Security Top 10',
    desc: 'Defensive controls for CORS, authentication, rate limiting, and safe HTTP method exposure.',
    url: 'https://owasp.org/API-Security/',
    tag: 'API',
  },
  {
    title: 'Web Security Testing Guide (WSTG)',
    desc: 'Comprehensive defensive methodology for verifying web application security posture.',
    url: 'https://owasp.org/www-project-web-security-testing-guide/',
    tag: 'AUDIT',
  },
]

export function RecommendationsPage() {
  const { activeReport, openScanModal, rescanActiveTarget, scanning } = useScans()
  const [catFilter, setCatFilter] = useState<CatFilter>('all')
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('all')
  const [priorityFilter, setPriorityFilter] = useState<PriorityFilter>('all')
  const [search, setSearch] = useState('')
  const [completedKeys, setCompletedKeys] = useState<string[]>([])
  const [copiedKey, setCopiedKey] = useState<string | null>(null)

  const storageKey = activeReport ? `securescan_done_${activeReport.id}` : null

  useEffect(() => {
    if (!storageKey) {
      setCompletedKeys([])
      return
    }
    try {
      const saved = localStorage.getItem(storageKey)
      setCompletedKeys(saved ? (JSON.parse(saved) as string[]) : [])
    } catch {
      setCompletedKeys([])
    }
  }, [storageKey])

  const persist = (next: string[]) => {
    setCompletedKeys(next)
    if (storageKey) {
      localStorage.setItem(storageKey, JSON.stringify(next))
    }
  }

  const toggleDone = (key: string) => {
    const next = completedKeys.includes(key)
      ? completedKeys.filter((k) => k !== key)
      : [...completedKeys, key]
    persist(next)
  }

  const handleCopy = (key: string, text: string) => {
    void navigator.clipboard.writeText(text)
    setCopiedKey(key)
    setTimeout(() => setCopiedKey(null), 1800)
  }

  const recs = activeReport?.recommendations ?? []
  const indexedRecs = useMemo(
    () => recs.map((rec, idx) => ({ rec, key: `${rec.title}-${idx}` })),
    [recs],
  )

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase()
    return indexedRecs.filter(({ rec, key }) => {
      const isDone = completedKeys.includes(key)
      const matchCat = catFilter === 'all' || rec.category === catFilter
      const matchStatus =
        statusFilter === 'all' ||
        (statusFilter === 'completed' && isDone) ||
        (statusFilter === 'pending' && !isDone)
      const matchPriority =
        priorityFilter === 'all' ||
        (priorityFilter === 'urgent' && (rec.priority === 'critical' || rec.priority === 'high')) ||
        (priorityFilter === 'medium' && rec.priority === 'medium') ||
        (priorityFilter === 'low' && (rec.priority === 'low' || rec.priority === 'info'))
      const matchQ =
        !q ||
        rec.title.toLowerCase().includes(q) ||
        rec.action.toLowerCase().includes(q) ||
        (rec.example ?? '').toLowerCase().includes(q)
      return matchCat && matchStatus && matchPriority && matchQ
    })
  }, [indexedRecs, completedKeys, catFilter, statusFilter, priorityFilter, search])

  const pendingConfigsBundle = useMemo(() => {
    return indexedRecs
      .filter(({ rec, key }) => !completedKeys.includes(key) && Boolean(rec.example))
      .map(({ rec }) => `# [${rec.priority.toUpperCase()}] ${rec.title}\n${rec.example}`)
      .join('\n\n')
  }, [indexedRecs, completedKeys])

  const handleExportPlaybookJson = () => {
    if (!activeReport) return
    const payload = {
      hostname: activeReport.hostname,
      target_url: activeReport.target_url,
      completed: doneCount,
      total: indexedRecs.length,
      recommendations: indexedRecs.map(({ rec, key }) => ({
        ...rec,
        completed: completedKeys.includes(key),
      })),
    }
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `securescan-playbook-${activeReport.hostname}.json`
    a.click()
    URL.revokeObjectURL(url)
  }

  const doneCount = indexedRecs.filter(({ key }) => completedKeys.includes(key)).length
  const remainingCount = indexedRecs.length - doneCount
  const urgentLeft = indexedRecs.filter(
    ({ rec, key }) =>
      !completedKeys.includes(key) && (rec.priority === 'critical' || rec.priority === 'high'),
  ).length
  const progressPct =
    indexedRecs.length === 0 ? 100 : Math.round((doneCount / indexedRecs.length) * 100)

  const handleExportPlaybookMd = () => {
    if (!activeReport) return
    const lines = [
      `# SecureScan Remediation Playbook — ${activeReport.hostname}`,
      ``,
      `- **Target:** ${activeReport.target_url}`,
      `- **Progress:** ${doneCount}/${indexedRecs.length} Completed (${progressPct}%)`,
      ``,
      `## Hardening Checklist`,
      ...indexedRecs.flatMap(({ rec, key }) => {
        const mark = completedKeys.includes(key) ? 'x' : ' '
        return [
          `- [${mark}] **[${rec.priority.toUpperCase()}] ${rec.title}** (${rec.category})`,
          `  - Action: ${rec.action}`,
          rec.example ? `  - Config:\n\`\`\`\n${rec.example}\n\`\`\`` : '',
        ]
      }),
    ].filter((l) => l !== '')
    const blob = new Blob([lines.join('\n')], { type: 'text/markdown;charset=utf-8;' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `securescan-playbook-${activeReport.hostname}.md`
    a.click()
    URL.revokeObjectURL(url)
  }

  return (
    <div className="space-y-6">
      {/* Header & Controls */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="bg-gradient-to-r from-white via-emerald-200 to-cyan-300 bg-clip-text font-display text-2xl font-extrabold tracking-tight text-transparent sm:text-3xl">
            OWASP Security Recommendations &amp; Playbooks
          </h2>
          <p className="mt-1 text-[13.5px] text-slate-300">
            {activeReport ? (
              <>
                Interactive hardening checklist for{' '}
                <span className="font-mono font-semibold text-emerald-300">
                  {activeReport.hostname}
                </span>
              </>
            ) : (
              'Actionable, copy-pasteable defensive hardening playbooks aligned with OWASP standards.'
            )}
          </p>
        </div>

        {activeReport && indexedRecs.length > 0 && (
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => void rescanActiveTarget()}
              disabled={scanning}
              className="inline-flex items-center gap-1.5 rounded-xl border border-emerald-400/40 bg-emerald-500/15 px-3.5 py-2 font-mono text-xs font-bold text-emerald-200 transition hover:bg-emerald-500/25 disabled:opacity-50"
            >
              <RefreshCw className={cn('h-3.5 w-3.5', scanning && 'animate-spin')} />
              {scanning ? 'Re-Scanning...' : 'Re-Scan'}
            </button>
            {pendingConfigsBundle && (
              <button
                type="button"
                onClick={() => handleCopy('all-pending', pendingConfigsBundle)}
                className="inline-flex items-center gap-1.5 rounded-xl border border-cyan-400/40 bg-cyan-500/15 px-3.5 py-2 text-xs font-semibold text-cyan-200 transition hover:bg-cyan-500/25"
              >
                {copiedKey === 'all-pending' ? (
                  <Check className="h-4 w-4 text-emerald-300" />
                ) : (
                  <Copy className="h-4 w-4" />
                )}
                {copiedKey === 'all-pending' ? 'Copied All Pending!' : 'Copy Pending Configs'}
              </button>
            )}
            <button
              onClick={handleExportPlaybookMd}
              className="inline-flex items-center gap-1.5 rounded-xl border border-white/15 bg-slate-900/90 px-3 py-2 text-xs font-semibold text-slate-100 transition hover:border-emerald-400/50 hover:text-white"
            >
              <FileText className="h-4 w-4 text-emerald-300" /> MD
            </button>
            <button
              onClick={handleExportPlaybookJson}
              className="inline-flex items-center gap-1.5 rounded-xl border border-white/15 bg-slate-900/90 px-3 py-2 text-xs font-semibold text-slate-100 transition hover:border-cyan-400/50 hover:text-white"
            >
              <Download className="h-4 w-4 text-cyan-300" /> JSON
            </button>
            <button
              onClick={() => persist(indexedRecs.map((i) => i.key))}
              className="inline-flex items-center gap-1.5 rounded-xl border border-emerald-400/35 bg-emerald-500/15 px-3 py-2 text-xs font-semibold text-emerald-200 transition hover:bg-emerald-500/25"
            >
              <CheckCheck className="h-4 w-4" /> All Done
            </button>
            <button
              onClick={() => persist([])}
              className="inline-flex items-center gap-1.5 rounded-xl border border-white/15 bg-slate-900/90 px-3 py-2 text-xs font-semibold text-slate-300 transition hover:border-rose-400/40 hover:text-rose-200"
            >
              <RotateCcw className="h-3.5 w-3.5" /> Reset
            </button>
          </div>
        )}
      </div>

      {!activeReport ? (
        <div className="glass-panel rounded-3xl p-10 text-center">
          <Lightbulb className="mx-auto mb-3 h-10 w-10 text-amber-300" />
          <h3 className="font-display text-xl font-extrabold text-white">
            No Active Assessment Selected
          </h3>
          <p className="mx-auto mt-2 max-w-lg text-[13.5px] leading-relaxed text-slate-300">
            Run an authorized scan to generate prioritized OWASP hardening recommendations with an interactive completion checklist.
          </p>
          <button
            onClick={openScanModal}
            className="mt-5 inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-sky-400 via-cyan-400 to-emerald-400 px-5 py-2.5 text-[13px] font-bold text-slate-950 shadow-[0_0_26px_-6px_rgba(6,182,212,0.8)]"
          >
            <Radar className="h-4 w-4" /> Run Authorized Scan
          </button>
        </div>
      ) : (
        <>
          {/* Hardening Completion Hero Card */}
          <div className="glass-panel rounded-2xl p-6">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div>
                <h3 className="font-display text-lg font-bold text-white">
                  Hardening Completion Tracker
                </h3>
                <p className="text-[13px] text-slate-300">
                  Check off remediations as you deploy fixes — progress is automatically saved per scan
                </p>
              </div>
              <div className="flex flex-wrap gap-2.5 font-mono text-xs">
                <span className="rounded-lg border border-emerald-400/35 bg-emerald-500/15 px-3 py-1 font-bold text-emerald-200">
                  Done: {doneCount}
                </span>
                <span className="rounded-lg border border-cyan-400/35 bg-cyan-500/15 px-3 py-1 font-bold text-cyan-200">
                  Remaining: {remainingCount}
                </span>
                <span className="rounded-lg border border-orange-400/35 bg-orange-500/15 px-3 py-1 font-bold text-orange-200">
                  High/Critical Left: {urgentLeft}
                </span>
              </div>
            </div>

            <div className="mt-4 flex items-center gap-4">
              <div className="h-3 flex-1 overflow-hidden rounded-full bg-slate-800">
                <motion.div
                  initial={{ width: 0 }}
                  animate={{ width: `${progressPct}%` }}
                  transition={{ duration: 0.5 }}
                  className="h-full rounded-full bg-gradient-to-r from-sky-400 via-cyan-400 to-emerald-400"
                />
              </div>
              <span className="font-mono text-sm font-extrabold text-emerald-300">
                {progressPct}%
              </span>
            </div>
          </div>

          {/* Filter & Search Toolbar */}
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2">
              {(
                [
                  { key: 'all', label: `All (${indexedRecs.length})` },
                  { key: 'headers', label: 'HTTP Headers' },
                  { key: 'ssl_tls', label: 'SSL / TLS' },
                  { key: 'api', label: 'API Security' },
                ] as const
              ).map((c) => (
                <button
                  key={c.key}
                  onClick={() => setCatFilter(c.key)}
                  className={cn(
                    'rounded-full border px-3.5 py-1.5 font-mono text-xs font-semibold transition',
                    catFilter === c.key
                      ? 'border-emerald-400/60 bg-emerald-500/20 text-emerald-100'
                      : 'border-white/15 bg-slate-950/70 text-slate-300 hover:border-white/30 hover:text-white',
                  )}
                >
                  {c.label}
                </button>
              ))}

              <div className="ml-1 flex items-center rounded-full border border-white/15 bg-slate-950/80 p-0.5 font-mono text-xs">
                {(['all', 'pending', 'completed'] as const).map((st) => (
                  <button
                    key={st}
                    onClick={() => setStatusFilter(st)}
                    className={cn(
                      'rounded-full px-3 py-1 font-semibold capitalize transition',
                      statusFilter === st
                        ? 'bg-cyan-500/25 text-cyan-100'
                        : 'text-slate-400 hover:text-white',
                    )}
                  >
                    {st}
                  </button>
                ))}
              </div>

              <select
                aria-label="Filter by priority"
                value={priorityFilter}
                onChange={(e) => setPriorityFilter(e.target.value as PriorityFilter)}
                className="rounded-xl border border-white/15 bg-slate-950/90 px-3 py-1.5 font-mono text-xs text-slate-100 focus:border-cyan-400/60 focus:outline-none"
              >
                <option value="all">All Priorities</option>
                <option value="urgent">Critical / High</option>
                <option value="medium">Medium</option>
                <option value="low">Low</option>
              </select>
            </div>

            <div className="relative w-full sm:w-64">
              <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
              <input
                type="text"
                placeholder="Search playbooks..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="w-full rounded-xl border border-white/15 bg-slate-950/90 py-2 pl-9 pr-3 text-xs text-white placeholder-slate-400 focus:border-cyan-400/60 focus:outline-none"
              />
            </div>
          </div>

          {/* Interactive Playbook Cards */}
          {filtered.length === 0 ? (
            <div className="glass-panel flex flex-col items-center justify-center gap-2.5 rounded-2xl p-8 text-center">
              <p className="text-sm font-semibold text-emerald-300">
                No recommendations match your active filters!
              </p>
              {(catFilter !== 'all' || statusFilter !== 'all' || priorityFilter !== 'all' || search.trim() !== '') && (
                <button
                  type="button"
                  onClick={() => {
                    setCatFilter('all')
                    setStatusFilter('all')
                    setPriorityFilter('all')
                    setSearch('')
                  }}
                  className="rounded-lg border border-cyan-400/40 bg-cyan-500/15 px-3.5 py-1.5 font-mono text-xs font-semibold text-cyan-200 hover:bg-cyan-500/25"
                >
                  Clear All Filters
                </button>
              )}
            </div>
          ) : (
            <div className="space-y-3.5">
              {filtered.map(({ rec, key }) => {
                const isDone = completedKeys.includes(key)
                return (
                  <div
                    key={key}
                    className={cn(
                      'glass-panel rounded-2xl p-5 transition',
                      isDone
                        ? 'border-emerald-500/40 bg-emerald-500/[0.04] opacity-80'
                        : 'hover:border-cyan-400/40',
                    )}
                  >
                    <div className="flex items-start gap-4">
                      <button
                        type="button"
                        onClick={() => toggleDone(key)}
                        title={isDone ? 'Mark incomplete' : 'Mark completed'}
                        className="mt-0.5 shrink-0 text-slate-400 transition hover:scale-110 hover:text-emerald-400"
                      >
                        {isDone ? (
                          <CheckCircle2 className="h-5 w-5 text-emerald-400" />
                        ) : (
                          <Circle className="h-5 w-5" />
                        )}
                      </button>

                      <div className="min-w-0 flex-1 space-y-2.5">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <h4
                            className={cn(
                              'font-display text-[15px] font-bold',
                              isDone ? 'text-slate-400 line-through' : 'text-white',
                            )}
                          >
                            {rec.title}
                          </h4>
                          <div className="flex items-center gap-2">
                            <span className="rounded-md border border-white/10 bg-slate-900 px-2.5 py-0.5 font-mono text-[11px] font-semibold uppercase text-slate-200">
                              {rec.category.replace('_', '/')}
                            </span>
                            <SeverityBadge severity={rec.priority} />
                          </div>
                        </div>

                        <p className="text-[13.5px] leading-relaxed text-slate-300">{rec.action}</p>

                        {rec.example && (
                          <div className="relative">
                            <pre className="overflow-x-auto rounded-xl border border-white/[0.1] bg-[#040710] p-3.5 pr-12 font-mono text-xs leading-relaxed text-emerald-300">
                              {rec.example}
                            </pre>
                            <button
                              type="button"
                              onClick={() => handleCopy(key, rec.example!)}
                              className="absolute right-2.5 top-2.5 rounded-lg border border-white/15 bg-slate-900 p-1.5 text-slate-300 hover:border-emerald-400/50 hover:text-emerald-300"
                            >
                              {copiedKey === key ? (
                                <Check className="h-4 w-4 text-emerald-400" />
                              ) : (
                                <Copy className="h-4 w-4" />
                              )}
                            </button>
                          </div>
                        )}

                        {rec.reference && (
                          <a
                            href={rec.reference}
                            target="_blank"
                            rel="noreferrer"
                            className="inline-flex items-center gap-1.5 font-mono text-xs text-cyan-300 hover:underline"
                          >
                            OWASP Documentation <ExternalLink className="h-3.5 w-3.5" />
                          </a>
                        )}
                      </div>
                    </div>
                  </div>
                )
              })}
            </div>
          )}
        </>
      )}

      {/* OWASP Defensive Standards Library */}
      <div className="glass-panel rounded-2xl p-6">
        <div className="mb-4 flex items-center gap-2">
          <BookOpen className="h-5 w-5 text-cyan-300" />
          <div>
            <h3 className="font-display text-base font-bold text-white">
              OWASP Defensive Standards Library
            </h3>
            <p className="text-xs text-slate-300">
              Authoritative security references backing SecureScan assessments
            </p>
          </div>
        </div>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {OWASP_LIBRARY.map((item) => (
            <a
              key={item.title}
              href={item.url}
              target="_blank"
              rel="noreferrer"
              className="group flex flex-col justify-between rounded-xl border border-white/[0.08] bg-slate-950/75 p-4 transition hover:border-cyan-400/45 hover:bg-slate-900/90"
            >
              <div>
                <span className="rounded-md border border-cyan-400/30 bg-cyan-500/10 px-2 py-0.5 font-mono text-[10px] font-bold text-cyan-300">
                  {item.tag}
                </span>
                <h4 className="mt-2.5 font-display text-sm font-bold text-white group-hover:text-cyan-200">
                  {item.title}
                </h4>
                <p className="mt-1.5 text-xs leading-relaxed text-slate-300">{item.desc}</p>
              </div>
              <span className="mt-3 inline-flex items-center gap-1 font-mono text-xs font-semibold text-cyan-300">
                Read Guide <ExternalLink className="h-3 w-3" />
              </span>
            </a>
          ))}
        </div>
      </div>
    </div>
  )
}
