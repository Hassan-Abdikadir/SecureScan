import type { CheckStatus, Severity } from '../types/scan'
import { cn } from '../lib/cn'

const SEVERITY_STYLES: Record<Severity, string> = {
  critical: 'bg-rose-500/15 text-rose-300 border-rose-500/40 shadow-[0_0_12px_-3px_rgba(244,63,94,0.45)]',
  high: 'bg-orange-500/15 text-orange-300 border-orange-500/40',
  medium: 'bg-amber-500/15 text-amber-300 border-amber-500/40',
  low: 'bg-sky-500/15 text-sky-300 border-sky-500/40',
  info: 'bg-slate-500/15 text-slate-300 border-slate-500/35',
}

const STATUS_STYLES: Record<CheckStatus, string> = {
  pass: 'bg-emerald-500/15 text-emerald-300 border-emerald-500/40',
  warn: 'bg-amber-500/15 text-amber-300 border-amber-500/40',
  fail: 'bg-rose-500/15 text-rose-300 border-rose-500/40',
  info: 'bg-slate-500/15 text-slate-300 border-slate-500/35',
}

export function SeverityBadge({ severity }: { severity: Severity }) {
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 font-mono text-[11px] font-semibold uppercase tracking-wider',
        SEVERITY_STYLES[severity],
      )}
    >
      <span className="h-1.5 w-1.5 rounded-full bg-current" />
      {severity}
    </span>
  )
}

export function StatusBadge({ status }: { status: CheckStatus }) {
  return (
    <span
      className={cn(
        'inline-flex items-center rounded-full border px-2.5 py-0.5 font-mono text-[11px] font-semibold uppercase tracking-wider',
        STATUS_STYLES[status],
      )}
    >
      {status}
    </span>
  )
}
