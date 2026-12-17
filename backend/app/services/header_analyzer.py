import time
import httpx

from app.core.config import get_settings
from app.schemas.scan import HeaderAnalysisResult, HeaderCheckItem, Severity

SECURITY_HEADER_SPECS: list[dict[str, str]] = [
    {
        "name": "Strict-Transport-Security",
        "severity": "high",
        "description": "Enforces HTTPS connections and helps protect against protocol downgrade and cookie hijacking.",
        "recommendation": "Add 'Strict-Transport-Security: max-age=31536000; includeSubDomains; preload' over HTTPS.",
    },
    {
        "name": "Content-Security-Policy",
        "severity": "high",
        "description": "Restricts trusted script, style, and resource origins to mitigate XSS and data injection.",
        "recommendation": "Define a strict Content-Security-Policy (e.g., \"default-src 'self'; object-src 'none'; frame-ancestors 'none'\").",
    },
    {
        "name": "X-Frame-Options",
        "severity": "medium",
        "description": "Protects against clickjacking by controlling whether the site can be framed.",
        "recommendation": "Set 'X-Frame-Options: DENY' or 'SAMEORIGIN' (and pair with CSP frame-ancestors).",
    },
    {
        "name": "X-Content-Type-Options",
        "severity": "medium",
        "description": "Prevents browsers from MIME-sniffing responses away from the declared Content-Type.",
        "recommendation": "Set 'X-Content-Type-Options: nosniff'.",
    },
    {
        "name": "Referrer-Policy",
        "severity": "low",
        "description": "Controls how much referrer information is sent with cross-origin requests.",
        "recommendation": "Set 'Referrer-Policy: strict-origin-when-cross-origin' or 'no-referrer'.",
    },
    {
        "name": "Permissions-Policy",
        "severity": "low",
        "description": "Restricts browser features such as camera, microphone, and geolocation.",
        "recommendation": "Set 'Permissions-Policy: camera=(), microphone=(), geolocation=()'.",
    },
    {
        "name": "Cross-Origin-Opener-Policy",
        "severity": "low",
        "description": "Isolates browsing context to mitigate cross-origin side-channel attacks.",
        "recommendation": "Set 'Cross-Origin-Opener-Policy: same-origin'.",
    },
    {
        "name": "Cross-Origin-Resource-Policy",
        "severity": "low",
        "description": "Prevents unauthorized cross-origin loading of sensitive resources.",
        "recommendation": "Set 'Cross-Origin-Resource-Policy: same-origin' or 'same-site'.",
    },
]

DISCLOSURE_HEADERS = ("Server", "X-Powered-By", "X-AspNet-Version", "X-AspNetMvc-Version")

SEVERITY_PENALTY: dict[Severity, int] = {
    "critical": 30,
    "high": 20,
    "medium": 12,
    "low": 6,
    "info": 0,
}


def evaluate_headers(
    response_headers: dict[str, str],
    *,
    status_code: int | None = None,
    final_url: str | None = None,
    response_time_ms: int | None = None,
) -> HeaderAnalysisResult:
    """Pure header evaluation helper (also directly unit-testable)."""
    lower_map = {k.lower(): v for k, v in response_headers.items()}
    checks: list[HeaderCheckItem] = []
    score = 100

    for spec in SECURITY_HEADER_SPECS:
        name = spec["name"]
        severity: Severity = spec["severity"]  # type: ignore[assignment]
        val = lower_map.get(name.lower())

        if not val:
            score -= SEVERITY_PENALTY[severity]
            checks.append(
                HeaderCheckItem(
                    name=name,
                    present=False,
                    value=None,
                    status="fail" if severity in ("critical", "high", "medium") else "warn",
                    severity=severity,
                    description=spec["description"],
                    recommendation=spec["recommendation"],
                )
            )
            continue

        # Additional passive quality checks for key headers
        lower_val = val.lower()
        if name == "Content-Security-Policy" and ("'unsafe-inline'" in lower_val or "'unsafe-eval'" in lower_val):
            score -= 8
            checks.append(
                HeaderCheckItem(
                    name=name,
                    present=True,
                    value=val,
                    status="warn",
                    severity="medium",
                    description="CSP is present but allows 'unsafe-inline' or 'unsafe-eval'.",
                    recommendation="Replace 'unsafe-inline' and 'unsafe-eval' with nonces or strict hashes.",
                )
            )
        elif name == "X-Content-Type-Options" and lower_val.strip() != "nosniff":
            score -= 8
            checks.append(
                HeaderCheckItem(
                    name=name,
                    present=True,
                    value=val,
                    status="warn",
                    severity="medium",
                    description="X-Content-Type-Options should be set strictly to 'nosniff'.",
                    recommendation=spec["recommendation"],
                )
            )
        elif name == "Strict-Transport-Security" and "max-age=0" in lower_val:
            score -= 15
            checks.append(
                HeaderCheckItem(
                    name=name,
                    present=True,
                    value=val,
                    status="fail",
                    severity="high",
                    description="HSTS header has max-age=0, which disables HSTS protection.",
                    recommendation=spec["recommendation"],
                )
            )
        else:
            checks.append(
                HeaderCheckItem(
                    name=name,
                    present=True,
                    value=val,
                    status="pass",
                    severity="info",
                    description=spec["description"],
                    recommendation=None,
                )
            )

    disclosure: dict[str, str] = {}
    for header_name in DISCLOSURE_HEADERS:
        val = lower_map.get(header_name.lower())
        if val:
            disclosure[header_name] = val
            score -= 3

    sanitized_raw: dict[str, str] = {}
    for k, v in response_headers.items():
        if k.lower() == "set-cookie":
            sanitized_raw[k] = "[redacted for defensive privacy]"
        else:
            sanitized_raw[k] = v

    return HeaderAnalysisResult(
        checked=True,
        status_code=status_code,
        final_url=final_url,
        response_time_ms=response_time_ms,
        score=max(0, min(100, score)),
        headers=checks,
        disclosure_headers=disclosure,
        raw_headers=sanitized_raw,
    )


async def analyze_http_headers(
    target_url: str, *, timeout_seconds: float | None = None
) -> HeaderAnalysisResult:
    """Perform a single passive HTTP GET request to inspect security headers."""
    settings = get_settings()
    timeout = timeout_seconds if timeout_seconds is not None else settings.request_timeout_seconds
    start = time.perf_counter()
    try:
        async with httpx.AsyncClient(
            timeout=timeout,
            follow_redirects=True,
            max_redirects=5,
            headers={"User-Agent": "SecureScan-Defensive-Auditor/1.0"},
        ) as client:
            response = await client.get(target_url)
            elapsed_ms = int((time.perf_counter() - start) * 1000)
            return evaluate_headers(
                dict(response.headers),
                status_code=response.status_code,
                final_url=str(response.url),
                response_time_ms=elapsed_ms,
            )
    except httpx.HTTPError as exc:
        return HeaderAnalysisResult(
            checked=True,
            score=0,
            error=f"HTTP request failed: {exc}",
        )
