import { useEffect, useState } from 'react'
import { Link, useLocation, useParams } from 'react-router-dom'
import { ArrowLeft, Loader2 } from 'lucide-react'
import { api } from '../services/api'
import type { ScanReport } from '../types/scan'
import { ScanReportView } from '../components/ScanReportView'

export function ReportPage() {
  const { scanId } = useParams<{ scanId: string }>()
  const location = useLocation()
  const initialReport = (location.state as { report?: ScanReport } | null)?.report ?? null

  const [report, setReport] = useState<ScanReport | null>(initialReport)
  const [loading, setLoading] = useState(!initialReport)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    if (!scanId || initialReport?.id === scanId) return
    setLoading(true)
    api
      .getScan(scanId)
      .then((data) => {
        setReport(data)
        setError(null)
      })
      .catch((err: Error) => setError(err.message))
      .finally(() => setLoading(false))
  }, [scanId, initialReport])

  return (
    <div className="space-y-6">
      <Link
        to="/history"
        className="no-print inline-flex items-center gap-1.5 text-xs font-medium text-slate-400 hover:text-white"
      >
        <ArrowLeft className="h-3.5 w-3.5" /> Back to Scan History
      </Link>

      {loading && (
        <div className="flex items-center justify-center gap-2 py-16 text-sm text-slate-400">
          <Loader2 className="h-4 w-4 animate-spin" /> Loading report...
        </div>
      )}

      {error && (
        <div className="rounded-xl border border-rose-500/30 bg-rose-500/10 p-4 text-sm text-rose-200">
          {error}
        </div>
      )}

      {report && <ScanReportView report={report} />}
    </div>
  )
}
