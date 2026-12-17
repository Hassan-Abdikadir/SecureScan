import { Wrench, ExternalLink } from 'lucide-react'
import type { RecommendationItem } from '../types/scan'
import { SeverityBadge } from './SeverityBadge'

export function RecommendationsList({ items }: { items: RecommendationItem[] }) {
  return (
    <div className="glass-panel rounded-2xl p-6">
      <div className="mb-4 flex items-center gap-2">
        <Wrench className="h-5 w-5 text-emerald-400" />
        <h3 className="text-base font-semibold text-white">
          Security Recommendations ({items.length})
        </h3>
      </div>

      {items.length === 0 ? (
        <p className="text-sm text-emerald-300">
          Great job! No high-priority remediation items were detected in this passive scan.
        </p>
      ) : (
        <div className="space-y-3">
          {items.map((rec, idx) => (
            <div
              key={`${rec.title}-${idx}`}
              className="rounded-xl border border-slate-800 bg-slate-950/60 p-4"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-sm font-semibold text-white">{rec.title}</span>
                <div className="flex items-center gap-2">
                  <span className="rounded bg-slate-800 px-2 py-0.5 text-[11px] uppercase text-slate-300">
                    {rec.category.replace('_', '/')}
                  </span>
                  <SeverityBadge severity={rec.priority} />
                </div>
              </div>
              <p className="mt-2 text-xs leading-relaxed text-slate-300">{rec.action}</p>
              {rec.example && (
                <pre className="mt-2 overflow-x-auto rounded-lg bg-slate-900 p-2.5 font-mono text-[11px] text-emerald-300">
                  {rec.example}
                </pre>
              )}
              {rec.reference && (
                <a
                  href={rec.reference}
                  target="_blank"
                  rel="noreferrer"
                  className="mt-2 inline-flex items-center gap-1 text-xs text-sky-400 hover:underline"
                >
                  OWASP Reference <ExternalLink className="h-3 w-3" />
                </a>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
