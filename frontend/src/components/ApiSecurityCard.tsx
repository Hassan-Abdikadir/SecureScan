import { Server } from 'lucide-react'
import type { ApiSecurityResult } from '../types/scan'
import { SeverityBadge, StatusBadge } from './SeverityBadge'

export function ApiSecurityCard({ data }: { data: ApiSecurityResult }) {
  if (!data.checked) {
    return (
      <div className="rounded-2xl border border-slate-800 bg-slate-900/60 p-5 text-sm text-slate-400">
        No API endpoint was supplied for this assessment.
      </div>
    )
  }

  return (
    <div className="glass-panel rounded-2xl p-6">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <Server className="h-5 w-5 text-sky-400" />
          <div>
            <h3 className="text-base font-semibold text-white">API Endpoint Security Checks</h3>
            <p className="font-mono text-xs text-slate-400">{data.endpoint_url}</p>
          </div>
        </div>
        <span className="rounded-lg border border-slate-700 bg-slate-950 px-3 py-1 text-xs font-semibold text-slate-200">
          API Score: {data.score}/100
        </span>
      </div>

      {data.error ? (
        <div className="rounded-xl border border-rose-500/30 bg-rose-500/10 p-4 text-sm text-rose-200">
          {data.error}
        </div>
      ) : (
        <div className="space-y-3">
          {data.checks.map((check) => (
            <div
              key={check.check_name}
              className="rounded-xl border border-slate-800 bg-slate-950/60 p-4"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-sm font-medium text-white">{check.check_name}</span>
                <div className="flex items-center gap-2">
                  <StatusBadge status={check.status} />
                  <SeverityBadge severity={check.severity} />
                </div>
              </div>
              <p className="mt-2 text-xs text-slate-300">{check.detail}</p>
              {check.recommendation && (
                <p className="mt-1 text-xs text-emerald-300/90">
                  Recommendation: {check.recommendation}
                </p>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
