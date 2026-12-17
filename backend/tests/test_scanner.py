import pytest

from app.schemas.scan import ApiSecurityResult, SslTlsResult
from app.services.header_analyzer import evaluate_headers
from app.services.recommendation_engine import build_findings_and_recommendations, compute_grade
from app.services.url_validator import UrlValidationError, validate_target_url


def test_evaluate_headers_strong_configuration():
    headers = {
        "Strict-Transport-Security": "max-age=31536000; includeSubDomains; preload",
        "Content-Security-Policy": "default-src 'self'; object-src 'none'",
        "X-Frame-Options": "DENY",
        "X-Content-Type-Options": "nosniff",
        "Referrer-Policy": "strict-origin-when-cross-origin",
        "Permissions-Policy": "camera=(), microphone=()",
        "Cross-Origin-Opener-Policy": "same-origin",
        "Cross-Origin-Resource-Policy": "same-origin",
    }
    res = evaluate_headers(headers, status_code=200)
    assert res.score == 100
    assert all(item.status == "pass" for item in res.headers)
    assert res.disclosure_headers == {}


def test_evaluate_headers_missing_and_disclosure():
    headers = {
        "Server": "nginx/1.24.0",
        "X-Powered-By": "Express",
    }
    res = evaluate_headers(headers, status_code=200)
    assert res.score < 50
    assert "Server" in res.disclosure_headers
    assert "X-Powered-By" in res.disclosure_headers


def test_url_validator_blocks_localhost_by_default():
    with pytest.raises(UrlValidationError):
        validate_target_url("http://localhost:8000", allow_private_override=False)


def test_url_validator_rejects_non_http_scheme():
    with pytest.raises(UrlValidationError):
        validate_target_url("ftp://example.com")


def test_grade_and_recommendations():
    header_res = evaluate_headers({"X-Content-Type-Options": "nosniff"})
    ssl_res = SslTlsResult(checked=True, https_enabled=True, protocol_version="TLSv1.3", certificate_valid=True, score=100)
    api_res = ApiSecurityResult(checked=False, score=100)
    findings, recs, summary, score, grade = build_findings_and_recommendations(header_res, ssl_res, api_res)
    assert len(findings) > 0
    assert len(recs) > 0
    assert summary.high >= 2
    assert 0 <= score <= 100
    assert grade == compute_grade(score)
    assert all(f.code_example for f in findings)


def test_settings_and_authorization_api():
    from fastapi.testclient import TestClient
    from app.main import app

    with TestClient(app) as client:
        health = client.get("/api/v1/health")
        assert health.status_code == 200
        assert health.json()["status"] == "ok"

        # Save original settings so test leaves DB clean
        orig = client.get("/api/v1/settings").json()

        # Update settings with strict allowlist
        upd = client.put(
            "/api/v1/settings",
            json={
                "request_timeout_seconds": 12.0,
                "allow_private_networks": False,
                "authorized_domains": ["authorized.example.com"],
                "strict_allowlist_mode": True,
            },
        )
        assert upd.status_code == 200
        assert upd.json()["strict_allowlist_mode"] is True
        assert "authorized.example.com" in upd.json()["authorized_domains"]

        # Scan without authorization confirmation must return 400
        no_auth = client.post(
            "/api/v1/scans",
            json={
                "target_url": "https://authorized.example.com",
                "authorized_confirmation": False,
            },
        )
        assert no_auth.status_code == 400

        # Restore original settings
        client.put(
            "/api/v1/settings",
            json={
                "request_timeout_seconds": orig["request_timeout_seconds"],
                "allow_private_networks": orig["allow_private_networks"],
                "authorized_domains": orig["authorized_domains"],
                "strict_allowlist_mode": orig["strict_allowlist_mode"],
            },
        )


def test_auth_login_and_watchlist_api():
    from fastapi.testclient import TestClient
    from app.main import app

    with TestClient(app) as client:
        # Login with seeded admin
        login_res = client.post(
            "/api/v1/auth/login",
            json={"email": "admin@securescan.local", "password": "SecureScan@2026"},
        )
        assert login_res.status_code == 200
        token = login_res.json()["access_token"]
        assert login_res.json()["user"]["role"] == "admin"

        # Verify /auth/me with JWT bearer token
        me_res = client.get("/api/v1/auth/me", headers={"Authorization": f"Bearer {token}"})
        assert me_res.status_code == 200
        assert me_res.json()["email"] == "admin@securescan.local"

        # Verify watchlist listing works
        wl = client.get("/api/v1/watchlist")
        assert wl.status_code == 200
        assert isinstance(wl.json(), list)


def test_web_hygiene_cookie_sri_and_cwe():
    from app.services.web_hygiene_checker import audit_html_hygiene, audit_set_cookie_headers

    cookies = audit_set_cookie_headers(["sessionid=supersecret; Path=/"])
    assert len(cookies) == 1
    assert cookies[0].name == "sessionid"
    assert not cookies[0].secure
    assert not cookies[0].http_only
    assert len(cookies[0].issues) == 3

    html = '<script src="http://cdn.insecure.test/a.js"></script><script src="https://cdn.other.test/b.js"></script>'
    mixed, missing_sri = audit_html_hygiene(html, "https://app.example.com")
    assert len(mixed) == 1
    assert len(missing_sri) == 1


def test_svg_badge_api_keys_and_audit_log():
    from fastapi.testclient import TestClient
    from app.main import app

    with TestClient(app) as client:
        # SVG badge endpoint
        badge = client.get("/api/v1/scans/badge/example.com.svg")
        assert badge.status_code == 200
        assert "image/svg+xml" in badge.headers["content-type"]
        assert "SecureScan" in badge.text

        # Create, list, and revoke Developer API key
        created = client.post("/api/v1/governance/api-keys", json={"name": "CI Test Key"})
        assert created.status_code == 201
        key_id = created.json()["id"]
        assert created.json()["plaintext_key"].startswith("ss_live_")

        keys = client.get("/api/v1/governance/api-keys")
        assert keys.status_code == 200
        assert any(k["id"] == key_id for k in keys.json())

        revoked = client.delete(f"/api/v1/governance/api-keys/{key_id}")
        assert revoked.status_code == 204

        # Verify audit log recorded events
        logs = client.get("/api/v1/governance/audit-logs")
        assert logs.status_code == 200
        assert any(l["action"] == "API_KEY_CREATED" for l in logs.json())
