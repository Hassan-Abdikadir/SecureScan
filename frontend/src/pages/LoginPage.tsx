import { useState, type FormEvent } from 'react'
import { Link } from 'react-router-dom'
import { Lock, Mail, User, ShieldCheck, AlertCircle, Loader2, Sparkles, ArrowLeft } from 'lucide-react'
import { motion } from 'framer-motion'
import { useAuth } from '../context/AuthContext'

export function LoginPage() {
  const { login, register } = useAuth()
  const [mode, setMode] = useState<'login' | 'register'>('login')
  const [email, setEmail] = useState('admin@securescan.local')
  const [password, setPassword] = useState('SecureScan@2026')
  const [fullName, setFullName] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault()
    setLoading(true)
    setError(null)
    try {
      if (mode === 'login') {
        await login(email, password)
      } else {
        await register(email, fullName || 'Security Analyst', password)
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Authentication failed.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="cyber-grid flex min-h-screen items-center justify-center bg-[#050914] p-4">
      <motion.div
        initial={{ opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        className="glass-panel grid w-full max-w-4xl overflow-hidden rounded-3xl lg:grid-cols-12"
      >
        {/* Left Brand Showcase */}
        <div className="relative flex flex-col justify-between bg-[#070d1c] p-8 lg:col-span-6">
          <div className="pointer-events-none absolute -left-20 -top-20 h-60 w-60 rounded-full bg-cyan-500/15 blur-3xl" />
          <div className="relative space-y-5">
            <div className="flex items-center justify-between gap-2">
              <Link
                to="/"
                className="inline-flex items-center gap-1.5 rounded-xl border border-white/10 bg-slate-900/80 px-3 py-1.5 font-mono text-[11px] font-semibold text-slate-300 transition hover:border-cyan-400/40 hover:text-cyan-200"
              >
                <ArrowLeft className="h-3.5 w-3.5" /> Back to Website
              </Link>
              <span className="inline-flex items-center gap-1.5 rounded-full border border-cyan-400/35 bg-cyan-500/15 px-3 py-1 font-mono text-[10px] font-bold uppercase tracking-widest text-cyan-200">
                <Sparkles className="h-3 w-3 text-emerald-300" />
                Defensive Suite
              </span>
            </div>

            <div className="overflow-hidden rounded-2xl border border-cyan-400/25 shadow-[0_20px_60px_-20px_rgba(6,182,212,0.5)]">
              <img
                src="/images/SecureScan.png"
                alt="SecureScan Logo"
                className="w-full object-cover"
              />
            </div>

            <p className="text-[13.5px] leading-relaxed text-slate-300">
              Enterprise-grade passive security auditing for HTTP headers, SSL/TLS certificates, API endpoints, DNS posture, and continuous monitoring.
            </p>
          </div>

          <div className="relative mt-6 border-t border-white/10 pt-4 font-mono text-xs text-slate-400">
            Engineered by{' '}
            <span className="bg-gradient-to-r from-sky-300 to-emerald-300 bg-clip-text font-bold text-transparent">
              Hassan Abdikadir
            </span>
          </div>
        </div>

        {/* Right Auth Form */}
        <div className="flex flex-col justify-center p-8 lg:col-span-6">
          <div className="mb-6">
            <h1 className="bg-gradient-to-r from-white via-sky-200 to-emerald-300 bg-clip-text font-display text-2xl font-extrabold text-transparent">
              {mode === 'login' ? 'Sign In to Command Center' : 'Create Analyst Account'}
            </h1>
            <p className="mt-1 text-xs text-slate-300">
              {mode === 'login'
                ? 'Authenticate with your SecureScan credentials'
                : 'Register a new Security Analyst workspace account'}
            </p>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            {mode === 'register' && (
              <div>
                <label className="mb-1.5 block font-mono text-xs font-semibold uppercase tracking-wider text-slate-300">
                  Full Name
                </label>
                <div className="relative">
                  <User className="pointer-events-none absolute left-3.5 top-3 h-4 w-4 text-slate-400" />
                  <input
                    type="text"
                    required
                    placeholder="Hassan Abdikadir"
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    className="w-full rounded-xl border border-white/15 bg-[#060b18] py-2.5 pl-10 pr-4 text-sm text-white placeholder-slate-400 focus:border-cyan-400/60 focus:outline-none"
                  />
                </div>
              </div>
            )}

            <div>
              <label className="mb-1.5 block font-mono text-xs font-semibold uppercase tracking-wider text-slate-300">
                Email Address
              </label>
              <div className="relative">
                <Mail className="pointer-events-none absolute left-3.5 top-3 h-4 w-4 text-slate-400" />
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full rounded-xl border border-white/15 bg-[#060b18] py-2.5 pl-10 pr-4 font-mono text-[13px] text-white placeholder-slate-400 focus:border-cyan-400/60 focus:outline-none"
                />
              </div>
            </div>

            <div>
              <label className="mb-1.5 block font-mono text-xs font-semibold uppercase tracking-wider text-slate-300">
                Password
              </label>
              <div className="relative">
                <Lock className="pointer-events-none absolute left-3.5 top-3 h-4 w-4 text-slate-400" />
                <input
                  type="password"
                  required
                  minLength={6}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full rounded-xl border border-white/15 bg-[#060b18] py-2.5 pl-10 pr-4 font-mono text-[13px] text-white placeholder-slate-400 focus:border-cyan-400/60 focus:outline-none"
                />
              </div>
            </div>

            {error && (
              <div className="flex items-center gap-2 rounded-xl border border-rose-500/40 bg-rose-500/15 p-3 text-xs text-rose-200">
                <AlertCircle className="h-4 w-4 shrink-0 text-rose-300" />
                {error}
              </div>
            )}

            <button
              type="submit"
              disabled={loading}
              className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-sky-400 via-cyan-400 to-emerald-400 px-5 py-3 text-sm font-bold text-slate-950 shadow-[0_0_28px_-6px_rgba(6,182,212,0.8)] transition hover:brightness-110 disabled:opacity-50"
            >
              {loading ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <ShieldCheck className="h-4 w-4" />
              )}
              {mode === 'login' ? 'Authenticate & Enter' : 'Create Account'}
            </button>
          </form>

          {mode === 'login' && (
            <div className="mt-4 rounded-xl border border-emerald-400/25 bg-emerald-500/[0.06] p-3 font-mono text-[11px] text-slate-300">
              <div className="font-bold text-emerald-300">Default Admin Credentials:</div>
              <div className="mt-0.5">admin@securescan.local / SecureScan@2026</div>
            </div>
          )}

          <div className="mt-5 text-center text-xs text-slate-300">
            {mode === 'login' ? (
              <>
                Need an analyst account?{' '}
                <button
                  type="button"
                  onClick={() => {
                    setMode('register')
                    setEmail('')
                    setPassword('')
                    setError(null)
                  }}
                  className="font-semibold text-cyan-300 hover:underline"
                >
                  Register here
                </button>
              </>
            ) : (
              <>
                Already have an account?{' '}
                <button
                  type="button"
                  onClick={() => {
                    setMode('login')
                    setEmail('admin@securescan.local')
                    setPassword('SecureScan@2026')
                    setError(null)
                  }}
                  className="font-semibold text-cyan-300 hover:underline"
                >
                  Sign in
                </button>
              </>
            )}
          </div>
        </div>
      </motion.div>
    </div>
  )
}
