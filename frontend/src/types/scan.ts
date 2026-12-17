export type Severity = 'critical' | 'high' | 'medium' | 'low' | 'info'
export type CheckStatus = 'pass' | 'warn' | 'fail' | 'info'

export interface ScanRequest {
  target_url: string
  api_endpoint?: string | null
  authorized_confirmation: boolean
  check_headers: boolean
  check_ssl: boolean
  check_api: boolean
}

export interface HeaderCheckItem {
  name: string
  present: boolean
  value: string | null
  status: CheckStatus
  severity: Severity
  description: string
  recommendation: string | null
}

export interface HeaderAnalysisResult {
  checked: boolean
  status_code: number | null
  final_url: string | null
  response_time_ms: number | null
  score: number
  headers: HeaderCheckItem[]
  disclosure_headers: Record<string, string>
  raw_headers?: Record<string, string>
  error: string | null
}

export interface SslTlsResult {
  checked: boolean
  https_enabled: boolean
  protocol_version: string | null
  cipher_suite: string | null
  cipher_bits?: number | null
  serial_number?: string | null
  cert_version?: number | null
  issuer: string | null
  subject: string | null
  san_domains: string[]
  valid_from: string | null
  valid_until: string | null
  days_until_expiry: number | null
  certificate_valid: boolean
  score: number
  error: string | null
}

export interface ApiCheckItem {
  check_name: string
  status: CheckStatus
  severity: Severity
  detail: string
  recommendation: string | null
}

export interface ApiSecurityResult {
  checked: boolean
  endpoint_url: string | null
  status_code: number | null
  response_time_ms?: number | null
  allowed_methods: string[]
  cors_allow_origin: string | null
  cors_allow_credentials: string | null
  content_type: string | null
  rate_limit_headers: Record<string, string>
  score: number
  checks: ApiCheckItem[]
  error: string | null
}

export interface DomainSecurityResult {
  checked: boolean
  http_redirects_to_https: boolean
  redirect_status_code: number | null
  redirect_location: string | null
  spf_present: boolean
  spf_record: string | null
  dmarc_present: boolean
  dmarc_record: string | null
  caa_present: boolean
  caa_records: string[]
  score: number
}

export interface CookieAuditItem {
  name: string
  secure: boolean
  http_only: boolean
  same_site: string | null
  issues: string[]
}

export interface WebHygieneResult {
  checked: boolean
  cookies: CookieAuditItem[]
  mixed_content_urls: string[]
  missing_sri_urls: string[]
  security_txt_present: boolean
  security_txt_url: string | null
  score: number
}

export interface FindingItem {
  id: string
  category: 'headers' | 'ssl_tls' | 'api' | 'general'
  title: string
  severity: Severity
  description: string
  evidence: string | null
  recommendation: string
  code_example?: string | null
  cwe_id?: string | null
  owasp_category?: string | null
  reference: string | null
}

export interface RecommendationItem {
  priority: Severity
  category: 'headers' | 'ssl_tls' | 'api' | 'general'
  title: string
  action: string
  example: string | null
  reference: string | null
}

export interface SeveritySummary {
  critical: number
  high: number
  medium: number
  low: number
  info: number
}

export interface ScanReport {
  id: string
  target_url: string
  hostname: string
  api_endpoint: string | null
  status: string
  overall_score: number
  grade: string
  created_at: string
  severity_summary: SeveritySummary
  header_analysis: HeaderAnalysisResult
  ssl_tls: SslTlsResult
  api_security: ApiSecurityResult
  domain_security?: DomainSecurityResult
  web_hygiene?: WebHygieneResult
  findings: FindingItem[]
  recommendations: RecommendationItem[]
}

export interface ScanHistoryItem {
  id: string
  target_url: string
  hostname: string
  api_endpoint: string | null
  status: string
  overall_score: number
  grade: string
  severity_summary: SeveritySummary
  created_at: string
}

export interface DashboardStats {
  total_scans: number
  average_score: number
  critical_findings: number
  high_findings: number
  recent_scans: ScanHistoryItem[]
}

export interface ScopeSettings {
  request_timeout_seconds: number
  allow_private_networks: boolean
  authorized_domains: string[]
  strict_allowlist_mode: boolean
  webhook_url?: string
  updated_at: string
}

export interface ScopeSettingsUpdate {
  request_timeout_seconds: number
  allow_private_networks: boolean
  authorized_domains: string[]
  strict_allowlist_mode: boolean
  webhook_url?: string
}

export interface BatchScanResultItem {
  target_url: string
  report: ScanReport | null
  error: string | null
}

export interface ScanDiffResult {
  baseline_id: string
  current_id: string
  baseline_hostname: string
  current_hostname: string
  baseline_score: number
  current_score: number
  score_delta: number
  baseline_grade: string
  current_grade: string
  resolved_findings: FindingItem[]
  new_regressions: FindingItem[]
  persistent_count: number
  header_changes: { name: string; before: string; after: string }[]
}

export interface ApiKeyItem {
  id: string
  name: string
  key_prefix: string
  created_by: string
  created_at: string
}

export interface ApiKeyCreatedResponse extends ApiKeyItem {
  plaintext_key: string
}

export interface AuditLogItem {
  id: string
  actor: string
  action: string
  target: string
  detail: string
  created_at: string
}

export interface UserProfile {
  id: string
  email: string
  full_name: string
  role: 'admin' | 'analyst' | string
}

export interface AuthResponse {
  access_token: string
  token_type: string
  user: UserProfile
}

export interface WatchlistItem {
  id: string
  target_url: string
  hostname: string
  interval_minutes: number
  min_score_threshold: number
  last_score: number | null
  last_grade: string | null
  last_scan_id: string | null
  alert_status: 'pending' | 'healthy' | 'alert' | string
  last_checked_at: string | null
  created_at: string
}
