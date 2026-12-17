import time
import httpx

from app.core.config import get_settings
from app.schemas.scan import ApiCheckItem, ApiSecurityResult

RATE_LIMIT_HEADER_KEYS = (
    "x-ratelimit-limit",
    "x-ratelimit-remaining",
    "ratelimit-limit",
    "ratelimit-remaining",
    "retry-after",
)

DANGEROUS_METHODS = {"TRACE", "TRACK", "DEBUG"}


async def check_api_security(
    endpoint_url: str, *, timeout_seconds: float | None = None
) -> ApiSecurityResult:
    """Perform passive, non-destructive API endpoint security configuration checks."""
    settings = get_settings()
    timeout = timeout_seconds if timeout_seconds is not None else settings.request_timeout_seconds
    checks: list[ApiCheckItem] = []
    score = 100

    # 1. HTTPS enforcement check
    if not endpoint_url.lower().startswith("https://"):
        score -= 30
        checks.append(
            ApiCheckItem(
                check_name="HTTPS Transport",
                status="fail",
                severity="high",
                detail="API endpoint is using unencrypted HTTP instead of HTTPS.",
                recommendation="Serve all API endpoints exclusively over HTTPS (TLS 1.2+).",
            )
        )
    else:
        checks.append(
            ApiCheckItem(
                check_name="HTTPS Transport",
                status="pass",
                severity="info",
                detail="API endpoint uses HTTPS transport.",
            )
        )

    try:
        async with httpx.AsyncClient(
            timeout=timeout,
            follow_redirects=True,
            max_redirects=3,
            headers={
                "User-Agent": "SecureScan-Defensive-Auditor/1.0",
                "Origin": "https://securescan-audit.invalid",
            },
        ) as client:
            start = time.perf_counter()
            get_resp = await client.get(endpoint_url)
            elapsed_ms = int((time.perf_counter() - start) * 1000)
            lower_headers = {k.lower(): v for k, v in get_resp.headers.items()}

            # 2. CORS configuration analysis
            cors_origin = lower_headers.get("access-control-allow-origin")
            cors_creds = lower_headers.get("access-control-allow-credentials")
            if cors_origin == "*" and (cors_creds or "").lower() == "true":
                score -= 30
                checks.append(
                    ApiCheckItem(
                        check_name="CORS Configuration",
                        status="fail",
                        severity="critical",
                        detail="Wildcard Access-Control-Allow-Origin '*' combined with Allow-Credentials 'true'.",
                        recommendation="Restrict Access-Control-Allow-Origin to an explicit allowlist of trusted origins.",
                    )
                )
            elif cors_origin == "https://securescan-audit.invalid":
                score -= 25
                checks.append(
                    ApiCheckItem(
                        check_name="CORS Configuration",
                        status="fail",
                        severity="high",
                        detail="API reflects arbitrary Origin headers in Access-Control-Allow-Origin.",
                        recommendation="Validate incoming Origin headers against a strict allowlist.",
                    )
                )
            elif cors_origin == "*":
                score -= 8
                checks.append(
                    ApiCheckItem(
                        check_name="CORS Configuration",
                        status="warn",
                        severity="low",
                        detail="API allows wildcard CORS ('*'). Acceptable only for public, non-sensitive endpoints.",
                        recommendation="Restrict CORS origins if this API handles authenticated or private data.",
                    )
                )
            else:
                checks.append(
                    ApiCheckItem(
                        check_name="CORS Configuration",
                        status="pass",
                        severity="info",
                        detail="No overly permissive CORS reflection detected.",
                    )
                )

            # 3. Content-Type & nosniff check
            content_type = lower_headers.get("content-type")
            nosniff = lower_headers.get("x-content-type-options")
            if content_type and "application/json" in content_type.lower() and (nosniff or "").lower() == "nosniff":
                checks.append(
                    ApiCheckItem(
                        check_name="Response Content-Type Hygiene",
                        status="pass",
                        severity="info",
                        detail=f"Content-Type is '{content_type}' with X-Content-Type-Options: nosniff.",
                    )
                )
            else:
                score -= 8
                checks.append(
                    ApiCheckItem(
                        check_name="Response Content-Type Hygiene",
                        status="warn",
                        severity="low",
                        detail=f"Content-Type='{content_type or 'missing'}', X-Content-Type-Options='{nosniff or 'missing'}'.",
                        recommendation="Return explicit Content-Type (e.g., application/json; charset=utf-8) and X-Content-Type-Options: nosniff.",
                    )
                )

            # 4. Rate-limiting headers visibility
            rate_headers = {
                k: lower_headers[k] for k in RATE_LIMIT_HEADER_KEYS if k in lower_headers
            }
            if rate_headers:
                checks.append(
                    ApiCheckItem(
                        check_name="Rate Limiting Headers",
                        status="pass",
                        severity="info",
                        detail=f"Rate-limit headers present: {', '.join(rate_headers.keys())}.",
                    )
                )
            else:
                score -= 8
                checks.append(
                    ApiCheckItem(
                        check_name="Rate Limiting Headers",
                        status="warn",
                        severity="low",
                        detail="No standard RateLimit headers were detected in the API response.",
                        recommendation="Enforce API rate limiting and expose standard RateLimit-* headers to clients.",
                    )
                )

            # 5. Cache-Control hygiene
            cache_control = lower_headers.get("cache-control", "")
            if "no-store" in cache_control.lower() or "private" in cache_control.lower():
                checks.append(
                    ApiCheckItem(
                        check_name="Cache-Control Policy",
                        status="pass",
                        severity="info",
                        detail=f"Cache-Control set to '{cache_control}'.",
                    )
                )
            else:
                score -= 6
                checks.append(
                    ApiCheckItem(
                        check_name="Cache-Control Policy",
                        status="warn",
                        severity="low",
                        detail=f"Cache-Control is '{cache_control or 'missing'}'. Sensitive API responses should prevent shared caching.",
                        recommendation="Set 'Cache-Control: no-store' on endpoints returning sensitive or user-specific data.",
                    )
                )

            # 6. Passive verbose error / stack trace check
            body_preview = (get_resp.text or "")[:2000].lower()
            trace_markers = ("traceback (most recent call last)", "stacktrace", "at object.<anonymous>", "syntaxerror:")
            if any(marker in body_preview for marker in trace_markers):
                score -= 20
                checks.append(
                    ApiCheckItem(
                        check_name="Verbose Error Handling",
                        status="fail",
                        severity="high",
                        detail="Response body appears to expose internal stack traces or debug error details.",
                        recommendation="Disable debug mode in production and return sanitized error messages with correlation IDs.",
                    )
                )
            else:
                checks.append(
                    ApiCheckItem(
                        check_name="Verbose Error Handling",
                        status="pass",
                        severity="info",
                        detail="No internal stack traces or debug tracebacks detected in API response.",
                    )
                )

            # 7. Passive OPTIONS check for allowed methods
            allowed_methods: list[str] = []
            try:
                opt_resp = await client.options(endpoint_url)
                allow_hdr = opt_resp.headers.get("allow") or opt_resp.headers.get("access-control-allow-methods") or ""
                allowed_methods = [m.strip().upper() for m in allow_hdr.split(",") if m.strip()]
                risky = [m for m in allowed_methods if m in DANGEROUS_METHODS]
                if risky:
                    score -= 15
                    checks.append(
                        ApiCheckItem(
                            check_name="HTTP Methods Hygiene",
                            status="fail",
                            severity="medium",
                            detail=f"Potentially unsafe HTTP methods advertised: {', '.join(risky)}.",
                            recommendation="Disable legacy/debug HTTP methods such as TRACE, TRACK, and DEBUG.",
                        )
                    )
                else:
                    checks.append(
                        ApiCheckItem(
                            check_name="HTTP Methods Hygiene",
                            status="pass",
                            severity="info",
                            detail=(
                                f"Advertised methods: {', '.join(allowed_methods)}"
                                if allowed_methods
                                else "No unsafe HTTP methods advertised via OPTIONS."
                            ),
                        )
                    )
            except httpx.HTTPError:
                checks.append(
                    ApiCheckItem(
                        check_name="HTTP Methods Hygiene",
                        status="info",
                        severity="info",
                        detail="OPTIONS preflight check did not return method metadata.",
                    )
                )

            return ApiSecurityResult(
                checked=True,
                endpoint_url=endpoint_url,
                status_code=get_resp.status_code,
                response_time_ms=elapsed_ms,
                allowed_methods=allowed_methods,
                cors_allow_origin=cors_origin,
                cors_allow_credentials=cors_creds,
                content_type=content_type,
                rate_limit_headers=rate_headers,
                score=max(0, min(100, score)),
                checks=checks,
            )
    except httpx.HTTPError as exc:
        return ApiSecurityResult(
            checked=True,
            endpoint_url=endpoint_url,
            score=0,
            checks=checks,
            error=f"API request failed: {exc}",
        )
