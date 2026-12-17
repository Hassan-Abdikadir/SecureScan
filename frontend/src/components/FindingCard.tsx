import { useState } from 'react'
import { ChevronDown, ChevronUp, Copy, Check, ExternalLink, Wrench } from 'lucide-react'
import { AnimatePresence, motion } from 'framer-motion'
import type { FindingItem, RecommendationItem } from '../types/scan'
import { SeverityBadge } from './SeverityBadge'

interface FindingCardProps {
  finding: FindingItem
  matchingRecommendation?: RecommendationItem
}

export function FindingCard({ finding, matchingRecommendation }: FindingCardProps) {
  const [expanded, setExpanded] = useState(false)
  const [copied, setCopied] = useState(false)

  const codeSnippet = finding.code_example ?? matchingRecommendation?.example

  const handleCopy = () => {
    if (!codeSnippet) return
    void navigator.clipboard.writeText(codeSnippet)
    setCopied(true)
    setTimeout(() => setCopied(false), 1800)
  }

  return (
    <div className="group rounded-2xl border border-white/[0.1] bg-[#0b1224]/90 p-5 transition-all duration-200 hover:border-cyan-400/40 hover:bg-[#0f1830]">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-2.5">
          <SeverityBadge severity={finding.severity} />
          <h4 className="font-display text-[15px] font-bold text-white group-hover:text-cyan-100">
            {finding.title}
          </h4>
        </div>
        <div className="flex flex-wrap items-center gap-1.5">
          {finding.cwe_id && (
            <span className="rounded-md border border-violet-400/35 bg-violet-500/15 px-2 py-0.5 font-mono text-[10.5px] font-bold text-violet-200">
              {finding.cwe_id}
            </span>
          )}
          {finding.owasp_category && (
            <span className="rounded-md border border-sky-400/30 bg-sky-500/10 px-2 py-0.5 font-mono text-[10.5px] font-semibold text-sky-200">
              {finding.owasp_category.split(' ')[0]}
            </span>
          )}
        </div>
      </div>

      {finding.evidence && (
        <p className="mt-2 font-mono text-[12.5px] text-cyan-300">{finding.evidence}</p>
      )}

      <div className="mt-3">
        <button
          type="button"
          onClick={() => setExpanded((v) => !v)}
          className="inline-flex items-center gap-1.5 rounded-lg border border-cyan-400/35 bg-cyan-500/15 px-3 py-1.5 text-xs font-semibold text-cyan-200 transition hover:border-cyan-300/60 hover:bg-cyan-500/25"
        >
          <Wrench className="h-3.5 w-3.5" />
          {expanded ? 'Hide Remediation' : 'View Remediation'}
          {expanded ? <ChevronUp className="h-3.5 w-3.5" /> : <ChevronDown className="h-3.5 w-3.5" />}
        </button>
      </div>

      <p className="mt-3 text-[13.5px] leading-relaxed text-slate-300">{finding.description}</p>

      <AnimatePresence>
        {expanded && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            transition={{ duration: 0.22 }}
            className="overflow-hidden"
          >
            <div className="mt-3.5 space-y-3 rounded-xl border border-emerald-500/30 bg-slate-950/95 p-4">
              <div className="font-display text-[13px] font-bold text-emerald-300">
                Recommended Defensive Action
              </div>
              <p className="text-[13px] leading-relaxed text-slate-200">
                {finding.recommendation}
              </p>

              {codeSnippet && (
                <div className="relative">
                  <pre className="overflow-x-auto rounded-lg border border-white/[0.1] bg-[#040710] p-3.5 pr-11 font-mono text-xs leading-relaxed text-emerald-300">
                    {codeSnippet}
                  </pre>
                  <button
                    type="button"
                    onClick={handleCopy}
                    title="Copy configuration snippet"
                    className="absolute right-2.5 top-2.5 rounded-md border border-white/15 bg-slate-900 p-1.5 text-slate-300 transition hover:border-emerald-400/50 hover:text-emerald-300"
                  >
                    {copied ? (
                      <Check className="h-4 w-4 text-emerald-400" />
                    ) : (
                      <Copy className="h-4 w-4" />
                    )}
                  </button>
                </div>
              )}

              {finding.reference && (
                <a
                  href={finding.reference}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1.5 font-mono text-xs text-cyan-300 hover:underline"
                >
                  OWASP Security Reference <ExternalLink className="h-3.5 w-3.5" />
                </a>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}
