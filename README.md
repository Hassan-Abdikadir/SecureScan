# SecureScan — Defensive Web Security Assessment & Monitoring Platform

![SecureScan Banner](frontend/public/images/SecureScan.png)

> **Engineered & Designed by Hassan Abdikadir**  
> **Authorized Defensive Use Only:** SecureScan performs strictly passive, non-destructive security posture assessments on websites, APIs, and domains that you own or have explicit written authorization to audit.

## Key Capabilities

- **Security Overview Command Center**: Weighted 0–100 security posture scoring (`A+` to `F`), real-time radial gauge, sub-domain progress bars, interactive Recharts trend telemetry, and 1-click target re-scanning.
- **HTTP Security Header Inspector**: OWASP baseline auditing (`HSTS`, `CSP`, `X-Frame-Options`, `X-Content-Type-Options`, `Referrer-Policy`, `Permissions-Policy`, `COOP`, `CORP`), technology banner disclosure checks, sanitized raw response header viewer, and a **Dynamic 5-Stack Hardening Generator** (`Nginx`, `FastAPI`, `Express`, `Apache`, `Cloudflare`).
- **SSL / TLS Certificate & Protocol Inspector**: Live TLS 1.2/1.3 protocol matrix, cipher suite & bit-strength (`256-bit`), X.509 serial/version telemetry, accurate certificate validity lifecycle bar, searchable SAN directory, and automated ACME/Certbot blueprints.
- **API Endpoint Security Auditor**: Passive HTTPS transport, CORS allow-origin & credentials checks, `OPTIONS` allowed methods hygiene, Content-Type & Cache-Control validation, Rate-Limit header detection, and passive verbose stack-trace checks.
- **Passive DNS & HTTPS Redirect Checks**: Verifies `HTTP → HTTPS` redirection and DNS security records (`SPF`, `DMARC`, `CAA`).
- **Vulnerability Findings & Triage Manager**: Clickable severity KPIs, persistent triage workflow (`OPEN` / `MITIGATED` / `ACCEPTED`), expandable **`View Remediation`** code snippets, and **CSV / Markdown / JSON** exports.
- **OWASP Recommendations & Playbooks**: Interactive remediation progress checklist persisted per scan + 1-click **Copy Pending Configs**.
- **Scheduled Monitoring Watchlist**: Track authorized targets with custom score thresholds and instant score-drop drift alerts.
- **Executive PDF Reports**: Print-ready vector PDF reports featuring the SecureScan brand, score summary, findings table, and hardening guidance.
- **JWT Role-Based Authentication**: Built-in Admin & Analyst sign-in (`admin@securescan.local` / `SecureScan@2026` for local setup).
- **Defensive Scope & SSRF Guardrails**: Runtime allowlist enforcement, private/loopback IP blocking by default, and configurable passive timeouts.

## Tech Stack

- **Frontend**: React 18, TypeScript, Vite (with `React.lazy` code-splitting), Tailwind CSS, Framer Motion, Recharts, Lucide Icons
- **Backend**: Python 3.14, FastAPI, SQLAlchemy 2 (SQLite), Async HTTPX, Pydantic v2, Pytest
- **Deployment**: Docker & Docker Compose (Nginx + Uvicorn)

## Quick Start (Local)

Run both backend and frontend with one command on Windows PowerShell:

```powershell
.\start.ps1
```

Or run manually:

```powershell
# Terminal 1 — Backend
cd backend
.\.venv\Scripts\uvicorn.exe app.main:app --reload --port 8000

# Terminal 2 — Frontend
cd frontend
npm run dev
```

- **Web App**: `http://localhost:5173`
- **Swagger API Docs**: `http://localhost:8000/docs`
- **Default Admin Login**: `admin@securescan.local` / `SecureScan@2026`

## Docker Deployment

```bash
docker compose up -d --build
```

- **Production Web App**: `http://localhost:8080`
- **Backend API**: `http://localhost:8000/docs`
