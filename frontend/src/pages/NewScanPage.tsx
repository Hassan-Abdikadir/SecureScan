import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { api } from '../services/api'
import type { ScanRequest } from '../types/scan'
import { ScanForm } from '../components/ScanForm'

export function NewScanPage() {
  const navigate = useNavigate()
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const handleRunScan = async (payload: ScanRequest) => {
    setLoading(true)
    setError(null)
    try {
      const report = await api.createScan(payload)
      navigate(`/reports/${report.id}`, { state: { report } })
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to run security scan.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-white">New Defensive Security Assessment</h1>
        <p className="mt-1 text-sm text-slate-400">
          Inspect HTTP security headers, SSL/TLS certificate posture, and passive API configuration on an authorized target.
        </p>
      </div>
      <ScanForm onSubmit={handleRunScan} loading={loading} error={error} />
    </div>
  )
}
