import { useState } from 'react'
import { Download, Printer, Shield, Lock, Server, Wrench, LayoutGrid } from 'lucide-react'
import { motion } from 'framer-motion'
import {
  PolarAngleAxis,
  PolarGrid,
  Radar as RechartsRadar,
  RadarChart,
  ResponsiveContainer,
} from 'recharts'
import type { ScanReport } from '../types/scan'
import { ScoreGauge } from './ScoreGauge'
import { SeverityBadge } from './SeverityBadge'
import { HeaderAnalysisTable } from './HeaderAnalysisTable'
import { SslTlsCard } from './SslTlsCard'
import { ApiSecurityCard } from './ApiSecurityCard'
import { RecommendationsList } from './RecommendationsList'
import { cn } from '../lib/cn'

type TabKey = 'overview' | 'headers' | 'ssl' | 'api' | 'recommendations'

export function ScanReportView({ report }: { report: ScanReport }) {
  const [activeTab, setActiveTab] = useState<TabKey>('overview')

  const handleExportJson = () => {
    const blob = new Blob([JSON.stringify(report, null, 2)], { type: 'application/json' })
    const url = URL.createObjectURL(blob)
    const link = document.createElement('a')
    link.href = url
    link.download = `securescan-${report.hostname}-${report.id.slice(0, 8)}.json`
    link.click()
    URL.revokeObjectURL(url)
  }

  const radarData = [
    { domain: 'Headers', score: report.header_analysis.checked ? report.header_analysis.score : 0 },
    { domain: 'SSL/TLS', score: report.ssl_tls.checked ? report.ssl_tls.score : 0 },
    { domain: 'API', score: report.api_security.checked ? report.api_security.score : report.overall_score },
    { domain: 'Overall', score: report.overall_score },
  ]

  const tabs: { key: TabKey; label: string; icon: typeof Shield; count?: number }[] = [
    { key: 'overview', label: 'Overview', icon: LayoutGrid, count: report.findings.length },
    { key: 'headers', label: 'HTTP Headers', icon: Shield },
    { key: 'ssl', label: 'SSL / TLS', icon: Lock },
    { key: 'api', label: 'API Security', icon: Server },
    {
      key: 'recommendations',
      label: 'Remediation',
      icon: Wrench,
      count: report.recommendations.length,
    },
  ]

  return (
    <div className="space-y-6">
      {/* Executive Report Header */}
      <div className="glass-panel relative overflow-hidden rounded-3xl p-6 sm:p-8">
        <div className="pointer-events-none absolute -right-20 -top-20 h-60 w-60 rounded-full bg-emerald-500/12 blur-3xl" />

        <div className="relative grid items-center gap-8 lg:grid-cols-12">
          <div className="space-y-3 lg:col-span-6">
            <div className="inline-flex items-center gap-2 rounded-full border border-emerald-500/30 bg-emerald-500/10 px-3 py-1 font-mono text-[11px] font-semibold uppercase tracking-widest text-emerald-300">
              Defensive Assessment Report
            </div>
            <h1 className="text-3xl font-extrabold tracking-tight text-white">
              {report.hostname}
            </h1>
            <p className="break-all font-mono text-xs text-slate-400">{report.target_url}</p>
            <p className="text-xs text-slate-500">
              Audited on {new Date(report.created_at).toLocaleString()} • Report ID{' '}
              <span className="font-mono text-slate-400">{report.id.slice(0, 8)}</span>
            </p>

            <div className="flex flex-wrap gap-2 pt-2">
              <span className="rounded-lg border border-rose-500/35 bg-rose-500/10 px-3 py-1 font-mono text-xs font-semibold text-rose-300">
                Critical: {report.severity_summary.critical}
              </span>
              <span className="rounded-lg border border-orange-500/35 bg-orange-500/10 px-3 py-1 font-mono text-xs font-semibold text-orange-300">
                High: {report.severity_summary.high}
              </span>
              <span className="rounded-lg border border-amber-500/35 bg-amber-500/10 px-3 py-1 font-mono text-xs font-semibold text-amber-300">
                Medium: {report.severity_summary.medium}
              </span>
              <span className="rounded-lg border border-sky-500/35 bg-sky-500/10 px-3 py-1 font-mono text-xs font-semibold text-sky-300">
                Low: {report.severity_summary.low}
              </span>
            </div>

            <div className="no-print flex flex-wrap gap-2.5 pt-2">
              <button
                onClick={handleExportJson}
                className="inline-flex items-center gap-2 rounded-xl border border-white/15 bg-white/[0.04] px-4 py-2 text-xs font-semibold text-slate-200 transition hover:border-emerald-400/50 hover:text-white"
              >
                <Download className="h-3.5 w-3.5 text-emerald-400" /> Export JSON
              </button>
              <button
                onClick={() => window.print()}
                className="inline-flex items-center gap-2 rounded-xl border border-white/15 bg-white/[0.04] px-4 py-2 text-xs font-semibold text-slate-200 transition hover:border-cyan-400/50 hover:text-white"
              >
                <Printer className="h-3.5 w-3.5 text-cyan-400" /> Print Report
              </button>
            </div>
          </div>

          <div className="flex items-center justify-center lg:col-span-3">
            <ScoreGauge score={report.overall_score} grade={report.grade} />
          </div>

          <div className="hidden h-44 lg:col-span-3 lg:block">
            <ResponsiveContainer width="100%" height="100%">
              <RadarChart data={radarData} cx="50%" cy="50%" outerRadius="72%">
                <PolarGrid stroke="rgba(148,163,184,0.2)" />
                <PolarAngleAxis dataKey="domain" tick={{ fill: '#94a3b8', fontSize: 11 }} />
                <RechartsRadar
                  dataKey="score"
                  stroke="#10b981"
                  fill="#10b981"
                  fillOpacity={0.28}
                  strokeWidth={2}
                />
              </RadarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Animated Section Tabs */}
      <div className="no-print flex flex-wrap gap-1.5 rounded-2xl border border-white/[0.08] bg-slate-900/70 p-1.5">
        {tabs.map(({ key, label, icon: Icon, count }) => {
          const isActive = activeTab === key
          return (
            <button
              key={key}
              onClick={() => setActiveTab(key)}
              className={cn(
                'relative inline-flex items-center gap-2 rounded-xl px-4 py-2 text-xs font-semibold transition',
                isActive ? 'text-emerald-200' : 'text-slate-400 hover:text-white',
              )}
            >
              {isActive && (
                <motion.span
                  layoutId="report-tab-pill"
                  className="absolute inset-0 rounded-xl border border-emerald-400/35 bg-emerald-500/15"
                  transition={{ type: 'spring', bounce: 0.2, duration: 0.4 }}
                />
              )}
              <Icon className="relative z-10 h-3.5 w-3.5" />
              <span className="relative z-10">{label}</span>
              {typeof count === 'number' && (
                <span className="relative z-10 rounded-md bg-slate-950/80 px-1.5 py-0.5 font-mono text-[10px] text-slate-300">
                  {count}
                </span>
              )}
            </button>
          )
        })}
      </div>

      {/* Tab Content */}
      {activeTab === 'overview' && (
        <div className="space-y-6">
          <div className="glass-panel rounded-2xl p-6">
            <h3 className="mb-4 text-base font-bold text-white">
              Vulnerability Findings ({report.findings.length})
            </h3>
            {report.findings.length === 0 ? (
              <p className="text-sm text-emerald-300">
                No issues flagged across the enabled defensive checks.
              </p>
            ) : (
              <div className="space-y-3">
                {report.findings.map((finding) => (
                  <div
                    key={finding.id}
                    className="rounded-xl border border-white/[0.07] bg-slate-950/60 p-4 transition hover:border-white/15"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-2.5">
                        <span className="rounded bg-slate-800 px-2 py-0.5 font-mono text-[11px] text-slate-300">
                          {finding.id}
                        </span>
                        <span className="text-sm font-semibold text-white">{finding.title}</span>
                      </div>
                      <SeverityBadge severity={finding.severity} />
                    </div>
                    <p className="mt-2 text-xs leading-relaxed text-slate-300">
                      {finding.description}
                    </p>
                    {finding.evidence && (
                      <p className="mt-1.5 rounded-lg bg-slate-900/90 px-2.5 py-1.5 font-mono text-[11px] text-slate-400">
                        Evidence: {finding.evidence}
                      </p>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
          <RecommendationsList items={report.recommendations} />
        </div>
      )}

      {activeTab === 'headers' && <HeaderAnalysisTable data={report.header_analysis} />}
      {activeTab === 'ssl' && <SslTlsCard data={report.ssl_tls} />}
      {activeTab === 'api' && <ApiSecurityCard data={report.api_security} />}
      {activeTab === 'recommendations' && <RecommendationsList items={report.recommendations} />}
    </div>
  )
}
