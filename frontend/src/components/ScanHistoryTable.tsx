import { Link } from 'react-router-dom'
import { ExternalLink, Trash2, Shield } from 'lucide-react'
import type { ScanHistoryItem } from '../types/scan'

interface ScanHistoryTableProps {
  scans: ScanHistoryItem[]
  onDelete?: (id: string) => void
}

function gradeBadgeStyle(grade: string): string {
  if (grade === 'A+' || grade === 'A') return 'border-emerald-500/40 bg-emerald-500/15 text-emerald-300'
  if (grade === 'B') return 'border-cyan-500/40 bg-cyan-500/15 text-cyan-300'
  if (grade === 'C') return 'border-amber-500/40 bg-amber-500/15 text-amber-300'
  return 'border-rose-500/40 bg-rose-500/15 text-rose-300'
}

export function ScanHistoryTable({ scans, onDelete }: ScanHistoryTableProps) {
  if (scans.length === 0) {
    return (
      <div className="glass-panel rounded-2xl p-10 text-center">
        <Shield className="mx-auto mb-3 h-8 w-8 text-slate-600" />
        <p className="text-sm font-medium text-slate-300">No assessments recorded yet</p>
        <p className="mt-1 text-xs text-slate-500">
          Launch your first defensive security assessment to populate the audit archive.
        </p>
      </div>
    )
  }

  return (
    <div className="glass-panel overflow-hidden rounded-2xl">
      <div className="overflow-x-auto">
        <table className="w-full text-left text-sm">
          <thead>
            <tr className="border-b border-white/[0.07] bg-slate-950/60 font-mono text-[11px] uppercase tracking-wider text-slate-400">
              <th className="px-5 py-3.5">Target Asset</th>
              <th className="px-5 py-3.5">Posture Grade</th>
              <th className="px-5 py-3.5">Findings</th>
              <th className="px-5 py-3.5">Timestamp</th>
              <th className="px-5 py-3.5 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-white/[0.05]">
            {scans.map((scan) => (
              <tr key={scan.id} className="transition hover:bg-white/[0.025]">
                <td className="px-5 py-4">
                  <div className="font-semibold text-white">{scan.hostname}</div>
                  <div className="max-w-xs truncate font-mono text-xs text-slate-400">
                    {scan.target_url}
                  </div>
                </td>
                <td className="px-5 py-4">
                  <span
                    className={`inline-flex items-center gap-2 rounded-lg border px-2.5 py-1 font-mono text-xs font-bold ${gradeBadgeStyle(scan.grade)}`}
                  >
                    {scan.grade}
                    <span className="font-normal opacity-80">{scan.overall_score}/100</span>
                  </span>
                </td>
                <td className="px-5 py-4 font-mono text-xs">
                  <div className="flex flex-wrap gap-1.5">
                    {scan.severity_summary.critical > 0 && (
                      <span className="rounded-md border border-rose-500/30 bg-rose-500/15 px-2 py-0.5 text-rose-300">
                        C:{scan.severity_summary.critical}
                      </span>
                    )}
                    {scan.severity_summary.high > 0 && (
                      <span className="rounded-md border border-orange-500/30 bg-orange-500/15 px-2 py-0.5 text-orange-300">
                        H:{scan.severity_summary.high}
                      </span>
                    )}
                    {scan.severity_summary.medium > 0 && (
                      <span className="rounded-md border border-amber-500/30 bg-amber-500/15 px-2 py-0.5 text-amber-300">
                        M:{scan.severity_summary.medium}
                      </span>
                    )}
                    {scan.severity_summary.low > 0 && (
                      <span className="rounded-md border border-sky-500/30 bg-sky-500/15 px-2 py-0.5 text-sky-300">
                        L:{scan.severity_summary.low}
                      </span>
                    )}
                  </div>
                </td>
                <td className="px-5 py-4 font-mono text-xs text-slate-400">
                  {new Date(scan.created_at).toLocaleString()}
                </td>
                <td className="px-5 py-4 text-right">
                  <div className="inline-flex items-center gap-2">
                    <Link
                      to={`/reports/${scan.id}`}
                      className="inline-flex items-center gap-1.5 rounded-lg border border-emerald-500/35 bg-emerald-500/10 px-3 py-1.5 text-xs font-semibold text-emerald-300 transition hover:bg-emerald-500/20"
                    >
                      Inspect <ExternalLink className="h-3 w-3" />
                    </Link>
                    {onDelete && (
                      <button
                        onClick={() => onDelete(scan.id)}
                        title="Delete scan"
                        className="rounded-lg border border-white/10 p-1.5 text-slate-400 transition hover:border-rose-500/40 hover:bg-rose-500/10 hover:text-rose-400"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    )}
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  )
}
