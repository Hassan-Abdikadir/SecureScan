from app.schemas.scan import (
    ApiSecurityResult,
    FindingItem,
    HeaderAnalysisResult,
    RecommendationItem,
    Severity,
    SeveritySummary,
    SslTlsResult,
    WebHygieneResult,
)

SEVERITY_ORDER: dict[Severity, int] = {
    "critical": 0,
    "high": 1,
    "medium": 2,
    "low": 3,
    "info": 4,
}

HEADER_CODE_EXAMPLES: dict[str, str] = {
    "Strict-Transport-Security": 'add_header Strict-Transport-Security "max-age=31536000; includeSubDomains; preload" always;',
    "Content-Security-Policy": "add_header Content-Security-Policy \"default-src 'self'; script-src 'self'; object-src 'none'; frame-ancestors 'none'\" always;",
    "X-Frame-Options": 'add_header X-Frame-Options "DENY" always;',
    "X-Content-Type-Options": 'add_header X-Content-Type-Options "nosniff" always;',
    "Referrer-Policy": 'add_header Referrer-Policy "strict-origin-when-cross-origin" always;',
    "Permissions-Policy": 'add_header Permissions-Policy "camera=(), microphone=(), geolocation=()" always;',
    "Cross-Origin-Opener-Policy": 'add_header Cross-Origin-Opener-Policy "same-origin" always;',
    "Cross-Origin-Resource-Policy": 'add_header Cross-Origin-Resource-Policy "same-origin" always;',
}


HEADER_CWE_MAP: dict[str, tuple[str, str]] = {
    "Strict-Transport-Security": ("CWE-319", "A02:2021 Cryptographic Failures"),
    "Content-Security-Policy": ("CWE-693", "A05:2021 Security Misconfiguration"),
    "X-Frame-Options": ("CWE-1021", "A05:2021 Security Misconfiguration"),
    "X-Content-Type-Options": ("CWE-16", "A05:2021 Security Misconfiguration"),
    "Referrer-Policy": ("CWE-200", "A01:2021 Broken Access Control"),
    "Permissions-Policy": ("CWE-693", "A05:2021 Security Misconfiguration"),
    "Cross-Origin-Opener-Policy": ("CWE-346", "A05:2021 Security Misconfiguration"),
    "Cross-Origin-Resource-Policy": ("CWE-346", "A05:2021 Security Misconfiguration"),
}


def compute_grade(score: int) -> str:
    if score >= 96:
        return "A+"
    if score >= 92:
        return "A"
    if score >= 88:
        return "A-"
    if score >= 83:
        return "B+"
    if score >= 77:
        return "B"
    if score >= 70:
        return "C"
    if score >= 55:
        return "D"
    return "F"


def build_findings_and_recommendations(
    header_result: HeaderAnalysisResult,
    ssl_result: SslTlsResult,
    api_result: ApiSecurityResult,
    web_hygiene: WebHygieneResult | None = None,
) -> tuple[list[FindingItem], list[RecommendationItem], SeveritySummary, int, str]:
    findings: list[FindingItem] = []
    recommendations: list[RecommendationItem] = []
    counter = 1

    # --- Header findings ---
    if header_result.checked:
        if header_result.error:
            findings.append(
                FindingItem(
                    id=f"SEC-{counter:03d}",
                    category="headers",
                    title="HTTP Target Unreachable",
                    severity="high",
                    description=header_result.error,
                    recommendation="Verify target availability, DNS resolution, and firewall rules.",
                )
            )
            counter += 1
        else:
            for item in header_result.headers:
                if item.status in ("fail", "warn"):
                    cwe_id, owasp_cat = HEADER_CWE_MAP.get(
                        item.name, ("CWE-693", "A05:2021 Security Misconfiguration")
                    )
                    findings.append(
                        FindingItem(
                            id=f"SEC-{counter:03d}",
                            category="headers",
                            title=(
                                f"Missing {item.name} Header"
                                if not item.present
                                else f"Weak {item.name} Configuration"
                            ),
                            severity=item.severity,
                            description=item.description,
                            evidence=f"Header: {item.name} ({item.value or 'not present'})",
                            recommendation=item.recommendation or "Configure this security header per OWASP guidance.",
                            code_example=HEADER_CODE_EXAMPLES.get(item.name),
                            cwe_id=cwe_id,
                            owasp_category=owasp_cat,
                            reference="https://owasp.org/www-project-secure-headers/",
                        )
                    )
                    counter += 1
                    recommendations.append(
                        RecommendationItem(
                            priority=item.severity,
                            category="headers",
                            title=f"Harden {item.name}",
                            action=item.recommendation or f"Configure {item.name} securely.",
                            example=HEADER_CODE_EXAMPLES.get(item.name),
                            reference="https://owasp.org/www-project-secure-headers/",
                        )
                    )

            for hdr_name, hdr_val in header_result.disclosure_headers.items():
                findings.append(
                    FindingItem(
                        id=f"SEC-{counter:03d}",
                        category="headers",
                        title=f"Server Banner Discloses {hdr_name} Version",
                        severity="low",
                        description=f"The '{hdr_name}' header discloses backend technology details that aid fingerprinting.",
                        evidence=f"Header: {hdr_name}: {hdr_val}",
                        recommendation=f"Strip or obfuscate the '{hdr_name}' header at the reverse proxy or ASGI server.",
                        code_example="server_tokens off;\nproxy_hide_header X-Powered-By;",
                        cwe_id="CWE-200",
                        owasp_category="A05:2021 Security Misconfiguration",
                        reference="https://owasp.org/www-project-web-security-testing-guide/",
                    )
                )
                counter += 1
                recommendations.append(
                    RecommendationItem(
                        priority="low",
                        category="headers",
                        title=f"Suppress {hdr_name} Disclosure Banner",
                        action=f"Remove '{hdr_name}' from HTTP responses at the reverse proxy or web server layer.",
                        example="server_tokens off;\nproxy_hide_header X-Powered-By;",
                        reference="https://owasp.org/www-project-web-security-testing-guide/",
                    )
                )

    # --- SSL/TLS findings ---
    if ssl_result.checked:
        if ssl_result.error or not ssl_result.https_enabled:
            findings.append(
                FindingItem(
                    id=f"SEC-{counter:03d}",
                    category="ssl_tls",
                    title="SSL/TLS Verification Issue",
                    severity="high",
                    description=ssl_result.error or "HTTPS is not enabled on the target.",
                    evidence="TLS handshake failed or unencrypted HTTP",
                    recommendation="Deploy a valid TLS certificate (e.g., Let's Encrypt or trusted CA) and enforce HTTPS.",
                    code_example="ssl_protocols TLSv1.2 TLSv1.3;\nssl_prefer_server_ciphers off;",
                    cwe_id="CWE-295",
                    owasp_category="A02:2021 Cryptographic Failures",
                    reference="https://cheatsheetseries.owasp.org/cheatsheets/Transport_Layer_Security_Cheat_Sheet.html",
                )
            )
            counter += 1
            recommendations.append(
                RecommendationItem(
                    priority="high",
                    category="ssl_tls",
                    title="Enable and Verify Valid TLS Certificate",
                    action="Install a trusted TLS certificate, enforce HTTPS redirects, and enable TLS 1.2/1.3.",
                    example="ssl_protocols TLSv1.2 TLSv1.3;\nssl_prefer_server_ciphers off;",
                    reference="https://cheatsheetseries.owasp.org/cheatsheets/Transport_Layer_Security_Cheat_Sheet.html",
                )
            )
        else:
            if ssl_result.protocol_version in {"SSLv2", "SSLv3", "TLSv1", "TLSv1.0", "TLSv1.1"}:
                findings.append(
                    FindingItem(
                        id=f"SEC-{counter:03d}",
                        category="ssl_tls",
                        title=f"Deprecated TLS Protocol ({ssl_result.protocol_version})",
                        severity="high",
                        description="Target negotiated a deprecated TLS protocol version.",
                        evidence=f"Protocol: {ssl_result.protocol_version}",
                        recommendation="Disable TLS 1.0/1.1 and enforce TLS 1.2 and TLS 1.3 only.",
                        code_example="ssl_protocols TLSv1.2 TLSv1.3;",
                        cwe_id="CWE-327",
                        owasp_category="A02:2021 Cryptographic Failures",
                        reference="https://cheatsheetseries.owasp.org/cheatsheets/Transport_Layer_Security_Cheat_Sheet.html",
                    )
                )
                counter += 1
                recommendations.append(
                    RecommendationItem(
                        priority="high",
                        category="ssl_tls",
                        title="Upgrade TLS Protocol Support",
                        action="Disable legacy SSL/TLS versions and enable TLS 1.3 with strong AEAD cipher suites.",
                        example="ssl_protocols TLSv1.2 TLSv1.3;",
                    )
                )

            if ssl_result.days_until_expiry is not None and ssl_result.days_until_expiry <= 30:
                sev: Severity = (
                    "critical"
                    if ssl_result.days_until_expiry < 0
                    else "high"
                    if ssl_result.days_until_expiry <= 14
                    else "medium"
                )
                findings.append(
                    FindingItem(
                        id=f"SEC-{counter:03d}",
                        category="ssl_tls",
                        title=(
                            "TLS Certificate Expired"
                            if ssl_result.days_until_expiry < 0
                            else f"TLS Certificate Expiring Soon ({ssl_result.days_until_expiry} days)"
                        ),
                        severity=sev,
                        description="TLS certificate is expired or approaching expiration.",
                        evidence=f"Valid until: {ssl_result.valid_until}",
                        recommendation="Renew the TLS certificate and configure automated renewal (ACME/Certbot).",
                        code_example="certbot renew --dry-run",
                        cwe_id="CWE-298",
                        owasp_category="A02:2021 Cryptographic Failures",
                    )
                )
                counter += 1
                recommendations.append(
                    RecommendationItem(
                        priority=sev,
                        category="ssl_tls",
                        title="Renew TLS Certificate",
                        action="Renew the certificate immediately and set up automated certificate rotation.",
                        example="certbot renew --dry-run",
                    )
                )

    # --- API Security findings ---
    if api_result.checked:
        if api_result.error:
            findings.append(
                FindingItem(
                    id=f"SEC-{counter:03d}",
                    category="api",
                    title="API Endpoint Unreachable",
                    severity="medium",
                    description=api_result.error,
                    evidence=f"Endpoint: {api_result.endpoint_url}",
                    recommendation="Verify the API endpoint URL and ensure it accepts passive GET/OPTIONS checks.",
                )
            )
            counter += 1
        else:
            api_examples = {
                "CORS Configuration": 'app.add_middleware(CORSMiddleware, allow_origins=["https://app.example.com"], allow_credentials=True)',
                "Rate Limiting Headers": 'from slowapi import Limiter\n@limiter.limit("60/minute")',
                "Cache-Control Policy": 'response.headers["Cache-Control"] = "no-store"',
                "Response Content-Type Hygiene": 'response.headers["X-Content-Type-Options"] = "nosniff"',
            }
            for check in api_result.checks:
                if check.status in ("fail", "warn"):
                    findings.append(
                        FindingItem(
                            id=f"SEC-{counter:03d}",
                            category="api",
                            title=f"API {check.check_name}",
                            severity=check.severity,
                            description=check.detail,
                            evidence=f"Endpoint: {api_result.endpoint_url}",
                            recommendation=check.recommendation or "Follow OWASP API Security Top 10 best practices.",
                            code_example=api_examples.get(check.check_name),
                            cwe_id="CWE-942" if "CORS" in check.check_name else "CWE-693",
                            owasp_category="A05:2021 Security Misconfiguration",
                            reference="https://owasp.org/API-Security/",
                        )
                    )
                    counter += 1
                    recommendations.append(
                        RecommendationItem(
                            priority=check.severity,
                            category="api",
                            title=f"Harden API {check.check_name}",
                            action=check.recommendation or check.detail,
                            example=api_examples.get(check.check_name),
                            reference="https://owasp.org/API-Security/",
                        )
                    )

    # --- Passive Web Hygiene findings (Cookies, Mixed Content, SRI) ---
    if web_hygiene and web_hygiene.checked:
        for cookie in web_hygiene.cookies:
            if cookie.issues:
                findings.append(
                    FindingItem(
                        id=f"SEC-{counter:03d}",
                        category="general",
                        title=f"Insecure Cookie Flags ({cookie.name})",
                        severity="medium",
                        description=f"Cookie '{cookie.name}' has missing defensive attributes: {', '.join(cookie.issues)}.",
                        evidence=f"Cookie: {cookie.name} (Secure={cookie.secure}, HttpOnly={cookie.http_only}, SameSite={cookie.same_site})",
                        recommendation="Set Secure, HttpOnly, and SameSite=Lax or Strict on all session cookies.",
                        code_example='response.set_cookie("session_id", value, secure=True, httponly=True, samesite="lax")',
                        cwe_id="CWE-614",
                        owasp_category="A07:2021 Identification & Auth Failures",
                        reference="https://owasp.org/www-community/controls/SecureCookieAttribute",
                    )
                )
                counter += 1
                recommendations.append(
                    RecommendationItem(
                        priority="medium",
                        category="general",
                        title=f"Harden Cookie '{cookie.name}'",
                        action="Enable Secure, HttpOnly, and SameSite=Lax/Strict attributes.",
                        example='response.set_cookie("session_id", value, secure=True, httponly=True, samesite="lax")',
                        reference="https://owasp.org/www-community/controls/SecureCookieAttribute",
                    )
                )

        if web_hygiene.mixed_content_urls:
            findings.append(
                FindingItem(
                    id=f"SEC-{counter:03d}",
                    category="general",
                    title="Mixed Content Assets Detected on HTTPS Page",
                    severity="high",
                    description="HTTPS page references unencrypted http:// scripts or stylesheets.",
                    evidence=f"Mixed URL: {web_hygiene.mixed_content_urls[0]}",
                    recommendation="Upgrade all asset URLs to HTTPS and enforce CSP upgrade-insecure-requests.",
                    code_example='add_header Content-Security-Policy "upgrade-insecure-requests" always;',
                    cwe_id="CWE-319",
                    owasp_category="A02:2021 Cryptographic Failures",
                    reference="https://developer.mozilla.org/en-US/docs/Web/Security/Mixed_content",
                )
            )
            counter += 1

        if web_hygiene.missing_sri_urls:
            findings.append(
                FindingItem(
                    id=f"SEC-{counter:03d}",
                    category="general",
                    title=f"External Scripts Missing Subresource Integrity ({len(web_hygiene.missing_sri_urls)})",
                    severity="low",
                    description="Third-party CDN scripts are loaded without an integrity hash attribute.",
                    evidence=f"Script: {web_hygiene.missing_sri_urls[0]}",
                    recommendation="Add SHA-384 integrity and crossorigin='anonymous' attributes to external CDN scripts.",
                    code_example='<script src="https://cdn.example.com/lib.js" integrity="sha384-..." crossorigin="anonymous"></script>',
                    cwe_id="CWE-353",
                    owasp_category="A08:2021 Software & Data Integrity Failures",
                    reference="https://developer.mozilla.org/en-US/docs/Web/Security/Subresource_Integrity",
                )
            )
            counter += 1

    findings.sort(key=lambda f: SEVERITY_ORDER[f.severity])
    recommendations.sort(key=lambda r: SEVERITY_ORDER[r.priority])

    summary = SeveritySummary(
        critical=sum(1 for f in findings if f.severity == "critical"),
        high=sum(1 for f in findings if f.severity == "high"),
        medium=sum(1 for f in findings if f.severity == "medium"),
        low=sum(1 for f in findings if f.severity == "low"),
        info=sum(1 for f in findings if f.severity == "info"),
    )

    weighted_scores: list[tuple[int, float]] = []
    if header_result.checked:
        weighted_scores.append((header_result.score, 0.45))
    if ssl_result.checked:
        weighted_scores.append((ssl_result.score, 0.35))
    if api_result.checked:
        weighted_scores.append((api_result.score, 0.20))

    if weighted_scores:
        total_weight = sum(w for _, w in weighted_scores)
        overall_score = int(round(sum(s * w for s, w in weighted_scores) / total_weight))
    else:
        overall_score = 100

    grade = compute_grade(overall_score)
    return findings, recommendations, summary, overall_score, grade
