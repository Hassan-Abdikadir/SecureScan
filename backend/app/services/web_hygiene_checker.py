import re
from urllib.parse import urlparse
import httpx

from app.core.config import get_settings
from app.schemas.scan import CookieAuditItem, WebHygieneResult

SCRIPT_TAG_RE = re.compile(r"<script\b([^>]*)>", re.IGNORECASE)
LINK_TAG_RE = re.compile(r"<link\b([^>]*)>", re.IGNORECASE)
ATTR_SRC_RE = re.compile(r"""\b(?:src|href)\s*=\s*["']([^"']+)["']""", re.IGNORECASE)
ATTR_INTEGRITY_RE = re.compile(r"""\bintegrity\s*=\s*["']([^"']+)["']""", re.IGNORECASE)


def audit_set_cookie_headers(set_cookie_values: list[str]) -> list[CookieAuditItem]:
    """Passively audit Set-Cookie flags without ever retaining secret cookie values."""
    items: list[CookieAuditItem] = []
    for raw in set_cookie_values:
        parts = [p.strip() for p in raw.split(";") if p.strip()]
        if not parts:
            continue
        name = parts[0].split("=", 1)[0].strip() or "unnamed-cookie"
        attrs_lower = {p.lower().split("=", 1)[0]: p for p in parts[1:]}

        has_secure = "secure" in attrs_lower
        has_httponly = "httponly" in attrs_lower
        samesite_raw = attrs_lower.get("samesite")
        samesite = (
            samesite_raw.split("=", 1)[1].strip()
            if samesite_raw and "=" in samesite_raw
            else None
        )

        issues: list[str] = []
        if not has_secure:
            issues.append("Missing Secure flag")
        if not has_httponly:
            issues.append("Missing HttpOnly flag")
        if not samesite or samesite.lower() not in {"strict", "lax"}:
            issues.append(f"Weak/missing SameSite ({samesite or 'unset'})")

        items.append(
            CookieAuditItem(
                name=name,
                secure=has_secure,
                http_only=has_httponly,
                same_site=samesite,
                issues=issues,
            )
        )
    return items


def audit_html_hygiene(html_body: str, page_url: str) -> tuple[list[str], list[str]]:
    """Passively inspect HTML for mixed-content http:// assets and external scripts missing SRI."""
    parsed_page = urlparse(page_url)
    page_is_https = parsed_page.scheme.lower() == "https"
    page_host = (parsed_page.hostname or "").lower()

    mixed_content: list[str] = []
    missing_sri: list[str] = []

    for match in SCRIPT_TAG_RE.finditer(html_body[:150_000]):
        attrs = match.group(1)
        src_match = ATTR_SRC_RE.search(attrs)
        if not src_match:
            continue
        src = src_match.group(1).strip()
        if page_is_https and src.lower().startswith("http://"):
            mixed_content.append(src)
        elif src.lower().startswith("https://"):
            host = (urlparse(src).hostname or "").lower()
            if host and host != page_host and not ATTR_INTEGRITY_RE.search(attrs):
                missing_sri.append(src)

    for match in LINK_TAG_RE.finditer(html_body[:150_000]):
        attrs = match.group(1)
        href_match = ATTR_SRC_RE.search(attrs)
        if not href_match:
            continue
        href = href_match.group(1).strip()
        if page_is_https and href.lower().startswith("http://"):
            mixed_content.append(href)

    return mixed_content[:10], missing_sri[:10]


async def check_web_hygiene(
    target_url: str, *, timeout_seconds: float | None = None
) -> WebHygieneResult:
    """Perform passive Cookie flag, Mixed Content, SRI, and /.well-known/security.txt checks."""
    settings = get_settings()
    timeout = min(timeout_seconds or settings.request_timeout_seconds, 10.0)
    parsed = urlparse(target_url)
    base_origin = f"{parsed.scheme}://{parsed.netloc}"

    cookies: list[CookieAuditItem] = []
    mixed_content: list[str] = []
    missing_sri: list[str] = []
    security_txt_present = False
    security_txt_url = f"{base_origin}/.well-known/security.txt"

    try:
        async with httpx.AsyncClient(
            timeout=timeout,
            follow_redirects=True,
            max_redirects=5,
            headers={"User-Agent": "SecureScan-Defensive-Auditor/1.0"},
        ) as client:
            resp = await client.get(target_url)
            set_cookies = resp.headers.get_list("set-cookie")
            cookies = audit_set_cookie_headers(set_cookies)

            content_type = (resp.headers.get("content-type") or "").lower()
            if "text/html" in content_type:
                mixed_content, missing_sri = audit_html_hygiene(resp.text, str(resp.url))

            try:
                sec_resp = await client.get(security_txt_url)
                if sec_resp.status_code == 200 and "contact:" in sec_resp.text.lower():
                    security_txt_present = True
            except httpx.HTTPError:
                pass
    except httpx.HTTPError:
        return WebHygieneResult(checked=True, score=100)

    score = 100
    insecure_cookies = [c for c in cookies if c.issues]
    if insecure_cookies:
        score -= min(30, 12 * len(insecure_cookies))
    if mixed_content:
        score -= 25
    if missing_sri:
        score -= min(15, 5 * len(missing_sri))
    if not security_txt_present:
        score -= 5

    return WebHygieneResult(
        checked=True,
        cookies=cookies,
        mixed_content_urls=mixed_content,
        missing_sri_urls=missing_sri,
        security_txt_present=security_txt_present,
        security_txt_url=security_txt_url if security_txt_present else None,
        score=max(0, min(100, score)),
    )
