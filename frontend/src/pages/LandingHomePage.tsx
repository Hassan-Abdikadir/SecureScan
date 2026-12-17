import { useState } from 'react'
import { Link } from 'react-router-dom'
import {
  ArrowRight,
  ShieldCheck,
  Lock,
  FileCode2,
  Network,
  Bell,
  FileDown,
  GitCompareArrows,
  Radar,
  CheckCircle2,
  AlertTriangle,
  Sparkles,
  Github,
  Terminal,
} from 'lucide-react'
import { motion } from 'framer-motion'
import { useLang } from '../context/LanguageContext'
import { useAuth } from '../context/AuthContext'
import { cn } from '../lib/cn'

export function LandingHomePage() {
  const { lang } = useLang()
  const { user } = useAuth()
  const [mousePos, setMousePos] = useState({ x: 50, y: 20 })
  const [postureMode, setPostureMode] = useState<'before' | 'after'>('after')

  const isSo = lang === 'so'
  const appDest = user ? '/dashboard' : '/login'

  const beforeAfterData =
    postureMode === 'before'
      ? {
          grade: 'D',
          score: 54,
          color: '#f43f5e',
          badge: 'bg-rose-500/15 text-rose-300 border-rose-400/40',
          rows: [
            { k: 'Strict-Transport-Security', st: 'FAIL', cls: 'bg-rose-500/15 text-rose-300' },
            { k: 'Content-Security-Policy', st: 'FAIL', cls: 'bg-rose-500/15 text-rose-300' },
            { k: 'TLS 1.1 Legacy Cipher', st: 'WARN', cls: 'bg-amber-500/15 text-amber-300' },
            { k: 'CORS Wildcard (*)', st: 'FAIL', cls: 'bg-rose-500/15 text-rose-300' },
            { k: 'Server Banner Leak', st: 'WARN', cls: 'bg-amber-500/15 text-amber-300' },
          ],
        }
      : {
          grade: 'A+',
          score: 98,
          color: '#10b981',
          badge: 'bg-emerald-500/15 text-emerald-300 border-emerald-400/40',
          rows: [
            { k: 'Strict-Transport-Security', st: 'PASS', cls: 'bg-emerald-500/15 text-emerald-300' },
            { k: 'Content-Security-Policy', st: 'PASS', cls: 'bg-emerald-500/15 text-emerald-300' },
            { k: 'TLSv1.3 • AEAD_AES_256', st: 'PASS', cls: 'bg-emerald-500/15 text-emerald-300' },
            { k: 'Strict Origin Allowlist', st: 'PASS', cls: 'bg-emerald-500/15 text-emerald-300' },
            { k: 'Zero Banner Disclosure', st: 'PASS', cls: 'bg-emerald-500/15 text-emerald-300' },
          ],
        }

  const radius = 42
  const circumference = 2 * Math.PI * radius
  const dashOffset = circumference - (beforeAfterData.score / 100) * circumference

  return (
    <div
      onMouseMove={(e) => {
        const rect = e.currentTarget.getBoundingClientRect()
        setMousePos({
          x: ((e.clientX - rect.left) / rect.width) * 100,
          y: ((e.clientY - rect.top) / rect.height) * 100,
        })
      }}
      className="relative overflow-hidden"
    >
      {/* Dynamic Mouse-Tracking Spotlight */}
      <div
        className="pointer-events-none fixed inset-0 z-0 opacity-60 transition-opacity duration-500"
        style={{
          background: `radial-gradient(600px circle at ${mousePos.x}% ${mousePos.y}%, rgba(6, 182, 212, 0.11), transparent 65%)`,
        }}
      />

      {/* ================= HERO SECTION ================= */}
      <section className="relative z-10 mx-auto max-w-7xl px-4 pb-20 pt-14 sm:px-6 lg:px-8 lg:pt-20">
        <div className="grid items-center gap-12 lg:grid-cols-12">
          {/* Left Hero Copy */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.45 }}
            className="space-y-6 lg:col-span-6"
          >
            <div className="inline-flex items-center gap-2 rounded-full border border-cyan-400/35 bg-cyan-500/10 px-4 py-1.5 font-mono text-xs font-bold uppercase tracking-widest text-cyan-200">
              <span className="relative flex h-2 w-2">
                <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-75" />
                <span className="relative inline-flex h-2 w-2 rounded-full bg-emerald-400" />
              </span>
              {isSo
                ? 'DIFAAC • ZERO-INTRUSION • OWASP & CWE'
                : 'DEFENSIVE • ZERO-INTRUSION • OWASP & CWE'}
            </div>

            <h1 className="font-display text-4xl font-extrabold leading-[1.08] tracking-tight text-white sm:text-5xl lg:text-[54px]">
              {isSo ? (
                <>
                  Baar, Falanqee &amp;{' '}
                  <span className="bg-gradient-to-r from-sky-300 via-cyan-300 to-emerald-400 bg-clip-text text-transparent">
                    Adkee Amniga
                  </span>{' '}
                  Web &amp; API-gaaga.
                </>
              ) : (
                <>
                  Audit Every Header, Cert &amp; API —{' '}
                  <span className="bg-gradient-to-r from-sky-300 via-cyan-300 to-emerald-400 bg-clip-text text-transparent">
                    Zero Intrusion.
                  </span>
                </>
              )}
            </h1>

            <p className="max-w-xl text-base leading-relaxed text-slate-300">
              {isSo
                ? 'SecureScan PRO waa platform casri ah oo loogu talagalay baaritaanka passive-ka ah ee HTTP Security Headers, SSL/TLS, API endpoints, DNS/SPF/DMARC, Cookies, iyo kormeerka 24/7 — iyadoo wata warbixinno Executive PDF iyo 5-Stack Hardening Code.'
                : 'SecureScan PRO is a next-generation passive defensive security platform for inspecting HTTP security headers, SSL/TLS certificates, API endpoints, DNS posture, Cookies/SRI, and 24/7 monitoring — complete with Executive PDF reports and 5-Stack hardening code.'}
            </p>

            <div className="flex flex-wrap items-center gap-3.5 pt-2">
              <Link
                to={appDest}
                className="group inline-flex items-center gap-2.5 rounded-2xl bg-gradient-to-r from-sky-400 via-cyan-400 to-emerald-400 px-6 py-3.5 text-sm font-extrabold text-slate-950 shadow-[0_0_36px_-6px_rgba(6,182,212,0.85)] transition hover:scale-[1.02] hover:brightness-110"
              >
                <Radar className="h-4 w-4 transition-transform group-hover:rotate-45" />
                {isSo ? 'Fur Command Center' : 'Launch Command Center'}
                <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
              </Link>
              <Link
                to="/features"
                className="inline-flex items-center gap-2 rounded-2xl border border-white/15 bg-slate-900/80 px-6 py-3.5 text-sm font-bold text-slate-100 transition hover:border-cyan-400/50 hover:bg-slate-800"
              >
                {isSo ? 'Eeg Awoodaha' : 'Explore Capabilities'}
              </Link>
            </div>

            <div className="flex flex-wrap items-center gap-5 pt-3 font-mono text-xs text-slate-400">
              <span className="inline-flex items-center gap-1.5">
                <CheckCircle2 className="h-4 w-4 text-emerald-400" /> 9 Security Modules
              </span>
              <span className="inline-flex items-center gap-1.5">
                <CheckCircle2 className="h-4 w-4 text-cyan-400" /> SARIF 2.1 &amp; PDF Export
              </span>
              <span className="inline-flex items-center gap-1.5">
                <CheckCircle2 className="h-4 w-4 text-violet-400" /> 24/7 Webhook Alerts
              </span>
            </div>
          </motion.div>

          {/* Right: Live Interactive 3D Telemetry Showcase Card */}
          <motion.div
            initial={{ opacity: 0, scale: 0.96, y: 18 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            transition={{ duration: 0.55, delay: 0.1 }}
            className="lg:col-span-6"
          >
            <div className="glass-panel relative overflow-hidden rounded-3xl border border-cyan-400/30 p-6 shadow-[0_30px_90px_-25px_rgba(6,182,212,0.45)]">
              <div className="pointer-events-none absolute -right-16 -top-16 h-52 w-52 rounded-full bg-emerald-500/20 blur-3xl" />

              {/* Brand Banner Preview */}
              <div className="mb-5 overflow-hidden rounded-2xl border border-white/10">
                <img
                  src="/images/SecureScan.png"
                  alt="SecureScan PRO Showcase"
                  className="w-full object-cover"
                />
              </div>

              {/* Live Telemetry Strip */}
              <div className="grid grid-cols-3 gap-3 font-mono">
                <div className="rounded-xl border border-emerald-400/30 bg-emerald-500/10 p-3">
                  <div className="text-[10px] uppercase text-emerald-300">Posture Grade</div>
                  <div className="mt-1 text-xl font-extrabold text-white">A+ • 96</div>
                </div>
                <div className="rounded-xl border border-cyan-400/30 bg-cyan-500/10 p-3">
                  <div className="text-[10px] uppercase text-cyan-300">Transport</div>
                  <div className="mt-1 text-xl font-extrabold text-white">TLS 1.3</div>
                </div>
                <div className="rounded-xl border border-violet-400/30 bg-violet-500/10 p-3">
                  <div className="text-[10px] uppercase text-violet-300">Compliance</div>
                  <div className="mt-1 text-xl font-extrabold text-white">OWASP</div>
                </div>
              </div>
            </div>
          </motion.div>
        </div>
      </section>

      {/* ================= ASYMMETRIC BENTO GRID ================= */}
      <section className="relative z-10 mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
        <div className="mb-12 max-w-2xl">
          <span className="font-mono text-xs font-bold uppercase tracking-widest text-cyan-300">
            {isSo ? 'QAAB-DHISMEEDKA AWOODAHA' : 'ENGINEERED FOR PRECISION'}
          </span>
          <h2 className="mt-2 font-display text-3xl font-extrabold tracking-tight text-white sm:text-4xl">
            {isSo
              ? 'Wax Walba oo Aad Uga Baahan Tahay Difaac Casri ah'
              : 'Everything You Need for Modern Defensive Security'}
          </h2>
        </div>

        <div className="grid gap-5 md:grid-cols-12">
          {/* Bento 1 (Large): HTTP Headers + 5-Stack Generator */}
          <div className="glass-panel glass-panel-hover rounded-3xl p-7 md:col-span-7">
            <div className="flex items-center gap-2.5">
              <div className="rounded-xl border border-sky-400/35 bg-sky-500/15 p-2.5 text-sky-300">
                <FileCode2 className="h-5 w-5" />
              </div>
              <span className="font-mono text-xs font-bold uppercase tracking-wider text-sky-300">
                5-Stack Hardening Engine
              </span>
            </div>
            <h3 className="mt-4 font-display text-2xl font-bold text-white">
              HTTP Security Headers &amp; Auto-Generated Server Configs
            </h3>
            <p className="mt-2 text-sm leading-relaxed text-slate-300">
              Audits HSTS, CSP, XFO, CORP, COOP, Referrer-Policy, Permissions-Policy, and server leaks — then generates exact copy-ready patches for Nginx, FastAPI, Express, Apache, and Cloudflare.
            </p>
            <pre className="mt-5 overflow-x-auto rounded-xl border border-white/10 bg-[#040710] p-4 font-mono text-xs text-emerald-300">
{`add_header Strict-Transport-Security "max-age=31536000; preload" always;
add_header Content-Security-Policy "default-src 'self'; object-src 'none'" always;
server_tokens off;`}
            </pre>
          </div>

          {/* Bento 2: SSL/TLS & Certificate Radar */}
          <div className="glass-panel glass-panel-hover rounded-3xl p-7 md:col-span-5">
            <div className="flex items-center gap-2.5">
              <div className="rounded-xl border border-emerald-400/35 bg-emerald-500/15 p-2.5 text-emerald-300">
                <Lock className="h-5 w-5" />
              </div>
              <span className="font-mono text-xs font-bold uppercase tracking-wider text-emerald-300">
                X.509 &amp; TLS 1.3
              </span>
            </div>
            <h3 className="mt-4 font-display text-2xl font-bold text-white">
              SSL / TLS &amp; Expiry Intelligence
            </h3>
            <p className="mt-2 text-sm leading-relaxed text-slate-300">
              Inspects negotiated ciphers (256-bit AEAD), issuer chain, SAN domains, and tracks exact certificate lifespan before outages happen.
            </p>
            <div className="mt-5 space-y-2.5 rounded-2xl border border-white/10 bg-slate-950/75 p-4 font-mono text-xs">
              <div className="flex justify-between">
                <span className="text-slate-300">Protocol</span>
                <span className="font-bold text-emerald-300">TLSv1.3 • 256-bit</span>
              </div>
              <div className="h-2 w-full overflow-hidden rounded-full bg-slate-800">
                <div className="h-full w-4/5 rounded-full bg-gradient-to-r from-sky-400 to-emerald-400" />
              </div>
              <div className="flex justify-between text-[11px] text-slate-400">
                <span>AEAD Verified</span>
                <span>248 days left</span>
              </div>
            </div>
          </div>

          {/* Bento 3: API Endpoints & Web Hygiene */}
          <div className="glass-panel glass-panel-hover rounded-3xl p-6 md:col-span-4">
            <div className="inline-flex rounded-xl border border-violet-400/35 bg-violet-500/15 p-2.5 text-violet-300">
              <Network className="h-5 w-5" />
            </div>
            <h3 className="mt-4 font-display text-lg font-bold text-white">
              API, DNS &amp; Cookie Hygiene
            </h3>
            <p className="mt-2 text-[13.5px] leading-relaxed text-slate-300">
              Checks CORS wildcards, OPTIONS methods, rate-limit headers, stack-trace leaks, SPF/DMARC/CAA, Cookies, Mixed Content, and SRI.
            </p>
          </div>

          {/* Bento 4: 24/7 Watchlist & Webhooks */}
          <div className="glass-panel glass-panel-hover rounded-3xl p-6 md:col-span-4">
            <div className="inline-flex rounded-xl border border-cyan-400/35 bg-cyan-500/15 p-2.5 text-cyan-300">
              <Bell className="h-5 w-5" />
            </div>
            <h3 className="mt-4 font-display text-lg font-bold text-white">
              24/7 Watchlist &amp; Webhooks
            </h3>
            <p className="mt-2 text-[13.5px] leading-relaxed text-slate-300">
              Continuous background monitoring with instant Slack, Discord, or custom webhook alerts whenever a score drops below your threshold.
            </p>
          </div>

          {/* Bento 5: Security Diff, SARIF & Executive PDF */}
          <div className="glass-panel glass-panel-hover rounded-3xl p-6 md:col-span-4">
            <div className="inline-flex rounded-xl border border-amber-400/35 bg-amber-500/15 p-2.5 text-amber-300">
              <FileDown className="h-5 w-5" />
            </div>
            <h3 className="mt-4 font-display text-lg font-bold text-white">
              Executive PDF, SARIF &amp; Diffs
            </h3>
            <p className="mt-2 text-[13.5px] leading-relaxed text-slate-300">
              Boardroom-ready colored PDF reports, SARIF 2.1.0 for GitHub Code Scanning, Security Diff (`+Fixed / -New`), and live SVG trust badges.
            </p>
          </div>
        </div>
      </section>

      {/* ================= INTERACTIVE BEFORE & AFTER HARDENING ================= */}
      <section className="relative z-10 mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
        <div className="glass-panel rounded-3xl p-7 sm:p-10">
          <div className="grid items-center gap-10 lg:grid-cols-12">
            <div className="space-y-4 lg:col-span-5">
              <span className="inline-flex items-center gap-1.5 font-mono text-xs font-bold uppercase tracking-widest text-emerald-300">
                <GitCompareArrows className="h-4 w-4" /> Interactive Hardening Impact
              </span>
              <h2 className="font-display text-3xl font-extrabold text-white">
                See Your Posture Transform in Minutes
              </h2>
              <p className="text-sm leading-relaxed text-slate-300">
                Toggle between an unhardened deployment and a SecureScan-remediated production configuration to see how CWE/OWASP fixes elevate your grade.
              </p>

              <div className="inline-flex rounded-2xl border border-white/15 bg-slate-950/90 p-1.5 font-mono text-xs">
                <button
                  type="button"
                  onClick={() => setPostureMode('before')}
                  className={cn(
                    'inline-flex items-center gap-1.5 rounded-xl px-4 py-2 font-bold transition',
                    postureMode === 'before'
                      ? 'bg-rose-500/20 text-rose-200 ring-1 ring-rose-400/45'
                      : 'text-slate-400 hover:text-white',
                  )}
                >
                  <AlertTriangle className="h-3.5 w-3.5" /> Before (Grade D)
                </button>
                <button
                  type="button"
                  onClick={() => setPostureMode('after')}
                  className={cn(
                    'inline-flex items-center gap-1.5 rounded-xl px-4 py-2 font-bold transition',
                    postureMode === 'after'
                      ? 'bg-emerald-500/20 text-emerald-200 ring-1 ring-emerald-400/45'
                      : 'text-slate-400 hover:text-white',
                  )}
                >
                  <ShieldCheck className="h-3.5 w-3.5" /> After (Grade A+)
                </button>
              </div>
            </div>

            <div className="lg:col-span-7">
              <div className="grid items-center gap-6 rounded-2xl border border-white/10 bg-slate-950/80 p-6 sm:grid-cols-12">
                <div className="flex flex-col items-center justify-center sm:col-span-4">
                  <div className="relative h-32 w-32">
                    <svg className="h-full w-full -rotate-90" viewBox="0 0 100 100">
                      <circle cx="50" cy="50" r={radius} fill="none" stroke="#1e293b" strokeWidth="8" />
                      <motion.circle
                        cx="50"
                        cy="50"
                        r={radius}
                        fill="none"
                        stroke={beforeAfterData.color}
                        strokeWidth="8"
                        strokeLinecap="round"
                        strokeDasharray={circumference}
                        animate={{ strokeDashoffset: dashOffset }}
                        transition={{ duration: 0.65, ease: 'easeOut' }}
                      />
                    </svg>
                    <div className="absolute inset-0 flex flex-col items-center justify-center">
                      <span className="font-display text-3xl font-extrabold text-white">
                        {beforeAfterData.grade}
                      </span>
                      <span className="font-mono text-xs text-slate-300">
                        {beforeAfterData.score}/100
                      </span>
                    </div>
                  </div>
                </div>

                <div className="divide-y divide-white/[0.08] font-mono text-xs sm:col-span-8">
                  {beforeAfterData.rows.map((r) => (
                    <div key={r.k} className="flex items-center justify-between py-2.5">
                      <span className="text-slate-200">{r.k}</span>
                      <span className={cn('rounded-md px-2.5 py-0.5 text-[10px] font-bold', r.cls)}>
                        {r.st}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ================= 3-STEP KINETIC PIPELINE ================= */}
      <section className="relative z-10 mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
        <div className="mb-10 text-center">
          <span className="font-mono text-xs font-bold uppercase tracking-widest text-emerald-300">
            SCAN • ANALYZE • SECURE
          </span>
          <h2 className="mt-2 font-display text-3xl font-extrabold text-white">
            How SecureScan Protects Your Stack
          </h2>
        </div>

        <div className="grid gap-6 md:grid-cols-3">
          {[
            {
              step: '01',
              title: 'Authorized Passive Scan',
              desc: 'Verify ownership, run non-intrusive GET/OPTIONS & TLS handshakes with built-in SSRF protection.',
            },
            {
              step: '02',
              title: 'OWASP & CWE Telemetry',
              desc: 'Every missing header, weak cipher, CORS wildcard, or cookie gap is scored and mapped to CWE & OWASP Top 10.',
            },
            {
              step: '03',
              title: 'Deploy & Monitor 24/7',
              desc: 'Copy 5-stack server patches, export Executive PDF / SARIF reports, and watch for regressions automatically.',
            },
          ].map((item) => (
            <div key={item.step} className="glass-panel glass-panel-hover rounded-3xl p-7">
              <div className="font-mono text-3xl font-extrabold text-cyan-400/80">{item.step}</div>
              <h3 className="mt-3 font-display text-xl font-bold text-white">{item.title}</h3>
              <p className="mt-2 text-sm leading-relaxed text-slate-300">{item.desc}</p>
            </div>
          ))}
        </div>
      </section>

      {/* ================= TELEMETRY BENCHMARKS STRIP ================= */}
      <section className="relative z-10 mx-auto max-w-7xl px-4 pb-8 sm:px-6 lg:px-8">
        <div className="glass-panel grid grid-cols-2 gap-4 rounded-3xl p-5 sm:grid-cols-3 lg:grid-cols-6">
          {[
            { val: '8', label: isSo ? 'OWASP Headers' : 'OWASP Headers', accent: 'text-cyan-300' },
            { val: 'TLS 1.3', label: isSo ? 'Cert & SANs' : 'Cert & SANs', accent: 'text-emerald-300' },
            { val: '< 2s', label: isSo ? 'Baaritaan Passive' : 'Passive Audit', accent: 'text-sky-300' },
            { val: 'SARIF', label: 'GitHub CI/CD', accent: 'text-purple-300' },
            { val: '5-Stack', label: isSo ? 'Xalka Code-ka' : 'Patch Playbooks', accent: 'text-amber-300' },
            { val: '0%', label: isSo ? 'Weerar / Intrusion' : 'Intrusive Payloads', accent: 'text-emerald-400' },
          ].map((stat) => (
            <div key={stat.label} className="rounded-2xl border border-white/[0.06] bg-slate-950/60 px-3 py-3 text-center">
              <div className={cn('font-display text-xl font-extrabold', stat.accent)}>{stat.val}</div>
              <div className="mt-0.5 font-mono text-[10px] uppercase tracking-wider text-slate-400">
                {stat.label}
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* ================= BUILT FOR EVERY TEAM (USE CASES) ================= */}
      <section className="relative z-10 mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
        <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
          <div>
            <span className="font-mono text-xs font-bold uppercase tracking-widest text-cyan-300">
              {isSo ? 'YAA ISTICMAALA SECURESCAN?' : 'BUILT FOR MODERN TEAMS'}
            </span>
            <h2 className="mt-2 font-display text-3xl font-extrabold text-white">
              {isSo ? 'Loogu Talagalay Kooxaha Amniga & Injineerada' : 'Engineered for Every Defensive Role'}
            </h2>
          </div>
          <Link
            to="/features"
            className="inline-flex items-center gap-1.5 font-mono text-xs font-bold text-cyan-300 hover:underline"
          >
            {isSo ? 'Eeg Dhammaan 9-ka Engine' : 'Explore all 9 engines'} <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>

        <div className="grid gap-5 md:grid-cols-3">
          {[
            {
              role: 'DevSecOps & CI/CD',
              badge: 'SARIF 2.1.0',
              desc: isSo
                ? 'Ku xidh GitHub Code Scanning si deploy walba loo hubiyo headers-ka, TLS-ka, iyo API posture-ka.'
                : 'Plug SARIF exports and live SVG security badges directly into GitHub Actions and pull requests.',
            },
            {
              role: 'SaaS Founders & CTOs',
              badge: '24/7 Watchlist',
              desc: isSo
                ? 'Hel ogeysiis degdeg ah (Slack/Discord) haddii shahaadada SSL dhacayso ama score-ku hoos u dhaco.'
                : 'Get instant Slack/Discord webhook alerts before SSL certificates expire or posture grades regress.',
            },
            {
              role: 'Compliance & Auditors',
              badge: 'Executive PDF',
              desc: isSo
                ? 'Soo saar warbixin PDF ah oo qurux badan oo leh OWASP Top 10, CWE IDs, iyo SOC 2 audit trails.'
                : 'Generate board-ready colored PDF reports mapped to OWASP Top 10, CWE IDs, and immutable audit logs.',
            },
          ].map((u) => (
            <div key={u.role} className="glass-panel glass-panel-hover rounded-3xl p-6">
              <span className="rounded-full border border-cyan-400/30 bg-cyan-500/10 px-2.5 py-0.5 font-mono text-[10px] font-bold text-cyan-200">
                {u.badge}
              </span>
              <h3 className="mt-3 font-display text-lg font-bold text-white">{u.role}</h3>
              <p className="mt-2 text-sm leading-relaxed text-slate-300">{u.desc}</p>
            </div>
          ))}
        </div>
      </section>

      {/* ================= CREATOR SPOTLIGHT & FINAL CTA ================= */}
      <section className="relative z-10 mx-auto max-w-7xl px-4 pt-12 sm:px-6 lg:px-8">
        <div className="glass-panel relative overflow-hidden rounded-3xl border border-cyan-400/35 p-8 sm:p-12">
          <div className="pointer-events-none absolute -right-24 -bottom-24 h-72 w-72 rounded-full bg-cyan-500/20 blur-3xl" />
          <div className="relative flex flex-wrap items-center justify-between gap-8">
            <div className="max-w-2xl space-y-3">
              <div className="inline-flex items-center gap-2 rounded-full border border-emerald-400/35 bg-emerald-500/15 px-3 py-1 font-mono text-xs font-bold text-emerald-200">
                <Sparkles className="h-3.5 w-3.5" /> Engineered by Hassan Abdikadir
              </div>
              <h2 className="font-display text-3xl font-extrabold text-white sm:text-4xl">
                Ready to Audit Your Web &amp; API Posture?
              </h2>
              <p className="text-sm leading-relaxed text-slate-300">
                Launch the SecureScan PRO Command Center, load the instant demo dataset, or run a live defensive assessment on your own domain.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <Link
                to={appDest}
                className="inline-flex items-center gap-2 rounded-2xl bg-gradient-to-r from-sky-400 via-cyan-400 to-emerald-400 px-6 py-3.5 text-sm font-extrabold text-slate-950 shadow-[0_0_32px_-6px_rgba(6,182,212,0.85)] transition hover:brightness-110"
              >
                <Terminal className="h-4 w-4" /> Launch SecureScan PRO
              </Link>
              <a
                href="https://github.com/Hassan-Abdikadir/SecureScan"
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-2 rounded-2xl border border-white/15 bg-slate-900/90 px-5 py-3.5 text-sm font-bold text-slate-100 transition hover:border-cyan-400/50"
              >
                <Github className="h-4 w-4" /> Star on GitHub
              </a>
            </div>
          </div>
        </div>
      </section>
    </div>
  )
}
