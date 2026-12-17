import { useState } from 'react'
import { Link } from 'react-router-dom'
import { CheckCircle2, Sparkles, ArrowRight, ChevronDown, HelpCircle } from 'lucide-react'
import { useAuth } from '../context/AuthContext'
import { useLang } from '../context/LanguageContext'
import { cn } from '../lib/cn'

export function LandingPricingPage() {
  const { user } = useAuth()
  const { lang } = useLang()
  const isSo = lang === 'so'
  const [annual, setAnnual] = useState(true)
  const [openFaq, setOpenFaq] = useState<number | null>(0)
  const dest = user ? '/dashboard' : '/login'

  const faqs = [
    {
      q: isSo
        ? 'SecureScan ma yahay mid sharci ah oo aan waxyeello u gaysan website-ka?'
        : 'Is SecureScan 100% legal, passive, and safe for production websites?',
      a: isSo
        ? 'Haa. SecureScan wuxuu fuliyaa oo keliya passive HTTP GET/OPTIONS, TLS handshake, iyo DNS DoH lookups. Ma jiro wax fuzzing, brute-force, ama exploit payload ah, wuxuuna leeyahay SSRF guardrail xidha private IPs.'
        : 'Yes. SecureScan only performs passive HTTP GET/OPTIONS, TLS handshakes, and DNS-over-HTTPS queries. It never sends exploits, fuzzing, or brute-force payloads, and blocks private/loopback IPs by default.',
    },
    {
      q: isSo
        ? 'Ma ku degsan karaa server-kayga gaarka ah ama Vercel + Supabase?'
        : 'Can I self-host SecureScan or deploy it on Vercel + Supabase?',
      a: isSo
        ? 'Haa! Mashruucu wuxuu diyaar u yahay Docker Compose (self-hosting) iyo sidoo kale Vercel + Supabase PostgreSQL oo leh SQL migration diyaar ah.'
        : 'Absolutely. SecureScan ships with production Dockerfiles for self-hosting as well as native Vercel Serverless + Supabase PostgreSQL configuration out of the box.',
    },
    {
      q: isSo
        ? 'Sidee bay u shaqaysaa GitHub CI/CD & SARIF 2.1.0?'
        : 'How does GitHub Code Scanning (SARIF 2.1.0) integration work?',
      a: isSo
        ? 'Baaritaan kasta waxaad ka soo dejisan kartaa fayl SARIF 2.1.0 ah (ama API endpoint-ka /scans/{id}/sarif) si toos ahna ugu xidhi kartaa GitHub Security tab.'
        : 'Every scan can be exported in standard SARIF 2.1.0 format via the UI or /api/v1/scans/{id}/sarif endpoint and uploaded straight into GitHub Code Scanning.',
    },
    {
      q: isSo
        ? 'Ma keydisaan Cookies-ka ama sirta dadka?'
        : 'Does SecureScan store sensitive session cookies or credentials?',
      a: isSo
        ? 'Maya. Dhammaan qiimayaasha Set-Cookie waa la qariyaa (redacted) ka hor intaan la keydin, waxaana la keydiyaa oo keliya calaamadaha amniga sida Secure, HttpOnly, iyo SameSite.'
        : 'Never. All Set-Cookie values are strictly redacted before persistence — only defensive security attributes (Secure, HttpOnly, SameSite) are evaluated.',
    },
  ]

  const plans = [
    {
      name: 'Community Open-Source',
      price: '$0',
      period: 'forever',
      desc: 'Full local & self-hosted defensive assessment suite for solo developers and students.',
      featured: false,
      cta: 'Launch Free Edition',
      features: [
        'Unlimited local passive scans',
        'HTTP Headers, SSL/TLS, API & DNS checks',
        'OWASP Top 10 & CWE ID mapping',
        '5-Stack Hardening Code Generator',
        'Executive PDF, CSV, JSON & SARIF 2.1 exports',
        'MIT Open-Source License',
      ],
    },
    {
      name: 'Pro Security Team',
      price: annual ? '$24' : '$29',
      period: '/month',
      desc: 'Continuous 24/7 monitoring, webhook alerting, and CI/CD quality gates for engineering teams.',
      featured: true,
      cta: 'Start Pro Workspace',
      features: [
        'Everything in Community Edition',
        '24/7 Automated Watchlist Monitoring',
        'Slack, Discord & Custom Webhook Alerts',
        'Multi-Target Batch Scanner (up to 10 URLs)',
        'Security Diff & Regression Detector',
        'Scoped Developer API Keys & SVG Badges',
      ],
    },
    {
      name: 'Enterprise SOC',
      price: 'Custom',
      period: 'annual',
      desc: 'Dedicated Supabase/PostgreSQL isolation, SOC 2 audit trails, and custom compliance SLAs.',
      featured: false,
      cta: 'Contact Hassan Abdikadir',
      to: '/about',
      features: [
        'Everything in Pro Security Team',
        'Dedicated PostgreSQL & Custom Domain',
        'Immutable SOC 2 Governance Audit Trail',
        'Strict Authorized Domain Allowlist Policies',
        'Role-Based Access Control (Admin / Analyst)',
        'Priority Security Engineering Support',
      ],
    },
  ]

  return (
    <div className="mx-auto max-w-7xl space-y-12 px-4 py-16 sm:px-6 lg:px-8">
      <div className="mx-auto max-w-2xl text-center">
        <span className="inline-flex rounded-full border border-emerald-400/35 bg-emerald-500/15 px-3.5 py-1 font-mono text-xs font-bold uppercase tracking-widest text-emerald-200">
          Transparent Defensive Licensing
        </span>
        <h1 className="mt-4 bg-gradient-to-r from-white via-sky-200 to-emerald-300 bg-clip-text font-display text-4xl font-extrabold tracking-tight text-transparent sm:text-5xl">
          Simple Plans Built for Every Security Team
        </h1>
        <p className="mt-3 text-base text-slate-300">
          Start free with our open-source self-hosted engine, or scale to 24/7 team monitoring.
        </p>

        <div className="mt-6 inline-flex items-center rounded-2xl border border-white/15 bg-slate-900/90 p-1 font-mono text-xs">
          <button
            type="button"
            onClick={() => setAnnual(false)}
            className={cn(
              'rounded-xl px-4 py-2 font-bold transition',
              !annual ? 'bg-cyan-500/20 text-cyan-100' : 'text-slate-400 hover:text-white',
            )}
          >
            Monthly
          </button>
          <button
            type="button"
            onClick={() => setAnnual(true)}
            className={cn(
              'rounded-xl px-4 py-2 font-bold transition',
              annual ? 'bg-emerald-500/20 text-emerald-100' : 'text-slate-400 hover:text-white',
            )}
          >
            Annual (Save 20%)
          </button>
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        {plans.map((plan) => (
          <div
            key={plan.name}
            className={cn(
              'glass-panel flex flex-col justify-between rounded-3xl p-8 transition',
              plan.featured
                ? 'border-cyan-400/55 shadow-[0_24px_70px_-20px_rgba(6,182,212,0.4)] ring-1 ring-cyan-400/35'
                : 'glass-panel-hover',
            )}
          >
            <div>
              <div className="flex items-center justify-between">
                <h2 className="font-display text-xl font-bold text-white">{plan.name}</h2>
                {plan.featured && (
                  <span className="inline-flex items-center gap-1 rounded-full border border-cyan-400/40 bg-cyan-500/15 px-2.5 py-0.5 font-mono text-[10px] font-bold text-cyan-200">
                    <Sparkles className="h-3 w-3" /> POPULAR
                  </span>
                )}
              </div>
              <div className="mt-4 flex items-baseline gap-1.5">
                <span className="font-display text-4xl font-extrabold text-white">
                  {plan.price}
                </span>
                <span className="font-mono text-xs text-slate-400">{plan.period}</span>
              </div>
              <p className="mt-3 text-sm text-slate-300">{plan.desc}</p>

              <ul className="mt-6 space-y-3 text-[13.5px] text-slate-200">
                {plan.features.map((f) => (
                  <li key={f} className="flex items-start gap-2.5">
                    <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-400" />
                    <span>{f}</span>
                  </li>
                ))}
              </ul>
            </div>

            <Link
              to={plan.to ?? dest}
              className={cn(
                'mt-8 inline-flex w-full items-center justify-center gap-2 rounded-2xl px-5 py-3 text-sm font-bold transition',
                plan.featured
                  ? 'bg-gradient-to-r from-sky-400 via-cyan-400 to-emerald-400 text-slate-950 shadow-[0_0_26px_-6px_rgba(6,182,212,0.8)] hover:brightness-110'
                  : 'border border-white/15 bg-slate-900/80 text-white hover:border-cyan-400/50',
              )}
            >
              {plan.cta} <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
        ))}
      </div>
      {/* Interactive FAQ Accordion */}
      <section className="mx-auto mt-20 max-w-4xl space-y-6">
        <div className="text-center">
          <span className="inline-flex items-center gap-1.5 rounded-full border border-cyan-400/30 bg-cyan-500/10 px-3 py-1 font-mono text-xs font-bold uppercase tracking-widest text-cyan-200">
            <HelpCircle className="h-3.5 w-3.5" /> FAQ
          </span>
          <h2 className="mt-3 font-display text-3xl font-extrabold text-white">
            {isSo ? 'Su’aalaha Inta Badan La Isweydiiyo' : 'Frequently Asked Questions'}
          </h2>
        </div>

        <div className="space-y-3">
          {faqs.map((item, idx) => {
            const isOpen = openFaq === idx
            return (
              <div
                key={item.q}
                className="glass-panel overflow-hidden rounded-2xl border border-white/10 transition"
              >
                <button
                  type="button"
                  onClick={() => setOpenFaq(isOpen ? null : idx)}
                  className="flex w-full items-center justify-between gap-4 px-6 py-4 text-left"
                >
                  <span className="font-display text-sm font-bold text-white sm:text-base">
                    {item.q}
                  </span>
                  <ChevronDown
                    className={cn(
                      'h-4 w-4 shrink-0 text-cyan-300 transition-transform duration-200',
                      isOpen && 'rotate-180',
                    )}
                  />
                </button>
                {isOpen && (
                  <div className="border-t border-white/[0.06] px-6 py-4 text-sm leading-relaxed text-slate-300">
                    {item.a}
                  </div>
                )}
              </div>
            )
          })}
        </div>
      </section>
    </div>
  )
}
