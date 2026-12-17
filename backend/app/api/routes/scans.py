import asyncio
from datetime import datetime, timedelta, timezone
import uuid
from fastapi import APIRouter, Depends, HTTPException, Query, Response, status
from pydantic import BaseModel, Field
from sqlalchemy import desc
from sqlalchemy.orm import Session

from app.db.audit import record_audit
from app.db.database import get_db
from app.db.models import ScanRecord
from app.schemas.scan import (
    DashboardStats,
    ScanHistoryItem,
    ScanReport,
    ScanRequest,
    SeveritySummary,
)
from app.api.routes.settings import get_or_create_settings
from app.services.header_analyzer import evaluate_headers
from app.services.recommendation_engine import build_findings_and_recommendations
from app.services.scanner import run_defensive_scan
from app.services.url_validator import UrlValidationError

router = APIRouter(prefix="/scans", tags=["scans"])


def _record_to_history_item(record: ScanRecord) -> ScanHistoryItem:
    return ScanHistoryItem(
        id=record.id,
        target_url=record.target_url,
        hostname=record.hostname,
        api_endpoint=record.api_endpoint,
        status=record.status,
        overall_score=record.overall_score,
        grade=record.grade,
        severity_summary=SeveritySummary(
            critical=record.critical_count,
            high=record.high_count,
            medium=record.medium_count,
            low=record.low_count,
            info=record.info_count,
        ),
        created_at=record.created_at,
    )


@router.post("", response_model=ScanReport, status_code=status.HTTP_201_CREATED)
async def create_scan(payload: ScanRequest, db: Session = Depends(get_db)) -> ScanReport:
    if not payload.authorized_confirmation:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="You must confirm that you own or have explicit authorization to assess this target.",
        )

    scope_cfg = get_or_create_settings(db)
    allowed_domains = [
        d.strip().lower()
        for d in scope_cfg.authorized_domains_csv.split(",")
        if d.strip()
    ]

    try:
        report = await run_defensive_scan(
            payload,
            allow_private_override=scope_cfg.allow_private_networks,
            allowed_domains=allowed_domains,
            strict_allowlist=scope_cfg.strict_allowlist_mode,
            timeout_seconds=scope_cfg.request_timeout_seconds,
        )
    except UrlValidationError as exc:
        raise HTTPException(status_code=status.HTTP_422_UNPROCESSABLE_ENTITY, detail=str(exc)) from exc

    record = ScanRecord(
        id=report.id,
        target_url=report.target_url,
        hostname=report.hostname,
        api_endpoint=report.api_endpoint,
        status=report.status,
        overall_score=report.overall_score,
        grade=report.grade,
        critical_count=report.severity_summary.critical,
        high_count=report.severity_summary.high,
        medium_count=report.severity_summary.medium,
        low_count=report.severity_summary.low,
        info_count=report.severity_summary.info,
        report_json=report.model_dump_json(),
        created_at=report.created_at,
    )
    db.add(record)
    db.commit()
    record_audit(
        db,
        action="SCAN_EXECUTED",
        target=report.hostname,
        detail=f"Score {report.overall_score}/100 (Grade {report.grade}) • {len(report.findings)} findings",
    )
    return report


@router.get("", response_model=list[ScanHistoryItem])
def list_scans(
    search: str | None = Query(default=None, max_length=255),
    limit: int = Query(default=50, ge=1, le=200),
    db: Session = Depends(get_db),
) -> list[ScanHistoryItem]:
    query = db.query(ScanRecord)
    if search and search.strip():
        pattern = f"%{search.strip().lower()}%"
        query = query.filter(ScanRecord.hostname.ilike(pattern) | ScanRecord.target_url.ilike(pattern))
    records = query.order_by(desc(ScanRecord.created_at)).limit(limit).all()
    return [_record_to_history_item(rec) for rec in records]


@router.get("/stats/overview", response_model=DashboardStats)
def get_dashboard_stats(db: Session = Depends(get_db)) -> DashboardStats:
    records = db.query(ScanRecord).order_by(desc(ScanRecord.created_at)).all()
    total = len(records)
    avg_score = round(sum(r.overall_score for r in records) / total, 1) if total else 0.0
    critical_total = sum(r.critical_count for r in records)
    high_total = sum(r.high_count for r in records)
    recent = [_record_to_history_item(r) for r in records[:5]]
    return DashboardStats(
        total_scans=total,
        average_score=avg_score,
        critical_findings=critical_total,
        high_findings=high_total,
        recent_scans=recent,
    )


@router.get("/badge/{hostname}.svg")
def get_trust_badge_svg(hostname: str, db: Session = Depends(get_db)) -> Response:
    """Return a live embeddable SVG Security Posture Trust Badge for a scanned hostname."""
    clean_host = hostname.strip().lower()
    record = (
        db.query(ScanRecord)
        .filter(ScanRecord.hostname == clean_host)
        .order_by(desc(ScanRecord.created_at))
        .first()
    )
    if record:
        label_right = f"Grade {record.grade} • {record.overall_score}/100"
        color = (
            "#10b981"
            if record.overall_score >= 85
            else "#06b6d4"
            if record.overall_score >= 70
            else "#f59e0b"
            if record.overall_score >= 55
            else "#f43f5e"
        )
    else:
        label_right = "Not Audited"
        color = "#64748b"

    svg = f"""<svg xmlns="http://www.w3.org/2000/svg" width="224" height="24" role="img" aria-label="SecureScan: {label_right}">
  <linearGradient id="s" x2="0" y2="100%">
    <stop offset="0" stop-color="#fff" stop-opacity=".08"/>
    <stop offset="1" stop-opacity=".12"/>
  </linearGradient>
  <clipPath id="r"><rect width="224" height="24" rx="5" fill="#fff"/></clipPath>
  <g clip-path="url(#r)">
    <rect width="92" height="24" fill="#0f172a"/>
    <rect x="92" width="132" height="24" fill="{color}"/>
    <rect width="224" height="24" fill="url(#s)"/>
  </g>
  <g fill="#fff" text-anchor="middle" font-family="Verdana,Geneva,DejaVu Sans,sans-serif" font-size="11" font-weight="700">
    <text x="46" y="16">SecureScan</text>
    <text x="158" y="16">{label_right}</text>
  </g>
</svg>"""
    return Response(content=svg, media_type="image/svg+xml")


@router.get("/diff")
def diff_two_scans(
    baseline_id: str = Query(...),
    current_id: str = Query(...),
    db: Session = Depends(get_db),
) -> dict:
    """Compute a detailed security diff & regression report between two scans."""
    rec_a = db.query(ScanRecord).filter(ScanRecord.id == baseline_id).first()
    rec_b = db.query(ScanRecord).filter(ScanRecord.id == current_id).first()
    if not rec_a or not rec_b:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="One or both scan IDs were not found.")

    rep_a = ScanReport.model_validate_json(rec_a.report_json)
    rep_b = ScanReport.model_validate_json(rec_b.report_json)

    map_a = {f.title: f for f in rep_a.findings}
    map_b = {f.title: f for f in rep_b.findings}

    resolved = [f.model_dump() for title, f in map_a.items() if title not in map_b]
    regressions = [f.model_dump() for title, f in map_b.items() if title not in map_a]
    persistent = [f.model_dump() for title, f in map_b.items() if title in map_a]

    hdr_a = {h.name: h.status for h in rep_a.header_analysis.headers}
    hdr_b = {h.name: h.status for h in rep_b.header_analysis.headers}
    header_changes = [
        {"name": name, "before": hdr_a.get(name, "missing"), "after": hdr_b.get(name, "missing")}
        for name in sorted(set(hdr_a) | set(hdr_b))
        if hdr_a.get(name) != hdr_b.get(name)
    ]

    return {
        "baseline_id": rep_a.id,
        "current_id": rep_b.id,
        "baseline_hostname": rep_a.hostname,
        "current_hostname": rep_b.hostname,
        "baseline_score": rep_a.overall_score,
        "current_score": rep_b.overall_score,
        "score_delta": rep_b.overall_score - rep_a.overall_score,
        "baseline_grade": rep_a.grade,
        "current_grade": rep_b.grade,
        "resolved_findings": resolved,
        "new_regressions": regressions,
        "persistent_count": len(persistent),
        "header_changes": header_changes,
    }


@router.get("/{scan_id}", response_model=ScanReport)
def get_scan_report(scan_id: str, db: Session = Depends(get_db)) -> ScanReport:
    record = db.query(ScanRecord).filter(ScanRecord.id == scan_id).first()
    if not record:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Scan report not found.")
    return ScanReport.model_validate_json(record.report_json)


class BatchScanRequest(BaseModel):
    target_urls: list[str] = Field(..., min_length=1, max_length=10)
    authorized_confirmation: bool
    check_headers: bool = True
    check_ssl: bool = True


class BatchScanResultItem(BaseModel):
    target_url: str
    report: ScanReport | None = None
    error: str | None = None


@router.post("/demo-seed", response_model=list[ScanHistoryItem], status_code=status.HTTP_201_CREATED)
def seed_demo_scans(db: Session = Depends(get_db)) -> list[ScanHistoryItem]:
    """Seed 3 realistic defensive demo assessments for instant presentations and UI previews."""
    from app.schemas.scan import (
        ApiCheckItem,
        ApiSecurityResult,
        DomainSecurityResult,
        SslTlsResult,
        WebHygieneResult,
    )

    now = datetime.now(timezone.utc)
    samples = [
        (
            "https://portal.vaultcore.example",
            "portal.vaultcore.example",
            "https://api.vaultcore.example/v1/health",
            now - timedelta(days=2),
            {
                "Strict-Transport-Security": "max-age=31536000; includeSubDomains",
                "X-Frame-Options": "DENY",
                "X-Content-Type-Options": "nosniff",
                "Referrer-Policy": "strict-origin-when-cross-origin",
                "Server": "nginx/1.25.4",
            },
            SslTlsResult(
                checked=True,
                https_enabled=True,
                protocol_version="TLSv1.3",
                cipher_suite="TLS_AES_256_GCM_SHA384",
                cipher_bits=256,
                serial_number="04A9F12C88E71B",
                cert_version=3,
                issuer="CN=R3, O=Let's Encrypt, C=US",
                subject="CN=portal.vaultcore.example",
                san_domains=["portal.vaultcore.example", "*.vaultcore.example"],
                valid_from="Oct 01 00:00:00 2026 GMT",
                valid_until="Dec 30 23:59:59 2026 GMT",
                days_until_expiry=198,
                certificate_valid=True,
                score=98,
            ),
            ApiSecurityResult(
                checked=True,
                endpoint_url="https://api.vaultcore.example/v1/health",
                status_code=200,
                response_time_ms=84,
                allowed_methods=["GET", "POST", "OPTIONS"],
                cors_allow_origin="https://portal.vaultcore.example",
                cors_allow_credentials="true",
                content_type="application/json; charset=utf-8",
                rate_limit_headers={"ratelimit-limit": "60", "ratelimit-remaining": "59"},
                score=92,
                checks=[
                    ApiCheckItem(check_name="HTTPS Transport", status="pass", severity="info", detail="API endpoint uses HTTPS transport."),
                    ApiCheckItem(check_name="CORS Configuration", status="pass", severity="info", detail="Strict origin allowlist verified."),
                    ApiCheckItem(check_name="Rate Limiting Headers", status="pass", severity="info", detail="RateLimit headers active."),
                    ApiCheckItem(check_name="Cache-Control Policy", status="warn", severity="low", detail="Cache-Control header not explicitly set to no-store.", recommendation="Set 'Cache-Control: no-store' on sensitive API responses."),
                ],
            ),
        ),
        (
            "https://api.vaultcore.example",
            "api.vaultcore.example",
            "https://api.vaultcore.example/v2/status",
            now - timedelta(days=1),
            {
                "Strict-Transport-Security": "max-age=31536000; includeSubDomains; preload",
                "Content-Security-Policy": "default-src 'self'; script-src 'self' 'unsafe-inline'",
                "X-Frame-Options": "DENY",
                "X-Content-Type-Options": "nosniff",
                "Referrer-Policy": "strict-origin-when-cross-origin",
                "Permissions-Policy": "camera=(), microphone=()",
            },
            SslTlsResult(
                checked=True,
                https_enabled=True,
                protocol_version="TLSv1.3",
                cipher_suite="TLS_AES_256_GCM_SHA384",
                cipher_bits=256,
                serial_number="08F3B91A44D20C",
                cert_version=3,
                issuer="CN=E1, O=Let's Encrypt, C=US",
                subject="CN=api.vaultcore.example",
                san_domains=["api.vaultcore.example", "vaultcore.example"],
                valid_from="Nov 01 00:00:00 2026 GMT",
                valid_until="Feb 01 23:59:59 2027 GMT",
                days_until_expiry=248,
                certificate_valid=True,
                score=100,
            ),
            ApiSecurityResult(
                checked=True,
                endpoint_url="https://api.vaultcore.example/v2/status",
                status_code=200,
                response_time_ms=62,
                allowed_methods=["GET", "POST", "PUT", "OPTIONS"],
                cors_allow_origin="https://app.vaultcore.example",
                cors_allow_credentials="true",
                content_type="application/json",
                rate_limit_headers={"ratelimit-limit": "120", "ratelimit-remaining": "118"},
                score=96,
                checks=[
                    ApiCheckItem(check_name="HTTPS Transport", status="pass", severity="info", detail="API endpoint uses HTTPS transport."),
                    ApiCheckItem(check_name="CORS Configuration", status="pass", severity="info", detail="Strict origin allowlist verified."),
                    ApiCheckItem(check_name="Rate Limiting Headers", status="pass", severity="info", detail="RateLimit headers active."),
                    ApiCheckItem(check_name="Verbose Error Handling", status="pass", severity="info", detail="No stack traces exposed."),
                ],
            ),
        ),
        (
            "https://app.vaultcore.example",
            "app.vaultcore.example",
            "https://app.vaultcore.example/api/v1/profile",
            now,
            {
                "Strict-Transport-Security": "max-age=63072000; includeSubDomains; preload",
                "Content-Security-Policy": "default-src 'self'; object-src 'none'; frame-ancestors 'none'",
                "X-Frame-Options": "DENY",
                "X-Content-Type-Options": "nosniff",
                "Referrer-Policy": "strict-origin-when-cross-origin",
                "Permissions-Policy": "camera=(), microphone=(), geolocation=()",
                "Cross-Origin-Opener-Policy": "same-origin",
                "Cross-Origin-Resource-Policy": "same-origin",
            },
            SslTlsResult(
                checked=True,
                https_enabled=True,
                protocol_version="TLSv1.3",
                cipher_suite="TLS_AES_256_GCM_SHA384",
                cipher_bits=256,
                serial_number="09E2C45B77A10F",
                cert_version=3,
                issuer="CN=E1, O=Let's Encrypt, C=US",
                subject="CN=app.vaultcore.example",
                san_domains=["app.vaultcore.example", "www.vaultcore.example"],
                valid_from="Nov 15 00:00:00 2026 GMT",
                valid_until="Feb 15 23:59:59 2027 GMT",
                days_until_expiry=262,
                certificate_valid=True,
                score=100,
            ),
            ApiSecurityResult(
                checked=True,
                endpoint_url="https://app.vaultcore.example/api/v1/profile",
                status_code=200,
                response_time_ms=48,
                allowed_methods=["GET", "POST", "OPTIONS"],
                cors_allow_origin="https://app.vaultcore.example",
                cors_allow_credentials="true",
                content_type="application/json; charset=utf-8",
                rate_limit_headers={"ratelimit-limit": "100", "ratelimit-remaining": "99"},
                score=100,
                checks=[
                    ApiCheckItem(check_name="HTTPS Transport", status="pass", severity="info", detail="HTTPS enforced."),
                    ApiCheckItem(check_name="CORS Configuration", status="pass", severity="info", detail="Strict allowlist active."),
                    ApiCheckItem(check_name="Rate Limiting Headers", status="pass", severity="info", detail="RateLimit headers active."),
                ],
            ),
        ),
    ]

    created_items: list[ScanHistoryItem] = []
    for target_url, hostname, api_url, ts, hdrs, ssl_res, api_res in samples:
        h_res = evaluate_headers(hdrs, status_code=200, final_url=target_url, response_time_ms=72)
        dom_res = DomainSecurityResult(
            checked=True,
            http_redirects_to_https=True,
            redirect_status_code=301,
            redirect_location=target_url,
            spf_present=True,
            spf_record="v=spf1 include:_spf.vaultcore.example ~all",
            dmarc_present=True,
            dmarc_record="v=DMARC1; p=reject; rua=mailto:sec@vaultcore.example",
            caa_present=True,
            caa_records=['0 issue "letsencrypt.org"'],
            score=100,
        )
        hyg_res = WebHygieneResult(
            checked=True,
            cookies=[],
            mixed_content_urls=[],
            missing_sri_urls=[],
            security_txt_present=True,
            security_txt_url=f"{target_url}/.well-known/security.txt",
            score=100,
        )
        findings, recs, summary, overall_score, grade = build_findings_and_recommendations(
            h_res, ssl_res, api_res, hyg_res
        )
        report = ScanReport(
            id=str(uuid.uuid4()),
            target_url=target_url,
            hostname=hostname,
            api_endpoint=api_url,
            status="completed",
            overall_score=overall_score,
            grade=grade,
            created_at=ts,
            severity_summary=summary,
            header_analysis=h_res,
            ssl_tls=ssl_res,
            api_security=api_res,
            domain_security=dom_res,
            web_hygiene=hyg_res,
            findings=findings,
            recommendations=recs,
        )
        rec = ScanRecord(
            id=report.id,
            target_url=report.target_url,
            hostname=report.hostname,
            api_endpoint=report.api_endpoint,
            status=report.status,
            overall_score=report.overall_score,
            grade=report.grade,
            critical_count=summary.critical,
            high_count=summary.high,
            medium_count=summary.medium,
            low_count=summary.low,
            info_count=summary.info,
            report_json=report.model_dump_json(),
            created_at=report.created_at,
        )
        db.add(rec)
        created_items.append(_record_to_history_item(rec))

    db.commit()
    record_audit(db, action="DEMO_DATA_SEEDED", target="vaultcore.example", detail="Seeded 3 defensive demo reports")
    return created_items


@router.post("/batch", response_model=list[BatchScanResultItem], status_code=status.HTTP_201_CREATED)
async def create_batch_scan(
    payload: BatchScanRequest, db: Session = Depends(get_db)
) -> list[BatchScanResultItem]:
    if not payload.authorized_confirmation:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Authorization confirmation is required for batch scanning.",
        )

    scope_cfg = get_or_create_settings(db)
    allowed_domains = [
        d.strip().lower() for d in scope_cfg.authorized_domains_csv.split(",") if d.strip()
    ]

    async def _scan_one(url: str) -> BatchScanResultItem:
        try:
            rep = await run_defensive_scan(
                ScanRequest(
                    target_url=url,
                    authorized_confirmation=True,
                    check_headers=payload.check_headers,
                    check_ssl=payload.check_ssl,
                    check_api=False,
                ),
                allow_private_override=scope_cfg.allow_private_networks,
                allowed_domains=allowed_domains,
                strict_allowlist=scope_cfg.strict_allowlist_mode,
                timeout_seconds=scope_cfg.request_timeout_seconds,
            )
            return BatchScanResultItem(target_url=url, report=rep)
        except UrlValidationError as exc:
            return BatchScanResultItem(target_url=url, error=str(exc))

    results = await asyncio.gather(*[_scan_one(u.strip()) for u in payload.target_urls if u.strip()])
    for item in results:
        if item.report:
            rep = item.report
            db.add(
                ScanRecord(
                    id=rep.id,
                    target_url=rep.target_url,
                    hostname=rep.hostname,
                    api_endpoint=rep.api_endpoint,
                    status=rep.status,
                    overall_score=rep.overall_score,
                    grade=rep.grade,
                    critical_count=rep.severity_summary.critical,
                    high_count=rep.severity_summary.high,
                    medium_count=rep.severity_summary.medium,
                    low_count=rep.severity_summary.low,
                    info_count=rep.severity_summary.info,
                    report_json=rep.model_dump_json(),
                    created_at=rep.created_at,
                )
            )
    db.commit()
    return results


@router.get("/{scan_id}/sarif")
def export_scan_sarif(scan_id: str, db: Session = Depends(get_db)) -> dict:
    """Export findings in SARIF 2.1.0 format for GitHub Code Scanning & CI/CD pipelines."""
    record = db.query(ScanRecord).filter(ScanRecord.id == scan_id).first()
    if not record:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Scan report not found.")
    report = ScanReport.model_validate_json(record.report_json)

    level_map = {"critical": "error", "high": "error", "medium": "warning", "low": "note", "info": "note"}
    rules = []
    results = []
    for f in report.findings:
        rules.append(
            {
                "id": f.id,
                "name": f.title,
                "shortDescription": {"text": f.title},
                "fullDescription": {"text": f.description},
                "help": {"text": f.recommendation},
                "properties": {
                    "cwe": f.cwe_id or "CWE-693",
                    "owasp": f.owasp_category or "A05:2021 Security Misconfiguration",
                },
            }
        )
        results.append(
            {
                "ruleId": f.id,
                "level": level_map.get(f.severity, "warning"),
                "message": {"text": f"{f.title}: {f.description} Recommendation: {f.recommendation}"},
                "locations": [
                    {
                        "physicalLocation": {
                            "artifactLocation": {"uri": report.target_url},
                        }
                    }
                ],
            }
        )

    return {
        "$schema": "https://json.schemastore.org/sarif-2.1.0.json",
        "version": "2.1.0",
        "runs": [
            {
                "tool": {
                    "driver": {
                        "name": "SecureScan",
                        "version": "1.0.0",
                        "informationUri": "https://owasp.org/www-project-secure-headers/",
                        "rules": rules,
                    }
                },
                "results": results,
            }
        ],
    }


@router.delete("/{scan_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_scan(scan_id: str, db: Session = Depends(get_db)) -> None:
    record = db.query(ScanRecord).filter(ScanRecord.id == scan_id).first()
    if not record:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Scan report not found.")
    db.delete(record)
    db.commit()
