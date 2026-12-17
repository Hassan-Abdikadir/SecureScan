import asyncio
import httpx

from app.core.config import get_settings
from app.schemas.scan import DomainSecurityResult


async def _query_doh_txt(client: httpx.AsyncClient, name: str, rr_type: str = "TXT") -> list[str]:
    try:
        resp = await client.get(
            "https://dns.google/resolve",
            params={"name": name, "type": rr_type},
            headers={"Accept": "application/dns-json"},
        )
        if resp.status_code != 200:
            return []
        data = resp.json()
        answers = data.get("Answer") or []
        return [str(ans.get("data", "")).strip('"') for ans in answers if ans.get("data")]
    except httpx.HTTPError:
        return []


async def check_domain_security(
    hostname: str, *, timeout_seconds: float | None = None
) -> DomainSecurityResult:
    """Passive check for HTTP->HTTPS redirect and DNS security records (SPF, DMARC, CAA)."""
    settings = get_settings()
    timeout = min(timeout_seconds or settings.request_timeout_seconds, 8.0)

    http_redirects = False
    redirect_status: int | None = None
    redirect_location: str | None = None

    async with httpx.AsyncClient(
        timeout=timeout,
        follow_redirects=False,
        headers={"User-Agent": "SecureScan-Defensive-Auditor/1.0"},
    ) as client:
        # 1. Check HTTP -> HTTPS redirect
        try:
            resp = await client.get(f"http://{hostname}/")
            redirect_status = resp.status_code
            redirect_location = resp.headers.get("location")
            if resp.status_code in {301, 302, 307, 308} and redirect_location and redirect_location.lower().startswith("https://"):
                http_redirects = True
        except httpx.HTTPError:
            pass

        # 2. Passive DoH checks for SPF, DMARC, CAA
        txt_records, dmarc_records, caa_records = await asyncio.gather(
            _query_doh_txt(client, hostname, "TXT"),
            _query_doh_txt(client, f"_dmarc.{hostname}", "TXT"),
            _query_doh_txt(client, hostname, "CAA"),
        )

    spf_record = next((r for r in txt_records if r.lower().startswith("v=spf1")), None)
    dmarc_record = next((r for r in dmarc_records if r.lower().startswith("v=dmarc1")), None)

    score = 100
    if not http_redirects:
        score -= 30
    if not spf_record:
        score -= 25
    if not dmarc_record:
        score -= 25
    if not caa_records:
        score -= 20

    return DomainSecurityResult(
        checked=True,
        http_redirects_to_https=http_redirects,
        redirect_status_code=redirect_status,
        redirect_location=redirect_location,
        spf_present=bool(spf_record),
        spf_record=spf_record,
        dmarc_present=bool(dmarc_record),
        dmarc_record=dmarc_record,
        caa_present=len(caa_records) > 0,
        caa_records=caa_records[:5],
        score=max(0, min(100, score)),
    )
