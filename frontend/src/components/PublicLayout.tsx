import { useEffect, useState, type ReactNode } from 'react'
import { Link, NavLink, useLocation } from 'react-router-dom'
import { Menu, X, Sun, Moon, ArrowRight, ArrowUp, Github, ShieldCheck } from 'lucide-react'
import { useLang } from '../context/LanguageContext'
import { useTheme } from '../context/ThemeContext'
import { useAuth } from '../context/AuthContext'
import { cn } from '../lib/cn'

export function PublicLayout({ children }: { children: ReactNode }) {
  const [mobileOpen, setMobileOpen] = useState(false)
  const [scrollProgress, setScrollProgress] = useState(0)
  const [showTopBtn, setShowTopBtn] = useState(false)
  const { pathname } = useLocation()
  const { lang, toggleLang } = useLang()
  const { theme, toggleTheme } = useTheme()
  const { user } = useAuth()

  // Auto scroll-to-top & dynamic browser tab title on route change
  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'smooth' })
    setMobileOpen(false)
    const titles: Record<string, string> = {
      '/': 'SecureScan PRO — Scan • Analyze • Secure | Hassan Abdikadir',
      '/features': 'Features — SecureScan PRO | Defensive Security Engines',
      '/pricing': 'Pricing & FAQ — SecureScan PRO | Plans & Licensing',
      '/security': 'Security & Ethics — SecureScan PRO | Zero-Intrusion Methodology',
      '/about': 'About & Contact — SecureScan PRO | Hassan Abdikadir',
    }
    document.title = titles[pathname] || 'SecureScan PRO — Hassan Abdikadir'
  }, [pathname])

  // Cyber reading scroll-progress & floating back-to-top button
  useEffect(() => {
    const onScroll = () => {
      const scrollTop = window.scrollY
      const docHeight = document.documentElement.scrollHeight - window.innerHeight
      setScrollProgress(docHeight > 0 ? Math.min(100, Math.round((scrollTop / docHeight) * 100)) : 0)
      setShowTopBtn(scrollTop > 420)
    }
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => window.removeEventListener('scroll', onScroll)
  }, [])

  const links = [
    { to: '/', label: lang === 'so' ? 'Hoyga' : 'Home', end: true },
    { to: '/features', label: lang === 'so' ? 'Awoodaha' : 'Features' },
    { to: '/pricing', label: lang === 'so' ? 'Qiimaha' : 'Pricing' },
    { to: '/security', label: lang === 'so' ? 'Amniga & Anshaxa' : 'Security' },
    { to: '/about', label: lang === 'so' ? 'Ku Saabsan' : 'About' },
  ]

  return (
    <div className="cyber-grid min-h-screen bg-[#050914] text-slate-100">
      {/* Floating Frosted Glass Navbar */}
      <header className="sticky top-0 z-40 border-b border-white/[0.08] bg-[#060c1b]/80 backdrop-blur-xl">
        {/* Scroll Progress Bar */}
        <div
          className="h-[2px] bg-gradient-to-r from-sky-400 via-cyan-400 to-emerald-400 transition-all duration-150"
          style={{ width: `${scrollProgress}%` }}
        />
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-4 py-3.5 sm:px-6 lg:px-8">
          <Link to="/" className="group flex items-center gap-3">
            <div className="h-10 w-10 overflow-hidden rounded-xl border border-cyan-400/40 bg-slate-950 shadow-[0_0_24px_-4px_rgba(6,182,212,0.55)] transition group-hover:scale-105">
              <img
                src="/images/SecureScan.png"
                alt="SecureScan PRO"
                className="h-full w-full object-cover"
              />
            </div>
            <div>
              <div className="flex items-center gap-1.5">
                <span className="bg-gradient-to-r from-white via-sky-300 to-emerald-400 bg-clip-text font-display text-lg font-extrabold tracking-tight text-transparent">
                  SecureScan
                </span>
                <span className="rounded-md border border-emerald-400/35 bg-emerald-500/15 px-1.5 py-0.5 font-mono text-[10px] font-bold text-emerald-300">
                  PRO
                </span>
              </div>
              <p className="font-mono text-[10px] uppercase tracking-[0.14em] text-cyan-300">
                Scan • Analyze • Secure
              </p>
            </div>
          </Link>

          {/* Desktop Links */}
          <nav className="hidden items-center gap-1 rounded-2xl border border-white/10 bg-slate-900/70 p-1 md:flex">
            {links.map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.end}
                className={({ isActive }) =>
                  cn(
                    'rounded-xl px-4 py-2 text-xs font-semibold transition',
                    isActive
                      ? 'bg-gradient-to-r from-sky-500/20 to-emerald-500/20 text-white ring-1 ring-cyan-400/40'
                      : 'text-slate-300 hover:bg-white/[0.05] hover:text-white',
                  )
                }
              >
                {item.label}
              </NavLink>
            ))}
          </nav>

          {/* Right Controls */}
          <div className="flex items-center gap-2">
            <div className="inline-flex items-center rounded-xl border border-white/15 bg-slate-900/90 p-0.5">
              <button
                type="button"
                onClick={toggleTheme}
                aria-label="Toggle Theme"
                className="rounded-lg px-2 py-1.5 transition hover:bg-white/[0.06]"
              >
                {theme === 'dark' ? (
                  <Sun className="h-3.5 w-3.5 text-amber-300" />
                ) : (
                  <Moon className="h-3.5 w-3.5 text-sky-600" />
                )}
              </button>
              <button
                type="button"
                onClick={toggleLang}
                aria-label="Switch Language"
                className="rounded-lg px-2 py-1.5 font-mono text-[11px] font-bold text-cyan-200 transition hover:bg-white/[0.06]"
              >
                {lang.toUpperCase()}
              </button>
            </div>

            <Link
              to={user ? '/dashboard' : '/login'}
              className="group hidden items-center gap-1.5 rounded-xl bg-gradient-to-r from-sky-400 via-cyan-400 to-emerald-400 px-4 py-2 text-xs font-bold text-slate-950 shadow-[0_0_24px_-6px_rgba(6,182,212,0.8)] transition hover:scale-[1.02] hover:brightness-110 sm:inline-flex"
            >
              {user
                ? lang === 'so'
                  ? 'Fur Xarunta'
                  : 'Open Command Center'
                : lang === 'so'
                  ? 'Gal Nidaamka'
                  : 'Launch App'}
              <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5" />
            </Link>

            <button
              type="button"
              onClick={() => setMobileOpen((v) => !v)}
              aria-label="Menu"
              className="rounded-xl border border-white/15 bg-slate-900 p-2 text-slate-200 md:hidden"
            >
              {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
            </button>
          </div>
        </div>

        {/* Mobile Nav */}
        {mobileOpen && (
          <div className="border-t border-white/10 bg-[#070d1c] px-4 py-4 md:hidden">
            <div className="flex flex-col gap-1.5">
              {links.map((item) => (
                <NavLink
                  key={item.to}
                  to={item.to}
                  end={item.end}
                  onClick={() => setMobileOpen(false)}
                  className={({ isActive }) =>
                    cn(
                      'rounded-xl px-4 py-2.5 text-sm font-semibold',
                      isActive ? 'bg-cyan-500/20 text-white' : 'text-slate-300',
                    )
                  }
                >
                  {item.label}
                </NavLink>
              ))}
              <Link
                to={user ? '/dashboard' : '/login'}
                onClick={() => setMobileOpen(false)}
                className="mt-2 inline-flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-sky-400 via-cyan-400 to-emerald-400 px-4 py-2.5 text-sm font-bold text-slate-950"
              >
                {user ? 'Open Command Center' : 'Launch App'}
                <ArrowRight className="h-4 w-4" />
              </Link>
            </div>
          </div>
        )}
      </header>

      <main>{children}</main>

      {/* Premium Public Footer */}
      <footer className="mt-24 border-t border-white/[0.08] bg-[#060b18]/90">
        <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
          <div className="grid gap-10 md:grid-cols-12">
            <div className="space-y-3 md:col-span-5">
              <div className="flex items-center gap-3">
                <img
                  src="/images/SecureScan.png"
                  alt="SecureScan"
                  className="h-10 w-10 rounded-xl border border-cyan-400/35 object-cover"
                />
                <div>
                  <span className="bg-gradient-to-r from-white via-sky-300 to-emerald-400 bg-clip-text font-display text-lg font-extrabold text-transparent">
                    SecureScan PRO
                  </span>
                  <p className="font-mono text-[10px] uppercase tracking-widest text-cyan-300">
                    Defensive Security Intelligence
                  </p>
                </div>
              </div>
              <p className="max-w-sm text-[13px] leading-relaxed text-slate-300">
                {lang === 'so'
                  ? 'Nidaam casri ah oo loogu talagalay baaritaanka passive-ka ah ee amniga websites-ka, SSL/TLS, API endpoints, iyo kormeerka 24/7.'
                  : 'Next-generation passive defensive security auditing for HTTP headers, SSL/TLS certificates, API endpoints, DNS posture, and 24/7 monitoring.'}
              </p>
            </div>

            <div className="space-y-2.5 md:col-span-3">
              <div className="font-mono text-xs font-bold uppercase tracking-wider text-white">
                Platform
              </div>
              <div className="flex flex-col gap-2 text-xs text-slate-300">
                {links.map((l) => (
                  <Link key={l.to} to={l.to} className="hover:text-cyan-300">
                    {l.label}
                  </Link>
                ))}
              </div>
            </div>

            <div className="space-y-3 md:col-span-4">
              <div className="font-mono text-xs font-bold uppercase tracking-wider text-white">
                Engineered By
              </div>
              <div className="rounded-2xl border border-cyan-400/25 bg-slate-950/75 p-4">
                <div className="flex items-center justify-between">
                  <div>
                    <div className="font-display text-sm font-extrabold text-white">
                      Hassan Abdikadir
                    </div>
                    <div className="font-mono text-[11px] text-emerald-300">
                      Creator &amp; Security Systems Engineer
                    </div>
                  </div>
                  <a
                    href="https://github.com/Hassan-Abdikadir/SecureScan"
                    target="_blank"
                    rel="noreferrer"
                    className="rounded-xl border border-white/15 bg-slate-900 p-2 text-slate-200 transition hover:border-cyan-400/50 hover:text-cyan-300"
                  >
                    <Github className="h-4 w-4" />
                  </a>
                </div>
                <div className="mt-3 flex items-center gap-1.5 font-mono text-[11px] text-slate-400">
                  <ShieldCheck className="h-3.5 w-3.5 text-emerald-400" />
                  Authorized Defensive Security Only • MIT License
                </div>
              </div>
            </div>
          </div>

          <div className="mt-10 flex flex-wrap items-center justify-between gap-3 border-t border-white/[0.08] pt-6 font-mono text-xs text-slate-400">
            <span>© {new Date().getFullYear()} SecureScan PRO — Hassan Abdikadir. All rights reserved.</span>
            <span>OWASP Top 10 • CWE • SARIF 2.1.0 • TLS 1.3</span>
          </div>
        </div>
      </footer>

      {/* Floating Back-to-Top Button */}
      {showTopBtn && (
        <button
          type="button"
          onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
          aria-label="Back to top"
          className="fixed bottom-6 right-6 z-40 inline-flex h-11 w-11 items-center justify-center rounded-2xl border border-cyan-400/45 bg-slate-950/90 text-cyan-300 shadow-[0_10px_30px_-8px_rgba(6,182,212,0.7)] backdrop-blur-md transition hover:-translate-y-0.5 hover:border-emerald-400/60 hover:text-emerald-300"
        >
          <ArrowUp className="h-4 w-4" />
        </button>
      )}
    </div>
  )
}
