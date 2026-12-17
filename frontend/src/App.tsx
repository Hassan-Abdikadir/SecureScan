import { Suspense, lazy } from 'react'
import { BrowserRouter, Route, Routes } from 'react-router-dom'
import { Loader2 } from 'lucide-react'
import { AuthProvider, useAuth } from './context/AuthContext'
import { LanguageProvider } from './context/LanguageContext'
import { ScanProvider } from './context/ScanContext'
import { ThemeProvider } from './context/ThemeContext'
import { Layout } from './components/Layout'
import { LoginPage } from './pages/LoginPage'

const DashboardPage = lazy(() =>
  import('./pages/DashboardPage').then((m) => ({ default: m.DashboardPage })),
)
const HeadersPage = lazy(() =>
  import('./pages/HeadersPage').then((m) => ({ default: m.HeadersPage })),
)
const SslTlsPage = lazy(() =>
  import('./pages/SslTlsPage').then((m) => ({ default: m.SslTlsPage })),
)
const ApiEndpointsPage = lazy(() =>
  import('./pages/ApiEndpointsPage').then((m) => ({ default: m.ApiEndpointsPage })),
)
const VulnerabilitiesPage = lazy(() =>
  import('./pages/VulnerabilitiesPage').then((m) => ({ default: m.VulnerabilitiesPage })),
)
const RecommendationsPage = lazy(() =>
  import('./pages/RecommendationsPage').then((m) => ({ default: m.RecommendationsPage })),
)
const WatchlistPage = lazy(() =>
  import('./pages/WatchlistPage').then((m) => ({ default: m.WatchlistPage })),
)
const HistoryPage = lazy(() =>
  import('./pages/HistoryPage').then((m) => ({ default: m.HistoryPage })),
)
const SettingsPage = lazy(() =>
  import('./pages/SettingsPage').then((m) => ({ default: m.SettingsPage })),
)
const ReportPage = lazy(() =>
  import('./pages/ReportPage').then((m) => ({ default: m.ReportPage })),
)
const NewScanPage = lazy(() =>
  import('./pages/NewScanPage').then((m) => ({ default: m.NewScanPage })),
)

function PageLoader() {
  return (
    <div className="flex h-72 items-center justify-center gap-2.5 text-sm text-slate-300">
      <Loader2 className="h-5 w-5 animate-spin text-cyan-400" />
      Loading module...
    </div>
  )
}

function AuthenticatedApp() {
  const { user, loading } = useAuth()

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#050914] text-sm text-slate-300">
        <Loader2 className="mr-2.5 h-5 w-5 animate-spin text-cyan-400" />
        Verifying session...
      </div>
    )
  }

  if (!user) {
    return <LoginPage />
  }

  return (
    <BrowserRouter>
      <ScanProvider>
        <Layout>
          <Suspense fallback={<PageLoader />}>
            <Routes>
              <Route path="/" element={<DashboardPage />} />
              <Route path="/headers" element={<HeadersPage />} />
              <Route path="/ssl" element={<SslTlsPage />} />
              <Route path="/api-endpoints" element={<ApiEndpointsPage />} />
              <Route path="/vulnerabilities" element={<VulnerabilitiesPage />} />
              <Route path="/recommendations" element={<RecommendationsPage />} />
              <Route path="/watchlist" element={<WatchlistPage />} />
              <Route path="/history" element={<HistoryPage />} />
              <Route path="/settings" element={<SettingsPage />} />
              <Route path="/scan" element={<NewScanPage />} />
              <Route path="/reports/:scanId" element={<ReportPage />} />
            </Routes>
          </Suspense>
        </Layout>
      </ScanProvider>
    </BrowserRouter>
  )
}

export function App() {
  return (
    <ThemeProvider>
      <LanguageProvider>
        <AuthProvider>
          <AuthenticatedApp />
        </AuthProvider>
      </LanguageProvider>
    </ThemeProvider>
  )
}

export default App
