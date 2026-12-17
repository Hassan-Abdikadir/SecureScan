import ipaddress
import socket
from dataclasses import dataclass
from urllib.parse import urlparse

from app.core.config import get_settings


class UrlValidationError(ValueError):
    """Raised when a target URL is invalid or violates defensive scope guardrails."""


@dataclass(frozen=True)
class ValidatedTarget:
    normalized_url: str
    scheme: str
    hostname: str
    port: int


def _is_restricted_ip(ip_str: str) -> bool:
    ip = ipaddress.ip_address(ip_str)
    return (
        ip.is_private
        or ip.is_loopback
        or ip.is_link_local
        or ip.is_multicast
        or ip.is_reserved
        or ip.is_unspecified
    )


def validate_target_url(raw_url: str, *, allow_private_override: bool | None = None) -> ValidatedTarget:
    """Validate and normalize a URL with SSRF guardrails for defensive scanning."""
    cleaned = raw_url.strip()
    if not cleaned:
        raise UrlValidationError("Target URL cannot be empty.")

    if "://" not in cleaned:
        cleaned = f"https://{cleaned}"

    parsed = urlparse(cleaned)
    scheme = parsed.scheme.lower()
    if scheme not in {"http", "https"}:
        raise UrlValidationError("Only http:// and https:// URLs are supported.")

    if not parsed.hostname:
        raise UrlValidationError("Target URL must include a valid hostname.")

    if parsed.username or parsed.password:
        raise UrlValidationError("Embedded credentials in URLs are not permitted.")

    hostname = parsed.hostname.lower().rstrip(".")
    port = parsed.port or (443 if scheme == "https" else 80)

    settings = get_settings()
    allow_private = (
        settings.allow_private_networks
        if allow_private_override is None
        else allow_private_override
    )

    if not allow_private:
        if hostname in {"localhost", "localhost.localdomain"} or hostname.endswith(".local"):
            raise UrlValidationError(
                "Scanning localhost or private network addresses is blocked by default. "
                "Set ALLOW_PRIVATE_NETWORKS=true in backend/.env only for authorized local targets."
            )
        try:
            addr_infos = socket.getaddrinfo(hostname, port, type=socket.SOCK_STREAM)
            for info in addr_infos:
                ip_str = info[4][0]
                if _is_restricted_ip(ip_str):
                    raise UrlValidationError(
                        f"Target resolves to a restricted/private IP ({ip_str}). "
                        "Scanning internal network addresses is disabled by default."
                    )
        except socket.gaierror as exc:
            raise UrlValidationError(f"Could not resolve hostname '{hostname}'.") from exc

    normalized_url = parsed.geturl()
    return ValidatedTarget(
        normalized_url=normalized_url,
        scheme=scheme,
        hostname=hostname,
        port=port,
    )
