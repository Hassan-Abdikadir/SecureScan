import { Link } from 'react-router-dom'
import { ShieldAlert, ArrowLeft, Terminal } from 'lucide-react'
import { useLang } from '../context/LanguageContext'

export function NotFoundPage() {
  const { lang } = useLang()
  const isSo = lang === 'so'

  return (
    <div className="mx-auto flex min-h-[70vh] max-w-3xl flex-col items-center justify-center px-4 py-20 text-center">
      <div className="glass-panel relative overflow-hidden rounded-3xl border border-cyan-400/30 p-10 sm:p-14">
        <div className="mx-auto mb-5 flex h-16 w-16 items-center justify-center rounded-2xl border border-rose-400/35 bg-rose-500/15 text-rose-300">
          <ShieldAlert className="h-8 w-8" />
        </div>
        <div className="font-mono text-xs font-bold uppercase tracking-[0.22em] text-cyan-300">
          HTTP 404 • ROUTE NOT FOUND
        </div>
        <h1 className="mt-3 font-display text-4xl font-extrabold text-white sm:text-5xl">
          {isSo ? 'Boggan Lama Helin' : 'Endpoint Outside Scope'}
        </h1>
        <p className="mx-auto mt-3 max-w-md text-sm leading-relaxed text-slate-300">
          {isSo
            ? 'Cinwaanka aad raadisay kama jiro SecureScan PRO. Fadlan ku noqo bogga hore ama fur Xarunta Amniga.'
            : 'The requested route does not exist on SecureScan PRO. Return to the main site or launch the Command Center.'}
        </p>

        <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
          <Link
            to="/"
            className="inline-flex items-center gap-2 rounded-2xl border border-white/15 bg-slate-900/80 px-5 py-3 text-sm font-bold text-slate-100 transition hover:border-cyan-400/50"
          >
            <ArrowLeft className="h-4 w-4" />
            {isSo ? 'Ku Noqo Hoyga' : 'Back to Home'}
          </Link>
          <Link
            to="/dashboard"
            className="inline-flex items-center gap-2 rounded-2xl bg-gradient-to-r from-sky-400 via-cyan-400 to-emerald-400 px-5 py-3 text-sm font-extrabold text-slate-950 shadow-[0_0_24px_-6px_rgba(6,182,212,0.8)] transition hover:brightness-110"
          >
            <Terminal className="h-4 w-4" />
            {isSo ? 'Fur Xarunta Amniga' : 'Open Command Center'}
          </Link>
        </div>
      </div>
    </div>
  )
}
