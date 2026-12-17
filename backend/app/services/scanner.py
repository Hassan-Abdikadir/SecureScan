import asyncio
from datetime import datetime, timezone
import uuid

from app.schemas.scan import (
    ApiSecurityResult,
    HeaderAnalysisResult,
    ScanReport,
    ScanRequest,
    SslTlsResult,
)
from app.services.api_checker import check_api_security
from app.services.dns_redirect_checker import check_domain_security
from app.services.header_analyzer import analyze_http_headers
from app.services.recommendation_engine import build_findings_and_recommendations
from app.services.ssl_checker import check_ssl_tls
from app.services.url_validator import validate_target_url
from app.services.web_hygiene_checker import check_web_hygiene


async def run_defensive_scan(
    request: ScanRequest,
    *,
    allow_private_override: bool | None = None,
    allowed_domains: list[str] | None = None,
    strict_allowlist: bool = False,
    timeout_seconds: float | None = None,
) -> ScanReport:
    """Run all selected defensive security checks concurrently and assemble the report."""
    validated_main = validate_target_url(
        request.target_url, allow_private_override=allow_private_override
    )

    if strict_allowlist and allowed_domains is not None:
        if not any(
            validated_main.hostname == d or validated_main.hostname.endswith(f".{d}")
            for d in allowed_domains
        ):
            from app.services.url_validator import UrlValidationError

            raise UrlValidationError(
                f"Hostname '{validated_main.hostname}' is not in your Authorized Domains allowlist. "
                "Add it under Settings & Scope first."
            )

    validated_api_url: str | None = None
    if request.api_endpoint and request.api_endpoint.strip():
        validated_api = validate_target_url(
            request.api_endpoint, allow_private_override=allow_private_override
        )
        validated_api_url = validated_api.normalized_url

    async def _run_headers() -> HeaderAnalysisResult:
        if not request.check_headers:
            return HeaderAnalysisResult(checked=False, score=100)
        return await analyze_http_headers(
            validated_main.normalized_url, timeout_seconds=timeout_seconds
        )

    async def _run_ssl() -> SslTlsResult:
        if not request.check_ssl:
            return SslTlsResult(checked=False, score=100)
        return await check_ssl_tls(
            validated_main.hostname,
            validated_main.scheme,
            validated_main.port,
            timeout_seconds=timeout_seconds,
        )

    async def _run_api() -> ApiSecurityResult:
        if not request.check_api or not validated_api_url:
            return ApiSecurityResult(checked=False, score=100)
        return await check_api_security(validated_api_url, timeout_seconds=timeout_seconds)

    header_res, ssl_res, api_res, domain_res, hygiene_res = await asyncio.gather(
        _run_headers(),
        _run_ssl(),
        _run_api(),
        check_domain_security(validated_main.hostname, timeout_seconds=timeout_seconds),
        check_web_hygiene(validated_main.normalized_url, timeout_seconds=timeout_seconds),
    )

    findings, recommendations, summary, overall_score, grade = build_findings_and_recommendations(
        header_res, ssl_res, api_res, hygiene_res
    )

    return ScanReport(
        id=str(uuid.uuid4()),
        target_url=validated_main.normalized_url,
        hostname=validated_main.hostname,
        api_endpoint=validated_api_url,
        status="completed",
        overall_score=overall_score,
        grade=grade,
        created_at=datetime.now(timezone.utc),
        severity_summary=summary,
        header_analysis=header_res,
        ssl_tls=ssl_res,
        api_security=api_res,
        domain_security=domain_res,
        web_hygiene=hygiene_res,
        findings=findings,
        recommendations=recommendations,
    )
