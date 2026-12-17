import { motion } from 'framer-motion'

interface ScoreGaugeProps {
  score: number
  grade: string
  label?: string
}

export function ScoreGauge({ score, grade, label = 'Security Score' }: ScoreGaugeProps) {
  const clamped = Math.max(0, Math.min(100, score))
  const radius = 44
  const circumference = 2 * Math.PI * radius
  const dashOffset = circumference - (clamped / 100) * circumference

  const strokeColor =
    clamped >= 85
      ? '#10b981'
      : clamped >= 70
        ? '#38bdf8'
        : clamped >= 55
          ? '#f59e0b'
          : '#f43f5e'

  const glowClass =
    clamped >= 85
      ? 'drop-shadow-[0_0_14px_rgba(16,185,129,0.55)]'
      : clamped >= 70
        ? 'drop-shadow-[0_0_14px_rgba(56,189,248,0.5)]'
        : clamped >= 55
          ? 'drop-shadow-[0_0_14px_rgba(245,158,11,0.5)]'
          : 'drop-shadow-[0_0_14px_rgba(244,63,94,0.55)]'

  return (
    <div className="flex flex-col items-center justify-center">
      <div className="relative h-36 w-36">
        <svg className="h-full w-full -rotate-90" viewBox="0 0 100 100">
          <circle
            cx="50"
            cy="50"
            r={radius}
            fill="none"
            stroke="rgba(30, 41, 59, 0.85)"
            strokeWidth="8"
          />
          <motion.circle
            cx="50"
            cy="50"
            r={radius}
            fill="none"
            stroke={strokeColor}
            strokeWidth="8"
            strokeLinecap="round"
            strokeDasharray={circumference}
            initial={{ strokeDashoffset: circumference }}
            animate={{ strokeDashoffset: dashOffset }}
            transition={{ duration: 0.9, ease: 'easeOut' }}
            className={glowClass}
          />
        </svg>
        <div className="absolute inset-0 flex flex-col items-center justify-center">
          <span className="text-4xl font-extrabold tracking-tight text-white">{grade}</span>
          <span className="font-mono text-xs font-semibold text-slate-400">{clamped}/100</span>
        </div>
      </div>
      <span className="mt-2 font-mono text-[11px] font-semibold uppercase tracking-widest text-slate-400">
        {label}
      </span>
    </div>
  )
}
