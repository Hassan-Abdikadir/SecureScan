import type { ScanReport } from '../types/scan'

function esc(val: string | number | null | undefined): string {
  return String(val ?? '—')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
}

export function exportExecutivePdf(report: ScanReport): void {
  const logoUrl = `${window.location.origin}/images/SecureScan.png`
  const domainSec = report.domain_security

  const findingsRows = report.findings
    .map(
      (f) => `
      <tr>
        <td style="font-family:monospace;font-weight:700;">${esc(f.id)}</td>
        <td><span class="sev sev-${esc(f.severity)}">${esc(f.severity.toUpperCase())}</span></td>
        <td><strong>${esc(f.title)}</strong><div class="muted">${esc(f.description)}</div></td>
        <td>${esc(f.recommendation)}</td>
      </tr>`,
    )
    .join('')

  const headerRows = report.header_analysis.headers
    .map(
      (h) => `
      <tr>
        <td style="font-family:monospace;font-weight:600;">${esc(h.name)}</td>
        <td><span class="st st-${esc(h.status)}">${esc(h.status.toUpperCase())}</span></td>
        <td style="font-family:monospace;font-size:11px;word-break:break-all;">${esc(h.value ?? 'Missing')}</td>
      </tr>`,
    )
    .join('')

  const html = `<!doctype html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <title>SecureScan Executive Report — ${esc(report.hostname)}</title>
  <style>
    * { box-sizing: border-box; }
    body { font-family: 'Inter', 'Segoe UI', Arial, sans-serif; color: #0f172a; margin: 0; padding: 32px; background: #fff; }
    .header { display: flex; justify-content: space-between; align-items: center; border-bottom: 2px solid #0ea5e9; padding-bottom: 18px; margin-bottom: 24px; }
    .brand { display: flex; align-items: center; gap: 14px; }
    .brand img { width: 58px; height: 58px; border-radius: 12px; object-fit: cover; border: 1px solid #cbd5e1; }
    .brand h1 { margin: 0; font-size: 22px; color: #0f172a; }
    .brand p { margin: 2px 0 0; font-size: 12px; color: #475569; }
    .score-box { text-align: right; }
    .grade { font-size: 28px; font-weight: 800; color: #059669; }
    .sub { font-size: 12px; color: #475569; }
    .kpis { display: grid; grid-template-columns: repeat(4, 1fr); gap: 12px; margin-bottom: 24px; }
    .kpi { border: 1px solid #e2e8f0; border-radius: 10px; padding: 12px; background: #f8fafc; }
    .kpi-label { font-size: 10px; text-transform: uppercase; letter-spacing: 0.08em; color: #64748b; font-weight: 700; }
    .kpi-val { font-size: 20px; font-weight: 800; margin-top: 4px; color: #0f172a; }
    h2 { font-size: 15px; margin: 24px 0 10px; color: #0f172a; border-left: 4px solid #0ea5e9; padding-left: 10px; }
    table { width: 100%; border-collapse: collapse; font-size: 12px; margin-bottom: 16px; }
    th, td { border: 1px solid #e2e8f0; padding: 8px 10px; text-align: left; vertical-align: top; }
    th { background: #f1f5f9; font-size: 11px; text-transform: uppercase; color: #334155; }
    .muted { color: #475569; font-size: 11px; margin-top: 3px; }
    .sev, .st { display: inline-block; padding: 2px 7px; border-radius: 999px; font-size: 10px; font-weight: 700; font-family: monospace; }
    .sev-critical, .st-fail { background: #ffe4e6; color: #be123c; }
    .sev-high { background: #ffedd5; color: #c2410c; }
    .sev-medium, .st-warn { background: #fef3c7; color: #b45309; }
    .sev-low { background: #e0f2fe; color: #0369a1; }
    .sev-info, .st-pass { background: #d1fae5; color: #047857; }
    .footer { margin-top: 32px; border-top: 1px solid #cbd5e1; padding-top: 12px; display: flex; justify-content: space-between; font-size: 11px; color: #64748b; }
    @media print { body { padding: 12px; } }
  </style>
</head>
<body>
  <div class="header">
    <div class="brand">
      <img src="${logoUrl}" alt="SecureScan" />
      <div>
        <h1>SecureScan Executive Security Report</h1>
        <p>Target: <strong>${esc(report.target_url)}</strong> • Audited: ${esc(new Date(report.created_at).toUTCString())}</p>
      </div>
    </div>
    <div class="score-box">
      <div class="grade">Grade ${esc(report.grade)} (${esc(report.overall_score)}/100)</div>
      <div class="sub">Passive Defensive Assessment</div>
    </div>
  </div>

  <div class="kpis">
    <div class="kpi"><div class="kpi-label">HTTP Headers Score</div><div class="kpi-val">${esc(report.header_analysis.score)}/100</div></div>
    <div class="kpi"><div class="kpi-label">SSL / TLS Score</div><div class="kpi-val">${esc(report.ssl_tls.score)}/100</div></div>
    <div class="kpi"><div class="kpi-label">API Security Score</div><div class="kpi-val">${report.api_security.checked ? `${esc(report.api_security.score)}/100` : 'N/A'}</div></div>
    <div class="kpi"><div class="kpi-label">Findings (C / H / M / L)</div><div class="kpi-val">${esc(report.severity_summary.critical)} / ${esc(report.severity_summary.high)} / ${esc(report.severity_summary.medium)} / ${esc(report.severity_summary.low)}</div></div>
  </div>

  <h2>SSL / TLS &amp; Domain Posture</h2>
  <table>
    <tbody>
      <tr><th>TLS Protocol &amp; Cipher</th><td>${esc(report.ssl_tls.protocol_version)} • ${esc(report.ssl_tls.cipher_suite)}</td><th>Cert Expiry</th><td>${report.ssl_tls.days_until_expiry !== null ? `${esc(report.ssl_tls.days_until_expiry)} days remaining` : 'N/A'}</td></tr>
      <tr><th>Issuer</th><td>${esc(report.ssl_tls.issuer)}</td><th>HTTPS Redirect</th><td>${domainSec?.checked ? (domainSec.http_redirects_to_https ? 'PASS (Redirects to HTTPS)' : 'WARN (No HTTP->HTTPS Redirect)') : 'Not checked'}</td></tr>
      <tr><th>DNS SPF / DMARC</th><td>SPF: ${domainSec?.spf_present ? 'Present' : 'Missing'} • DMARC: ${domainSec?.dmarc_present ? 'Present' : 'Missing'}</td><th>DNS CAA</th><td>${domainSec?.caa_present ? 'Present' : 'Missing'}</td></tr>
    </tbody>
  </table>

  <h2>Prioritized Vulnerability Findings (${report.findings.length})</h2>
  <table>
    <thead><tr><th>ID</th><th>Severity</th><th>Finding &amp; Details</th><th>Recommended Action</th></tr></thead>
    <tbody>${findingsRows || '<tr><td colspan="4">No findings detected.</td></tr>'}</tbody>
  </table>

  <h2>HTTP Security Headers Matrix</h2>
  <table>
    <thead><tr><th>Header</th><th>Status</th><th>Observed Value</th></tr></thead>
    <tbody>${headerRows}</tbody>
  </table>

  <div class="footer">
    <span>Generated by <strong>SecureScan</strong> — Defensive Security Assessment Platform</span>
    <span>Engineered by <strong>Hassan Abdikadir</strong></span>
  </div>
</body>
</html>`

  const win = window.open('', '_blank', 'width=1024,height=780')
  if (!win) return
  win.document.open()
  win.document.write(html)
  win.document.close()
  setTimeout(() => {
    win.focus()
    win.print()
  }, 400)
}
