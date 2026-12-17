import { Link } from 'react-router-dom'
import {
  FileCode2,
  Lock,
  Network,
  Globe,
  Cookie,
  Bug,
  Bell,
  GitCompareArrows,
  FileDown,
  ArrowRight,
} from 'lucide-react'
import { motion } from 'framer-motion'
import { useAuth } from '../context/AuthContext'

const MODULES = [
  {
    title: 'HTTP Security Headers & 5-Stack Generator',
    tag: 'HEADERS',
    icon: FileCode2,
    color: 'text-sky-300 border-sky-400/35 bg-sky-500/15',
    desc: 'Audits HSTS, CSP, X-Frame-Options, X-Content-Type-Options, Referrer-Policy, Permissions-Policy, COOP/CORP, raw sanitized headers, and generates patches for Nginx, FastAPI, Express, Apache, and Cloudflare.',
  },
  {
    title: 'SSL / TLS 1.3 & X.509 Inspector',
    tag: 'TLS / PKI',
    icon: Lock,
    color: 'text-emerald-300 border-emerald-400/35 bg-emerald-500/15',
    desc: 'Inspects negotiated TLS version, AEAD cipher bit-strength (256-bit), certificate serial/version, issuer chain, searchable SAN directory, and accurate expiry lifecycle progress.',
  },
  {
    title: 'Passive API Endpoint Auditor',
    tag: 'API',
    icon: Network,
    color: 'text-violet-300 border-violet-400/35 bg-violet-500/15',
    desc: 'Checks HTTPS enforcement, CORS origin reflection/wildcards, OPTIONS allowed methods, Content-Type hygiene, Cache-Control no-store, RateLimit headers, and passive stack-trace leakage.',
  },
  {
    title: 'DNS & HTTPS Redirect Posture',
    tag: 'DNS',
    icon: Globe,
    color: 'text-cyan-300 border-cyan-400/35 bg-cyan-500/15',
    desc: 'Verifies clean 301/308 HTTP-to-HTTPS redirection alongside passive DNS-over-HTTPS verification of SPF, DMARC, and CAA records.',
  },
  {
    title: 'Cookie Security, SRI & Mixed Content',
    tag: 'HYGIENE',
    icon: Cookie,
    color: 'text-teal-300 border-teal-400/35 bg-teal-500/15',
    desc: 'Audits Set-Cookie Secure/HttpOnly/SameSite flags without storing secret values, detects mixed http:// assets, checks external CDN SRI hashes, and verifies /.well-known/security.txt.',
  },
  {
    title: 'OWASP Top 10 & CWE Triage Manager',
    tag: 'COMPLIANCE',
    icon: Bug,
    color: 'text-rose-300 border-rose-400/35 bg-rose-500/15',
    desc: 'Every finding maps to CWE IDs and OWASP Top 10 (2021) categories with persistent Open / Mitigated / Accepted triage and copy-ready server fixes.',
  },
  {
    title: '24/7 Watchlist & Webhook Alerts',
    tag: 'MONITORING',
    icon: Bell,
    color: 'text-amber-300 border-amber-400/35 bg-amber-500/15',
    desc: 'Automated background scheduler monitors authorized targets at custom intervals and dispatches Slack, Discord, or custom webhook alerts on score drops.',
  },
  {
    title: 'Security Diff & Regression Engine',
    tag: 'DIFF',
    icon: GitCompareArrows,
    color: 'text-cyan-300 border-cyan-400/35 bg-cyan-500/15',
    desc: 'Compare any two historical scans to pinpoint exact Resolved Findings (+Fixed), New Regressions (-New), and Header status changes.',
  },
  {
    title: 'Executive PDF, SARIF 2.1 & SVG Trust Badges',
    tag: 'REPORTING',
    icon: FileDown,
    color: 'text-emerald-300 border-emerald-400/35 bg-emerald-500/15',
    desc: 'Export boardroom-ready colored PDF reports, SARIF 2.1.0 for GitHub Code Scanning, CSV/Markdown/JSON, and embeddable live SVG security grade badges.',
  },
]

export function LandingFeaturesPage() {
  const { user } = useAuth()

  return (
    <div className="mx-auto max-w-7xl space-y-12 px-4 py-16 sm:px-6 lg:px-8">
      <div className="max-w-3xl space-y-4">
        <span className="inline-flex rounded-full border border-cyan-400/35 bg-cyan-500/10 px-3.5 py-1 font-mono text-xs font-bold uppercase tracking-widest text-cyan-200">
          9 Defensive Engines • 1 Unified Platform
        </span>
        <h1 className="bg-gradient-to-r from-white via-sky-200 to-emerald-300 bg-clip-text font-display text-4xl font-extrabold tracking-tight text-transparent sm:text-5xl">
          Deep Passive Telemetry Across Your Entire Web &amp; API Surface
        </h1>
        <p className="text-base leading-relaxed text-slate-300">
          Every module inside SecureScan PRO is engineered to deliver high-signal, actionable defensive intelligence without mutating state or sending exploit payloads.
        </p>
      </div>

      <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
        {MODULES.map((mod, idx) => {
          const Icon = mod.icon
          return (
            <motion.div
              key={mod.title}
              initial={{ opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: idx * 0.04 }}
              className="glass-panel glass-panel-hover flex flex-col justify-between rounded-3xl p-6"
            >
              <div>
                <div className="flex items-center justify-between">
                  <div className={`rounded-xl border p-2.5 ${mod.color}`}>
                    <Icon className="h-5 w-5" />
                  </div>
                  <span className="font-mono text-[10.5px] font-bold uppercase tracking-wider text-slate-400">
                    {mod.tag}
                  </span>
                </div>
                <h2 className="mt-4 font-display text-lg font-bold text-white">{mod.title}</h2>
                <p className="mt-2 text-[13.5px] leading-relaxed text-slate-300">{mod.desc}</p>
              </div>
            </motion.div>
          )
        })}
      </div>

      <div className="glass-panel flex flex-wrap items-center justify-between gap-6 rounded-3xl border border-cyan-400/30 p-8">
        <div>
          <h3 className="font-display text-2xl font-extrabold text-white">
            Experience All 9 Modules Live
          </h3>
          <p className="mt-1 text-sm text-slate-300">
            Launch SecureScan PRO and test with 1-click Demo Audits or your own authorized domain.
          </p>
        </div>
        <Link
          to={user ? '/dashboard' : '/login'}
          className="inline-flex items-center gap-2 rounded-2xl bg-gradient-to-r from-sky-400 via-cyan-400 to-emerald-400 px-6 py-3 text-sm font-extrabold text-slate-950"
        >
          Open Command Center <ArrowRight className="h-4 w-4" />
        </Link>
      </div>
    </div>
  )
}
