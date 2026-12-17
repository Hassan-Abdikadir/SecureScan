import { useEffect, useMemo, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import {
  Search,
  FileSpreadsheet,
  Download,
  Activity,
  Award,
  ShieldAlert,
  TrendingUp,
  Radar,
  ArrowUpDown,
  ExternalLink,
  Trash2,
  Eye,
  Shield,
  RefreshCw,
  GitCompareArrows,
  X,
} from 'lucide-react'
import { motion } from 'framer-motion'
import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'
import { api } from '../services/api'
import { useScans } from '../context/ScanContext'
import type { ScanDiffResult } from '../types/scan'
import { cn } from '../lib/cn'

type GradeFilter = 'all' | 'A' | 'B' | 'C_BELOW'
type SortMode = 'newest' | 'score_desc' | 'score_asc' | 'findings_desc'

function gradeBadgeStyle(grade: string): string {
  if (grade.startsWith('A')) return 'border-emerald-400/45 bg-emerald-500/15 text-emerald-200'
  if (grade.startsWith('B')) return 'border-cyan-400/45 bg-cyan-500/15 text-cyan-200'
  if (grade === 'C') return 'border-amber-400/45 bg-amber-500/15 text-amber-200'
  return 'border-rose-400/45 bg-rose-500/15 text-rose-200'
}

export function HistoryPage() {
  const navigate = useNavigate()
  const { scans, activeReport, loadingList, selectScan, refreshScans, deleteScanById, openScanModal } =
    useScans()
  const [search, setSearch] = useState('')
  const [gradeFilter, setGradeFilter] = useState<GradeFilter>('all')
  const [sortMode, setSortMode] = useState<SortMode>('newest')
  const [compareIds, setCompareIds] = useState<string[]>([])
  const [diffData, setDiffData] = useState<ScanDiffResult | null>(null)
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)

  const toggleCompare = (id: string) => {
    setCompareIds((prev) => {
      if (prev.includes(id)) return prev.filter((x) => x !== id)
      if (prev.length >= 2) return [prev[1], id]
      return [...prev, id]
    })
  }

  const comparedScans = useMemo(() => {
    if (compareIds.length !== 2) return null
    const a = scans.find((s) => s.id === compareIds[0])
    const b = scans.find((s) => s.id === compareIds[1])
    if (!a || !b) return null
    // Order chronologically: older = baseline, newer = current
    const [baseline, current] =
      new Date(a.created_at).getTime() <= new Date(b.created_at).getTime() ? [a, b] : [b, a]
    return { baseline, current, scoreDelta: current.overall_score - baseline.overall_score }
  }, [compareIds, scans])

  useEffect(() => {
    if (!comparedScans) {
      setDiffData(null)
      return
    }
    api
      .diffScans(comparedScans.baseline.id, comparedScans.current.id)
      .then(setDiffData)
      .catch(() => setDiffData(null))
  }, [comparedScans])

  const archiveStats = useMemo(() => {
    const total = scans.length
    const avg = total ? Math.round(scans.reduce((a, s) => a + s.overall_score, 0) / total) : 0
    const best = total ? Math.max(...scans.map((s) => s.overall_score)) : 0
    const totalFindings = scans.reduce(
      (a, s) =>
        a +
        s.severity_summary.critical +
        s.severity_summary.high +
        s.severity_summary.medium +
        s.severity_summary.low,
      0,
    )
    return { total, avg, best, totalFindings }
  }, [scans])

  const trendChartData = useMemo(() => {
    return [...scans]
      .slice(0, 15)
      .reverse()
      .map((s) => ({
        name: s.hostname.length > 14 ? `${s.hostname.slice(0, 14)}…` : s.hostname,
        score: s.overall_score,
        grade: s.grade,
      }))
  }, [scans])

  const filteredScans = useMemo(() => {
    const q = search.trim().toLowerCase()
    const list = scans.filter((s) => {
      const matchQ =
        !q || s.hostname.toLowerCase().includes(q) || s.target_url.toLowerCase().includes(q)
      const matchGrade =
        gradeFilter === 'all' ||
        (gradeFilter === 'A' && s.grade.startsWith('A')) ||
        (gradeFilter === 'B' && s.grade.startsWith('B')) ||
        (gradeFilter === 'C_BELOW' && !s.grade.startsWith('A') && !s.grade.startsWith('B'))
      return matchQ && matchGrade
    })

    return [...list].sort((a, b) => {
      if (sortMode === 'score_desc') return b.overall_score - a.overall_score
      if (sortMode === 'score_asc') return a.overall_score - b.overall_score
      if (sortMode === 'findings_desc') {
        const fa =
          a.severity_summary.critical +
          a.severity_summary.high +
          a.severity_summary.medium +
          a.severity_summary.low
        const fb =
          b.severity_summary.critical +
          b.severity_summary.high +
          b.severity_summary.medium +
          b.severity_summary.low
        return fb - fa
      }
      return new Date(b.created_at).getTime() - new Date(a.created_at).getTime()
    })
  }, [scans, search, gradeFilter, sortMode])

  const handleExportArchiveCsv = () => {
    const rows = [
      ['ID', 'Hostname', 'Target URL', 'Grade', 'Score', 'Critical', 'High', 'Medium', 'Low', 'Timestamp'],
      ...filteredScans.map((s) => [
        s.id,
        s.hostname,
        s.target_url,
        s.grade,
        s.overall_score,
        s.severity_summary.critical,
        s.severity_summary.high,
        s.severity_summary.medium,
        s.severity_summary.low,
        s.created_at,
      ]),
    ]
    const csv = rows
      .map((r) => r.map((cell) => `"${String(cell).replace(/"/g, '""')}"`).join(','))
      .join('\n')
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = 'securescan-history-archive.csv'
    a.click()
    URL.revokeObjectURL(url)
  }

  const handleExportArchiveJson = () => {
    const blob = new Blob([JSON.stringify(filteredScans, null, 2)], { type: 'application/json' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = 'securescan-history-archive.json'
    a.click()
    URL.revokeObjectURL(url)
  }

  const handleDelete = async (id: string) => {
    try {
      await deleteScanById(id)
      setConfirmDeleteId(null)
      setError(null)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to delete scan.')
    }
  }

  const handleLoadActive = async (id: string) => {
    await selectScan(id)
    navigate('/dashboard')
  }

  return (
    <div className="space-y-6">
      {/* Header & Exports */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="bg-gradient-to-r from-white via-sky-200 to-cyan-300 bg-clip-text font-display text-2xl font-extrabold tracking-tight text-transparent sm:text-3xl">
            Scan History &amp; Audit Archive ({filteredScans.length})
          </h2>
          <p className="mt-1 text-[13.5px] text-slate-300">
            Persistent SQLite audit trail of all authorized defensive security assessments.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => void refreshScans()}
            disabled={loadingList}
            className="inline-flex items-center gap-1.5 rounded-xl border border-white/15 bg-slate-900/90 px-3.5 py-2 text-xs font-semibold text-slate-100 transition hover:border-cyan-400/50 hover:text-white disabled:opacity-50"
          >
            <RefreshCw className={cn('h-3.5 w-3.5 text-cyan-300', loadingList && 'animate-spin')} />
            Refresh
          </button>
          <button
            onClick={handleExportArchiveCsv}
            disabled={filteredScans.length === 0}
            className="inline-flex items-center gap-1.5 rounded-xl border border-white/15 bg-slate-900/90 px-3.5 py-2 text-xs font-semibold text-slate-100 transition hover:border-emerald-400/50 hover:text-white disabled:opacity-40"
          >
            <FileSpreadsheet className="h-4 w-4 text-emerald-300" /> Export CSV
          </button>
          <button
            onClick={handleExportArchiveJson}
            disabled={filteredScans.length === 0}
            className="inline-flex items-center gap-1.5 rounded-xl border border-white/15 bg-slate-900/90 px-3.5 py-2 text-xs font-semibold text-slate-100 transition hover:border-cyan-400/50 hover:text-white disabled:opacity-40"
          >
            <Download className="h-4 w-4 text-cyan-300" /> Export JSON
          </button>
          <button
            onClick={openScanModal}
            className="inline-flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-sky-400 via-cyan-400 to-emerald-400 px-4 py-2 text-xs font-bold text-slate-950 shadow-[0_0_24px_-6px_rgba(6,182,212,0.8)] transition hover:brightness-110"
          >
            <Radar className="h-4 w-4" /> New Scan
          </button>
        </div>
      </div>

      {/* 4 Archive KPI Cards */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {[
          { label: 'Total Audits', val: `${archiveStats.total}`, sub: 'Stored in SQLite', icon: Activity, color: 'text-cyan-300' },
          { label: 'Average Score', val: `${archiveStats.avg}/100`, sub: 'Mean defensive posture', icon: TrendingUp, color: 'text-emerald-300' },
          { label: 'Best Score', val: `${archiveStats.best}/100`, sub: 'Highest recorded grade', icon: Award, color: 'text-sky-300' },
          { label: 'Findings Tracked', val: `${archiveStats.totalFindings}`, sub: 'Across all assessments', icon: ShieldAlert, color: 'text-amber-300' },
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

      {/* Historical Posture Trend Chart */}
      {trendChartData.length > 0 && (
        <div className="glass-panel rounded-2xl p-6">
          <div className="mb-4 flex items-center justify-between">
            <div>
              <h3 className="font-display text-base font-bold text-white">
                Historical Security Score Timeline
              </h3>
              <p className="text-xs text-slate-300">
                Chronological posture progression across your last {trendChartData.length} audits
              </p>
            </div>
            <span className="rounded-lg border border-cyan-400/30 bg-cyan-500/10 px-2.5 py-1 font-mono text-xs font-semibold text-cyan-200">
              {trendChartData.length} data points
            </span>
          </div>
          <div className="h-52 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={trendChartData} margin={{ top: 8, right: 12, left: -16, bottom: 0 }}>
                <defs>
                  <linearGradient id="historyFill" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#06b6d4" stopOpacity={0.45} />
                    <stop offset="95%" stopColor="#10b981" stopOpacity={0.03} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.12)" />
                <XAxis
                  dataKey="name"
                  tick={{ fill: '#cbd5e1', fontSize: 11 }}
                  axisLine={{ stroke: 'rgba(148,163,184,0.2)' }}
                  tickLine={false}
                />
                <YAxis
                  domain={[0, 100]}
                  tick={{ fill: '#cbd5e1', fontSize: 11 }}
                  axisLine={false}
                  tickLine={false}
                />
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#070c18',
                    border: '1px solid rgba(34,211,238,0.45)',
                    borderRadius: '12px',
                    fontSize: '12px',
                    color: '#f8fafc',
                  }}
                />
                <Area
                  type="monotone"
                  dataKey="score"
                  stroke="#22d3ee"
                  strokeWidth={2.5}
                  fill="url(#historyFill)"
                  dot={{ r: 3.5, fill: '#34d399', strokeWidth: 0 }}
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>
      )}

      {/* Filters, Sort & Search Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap gap-2">
          {(
            [
              { key: 'all', label: 'All Grades' },
              { key: 'A', label: 'Grade A+ / A / A-' },
              { key: 'B', label: 'Grade B+ / B' },
              { key: 'C_BELOW', label: 'Grade C / D / F' },
            ] as const
          ).map((g) => (
            <button
              key={g.key}
              onClick={() => setGradeFilter(g.key)}
              className={cn(
                'rounded-full border px-3.5 py-1.5 font-mono text-xs font-semibold transition',
                gradeFilter === g.key
                  ? 'border-cyan-400/60 bg-cyan-500/20 text-cyan-100'
                  : 'border-white/15 bg-slate-950/70 text-slate-300 hover:border-white/30 hover:text-white',
              )}
            >
              {g.label}
            </button>
          ))}
        </div>

        <div className="flex w-full flex-wrap items-center gap-2.5 sm:w-auto">
          <div className="relative flex items-center">
            <ArrowUpDown className="pointer-events-none absolute left-3 h-3.5 w-3.5 text-slate-400" />
            <select
              aria-label="Sort scan history"
              value={sortMode}
              onChange={(e) => setSortMode(e.target.value as SortMode)}
              className="rounded-xl border border-white/15 bg-slate-950/90 py-2 pl-8 pr-3 font-mono text-xs text-slate-100 focus:border-cyan-400/60 focus:outline-none"
            >
              <option value="newest">Newest First</option>
              <option value="score_desc">Highest Score</option>
              <option value="score_asc">Lowest Score</option>
              <option value="findings_desc">Most Findings</option>
            </select>
          </div>

          <div className="relative flex-1 sm:w-64">
            <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
            <input
              type="text"
              placeholder="Search hostname or URL..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full rounded-xl border border-white/15 bg-slate-950/90 py-2 pl-9 pr-3 text-xs text-white placeholder-slate-400 focus:border-cyan-400/60 focus:outline-none"
            />
          </div>
        </div>
      </div>

      {error && (
        <div className="rounded-xl border border-rose-500/40 bg-rose-500/15 p-4 text-xs text-rose-200">
          {error}
        </div>
      )}

      {/* Side-by-Side 2-Scan Delta Comparison Card */}
      {comparedScans && (
        <div className="glass-panel rounded-2xl border border-cyan-400/40 p-6">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <GitCompareArrows className="h-5 w-5 text-cyan-300" />
              <h3 className="font-display text-base font-bold text-white">
                Side-by-Side Posture Comparison
              </h3>
            </div>
            <div className="flex items-center gap-2">
              <span
                className={cn(
                  'rounded-full border px-3 py-0.5 font-mono text-xs font-bold',
                  comparedScans.scoreDelta >= 0
                    ? 'border-emerald-400/40 bg-emerald-500/15 text-emerald-200'
                    : 'border-rose-400/40 bg-rose-500/15 text-rose-200',
                )}
              >
                {comparedScans.scoreDelta >= 0
                  ? `+${comparedScans.scoreDelta} pts improved`
                  : `${comparedScans.scoreDelta} pts regression`}
              </span>
              <button
                type="button"
                onClick={() => setCompareIds([])}
                className="rounded-lg border border-white/15 p-1 text-slate-300 hover:text-white"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            {[
              { label: 'Baseline Scan', item: comparedScans.baseline },
              { label: 'Comparison Scan', item: comparedScans.current },
            ].map(({ label, item }) => (
              <div
                key={item.id}
                className="rounded-xl border border-white/[0.08] bg-slate-950/80 p-4"
              >
                <div className="font-mono text-[11px] uppercase tracking-wider text-slate-400">
                  {label}
                </div>
                <div className="mt-1 flex items-center justify-between">
                  <span className="font-display font-bold text-white">{item.hostname}</span>
                  <span
                    className={cn(
                      'rounded-lg border px-2.5 py-0.5 font-mono text-xs font-bold',
                      gradeBadgeStyle(item.grade),
                    )}
                  >
                    {item.grade} • {item.overall_score}/100
                  </span>
                </div>
                <div className="mt-2 font-mono text-xs text-slate-300">
                  C:{item.severity_summary.critical} • H:{item.severity_summary.high} • M:
                  {item.severity_summary.medium} • L:{item.severity_summary.low}
                </div>
                <div className="mt-1 font-mono text-[11px] text-slate-400">
                  {new Date(item.created_at).toLocaleString()}
                </div>
              </div>
            ))}
          </div>

          {diffData && (
            <div className="mt-4 grid gap-4 md:grid-cols-2">
              <div className="rounded-xl border border-emerald-400/25 bg-emerald-500/[0.06] p-4">
                <div className="font-mono text-xs font-bold text-emerald-300">
                  Resolved Findings ({diffData.resolved_findings.length})
                </div>
                {diffData.resolved_findings.length === 0 ? (
                  <p className="mt-1.5 text-xs text-slate-400">No resolved findings between these scans.</p>
                ) : (
                  <ul className="mt-2 space-y-1 text-xs text-emerald-100">
                    {diffData.resolved_findings.map((f) => (
                      <li key={f.id} className="font-mono">+ Fixed: {f.title}</li>
                    ))}
                  </ul>
                )}
              </div>

              <div className="rounded-xl border border-rose-400/25 bg-rose-500/[0.06] p-4">
                <div className="font-mono text-xs font-bold text-rose-300">
                  New Regressions ({diffData.new_regressions.length})
                </div>
                {diffData.new_regressions.length === 0 ? (
                  <p className="mt-1.5 text-xs text-slate-400">Zero new regressions detected.</p>
                ) : (
                  <ul className="mt-2 space-y-1 text-xs text-rose-100">
                    {diffData.new_regressions.map((f) => (
                      <li key={f.id} className="font-mono">- New: {f.title}</li>
                    ))}
                  </ul>
                )}
              </div>

              {diffData.header_changes.length > 0 && (
                <div className="rounded-xl border border-cyan-400/25 bg-slate-950/80 p-4 md:col-span-2">
                  <div className="font-mono text-xs font-bold text-cyan-300">
                    Header Status Changes ({diffData.header_changes.length})
                  </div>
                  <div className="mt-2 flex flex-wrap gap-2">
                    {diffData.header_changes.map((hc) => (
                      <span
                        key={hc.name}
                        className="rounded-lg border border-white/10 bg-slate-900 px-2.5 py-1 font-mono text-xs text-slate-200"
                      >
                        {hc.name}: <span className="text-amber-300">{hc.before}</span> →{' '}
                        <span className="text-emerald-300">{hc.after}</span>
                      </span>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      )}

      {/* Rich Interactive Archive Table */}
      {filteredScans.length === 0 ? (
        <div className="glass-panel flex flex-col items-center justify-center gap-2 rounded-2xl p-12 text-center">
          <Shield className="h-10 w-10 text-slate-500" />
          <p className="font-display text-base font-bold text-white">No scan records found</p>
          <p className="text-xs text-slate-300">
            Run an authorized assessment or adjust your search/grade filters.
          </p>
          {(search.trim() !== '' || gradeFilter !== 'all') && (
            <button
              type="button"
              onClick={() => {
                setSearch('')
                setGradeFilter('all')
              }}
              className="mt-2 rounded-lg border border-cyan-400/40 bg-cyan-500/15 px-3.5 py-1.5 font-mono text-xs font-semibold text-cyan-200 hover:bg-cyan-500/25"
            >
              Clear Filters
            </button>
          )}
        </div>
      ) : (
        <div className="glass-panel overflow-hidden rounded-2xl">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-[13px]">
              <thead>
                <tr className="border-b border-white/[0.08] bg-slate-950/80 font-mono text-[11px] uppercase tracking-wider text-slate-300">
                  <th className="px-4 py-3.5">Compare</th>
                  <th className="px-5 py-3.5">Target Asset</th>
                  <th className="px-5 py-3.5">Posture Grade</th>
                  <th className="px-5 py-3.5">Findings</th>
                  <th className="px-5 py-3.5">Timestamp (UTC)</th>
                  <th className="px-5 py-3.5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/[0.06]">
                {filteredScans.map((scan) => {
                  const isActive = scan.id === activeReport?.id
                  const isConfirming = confirmDeleteId === scan.id
                  const isCompared = compareIds.includes(scan.id)
                  return (
                    <tr
                      key={scan.id}
                      className={cn(
                        'transition',
                        isActive ? 'bg-cyan-500/[0.08]' : 'hover:bg-white/[0.03]',
                      )}
                    >
                      <td className="px-4 py-4">
                        <input
                          type="checkbox"
                          aria-label={`Compare ${scan.hostname}`}
                          checked={isCompared}
                          onChange={() => toggleCompare(scan.id)}
                          className="h-4 w-4 cursor-pointer rounded border-white/25 bg-slate-950 text-cyan-400 focus:ring-cyan-400"
                        />
                      </td>
                      <td className="px-5 py-4">
                        <div className="flex items-center gap-2">
                          <span className="font-display font-bold text-white">{scan.hostname}</span>
                          {isActive && (
                            <span className="rounded bg-cyan-500/20 px-1.5 py-0.5 font-mono text-[10px] font-bold text-cyan-200">
                              ACTIVE
                            </span>
                          )}
                        </div>
                        <div className="mt-0.5 max-w-xs truncate font-mono text-xs text-slate-300">
                          {scan.target_url}
                        </div>
                      </td>
                      <td className="px-5 py-4">
                        <span
                          className={cn(
                            'inline-flex items-center gap-2 rounded-lg border px-3 py-1 font-mono text-xs font-bold',
                            gradeBadgeStyle(scan.grade),
                          )}
                        >
                          {scan.grade}
                          <span className="font-normal opacity-90">{scan.overall_score}/100</span>
                        </span>
                      </td>
                      <td className="px-5 py-4 font-mono text-xs">
                        <div className="flex flex-wrap gap-1.5">
                          {scan.severity_summary.critical > 0 && (
                            <span className="rounded-md border border-rose-400/40 bg-rose-500/15 px-2 py-0.5 font-bold text-rose-200">
                              C:{scan.severity_summary.critical}
                            </span>
                          )}
                          {scan.severity_summary.high > 0 && (
                            <span className="rounded-md border border-orange-400/40 bg-orange-500/15 px-2 py-0.5 font-bold text-orange-200">
                              H:{scan.severity_summary.high}
                            </span>
                          )}
                          {scan.severity_summary.medium > 0 && (
                            <span className="rounded-md border border-amber-400/40 bg-amber-500/15 px-2 py-0.5 font-bold text-amber-200">
                              M:{scan.severity_summary.medium}
                            </span>
                          )}
                          {scan.severity_summary.low > 0 && (
                            <span className="rounded-md border border-sky-400/40 bg-sky-500/15 px-2 py-0.5 font-bold text-sky-200">
                              L:{scan.severity_summary.low}
                            </span>
                          )}
                        </div>
                      </td>
                      <td className="px-5 py-4 font-mono text-xs text-slate-300">
                        {new Date(scan.created_at).toLocaleString()}
                      </td>
                      <td className="px-5 py-4 text-right">
                        <div className="inline-flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => void handleLoadActive(scan.id)}
                            className="inline-flex items-center gap-1 rounded-lg border border-cyan-400/35 bg-cyan-500/15 px-2.5 py-1.5 text-xs font-semibold text-cyan-200 transition hover:bg-cyan-500/25"
                          >
                            <Eye className="h-3.5 w-3.5" /> Load
                          </button>
                          <Link
                            to={`/reports/${scan.id}`}
                            className="inline-flex items-center gap-1 rounded-lg border border-emerald-400/35 bg-emerald-500/15 px-2.5 py-1.5 text-xs font-semibold text-emerald-200 transition hover:bg-emerald-500/25"
                          >
                            Report <ExternalLink className="h-3 w-3" />
                          </Link>
                          {isConfirming ? (
                            <div className="inline-flex items-center gap-1">
                              <button
                                type="button"
                                onClick={() => void handleDelete(scan.id)}
                                className="rounded-lg border border-rose-400/60 bg-rose-500/25 px-2.5 py-1.5 font-mono text-xs font-bold text-rose-100"
                              >
                                Confirm?
                              </button>
                              <button
                                type="button"
                                onClick={() => setConfirmDeleteId(null)}
                                className="rounded-lg border border-white/15 px-2 py-1.5 font-mono text-xs text-slate-300 hover:text-white"
                              >
                                Cancel
                              </button>
                            </div>
                          ) : (
                            <button
                              type="button"
                              onClick={() => setConfirmDeleteId(scan.id)}
                              title="Delete scan"
                              className="rounded-lg border border-white/15 p-1.5 text-slate-300 transition hover:border-rose-400/50 hover:bg-rose-500/15 hover:text-rose-300"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  )
}
