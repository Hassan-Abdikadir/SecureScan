import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from 'react'
import { api } from '../services/api'
import type { ScanHistoryItem, ScanReport, ScanRequest } from '../types/scan'

interface BackendHealth {
  status: string
  service: string
  version: string
}

interface ScanContextValue {
  scans: ScanHistoryItem[]
  activeReport: ScanReport | null
  backendHealth: BackendHealth | null
  loadingList: boolean
  loadingReport: boolean
  scanning: boolean
  apiError: string | null
  scanError: string | null
  isScanModalOpen: boolean
  openScanModal: () => void
  closeScanModal: () => void
  selectScan: (scanId: string) => Promise<void>
  refreshScans: () => Promise<void>
  runNewScan: (payload: ScanRequest) => Promise<ScanReport | null>
  rescanActiveTarget: () => Promise<ScanReport | null>
  deleteScanById: (scanId: string) => Promise<void>
  exportActiveReport: () => void
}

const ScanContext = createContext<ScanContextValue | undefined>(undefined)

export function ScanProvider({ children }: { children: ReactNode }) {
  const [scans, setScans] = useState<ScanHistoryItem[]>([])
  const [activeReport, setActiveReport] = useState<ScanReport | null>(null)
  const [backendHealth, setBackendHealth] = useState<BackendHealth | null>(null)
  const [loadingList, setLoadingList] = useState(true)
  const [loadingReport, setLoadingReport] = useState(false)
  const [scanning, setScanning] = useState(false)
  const [apiError, setApiError] = useState<string | null>(null)
  const [scanError, setScanError] = useState<string | null>(null)
  const [isScanModalOpen, setIsScanModalOpen] = useState(false)

  const activeIdRef = useRef<string | null>(null)

  const selectScan = useCallback(async (scanId: string) => {
    setLoadingReport(true)
    try {
      const report = await api.getScan(scanId)
      activeIdRef.current = report.id
      setActiveReport(report)
      setApiError(null)
    } catch (err) {
      setApiError(err instanceof Error ? err.message : 'Failed to load scan report.')
    } finally {
      setLoadingReport(false)
    }
  }, [])

  const refreshScans = useCallback(async () => {
    setLoadingList(true)
    try {
      const [healthData, list] = await Promise.all([
        api.health().catch(() => null),
        api.listScans(),
      ])
      setBackendHealth(healthData)
      setScans(list)
      setApiError(null)

      if (list.length > 0) {
        const currentId = activeIdRef.current
        const stillExists = currentId && list.some((s) => s.id === currentId)
        if (!stillExists) {
          await selectScan(list[0].id)
        }
      } else {
        activeIdRef.current = null
        setActiveReport(null)
      }
    } catch (err) {
      setBackendHealth(null)
      setApiError(err instanceof Error ? err.message : 'Unable to reach SecureScan backend.')
    } finally {
      setLoadingList(false)
    }
  }, [selectScan])

  useEffect(() => {
    void refreshScans()
  }, [refreshScans])

  const runNewScan = useCallback(async (payload: ScanRequest) => {
    setScanning(true)
    setScanError(null)
    try {
      const report = await api.createScan(payload)
      activeIdRef.current = report.id
      setActiveReport(report)
      const list = await api.listScans()
      setScans(list)
      setIsScanModalOpen(false)
      return report
    } catch (err) {
      setScanError(err instanceof Error ? err.message : 'Failed to execute security scan.')
      return null
    } finally {
      setScanning(false)
    }
  }, [])

  const rescanActiveTarget = useCallback(async () => {
    if (!activeReport) return null
    return runNewScan({
      target_url: activeReport.target_url,
      api_endpoint: activeReport.api_endpoint,
      authorized_confirmation: true,
      check_headers: activeReport.header_analysis.checked,
      check_ssl: activeReport.ssl_tls.checked,
      check_api: activeReport.api_security.checked && Boolean(activeReport.api_endpoint),
    })
  }, [activeReport, runNewScan])

  const deleteScanById = useCallback(
    async (scanId: string) => {
      await api.deleteScan(scanId)
      const remaining = scans.filter((s) => s.id !== scanId)
      setScans(remaining)
      if (activeIdRef.current === scanId) {
        if (remaining.length > 0) {
          await selectScan(remaining[0].id)
        } else {
          activeIdRef.current = null
          setActiveReport(null)
        }
      }
    },
    [scans, selectScan],
  )

  const exportActiveReport = useCallback(() => {
    if (!activeReport) return
    const blob = new Blob([JSON.stringify(activeReport, null, 2)], {
      type: 'application/json',
    })
    const url = URL.createObjectURL(blob)
    const link = document.createElement('a')
    link.href = url
    link.download = `securescan-${activeReport.hostname}-${activeReport.id.slice(0, 8)}.json`
    link.click()
    URL.revokeObjectURL(url)
  }, [activeReport])

  return (
    <ScanContext.Provider
      value={{
        scans,
        activeReport,
        backendHealth,
        loadingList,
        loadingReport,
        scanning,
        apiError,
        scanError,
        isScanModalOpen,
        openScanModal: () => {
          setScanError(null)
          setIsScanModalOpen(true)
        },
        closeScanModal: () => setIsScanModalOpen(false),
        selectScan,
        refreshScans,
        runNewScan,
        rescanActiveTarget,
        deleteScanById,
        exportActiveReport,
      }}
    >
      {children}
    </ScanContext.Provider>
  )
}

export function useScans() {
  const ctx = useContext(ScanContext)
  if (!ctx) throw new Error('useScans must be used inside ScanProvider')
  return ctx
}
