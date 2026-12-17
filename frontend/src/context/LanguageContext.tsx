import { createContext, useContext, useState, type ReactNode } from 'react'

export type Lang = 'en' | 'so'

const DICT: Record<Lang, Record<string, string>> = {
  en: {
    nav_overview: 'Security Overview',
    nav_headers: 'HTTP Headers',
    nav_ssl: 'SSL / TLS Checks',
    nav_api: 'API Endpoints',
    nav_vulns: 'Vulnerabilities',
    nav_recs: 'Recommendations',
    nav_watchlist: 'Watchlist',
    nav_history: 'Scan History',
    nav_settings: 'Settings & Scope',
    cmd_title: 'Security Command Center',
    authorized_owner: 'AUTHORIZED OWNER',
    pdf_report: 'PDF Report',
    export_json: 'Export JSON',
    run_scan: 'Run Authorized Scan',
    defensive_scope: 'DEFENSIVE SCOPE',
    defensive_desc: 'Assessments restricted to DNS-verified owned and authorized targets.',
    load_demo: 'Load Demo Audits',
    search_cmd: 'Search commands...',
  },
  so: {
    nav_overview: 'Guudmarka Amniga',
    nav_headers: 'HTTP Headers',
    nav_ssl: 'Hubinta SSL / TLS',
    nav_api: 'Amniga API',
    nav_vulns: 'Nuglaanshaha',
    nav_recs: 'Talooyinka OWASP',
    nav_watchlist: 'Kormeerka 24/7',
    nav_history: 'Taariikhda Baaritaanka',
    nav_settings: 'Dejinta & Scope',
    cmd_title: 'Xarunta Amniga (Command Center)',
    authorized_owner: 'MILKIILE LA OGGOLAADAY',
    pdf_report: 'Warbixin PDF',
    export_json: 'Soo Deg JSON',
    run_scan: 'Bilow Baaritaan',
    defensive_scope: 'XADDIDAADDA DIFAACA',
    defensive_desc: 'Baaritaanku wuxuu ku kooban yahay nidaamyada aad leedahay ama laguu oggolaaday.',
    load_demo: 'Ku Shub Tusaalooyin (Demo)',
    search_cmd: 'Raadi bog ama hawl...',
  },
}

interface LanguageContextValue {
  lang: Lang
  setLang: (lang: Lang) => void
  toggleLang: () => void
  t: (key: string) => string
}

const LanguageContext = createContext<LanguageContextValue | undefined>(undefined)

export function LanguageProvider({ children }: { children: ReactNode }) {
  const [lang, setLangState] = useState<Lang>(() => {
    const saved = localStorage.getItem('securescan_lang')
    return saved === 'so' ? 'so' : 'en'
  })

  const setLang = (next: Lang) => {
    setLangState(next)
    localStorage.setItem('securescan_lang', next)
  }

  const toggleLang = () => setLang(lang === 'en' ? 'so' : 'en')

  const t = (key: string) => DICT[lang][key] ?? DICT.en[key] ?? key

  return (
    <LanguageContext.Provider value={{ lang, setLang, toggleLang, t }}>
      {children}
    </LanguageContext.Provider>
  )
}

export function useLang() {
  const ctx = useContext(LanguageContext)
  if (!ctx) throw new Error('useLang must be used inside LanguageProvider')
  return ctx
}
