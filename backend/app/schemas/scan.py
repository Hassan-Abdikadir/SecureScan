from datetime import datetime
from typing import Literal
from pydantic import BaseModel, Field

Severity = Literal["critical", "high", "medium", "low", "info"]
CheckStatus = Literal["pass", "warn", "fail", "info"]


class ScanRequest(BaseModel):
    target_url: str = Field(..., min_length=4, max_length=2048, description="Authorized website URL (http:// or https://)")
    api_endpoint: str | None = Field(
        default=None,
        max_length=2048,
        description="Optional authorized API endpoint URL to assess",
    )
    authorized_confirmation: bool = Field(
        ...,
        description="Explicit confirmation that you own or have written authorization to assess this target",
    )
    check_headers: bool = True
    check_ssl: bool = True
    check_api: bool = True


class HeaderCheckItem(BaseModel):
    name: str
    present: bool
    value: str | None = None
    status: CheckStatus
    severity: Severity
    description: str
    recommendation: str | None = None


class HeaderAnalysisResult(BaseModel):
    checked: bool = True
    status_code: int | None = None
    final_url: str | None = None
    response_time_ms: int | None = None
    score: int = 0
    headers: list[HeaderCheckItem] = Field(default_factory=list)
    disclosure_headers: dict[str, str] = Field(default_factory=dict)
    raw_headers: dict[str, str] = Field(default_factory=dict)
    error: str | None = None


class SslTlsResult(BaseModel):
    checked: bool = True
    https_enabled: bool = False
    protocol_version: str | None = None
    cipher_suite: str | None = None
    cipher_bits: int | None = None
    serial_number: str | None = None
    cert_version: int | None = None
    issuer: str | None = None
    subject: str | None = None
    san_domains: list[str] = Field(default_factory=list)
    valid_from: str | None = None
    valid_until: str | None = None
    days_until_expiry: int | None = None
    certificate_valid: bool = False
    score: int = 0
    error: str | None = None


class ApiCheckItem(BaseModel):
    check_name: str
    status: CheckStatus
    severity: Severity
    detail: str
    recommendation: str | None = None


class ApiSecurityResult(BaseModel):
    checked: bool = False
    endpoint_url: str | None = None
    status_code: int | None = None
    response_time_ms: int | None = None
    allowed_methods: list[str] = Field(default_factory=list)
    cors_allow_origin: str | None = None
    cors_allow_credentials: str | None = None
    content_type: str | None = None
    rate_limit_headers: dict[str, str] = Field(default_factory=dict)
    score: int = 100
    checks: list[ApiCheckItem] = Field(default_factory=list)
    error: str | None = None


class DomainSecurityResult(BaseModel):
    checked: bool = False
    http_redirects_to_https: bool = False
    redirect_status_code: int | None = None
    redirect_location: str | None = None
    spf_present: bool = False
    spf_record: str | None = None
    dmarc_present: bool = False
    dmarc_record: str | None = None
    caa_present: bool = False
    caa_records: list[str] = Field(default_factory=list)
    score: int = 100


class CookieAuditItem(BaseModel):
    name: str
    secure: bool
    http_only: bool
    same_site: str | None = None
    issues: list[str] = Field(default_factory=list)


class WebHygieneResult(BaseModel):
    checked: bool = False
    cookies: list[CookieAuditItem] = Field(default_factory=list)
    mixed_content_urls: list[str] = Field(default_factory=list)
    missing_sri_urls: list[str] = Field(default_factory=list)
    security_txt_present: bool = False
    security_txt_url: str | None = None
    score: int = 100


class FindingItem(BaseModel):
    id: str
    category: Literal["headers", "ssl_tls", "api", "general"]
    title: str
    severity: Severity
    description: str
    evidence: str | None = None
    recommendation: str
    code_example: str | None = None
    cwe_id: str | None = None
    owasp_category: str | None = None
    reference: str | None = None


class RecommendationItem(BaseModel):
    priority: Severity
    category: Literal["headers", "ssl_tls", "api", "general"]
    title: str
    action: str
    example: str | None = None
    reference: str | None = None


class SeveritySummary(BaseModel):
    critical: int = 0
    high: int = 0
    medium: int = 0
    low: int = 0
    info: int = 0


class ScanReport(BaseModel):
    id: str
    target_url: str
    hostname: str
    api_endpoint: str | None = None
    status: str
    overall_score: int
    grade: str
    created_at: datetime
    severity_summary: SeveritySummary
    header_analysis: HeaderAnalysisResult
    ssl_tls: SslTlsResult
    api_security: ApiSecurityResult
    domain_security: DomainSecurityResult = Field(default_factory=DomainSecurityResult)
    web_hygiene: WebHygieneResult = Field(default_factory=WebHygieneResult)
    findings: list[FindingItem] = Field(default_factory=list)
    recommendations: list[RecommendationItem] = Field(default_factory=list)


class ScanHistoryItem(BaseModel):
    id: str
    target_url: str
    hostname: str
    api_endpoint: str | None = None
    status: str
    overall_score: int
    grade: str
    severity_summary: SeveritySummary
    created_at: datetime


class DashboardStats(BaseModel):
    total_scans: int
    average_score: float
    critical_findings: int
    high_findings: int
    recent_scans: list[ScanHistoryItem]
