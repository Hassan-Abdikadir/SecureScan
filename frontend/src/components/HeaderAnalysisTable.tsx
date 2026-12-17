import type { HeaderAnalysisResult } from '../types/scan'
import { SeverityBadge, StatusBadge } from './SeverityBadge'

export function HeaderAnalysisTable({ data }: { data: HeaderAnalysisResult }) {
  if (!data.checked) {
    return (
      <div className="rounded-2xl border border-slate-800 bg-slate-900/60 p-5 text-sm text-slate-400">
        HTTP security header analysis was skipped for this scan.
      </div>
    )
  }

  return (
    <div className="glass-panel rounded-2xl p-6">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
        <div>
          <h3 className="text-base font-semibold text-white">HTTP Security Header Analysis</h3>
          <p className="text-xs text-slate-400">
            {data.status_code ? `HTTP ${data.status_code}` : 'No response'}
            {data.response_time_ms !== null ? ` • ${data.response_time_ms} ms` : ''}
            {data.final_url ? ` • Final URL: ${data.final_url}` : ''}
          </p>
        </div>
        <span className="rounded-lg border border-slate-700 bg-slate-950 px-3 py-1 text-xs font-semibold text-slate-200">
          Header Score: {data.score}/100
        </span>
      </div>

      {data.error ? (
        <div className="rounded-xl border border-rose-500/30 bg-rose-500/10 p-4 text-sm text-rose-200">
          {data.error}
        </div>
      ) : (
        <>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-slate-800 text-xs uppercase tracking-wider text-slate-400">
                  <th className="py-2.5 pr-4">Header</th>
                  <th className="py-2.5 pr-4">Status</th>
                  <th className="py-2.5 pr-4">Severity</th>
                  <th className="py-2.5">Observed Value / Guidance</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/70">
                {data.headers.map((item) => (
                  <tr key={item.name} className="align-top">
                    <td className="py-3 pr-4 font-mono text-xs font-medium text-slate-200">
                      {item.name}
                    </td>
                    <td className="py-3 pr-4">
                      <StatusBadge status={item.status} />
                    </td>
                    <td className="py-3 pr-4">
                      <SeverityBadge severity={item.severity} />
                    </td>
                    <td className="py-3 text-xs text-slate-300">
                      {item.value ? (
                        <code className="block break-all rounded bg-slate-950 px-2 py-1 text-[11px] text-emerald-300">
                          {item.value}
                        </code>
                      ) : (
                        <span className="italic text-slate-500">Missing</span>
                      )}
                      {item.recommendation && (
                        <p className="mt-1 text-slate-400">{item.recommendation}</p>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {Object.keys(data.disclosure_headers).length > 0 && (
            <div className="mt-4 rounded-xl border border-amber-500/30 bg-amber-500/5 p-4">
              <h4 className="text-xs font-semibold uppercase tracking-wider text-amber-300">
                Technology Disclosure Headers Detected
              </h4>
              <div className="mt-2 flex flex-wrap gap-2">
                {Object.entries(data.disclosure_headers).map(([k, v]) => (
                  <span
                    key={k}
                    className="rounded-md border border-amber-500/30 bg-slate-950 px-2.5 py-1 font-mono text-xs text-amber-200"
                  >
                    {k}: {v}
                  </span>
                ))}
              </div>
            </div>
          )}
        </>
      )}
    </div>
  )
}
