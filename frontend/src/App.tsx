import { Suspense, lazy, type ReactNode } from 'react'
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom'
import { Loader2 } from 'lucide-react'
import { AuthProvider, useAuth } from './context/AuthContext'
import { LanguageProvider } from './context/LanguageContext'
import { ScanProvider } from './context/ScanContext'
import { ThemeProvider } from './context/ThemeContext'
import { Layout } from './components/Layout'
import { PublicLayout } from './components/PublicLayout'
import { LoginPage } from './pages/LoginPage'

// Public Website Pages (lazy-loaded)
const LandingHomePage = lazy(() =>
  import('./pages/LandingHomePage').then((m) => ({ default: m.LandingHomePage })),
)
const LandingFeaturesPage = lazy(() =>
  import('./pages/LandingFeaturesPage').then((m) => ({ default: m.LandingFeaturesPage })),
)
const LandingPricingPage = lazy(() =>
  import('./pages/LandingPricingPage').then((m) => ({ default: m.LandingPricingPage })),
)
const LandingSecurityPage = lazy(() =>
  import('./pages/LandingSecurityPage').then((m) => ({ default: m.LandingSecurityPage })),
)
const LandingAboutPage = lazy(() =>
  import('./pages/LandingAboutPage').then((m) => ({ default: m.LandingAboutPage })),
)
const NotFoundPage = lazy(() =>
  import('./pages/NotFoundPage').then((m) => ({ default: m.NotFoundPage })),
)

// Authenticated Command Center Pages (lazy-loaded)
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

function ProtectedShell({ children }: { children: ReactNode }) {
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
    return <Navigate to="/login" replace />
  }

  return (
    <ScanProvider>
      <Layout>
        <Suspense fallback={<PageLoader />}>{children}</Suspense>
      </Layout>
    </ScanProvider>
  )
}

function LoginRoute() {
  const { user, loading } = useAuth()
  if (loading) return <PageLoader />
  if (user) return <Navigate to="/dashboard" replace />
  return <LoginPage />
}

export function App() {
  return (
    <ThemeProvider>
      <LanguageProvider>
        <AuthProvider>
          <BrowserRouter>
            <Suspense fallback={<PageLoader />}>
              <Routes>
                {/* 5 Public Website Pages */}
                <Route path="/" element={<PublicLayout><LandingHomePage /></PublicLayout>} />
                <Route path="/features" element={<PublicLayout><LandingFeaturesPage /></PublicLayout>} />
                <Route path="/pricing" element={<PublicLayout><LandingPricingPage /></PublicLayout>} />
                <Route path="/security" element={<PublicLayout><LandingSecurityPage /></PublicLayout>} />
                <Route path="/about" element={<PublicLayout><LandingAboutPage /></PublicLayout>} />
                <Route path="/login" element={<LoginRoute />} />

                {/* 9 Authenticated Command Center Pages */}
                <Route path="/dashboard" element={<ProtectedShell><DashboardPage /></ProtectedShell>} />
                <Route path="/headers" element={<ProtectedShell><HeadersPage /></ProtectedShell>} />
                <Route path="/ssl" element={<ProtectedShell><SslTlsPage /></ProtectedShell>} />
                <Route path="/api-endpoints" element={<ProtectedShell><ApiEndpointsPage /></ProtectedShell>} />
                <Route path="/vulnerabilities" element={<ProtectedShell><VulnerabilitiesPage /></ProtectedShell>} />
                <Route path="/recommendations" element={<ProtectedShell><RecommendationsPage /></ProtectedShell>} />
                <Route path="/watchlist" element={<ProtectedShell><WatchlistPage /></ProtectedShell>} />
                <Route path="/history" element={<ProtectedShell><HistoryPage /></ProtectedShell>} />
                <Route path="/settings" element={<ProtectedShell><SettingsPage /></ProtectedShell>} />
                <Route path="/scan" element={<ProtectedShell><NewScanPage /></ProtectedShell>} />
                <Route path="/reports/:scanId" element={<ProtectedShell><ReportPage /></ProtectedShell>} />

                <Route path="*" element={<PublicLayout><NotFoundPage /></PublicLayout>} />
              </Routes>
            </Suspense>
          </BrowserRouter>
        </AuthProvider>
      </LanguageProvider>
    </ThemeProvider>
  )
}

export default App
