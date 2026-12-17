import { useEffect, useMemo, useState } from 'react'
import {
  Search,
  Radar,
  Download,
  FileSpreadsheet,
  FileText,
  Bug,
  ShieldCheck,
  ArrowUpDown,
  RefreshCw,
} from 'lucide-react'
import { motion } from 'framer-motion'
import { api } from '../services/api'
import { useScans } from '../context/ScanContext'
import type { FindingItem, Severity } from '../types/scan'
import { FindingCard } from '../components/FindingCard'
import { cn } from '../lib/cn'

type CategoryFilter = 'all' | FindingItem['category']
type SortMode = 'severity_desc' | 'severity_asc' | 'category'
type TriageStatus = 'open' | 'mitigated' | 'accepted'
type TriageFilter = 'all' | TriageStatus

const SEV_RANK: Record<Severity, number> = {
  critical: 0,
  high: 1,
  medium: 2,
  low: 3,
  info: 4,
}

const TRIAGE_STYLES: Record<TriageStatus, string> = {
  open: 'border-rose-400/35 bg-rose-500/10 text-rose-200',
  mitigated: 'border-emerald-400/35 bg-emerald-500/15 text-emerald-200',
  accepted: 'border-amber-400/35 bg-amber-500/15 text-amber-200',
}

export function VulnerabilitiesPage() {
  const { activeReport, openScanModal, exportActiveReport, rescanActiveTarget, scanning } =
    useScans()
  const [sevFilter, setSevFilter] = useState<'all' | Severity>('all')
  const [catFilter, setCatFilter] = useState<CategoryFilter>('all')
  const [triageFilter, setTriageFilter] = useState<TriageFilter>('all')
  const [sortMode, setSortMode] = useState<SortMode>('severity_desc')
  const [query, setQuery] = useState('')
  const [triageMap, setTriageMap] = useState<Record<string, TriageStatus>>({})

  const storageKey = activeReport ? `securescan_triage_${activeReport.id}` : null

  useEffect(() => {
    if (!storageKey) {
      setTriageMap({})
      return
    }
    try {
      const saved = localStorage.getItem(storageKey)
      setTriageMap(saved ? (JSON.parse(saved) as Record<string, TriageStatus>) : {})
    } catch {
      setTriageMap({})
    }
  }, [storageKey])

  const setFindingTriage = (findingId: string, status: TriageStatus) => {
    setTriageMap((prev) => {
      const next = { ...prev, [findingId]: status }
      if (storageKey) {
        localStorage.setItem(storageKey, JSON.stringify(next))
      }
      return next
    })
  }

  const findings = activeReport?.findings ?? []

  const getStatus = (id: string): TriageStatus => triageMap[id] ?? 'open'

  const categoryCounts = useMemo(() => {
    return {
      headers: findings.filter((f) => f.category === 'headers').length,
      ssl_tls: findings.filter((f) => f.category === 'ssl_tls').length,
      api: findings.filter((f) => f.category === 'api').length,
    }
  }, [findings])

  const triageCounts = useMemo(() => {
    let open = 0
    let mitigated = 0
    let accepted = 0
    for (const f of findings) {
      const st = triageMap[f.id] ?? 'open'
      if (st === 'mitigated') mitigated++
      else if (st === 'accepted') accepted++
      else open++
    }
    return { open, mitigated, accepted }
  }, [findings, triageMap])

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase()
    const list = findings.filter((f) => {
      const matchSev = sevFilter === 'all' || f.severity === sevFilter
      const matchCat = catFilter === 'all' || f.category === catFilter
      const st = triageMap[f.id] ?? 'open'
      const matchTriage = triageFilter === 'all' || st === triageFilter
      const matchQ =
        !q ||
        f.id.toLowerCase().includes(q) ||
        f.title.toLowerCase().includes(q) ||
        f.description.toLowerCase().includes(q) ||
        (f.evidence ?? '').toLowerCase().includes(q)
      return matchSev && matchCat && matchTriage && matchQ
    })

    return [...list].sort((a, b) => {
      if (sortMode === 'severity_desc') return SEV_RANK[a.severity] - SEV_RANK[b.severity]
      if (sortMode === 'severity_asc') return SEV_RANK[b.severity] - SEV_RANK[a.severity]
      return a.category.localeCompare(b.category)
    })
  }, [findings, sevFilter, catFilter, triageFilter, triageMap, query, sortMode])

  if (!activeReport) {
    return (
      <div className="glass-panel rounded-3xl p-10 text-center">
        <Bug className="mx-auto mb-3 h-10 w-10 text-rose-400" />
        <h2 className="font-display text-2xl font-extrabold text-white">
          Vulnerability Findings Manager
        </h2>
        <p className="mx-auto mt-2 max-w-lg text-[13.5px] leading-relaxed text-slate-300">
          Run an authorized defensive assessment to identify missing security headers, TLS misconfigurations, and API posture issues ranked by severity with copyable OWASP fixes.
        </p>
        <button
          onClick={openScanModal}
          className="mt-5 inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-sky-400 via-cyan-400 to-emerald-400 px-5 py-2.5 text-[13px] font-bold text-slate-950 shadow-[0_0_26px_-6px_rgba(6,182,212,0.8)]"
        >
          <Radar className="h-4 w-4" /> Run Authorized Scan
        </button>
      </div>
    )
  }

  const totalFindings = findings.length
  const pct = (count: number) => (totalFindings ? Math.round((count / totalFindings) * 100) : 0)

  const handleExportCsv = () => {
    const rows = [
      ['ID', 'Triage Status', 'Category', 'Severity', 'Title', 'Evidence', 'Description', 'Recommendation'],
      ...filtered.map((f) => [
        f.id,
        getStatus(f.id).toUpperCase(),
        f.category,
        f.severity,
        f.title,
        f.evidence ?? '',
        f.description,
        f.recommendation,
      ]),
    ]
    const csv = rows
      .map((r) => r.map((cell) => `"${String(cell).replace(/"/g, '""')}"`).join(','))
      .join('\n')
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `securescan-findings-${activeReport.hostname}.csv`
    a.click()
    URL.revokeObjectURL(url)
  }

  const handleExportSarif = async () => {
    const sarif = await api.getScanSarif(activeReport.id)
    const blob = new Blob([JSON.stringify(sarif, null, 2)], { type: 'application/sarif+json' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `securescan-${activeReport.hostname}.sarif.json`
    a.click()
    URL.revokeObjectURL(url)
  }

  const handleExportMarkdown = () => {
    const lines = [
      `# SecureScan Defensive Findings Report — ${activeReport.hostname}`,
      ``,
      `- **Target URL:** ${activeReport.target_url}`,
      `- **Overall Score:** ${activeReport.overall_score}/100 (Grade ${activeReport.grade})`,
      `- **Audited At:** ${new Date(activeReport.created_at).toISOString()}`,
      `- **Triage Summary:** ${triageCounts.open} Open • ${triageCounts.mitigated} Mitigated • ${triageCounts.accepted} Accepted`,
      ``,
      `## Findings (${filtered.length})`,
      ...filtered.flatMap((f) => [
        `### [${f.severity.toUpperCase()}] [${getStatus(f.id).toUpperCase()}] ${f.id} — ${f.title}`,
        `- **Category:** ${f.category}`,
        f.evidence ? `- **Evidence:** \`${f.evidence}\`` : '',
        `- **Description:** ${f.description}`,
        `- **Recommendation:** ${f.recommendation}`,
        f.code_example ? `\`\`\`\n${f.code_example}\n\`\`\`` : '',
        ``,
      ]),
    ].filter((l) => l !== '')
    const blob = new Blob([lines.join('\n')], { type: 'text/markdown;charset=utf-8;' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `securescan-findings-${activeReport.hostname}.md`
    a.click()
    URL.revokeObjectURL(url)
  }

  const severityCards: { key: Severity; label: string; count: number; style: string }[] = [
    {
      key: 'critical',
      label: 'Critical',
      count: activeReport.severity_summary.critical,
      style: 'border-rose-500/40 text-rose-300 bg-rose-500/[0.08]',
    },
    {
      key: 'high',
      label: 'High',
      count: activeReport.severity_summary.high,
      style: 'border-orange-500/40 text-orange-300 bg-orange-500/[0.08]',
    },
    {
      key: 'medium',
      label: 'Medium',
      count: activeReport.severity_summary.medium,
      style: 'border-amber-500/40 text-amber-300 bg-amber-500/[0.08]',
    },
    {
      key: 'low',
      label: 'Low',
      count: activeReport.severity_summary.low,
      style: 'border-sky-500/40 text-sky-300 bg-sky-500/[0.08]',
    },
  ]

  const riskLevel =
    activeReport.severity_summary.critical > 0
      ? { label: 'Critical Action Required', cls: 'border-rose-400/45 bg-rose-500/15 text-rose-200' }
      : activeReport.severity_summary.high > 0
        ? { label: 'High Priority Hardening', cls: 'border-orange-400/45 bg-orange-500/15 text-orange-200' }
        : activeReport.severity_summary.medium > 0
          ? { label: 'Moderate Posture Risk', cls: 'border-amber-400/45 bg-amber-500/15 text-amber-200' }
          : { label: 'Hardened Posture', cls: 'border-emerald-400/45 bg-emerald-500/15 text-emerald-200' }

  const resetFilters = () => {
    setSevFilter('all')
    setCatFilter('all')
    setTriageFilter('all')
    setQuery('')
  }

  return (
    <div className="space-y-6">
      {/* Header & Multi-Format Export */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <div className="flex flex-wrap items-center gap-3">
            <h2 className="bg-gradient-to-r from-white via-rose-200 to-amber-200 bg-clip-text font-display text-2xl font-extrabold tracking-tight text-transparent sm:text-3xl">
              Vulnerability Findings Manager
            </h2>
            <span className={cn('rounded-full border px-3 py-0.5 font-mono text-xs font-bold', riskLevel.cls)}>
              {riskLevel.label}
            </span>
          </div>
          <p className="mt-1 text-[13.5px] text-slate-300">
            Target: <span className="font-mono font-semibold text-cyan-300">{activeReport.hostname}</span> • Showing{' '}
            <span className="font-mono font-bold text-white">{filtered.length}</span> of{' '}
            <span className="font-mono font-bold text-white">{totalFindings}</span> findings
          </p>
        </div>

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
          <button
            onClick={handleExportCsv}
            className="inline-flex items-center gap-1.5 rounded-xl border border-white/15 bg-slate-900/90 px-3.5 py-2 text-xs font-semibold text-slate-100 transition hover:border-emerald-400/50 hover:text-white"
          >
            <FileSpreadsheet className="h-4 w-4 text-emerald-300" /> CSV
          </button>
          <button
            onClick={handleExportMarkdown}
            className="inline-flex items-center gap-1.5 rounded-xl border border-white/15 bg-slate-900/90 px-3.5 py-2 text-xs font-semibold text-slate-100 transition hover:border-violet-400/50 hover:text-white"
          >
            <FileText className="h-4 w-4 text-violet-300" /> Markdown
          </button>
          <button
            onClick={() => void handleExportSarif()}
            className="inline-flex items-center gap-1.5 rounded-xl border border-cyan-400/35 bg-cyan-500/15 px-3.5 py-2 font-mono text-xs font-semibold text-cyan-200 transition hover:bg-cyan-500/25"
          >
            <Download className="h-4 w-4" /> SARIF 2.1
          </button>
          <button
            onClick={exportActiveReport}
            className="inline-flex items-center gap-1.5 rounded-xl border border-white/15 bg-slate-900/90 px-3.5 py-2 text-xs font-semibold text-slate-100 transition hover:border-cyan-400/50 hover:text-white"
          >
            <Download className="h-4 w-4 text-cyan-300" /> JSON
          </button>
        </div>
      </div>

      {/* 4 Clickable Severity KPI Cards */}
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        {severityCards.map((card, idx) => {
          const isSelected = sevFilter === card.key
          return (
            <motion.button
              key={card.key}
              type="button"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: idx * 0.05 }}
              onClick={() => setSevFilter(isSelected ? 'all' : card.key)}
              className={cn(
                'glass-panel rounded-2xl border p-5 text-left transition',
                card.style,
                isSelected ? 'ring-2 ring-cyan-400/70 scale-[1.02]' : 'hover:scale-[1.01]',
              )}
            >
              <div className="flex items-center justify-between">
                <span className="font-mono text-xs font-bold uppercase tracking-wider">
                  {card.label}
                </span>
                <span className="font-mono text-xs opacity-80">{pct(card.count)}%</span>
              </div>
              <div className="mt-2 font-mono text-3xl font-extrabold">{card.count}</div>
              <p className="mt-1 text-xs text-slate-300">
                {isSelected ? 'Click to clear filter' : 'Click to filter'}
              </p>
            </motion.button>
          )
        })}
      </div>

      {/* Category Distribution Bar */}
      <div className="glass-panel rounded-2xl p-5">
        <div className="grid gap-4 sm:grid-cols-3">
          {[
            { label: 'HTTP Headers Findings', count: categoryCounts.headers, color: 'bg-sky-400', text: 'text-sky-300' },
            { label: 'SSL / TLS Findings', count: categoryCounts.ssl_tls, color: 'bg-emerald-400', text: 'text-emerald-300' },
            { label: 'API Security Findings', count: categoryCounts.api, color: 'bg-violet-400', text: 'text-violet-300' },
          ].map((cat) => (
            <div key={cat.label} className="rounded-xl border border-white/[0.08] bg-slate-950/75 p-4">
              <div className="flex items-center justify-between text-xs">
                <span className="font-medium text-slate-200">{cat.label}</span>
                <span className={`font-mono font-bold ${cat.text}`}>{cat.count}</span>
              </div>
              <div className="mt-2.5 h-2 w-full overflow-hidden rounded-full bg-slate-800">
                <div
                  className={`h-full rounded-full ${cat.color}`}
                  style={{ width: `${pct(cat.count)}%` }}
                />
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Category, Triage, Sort & Search Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          {(
            [
              { key: 'all', label: `All (${totalFindings})` },
              { key: 'headers', label: `Headers (${categoryCounts.headers})` },
              { key: 'ssl_tls', label: `TLS (${categoryCounts.ssl_tls})` },
              { key: 'api', label: `API (${categoryCounts.api})` },
            ] as const
          ).map((cat) => (
            <button
              key={cat.key}
              onClick={() => setCatFilter(cat.key)}
              className={cn(
                'rounded-full border px-3 py-1.5 font-mono text-xs font-semibold transition',
                catFilter === cat.key
                  ? 'border-cyan-400/60 bg-cyan-500/20 text-cyan-100'
                  : 'border-white/15 bg-slate-950/70 text-slate-300 hover:border-white/30 hover:text-white',
              )}
            >
              {cat.label}
            </button>
          ))}

          <div className="flex items-center rounded-full border border-white/15 bg-slate-950/80 p-0.5 font-mono text-xs">
            {(
              [
                { key: 'all', label: 'All' },
                { key: 'open', label: `Open (${triageCounts.open})` },
                { key: 'mitigated', label: `Mitigated (${triageCounts.mitigated})` },
                { key: 'accepted', label: `Accepted (${triageCounts.accepted})` },
              ] as const
            ).map((tf) => (
              <button
                key={tf.key}
                onClick={() => setTriageFilter(tf.key)}
                className={cn(
                  'rounded-full px-2.5 py-1 font-semibold transition',
                  triageFilter === tf.key
                    ? 'bg-emerald-500/25 text-emerald-100'
                    : 'text-slate-400 hover:text-white',
                )}
              >
                {tf.label}
              </button>
            ))}
          </div>
        </div>

        <div className="flex w-full flex-wrap items-center gap-2.5 sm:w-auto">
          <div className="relative flex items-center">
            <ArrowUpDown className="pointer-events-none absolute left-3 h-3.5 w-3.5 text-slate-400" />
            <select
              aria-label="Sort findings"
              value={sortMode}
              onChange={(e) => setSortMode(e.target.value as SortMode)}
              className="rounded-xl border border-white/15 bg-slate-950/90 py-2 pl-8 pr-3 font-mono text-xs text-slate-100 focus:border-cyan-400/60 focus:outline-none"
            >
              <option value="severity_desc">Highest Severity First</option>
              <option value="severity_asc">Lowest Severity First</option>
              <option value="category">Group by Category</option>
            </select>
          </div>

          <div className="relative flex-1 sm:w-56">
            <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
            <input
              type="text"
              placeholder="Search findings..."
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              className="w-full rounded-xl border border-white/15 bg-slate-950/90 py-2 pl-9 pr-3 text-xs text-white placeholder-slate-400 focus:border-cyan-400/60 focus:outline-none"
            />
          </div>
        </div>
      </div>

      {/* Findings List with Persistent Triage Controls */}
      <div className="space-y-3.5">
        {filtered.length === 0 ? (
          <div className="glass-panel flex flex-col items-center justify-center gap-2.5 rounded-2xl p-10 text-center">
            <div className="flex items-center gap-2 text-sm font-semibold text-emerald-300">
              <ShieldCheck className="h-5 w-5 text-emerald-400" />
              No findings match your active filters.
            </div>
            {(sevFilter !== 'all' || catFilter !== 'all' || triageFilter !== 'all' || query.trim() !== '') && (
              <button
                type="button"
                onClick={resetFilters}
                className="rounded-lg border border-cyan-400/40 bg-cyan-500/15 px-3.5 py-1.5 font-mono text-xs font-semibold text-cyan-200 hover:bg-cyan-500/25"
              >
                Clear All Filters
              </button>
            )}
          </div>
        ) : (
          filtered.map((finding) => {
            const currentTriage = getStatus(finding.id)
            const rec = activeReport.recommendations.find((r) => r.category === finding.category)
            return (
              <div key={finding.id} className="space-y-1.5">
                <div className="flex items-center justify-end gap-2 px-1">
                  <span className="font-mono text-[11px] text-slate-400">Triage Status:</span>
                  {(['open', 'mitigated', 'accepted'] as const).map((st) => (
                    <button
                      key={st}
                      type="button"
                      onClick={() => setFindingTriage(finding.id, st)}
                      className={cn(
                        'rounded-md border px-2 py-0.5 font-mono text-[10px] font-bold uppercase transition',
                        currentTriage === st
                          ? TRIAGE_STYLES[st]
                          : 'border-white/10 bg-slate-950/60 text-slate-400 hover:text-white',
                      )}
                    >
                      {st}
                    </button>
                  ))}
                </div>
                <FindingCard finding={finding} matchingRecommendation={rec} />
              </div>
            )
          })
        )}
      </div>
    </div>
  )
}
