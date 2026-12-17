import { Lock, ShieldAlert, CheckCircle2 } from 'lucide-react'
import type { SslTlsResult } from '../types/scan'

export function SslTlsCard({ data }: { data: SslTlsResult }) {
  if (!data.checked) {
    return (
      <div className="rounded-2xl border border-slate-800 bg-slate-900/60 p-5 text-sm text-slate-400">
        SSL/TLS configuration check was skipped for this scan.
      </div>
    )
  }

  return (
    <div className="glass-panel rounded-2xl p-6">
      <div className="mb-4 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Lock className="h-5 w-5 text-emerald-400" />
          <h3 className="text-base font-semibold text-white">SSL / TLS Configuration</h3>
        </div>
        <span className="rounded-lg border border-slate-700 bg-slate-950 px-3 py-1 text-xs font-semibold text-slate-200">
          TLS Score: {data.score}/100
        </span>
      </div>

      {data.error ? (
        <div className="flex items-start gap-2.5 rounded-xl border border-rose-500/30 bg-rose-500/10 p-4 text-sm text-rose-200">
          <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0 text-rose-400" />
          <span>{data.error}</span>
        </div>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="rounded-xl border border-slate-800 bg-slate-950/60 p-4">
            <div className="text-xs text-slate-400">Certificate Status</div>
            <div className="mt-1 flex items-center gap-2 text-sm font-semibold text-emerald-300">
              <CheckCircle2 className="h-4 w-4" />
              {data.certificate_valid ? 'Valid & Trusted' : 'Invalid / Expired'}
            </div>
          </div>

          <div className="rounded-xl border border-slate-800 bg-slate-950/60 p-4">
            <div className="text-xs text-slate-400">Negotiated Protocol & Cipher</div>
            <div className="mt-1 font-mono text-sm text-white">
              {data.protocol_version ?? 'Unknown'}
            </div>
            <div className="mt-0.5 truncate font-mono text-xs text-slate-400">
              {data.cipher_suite ?? '—'}
            </div>
          </div>

          <div className="rounded-xl border border-slate-800 bg-slate-950/60 p-4">
            <div className="text-xs text-slate-400">Certificate Expiration</div>
            <div className="mt-1 text-sm font-medium text-white">
              {data.days_until_expiry !== null
                ? `${data.days_until_expiry} days remaining`
                : 'Unknown'}
            </div>
            <div className="mt-0.5 text-xs text-slate-400">
              Valid until: {data.valid_until ?? '—'}
            </div>
          </div>

          <div className="rounded-xl border border-slate-800 bg-slate-950/60 p-4">
            <div className="text-xs text-slate-400">Issuer</div>
            <div className="mt-1 break-words text-xs text-slate-200">{data.issuer ?? '—'}</div>
          </div>

          {data.san_domains.length > 0 && (
            <div className="rounded-xl border border-slate-800 bg-slate-950/60 p-4 sm:col-span-2">
              <div className="mb-2 text-xs text-slate-400">Subject Alternative Names (SANs)</div>
              <div className="flex flex-wrap gap-1.5">
                {data.san_domains.map((domain) => (
                  <span
                    key={domain}
                    className="rounded border border-slate-700 bg-slate-900 px-2 py-0.5 font-mono text-[11px] text-slate-300"
                  >
                    {domain}
                  </span>
                ))}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  )
}
