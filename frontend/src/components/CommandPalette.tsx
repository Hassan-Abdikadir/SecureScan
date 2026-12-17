import { useEffect, useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import {
  Search,
  Shield,
  FileCode2,
  Lock,
  Network,
  Bug,
  Lightbulb,
  Bell,
  History,
  Settings,
  Radar,
  FileDown,
  Languages,
  Sparkles,
  Globe,
  Sun,
  Moon,
} from 'lucide-react'
import { AnimatePresence, motion } from 'framer-motion'
import { useScans } from '../context/ScanContext'
import { useLang } from '../context/LanguageContext'
import { useTheme } from '../context/ThemeContext'
import { api } from '../services/api'
import { exportExecutivePdf } from '../utils/pdfReport'
import { cn } from '../lib/cn'

interface CommandPaletteProps {
  open: boolean
  onClose: () => void
}

export function CommandPalette({ open, onClose }: CommandPaletteProps) {
  const navigate = useNavigate()
  const { scans, activeReport, selectScan, openScanModal, refreshScans } = useScans()
  const { lang, toggleLang, t } = useLang()
  const { theme, toggleTheme } = useTheme()
  const [query, setQuery] = useState('')
  const [activeIdx, setActiveIdx] = useState(0)

  const commands = useMemo(() => {
    const base = [
      { id: 'p-overview', group: 'Pages', label: t('nav_overview'), icon: Shield, run: () => navigate('/dashboard') },
      { id: 'p-headers', group: 'Pages', label: t('nav_headers'), icon: FileCode2, run: () => navigate('/headers') },
      { id: 'p-ssl', group: 'Pages', label: t('nav_ssl'), icon: Lock, run: () => navigate('/ssl') },
      { id: 'p-api', group: 'Pages', label: t('nav_api'), icon: Network, run: () => navigate('/api-endpoints') },
      { id: 'p-vulns', group: 'Pages', label: t('nav_vulns'), icon: Bug, run: () => navigate('/vulnerabilities') },
      { id: 'p-recs', group: 'Pages', label: t('nav_recs'), icon: Lightbulb, run: () => navigate('/recommendations') },
      { id: 'p-watch', group: 'Pages', label: t('nav_watchlist'), icon: Bell, run: () => navigate('/watchlist') },
      { id: 'p-history', group: 'Pages', label: t('nav_history'), icon: History, run: () => navigate('/history') },
      { id: 'p-settings', group: 'Pages', label: t('nav_settings'), icon: Settings, run: () => navigate('/settings') },
      { id: 'a-scan', group: 'Actions', label: t('run_scan'), icon: Radar, run: () => openScanModal() },
      {
        id: 'a-theme',
        group: 'Actions',
        label: `Switch Theme (${theme === 'dark' ? 'Light Mode' : 'Dark Mode'})`,
        icon: theme === 'dark' ? Sun : Moon,
        run: () => toggleTheme(),
      },
      {
        id: 'a-lang',
        group: 'Actions',
        label: `Switch Language (${lang === 'en' ? 'Af-Soomaali' : 'English'})`,
        icon: Languages,
        run: () => toggleLang(),
      },
      {
        id: 'a-demo',
        group: 'Actions',
        label: t('load_demo'),
        icon: Sparkles,
        run: () => {
          void api.seedDemoScans().then(() => refreshScans())
        },
      },
      ...(activeReport
        ? [
            {
              id: 'a-pdf',
              group: 'Actions',
              label: `${t('pdf_report')} (${activeReport.hostname})`,
              icon: FileDown,
              run: () => exportExecutivePdf(activeReport),
            },
          ]
        : []),
      ...scans.slice(0, 6).map((s) => ({
        id: `t-${s.id}`,
        group: 'Targets',
        label: `${s.hostname} (${s.grade} • ${s.overall_score}/100)`,
        icon: Globe,
        run: () => {
          void selectScan(s.id)
          navigate('/dashboard')
        },
      })),
    ]

    const q = query.trim().toLowerCase()
    if (!q) return base
    return base.filter(
      (c) => c.label.toLowerCase().includes(q) || c.group.toLowerCase().includes(q),
    )
  }, [query, navigate, openScanModal, toggleLang, lang, t, theme, toggleTheme, activeReport, scans, selectScan, refreshScans])

  useEffect(() => {
    setActiveIdx(0)
  }, [query, open])

  useEffect(() => {
    if (!open) return
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose()
      } else if (e.key === 'ArrowDown') {
        e.preventDefault()
        setActiveIdx((i) => (commands.length ? (i + 1) % commands.length : 0))
      } else if (e.key === 'ArrowUp') {
        e.preventDefault()
        setActiveIdx((i) => (commands.length ? (i - 1 + commands.length) % commands.length : 0))
      } else if (e.key === 'Enter' && commands[activeIdx]) {
        e.preventDefault()
        commands[activeIdx].run()
        onClose()
      }
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [open, commands, activeIdx, onClose])

  return (
    <AnimatePresence>
      {open && (
        <div className="fixed inset-0 z-50 flex items-start justify-center p-4 pt-20">
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="fixed inset-0 bg-[#020612]/80 backdrop-blur-md"
          />
          <motion.div
            initial={{ opacity: 0, scale: 0.96, y: -10 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.96, y: -10 }}
            transition={{ duration: 0.16 }}
            className="glass-panel relative z-10 w-full max-w-xl overflow-hidden rounded-2xl border border-cyan-400/35"
          >
            <div className="flex items-center gap-3 border-b border-white/10 px-4 py-3.5">
              <Search className="h-4 w-4 text-cyan-300" />
              <input
                autoFocus
                type="text"
                placeholder={t('search_cmd')}
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                className="flex-1 bg-transparent text-sm text-white placeholder-slate-400 focus:outline-none"
              />
              <kbd className="rounded border border-white/15 bg-slate-900 px-1.5 py-0.5 font-mono text-[10px] text-slate-400">
                ESC
              </kbd>
            </div>

            <div className="max-h-80 overflow-y-auto p-2">
              {commands.length === 0 ? (
                <div className="p-6 text-center text-xs text-slate-400">No matching commands.</div>
              ) : (
                commands.map((cmd, idx) => {
                  const Icon = cmd.icon
                  return (
                    <button
                      key={cmd.id}
                      type="button"
                      onClick={() => {
                        cmd.run()
                        onClose()
                      }}
                      onMouseEnter={() => setActiveIdx(idx)}
                      className={cn(
                        'flex w-full items-center justify-between rounded-xl px-3.5 py-2.5 text-left text-[13px] transition',
                        idx === activeIdx
                          ? 'bg-cyan-500/20 text-white'
                          : 'text-slate-300 hover:bg-white/[0.04]',
                      )}
                    >
                      <span className="flex items-center gap-3">
                        <Icon className="h-4 w-4 text-cyan-300" />
                        <span className="font-medium">{cmd.label}</span>
                      </span>
                      <span className="font-mono text-[10px] uppercase tracking-wider text-slate-400">
                        {cmd.group}
                      </span>
                    </button>
                  )
                })
              )}
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  )
}
