import { ShieldCheck, Lock, EyeOff, Server, CheckCircle2 } from 'lucide-react'

export function LandingSecurityPage() {
  const pillars = [
    {
      icon: ShieldCheck,
      title: '100% Passive, Zero-Intrusion Methodology',
      desc: 'SecureScan only performs standard HTTP GET/OPTIONS requests, TLS handshakes, and DNS-over-HTTPS lookups. It never injects exploit payloads, never brute-forces credentials, and never mutates target state.',
    },
    {
      icon: Lock,
      title: 'Built-In SSRF & Private Network Guardrails',
      desc: 'Loopback, link-local, RFC 1918 private IPs, and embedded URL credentials are blocked at the URL validator layer by default, plus optional Strict Authorized Domain Allowlist enforcement.',
    },
    {
      icon: EyeOff,
      title: 'Privacy-First Cookie & Token Hygiene',
      desc: 'Set-Cookie values are automatically redacted before storage — SecureScan only inspects defensive flags (Secure, HttpOnly, SameSite). Developer API keys are stored strictly as SHA-256 hashes.',
    },
    {
      icon: Server,
      title: 'SOC 2 Audit Trail & Row-Level Security',
      desc: 'Every scan, allowlist change, and API key action is recorded in an immutable audit log, and all Supabase PostgreSQL tables ship with Row-Level Security (RLS) enabled.',
    },
  ]

  return (
    <div className="mx-auto max-w-5xl space-y-12 px-4 py-16 sm:px-6 lg:px-8">
      <div className="space-y-4">
        <span className="inline-flex rounded-full border border-emerald-400/35 bg-emerald-500/15 px-3.5 py-1 font-mono text-xs font-bold uppercase tracking-widest text-emerald-200">
          Defensive Ethics &amp; Architecture
        </span>
        <h1 className="bg-gradient-to-r from-white via-emerald-200 to-cyan-300 bg-clip-text font-display text-4xl font-extrabold tracking-tight text-transparent sm:text-5xl">
          Built Strictly for Authorized Defensive Security
        </h1>
        <p className="text-base leading-relaxed text-slate-300">
          Security tools must be trustworthy by design. SecureScan PRO enforces explicit ownership confirmation on every assessment and aligns with OWASP &amp; CWE industry standards.
        </p>
      </div>

      <div className="grid gap-6 md:grid-cols-2">
        {pillars.map((p) => {
          const Icon = p.icon
          return (
            <div key={p.title} className="glass-panel rounded-3xl p-7">
              <div className="inline-flex rounded-xl border border-emerald-400/35 bg-emerald-500/15 p-3 text-emerald-300">
                <Icon className="h-5 w-5" />
              </div>
              <h2 className="mt-4 font-display text-lg font-bold text-white">{p.title}</h2>
              <p className="mt-2 text-sm leading-relaxed text-slate-300">{p.desc}</p>
            </div>
          )
        })}
      </div>

      <div className="glass-panel rounded-3xl border border-cyan-400/30 p-8">
        <h3 className="font-display text-xl font-bold text-white">Standards &amp; Compliance Mapping</h3>
        <div className="mt-4 grid gap-3 sm:grid-cols-2">
          {[
            'OWASP Top 10 (2021) Category Mapping',
            'MITRE CWE Vulnerability Classification',
            'OWASP Secure Headers Project Baseline',
            'RFC 8996 Modern TLS 1.2 / 1.3 Guidelines',
            'RFC 9116 /.well-known/security.txt Verification',
            'SARIF 2.1.0 GitHub Code Scanning Export',
          ].map((item) => (
            <div key={item} className="flex items-center gap-2.5 text-sm text-slate-200">
              <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-400" />
              <span>{item}</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}
