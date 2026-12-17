import { useState, type FormEvent } from 'react'
import { Github, Sparkles, CheckCircle2, Send, Code2 } from 'lucide-react'

export function LandingAboutPage() {
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [message, setMessage] = useState('')
  const [sent, setSent] = useState(false)

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault()
    setSent(true)
    setName('')
    setEmail('')
    setMessage('')
  }

  return (
    <div className="mx-auto max-w-6xl space-y-12 px-4 py-16 sm:px-6 lg:px-8">
      {/* Founder / Creator Spotlight */}
      <div className="glass-panel relative overflow-hidden rounded-3xl border border-cyan-400/35 p-8 sm:p-10">
        <div className="pointer-events-none absolute -right-24 -top-24 h-72 w-72 rounded-full bg-cyan-500/15 blur-3xl" />
        <div className="relative grid items-center gap-8 lg:grid-cols-12">
          <div className="space-y-4 lg:col-span-7">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-400/35 bg-emerald-500/15 px-3.5 py-1 font-mono text-xs font-bold uppercase tracking-widest text-emerald-200">
              <Sparkles className="h-3.5 w-3.5" /> Creator Spotlight
            </span>
            <h1 className="bg-gradient-to-r from-white via-sky-200 to-emerald-300 bg-clip-text font-display text-4xl font-extrabold tracking-tight text-transparent">
              Hassan Abdikadir
            </h1>
            <p className="font-mono text-xs font-semibold uppercase tracking-wider text-cyan-300">
              Full-Stack Systems &amp; Defensive Security Engineer
            </p>
            <p className="text-[15px] leading-relaxed text-slate-300">
              SecureScan PRO was architected and engineered by <strong className="text-white">Hassan Abdikadir</strong> to empower developers, DevSecOps teams, and organizations with clear, accessible, and strictly defensive security visibility across modern web applications and APIs.
            </p>
            <div className="flex flex-wrap gap-3 pt-2">
              <a
                href="https://github.com/Hassan-Abdikadir/SecureScan"
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-sky-400 via-cyan-400 to-emerald-400 px-5 py-2.5 text-xs font-bold text-slate-950"
              >
                <Github className="h-4 w-4" /> GitHub Repository
              </a>
              <a
                href="https://github.com/Hassan-Abdikadir"
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-2 rounded-xl border border-white/15 bg-slate-900/90 px-5 py-2.5 text-xs font-bold text-white hover:border-cyan-400/50"
              >
                <Code2 className="h-4 w-4 text-cyan-300" /> @Hassan-Abdikadir
              </a>
            </div>
          </div>

          <div className="lg:col-span-5">
            <div className="overflow-hidden rounded-2xl border border-cyan-400/30 shadow-[0_24px_65px_-20px_rgba(6,182,212,0.45)]">
              <img
                src="/images/SecureScan.png"
                alt="SecureScan PRO by Hassan Abdikadir"
                className="w-full object-cover"
              />
            </div>
          </div>
        </div>
      </div>

      {/* Tech Stack + Contact Form */}
      <div className="grid gap-6 lg:grid-cols-12">
        <div className="glass-panel rounded-3xl p-7 lg:col-span-5">
          <h2 className="font-display text-xl font-bold text-white">Platform Architecture</h2>
          <p className="mt-1 text-xs text-slate-300">
            Production-grade full-stack engineering powering SecureScan PRO
          </p>
          <div className="mt-5 space-y-2.5 font-mono text-xs">
            {[
              { k: 'Frontend', v: 'React 18 + TypeScript + Vite' },
              { k: 'UI & Motion', v: 'Tailwind CSS + Framer Motion + Recharts' },
              { k: 'Backend', v: 'Python + FastAPI + Async HTTPX' },
              { k: 'Database', v: 'SQLAlchemy 2 (SQLite / Supabase Postgres)' },
              { k: 'Deployment', v: 'Vercel Serverless + Docker Compose' },
              { k: 'Standards', v: 'OWASP Top 10, CWE, SARIF 2.1.0' },
            ].map((row) => (
              <div
                key={row.k}
                className="flex items-center justify-between rounded-xl border border-white/[0.08] bg-slate-950/75 px-3.5 py-2.5"
              >
                <span className="text-slate-400">{row.k}</span>
                <span className="font-semibold text-cyan-300">{row.v}</span>
              </div>
            ))}
          </div>
        </div>

        <form onSubmit={handleSubmit} className="glass-panel space-y-4 rounded-3xl p-7 lg:col-span-7">
          <h2 className="font-display text-xl font-bold text-white">
            Request Enterprise Demo or Contact Hassan
          </h2>
          <p className="text-xs text-slate-300">
            Interested in custom integrations, enterprise deployment, or security collaboration? Send a message below.
          </p>

          <div className="grid gap-3 sm:grid-cols-2">
            <input
              type="text"
              required
              placeholder="Your Name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="rounded-xl border border-white/15 bg-[#060b18] px-4 py-2.5 text-sm text-white placeholder-slate-400 focus:border-cyan-400/60 focus:outline-none"
            />
            <input
              type="email"
              required
              placeholder="Your Email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="rounded-xl border border-white/15 bg-[#060b18] px-4 py-2.5 text-sm text-white placeholder-slate-400 focus:border-cyan-400/60 focus:outline-none"
            />
          </div>

          <textarea
            rows={4}
            required
            placeholder="Tell us about your authorized web apps, APIs, or deployment needs..."
            value={message}
            onChange={(e) => setMessage(e.target.value)}
            className="w-full rounded-xl border border-white/15 bg-[#060b18] p-4 text-sm text-white placeholder-slate-400 focus:border-cyan-400/60 focus:outline-none"
          />

          {sent && (
            <div className="flex items-center gap-2 rounded-xl border border-emerald-400/40 bg-emerald-500/15 p-3 text-xs font-semibold text-emerald-200">
              <CheckCircle2 className="h-4 w-4 text-emerald-300" />
              Message received! Thank you for reaching out to Hassan Abdikadir.
            </div>
          )}

          <button
            type="submit"
            className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-sky-400 via-cyan-400 to-emerald-400 px-6 py-3 text-xs font-bold text-slate-950"
          >
            <Send className="h-4 w-4" /> Send Message
          </button>
        </form>
      </div>
    </div>
  )
}
