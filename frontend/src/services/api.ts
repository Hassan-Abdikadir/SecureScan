import type {
  ApiKeyCreatedResponse,
  ApiKeyItem,
  AuditLogItem,
  AuthResponse,
  BatchScanResultItem,
  DashboardStats,
  ScanDiffResult,
  ScanHistoryItem,
  ScanReport,
  ScanRequest,
  ScopeSettings,
  ScopeSettingsUpdate,
  UserProfile,
  WatchlistItem,
} from '../types/scan'

const API_BASE = import.meta.env.VITE_API_BASE_URL ?? '/api/v1'

async function request<T>(path: string, options?: RequestInit): Promise<T> {
  const token = localStorage.getItem('securescan_token')
  const response = await fetch(`${API_BASE}${path}`, {
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...(options?.headers ?? {}),
    },
    ...options,
  })

  if (!response.ok) {
    let message = `Request failed (${response.status})`
    try {
      const data = await response.json()
      if (typeof data?.detail === 'string') {
        message = data.detail
      }
    } catch {
      // ignore json parse failure
    }
    throw new Error(message)
  }

  if (response.status === 204) {
    return undefined as T
  }
  return response.json() as Promise<T>
}

export const api = {
  health: () => request<{ status: string; service: string; version: string }>('/health'),
  getStats: () => request<DashboardStats>('/scans/stats/overview'),
  listScans: (search?: string) => {
    const query = search ? `?search=${encodeURIComponent(search)}` : ''
    return request<ScanHistoryItem[]>(`/scans${query}`)
  },
  getScan: (scanId: string) => request<ScanReport>(`/scans/${encodeURIComponent(scanId)}`),
  createScan: (payload: ScanRequest) =>
    request<ScanReport>('/scans', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  createBatchScan: (payload: {
    target_urls: string[]
    authorized_confirmation: boolean
    check_headers?: boolean
    check_ssl?: boolean
  }) =>
    request<BatchScanResultItem[]>('/scans/batch', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  seedDemoScans: () =>
    request<ScanHistoryItem[]>('/scans/demo-seed', {
      method: 'POST',
    }),
  getScanSarif: (scanId: string) =>
    request<Record<string, unknown>>(`/scans/${encodeURIComponent(scanId)}/sarif`),
  testWebhook: () =>
    request<{ delivered: boolean; detail: string }>('/settings/test-webhook', {
      method: 'POST',
    }),
  deleteScan: (scanId: string) =>
    request<void>(`/scans/${encodeURIComponent(scanId)}`, {
      method: 'DELETE',
    }),
  getSettings: () => request<ScopeSettings>('/settings'),
  updateSettings: (payload: ScopeSettingsUpdate) =>
    request<ScopeSettings>('/settings', {
      method: 'PUT',
      body: JSON.stringify(payload),
    }),
  login: (email: string, password: string) =>
    request<AuthResponse>('/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email, password }),
    }),
  register: (email: string, full_name: string, password: string, role = 'analyst') =>
    request<AuthResponse>('/auth/register', {
      method: 'POST',
      body: JSON.stringify({ email, full_name, password, role }),
    }),
  me: () => request<UserProfile>('/auth/me'),
  listWatchlist: () => request<WatchlistItem[]>('/watchlist'),
  addWatchlist: (payload: {
    target_url: string
    interval_minutes: number
    min_score_threshold: number
    authorized_confirmation: boolean
  }) =>
    request<WatchlistItem>('/watchlist', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  checkWatchlistNow: (id: string) =>
    request<WatchlistItem>(`/watchlist/${encodeURIComponent(id)}/check-now`, {
      method: 'POST',
    }),
  deleteWatchlist: (id: string) =>
    request<void>(`/watchlist/${encodeURIComponent(id)}`, {
      method: 'DELETE',
    }),
  diffScans: (baselineId: string, currentId: string) =>
    request<ScanDiffResult>(
      `/scans/diff?baseline_id=${encodeURIComponent(baselineId)}&current_id=${encodeURIComponent(currentId)}`,
    ),
  getBadgeUrl: (hostname: string) =>
    `${API_BASE}/scans/badge/${encodeURIComponent(hostname)}.svg`,
  listApiKeys: () => request<ApiKeyItem[]>('/governance/api-keys'),
  createApiKey: (name: string) =>
    request<ApiKeyCreatedResponse>('/governance/api-keys', {
      method: 'POST',
      body: JSON.stringify({ name }),
    }),
  revokeApiKey: (id: string) =>
    request<void>(`/governance/api-keys/${encodeURIComponent(id)}`, {
      method: 'DELETE',
    }),
  listAuditLogs: () => request<AuditLogItem[]>('/governance/audit-logs'),
}
