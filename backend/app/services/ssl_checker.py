import asyncio
import socket
import ssl
from datetime import datetime, timezone

from app.core.config import get_settings
from app.schemas.scan import SslTlsResult

WEAK_TLS_VERSIONS = {"SSLv2", "SSLv3", "TLSv1", "TLSv1.0", "TLSv1.1"}


def _flatten_x509_name(name_tuple: tuple) -> str:
    parts: list[str] = []
    for rdn in name_tuple:
        for key, value in rdn:
            parts.append(f"{key}={value}")
    return ", ".join(parts)


def _inspect_ssl_sync(hostname: str, port: int, timeout: float) -> SslTlsResult:
    context = ssl.create_default_context()
    try:
        with socket.create_connection((hostname, port), timeout=timeout) as sock:
            with context.wrap_socket(sock, server_hostname=hostname) as ssock:
                cert = ssock.getpeercert()
                protocol = ssock.version()
                cipher_info = ssock.cipher()
                cipher_suite = cipher_info[0] if cipher_info else None
                cipher_bits = cipher_info[2] if cipher_info and len(cipher_info) > 2 else None
                serial_number = cert.get("serialNumber") if cert else None
                cert_version = cert.get("version") if cert else None

                issuer = _flatten_x509_name(cert.get("issuer", ())) if cert else None
                subject = _flatten_x509_name(cert.get("subject", ())) if cert else None
                san_domains = [
                    value
                    for kind, value in (cert.get("subjectAltName", ()) if cert else ())
                    if kind == "DNS"
                ]

                valid_from_raw = cert.get("notBefore") if cert else None
                valid_until_raw = cert.get("notAfter") if cert else None
                days_until_expiry: int | None = None

                if valid_until_raw:
                    expiry_dt = datetime.strptime(
                        valid_until_raw, "%b %d %H:%M:%S %Y %Z"
                    ).replace(tzinfo=timezone.utc)
                    days_until_expiry = (expiry_dt - datetime.now(timezone.utc)).days

                score = 100
                if protocol in WEAK_TLS_VERSIONS:
                    score -= 40
                elif protocol == "TLSv1.2":
                    score -= 5  # TLS 1.3 preferred

                if days_until_expiry is not None:
                    if days_until_expiry < 0:
                        score -= 50
                    elif days_until_expiry <= 14:
                        score -= 25
                    elif days_until_expiry <= 30:
                        score -= 10

                return SslTlsResult(
                    checked=True,
                    https_enabled=True,
                    protocol_version=protocol,
                    cipher_suite=cipher_suite,
                    cipher_bits=cipher_bits,
                    serial_number=str(serial_number) if serial_number is not None else None,
                    cert_version=int(cert_version) if cert_version is not None else None,
                    issuer=issuer,
                    subject=subject,
                    san_domains=san_domains[:15],
                    valid_from=valid_from_raw,
                    valid_until=valid_until_raw,
                    days_until_expiry=days_until_expiry,
                    certificate_valid=(days_until_expiry is None or days_until_expiry >= 0),
                    score=max(0, min(100, score)),
                )
    except ssl.SSLCertVerificationError as exc:
        return SslTlsResult(
            checked=True,
            https_enabled=True,
            certificate_valid=False,
            score=20,
            error=f"SSL certificate verification failed: {exc.verify_message}",
        )
    except (ssl.SSLError, OSError) as exc:
        return SslTlsResult(
            checked=True,
            https_enabled=False,
            certificate_valid=False,
            score=0,
            error=f"TLS handshake failed on {hostname}:{port}: {exc}",
        )


async def check_ssl_tls(
    hostname: str, scheme: str, port: int, *, timeout_seconds: float | None = None
) -> SslTlsResult:
    """Inspect SSL/TLS certificate and protocol configuration passively."""
    settings = get_settings()
    timeout = timeout_seconds if timeout_seconds is not None else settings.request_timeout_seconds
    tls_port = port if scheme == "https" else 443
    result = await asyncio.to_thread(_inspect_ssl_sync, hostname, tls_port, timeout)
    if scheme == "http" and result.https_enabled:
        # HTTPS is available, though target was entered as HTTP
        result.score = max(0, result.score - 15)
    return result
