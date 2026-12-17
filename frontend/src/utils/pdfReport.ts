import type { ScanReport } from '../types/scan'

function esc(val: string | number | null | undefined): string {
  return String(val ?? '—')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
}

function scoreColor(score: number): string {
  if (score >= 85) return '#10b981'
  if (score >= 70) return '#0ea5e9'
  if (score >= 55) return '#f59e0b'
  return '#f43f5e'
}

export function exportExecutivePdf(report: ScanReport): void {
  const logoUrl = `${window.location.origin}/images/SecureScan.png`
  const domainSec = report.domain_security
  const hygiene = report.web_hygiene
  const ringColor = scoreColor(report.overall_score)
  const radius = 38
  const circumference = 2 * Math.PI * radius
  const dashOffset = circumference - (Math.max(0, Math.min(100, report.overall_score)) / 100) * circumference

  const findingsRows = report.findings
    .map(
      (f) => `
      <tr>
        <td class="mono bold id-col">${esc(f.id)}</td>
        <td><span class="pill sev-${esc(f.severity)}">${esc(f.severity.toUpperCase())}</span></td>
        <td>
          <div class="finding-title">${esc(f.title)}</div>
          <div class="finding-desc">${esc(f.description)}</div>
          <div class="meta-pills">
            ${f.cwe_id ? `<span class="tag tag-cwe">${esc(f.cwe_id)}</span>` : ''}
            ${f.owasp_category ? `<span class="tag tag-owasp">${esc(f.owasp_category)}</span>` : ''}
          </div>
          ${f.evidence ? `<div class="evidence-line">${esc(f.evidence)}</div>` : ''}
        </td>
        <td>
          <div class="rec-text">${esc(f.recommendation)}</div>
          ${f.code_example ? `<pre class="code-box">${esc(f.code_example)}</pre>` : ''}
        </td>
      </tr>`,
    )
    .join('')

  const headerRows = report.header_analysis.headers
    .map(
      (h) => `
      <tr>
        <td class="mono bold">${esc(h.name)}</td>
        <td><span class="pill st-${esc(h.status)}">${esc(h.status.toUpperCase())}</span></td>
        <td><span class="pill sev-${esc(h.severity)}">${esc(h.severity.toUpperCase())}</span></td>
        <td class="mono val-cell">${
          h.value
            ? `<span class="val-ok">${esc(h.value)}</span>`
            : `<span class="val-miss">Missing from HTTP response</span>`
        }</td>
      </tr>`,
    )
    .join('')

  const pillBool = (ok: boolean | undefined, yesText: string, noText: string) =>
    ok
      ? `<span class="pill st-pass">${esc(yesText)}</span>`
      : `<span class="pill st-warn">${esc(noText)}</span>`

  const html = `<!doctype html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <title>SecureScan Executive Report — ${esc(report.hostname)}</title>
  <link rel="preconnect" href="https://fonts.googleapis.com" />
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />
  <link href="https://fonts.googleapis.com/css2?family=Fira+Code:wght@400;500;600;700&family=Inter:wght@400;500;600;700;800&family=JetBrains+Mono:wght@400;500;600;700&family=Outfit:wght@600;700;800&display=swap" rel="stylesheet" />
  <style>
    * {
      box-sizing: border-box;
      -webkit-print-color-adjust: exact !important;
      print-color-adjust: exact !important;
    }
    @page {
      size: A4;
      margin: 14mm;
    }
    body {
      font-family: 'Inter', 'Outfit', 'Segoe UI', Arial, Tahoma, Geneva, Verdana, sans-serif;
      color: #0f172a;
      margin: 0;
      padding: 20px;
      background: #f1f5f9;
      line-height: 1.45;
    }
    h1, h2, h3 {
      font-family: 'Outfit', 'Inter', 'Segoe UI', Tahoma, Geneva, Verdana, Arial, sans-serif;
    }
    .mono, code, pre {
      font-family: 'JetBrains Mono', 'Fira Code', 'SF Mono', Consolas, 'Courier New', monospace;
    }
    .sheet {
      max-width: 960px;
      margin: 0 auto;
      background: #ffffff;
      border-radius: 18px;
      overflow: hidden;
      box-shadow: 0 20px 50px -20px rgba(15, 23, 42, 0.2);
      border: 1px solid #cbd5e1;
    }
    /* Dark Obsidian Hero Banner */
    .hero {
      background: linear-gradient(135deg, #050914 0%, #0b1833 55%, #072227 100%);
      color: #f8fafc;
      padding: 26px 28px;
      position: relative;
      border-bottom: 4px solid #06b6d4;
      display: flex;
      justify-content: space-between;
      align-items: center;
      gap: 20px;
    }
    .hero-left {
      display: flex;
      align-items: center;
      gap: 16px;
    }
    .logo-wrap {
      width: 68px;
      height: 68px;
      border-radius: 14px;
      overflow: hidden;
      border: 2px solid rgba(34, 211, 238, 0.65);
      box-shadow: 0 0 24px rgba(6, 182, 212, 0.4);
      flex-shrink: 0;
      background: #020617;
    }
    .logo-wrap img {
      width: 100%;
      height: 100%;
      object-fit: cover;
    }
    .badge-top {
      display: inline-block;
      background: rgba(16, 185, 129, 0.18);
      border: 1px solid rgba(52, 211, 153, 0.55);
      color: #6ee7b7;
      font-size: 9.5px;
      font-weight: 700;
      letter-spacing: 0.12em;
      text-transform: uppercase;
      padding: 3px 9px;
      border-radius: 999px;
      margin-bottom: 6px;
    }
    .hero h1 {
      margin: 0;
      font-size: 23px;
      font-weight: 800;
      letter-spacing: -0.02em;
      color: #ffffff;
    }
    .hero-meta {
      margin-top: 5px;
      font-size: 11.5px;
      color: #cbd5e1;
    }
    .hero-url {
      color: #67e8f9;
      font-weight: 600;
    }
    /* Score Ring */
    .score-ring {
      display: flex;
      align-items: center;
      gap: 14px;
      background: rgba(15, 23, 42, 0.72);
      border: 1px solid rgba(148, 163, 184, 0.25);
      padding: 10px 16px;
      border-radius: 14px;
    }
    .ring-svg {
      width: 72px;
      height: 72px;
    }
    .ring-grade {
      font-family: 'Outfit', sans-serif;
      font-size: 24px;
      font-weight: 800;
      color: #ffffff;
      line-height: 1.1;
    }
    .ring-score {
      font-size: 12px;
      font-weight: 700;
      color: ${ringColor};
    }
    .ring-label {
      font-size: 10px;
      color: #94a3b8;
      text-transform: uppercase;
      letter-spacing: 0.08em;
    }
    .content {
      padding: 24px 28px 28px;
    }
    /* 4 Colored KPI Cards */
    .kpis {
      display: grid;
      grid-template-columns: repeat(4, 1fr);
      gap: 12px;
      margin-bottom: 22px;
    }
    .kpi {
      border-radius: 12px;
      padding: 13px 14px;
      border: 1px solid #e2e8f0;
      position: relative;
      overflow: hidden;
    }
    .kpi-sky { background: linear-gradient(180deg, #f0f9ff 0%, #e0f2fe 100%); border-top: 3px solid #0284c7; }
    .kpi-em { background: linear-gradient(180deg, #ecfdf5 0%, #d1fae5 100%); border-top: 3px solid #059669; }
    .kpi-vi { background: linear-gradient(180deg, #f5f3ff 0%, #ede9fe 100%); border-top: 3px solid #7c3aed; }
    .kpi-rs { background: linear-gradient(180deg, #fff7ed 0%, #ffedd5 100%); border-top: 3px solid #ea580c; }
    .kpi-label {
      font-size: 10px;
      font-weight: 700;
      text-transform: uppercase;
      letter-spacing: 0.08em;
      color: #334155;
    }
    .kpi-val {
      font-family: 'Outfit', sans-serif;
      font-size: 22px;
      font-weight: 800;
      margin-top: 4px;
      color: #0f172a;
    }
    .bar-track {
      height: 5px;
      background: rgba(15, 23, 42, 0.12);
      border-radius: 999px;
      margin-top: 7px;
      overflow: hidden;
    }
    .bar-fill { height: 100%; border-radius: 999px; }
    .sev-strip {
      display: flex;
      gap: 5px;
      margin-top: 6px;
      flex-wrap: wrap;
    }
    .sev-chip {
      font-family: 'JetBrains Mono', monospace;
      font-size: 10px;
      font-weight: 700;
      padding: 2px 6px;
      border-radius: 6px;
    }
    /* Section Headings */
    .sec-head {
      display: flex;
      align-items: center;
      justify-content: space-between;
      margin: 22px 0 10px;
      padding: 8px 12px;
      border-radius: 10px;
      background: linear-gradient(90deg, #0f172a 0%, #1e293b 100%);
      color: #ffffff;
    }
    .sec-head h2 {
      margin: 0;
      font-size: 13.5px;
      font-weight: 700;
      letter-spacing: 0.02em;
    }
    .sec-head span {
      font-size: 10.5px;
      color: #67e8f9;
    }
    /* Tables */
    table {
      width: 100%;
      border-collapse: collapse;
      font-size: 11.5px;
      margin-bottom: 14px;
      border-radius: 10px;
      overflow: hidden;
    }
    th, td {
      border: 1px solid #dbe4ef;
      padding: 8px 10px;
      text-align: left;
      vertical-align: top;
    }
    th {
      background: #e8f0f9;
      color: #1e293b;
      font-size: 10.5px;
      font-weight: 700;
      text-transform: uppercase;
      letter-spacing: 0.05em;
    }
    tbody tr:nth-child(even) {
      background: #f8fafc;
    }
    .bold { font-weight: 700; }
    .id-col { color: #0369a1; white-space: nowrap; }
    .finding-title { font-family: 'Outfit', sans-serif; font-weight: 700; font-size: 12.5px; color: #0f172a; }
    .finding-desc { color: #475569; font-size: 11px; margin-top: 2px; }
    .evidence-line {
      margin-top: 4px;
      font-family: 'JetBrains Mono', monospace;
      font-size: 10px;
      color: #0369a1;
      background: #f0f9ff;
      border: 1px solid #bae6fd;
      border-radius: 5px;
      padding: 2px 6px;
      word-break: break-all;
    }
    .meta-pills { display: flex; gap: 5px; margin-top: 4px; flex-wrap: wrap; }
    .tag {
      font-family: 'JetBrains Mono', monospace;
      font-size: 9.5px;
      font-weight: 700;
      padding: 1px 6px;
      border-radius: 4px;
    }
    .tag-cwe { background: #ede9fe; color: #6d28d9; border: 1px solid #c4b5fd; }
    .tag-owasp { background: #e0f2fe; color: #0369a1; border: 1px solid #7dd3fc; }
    .rec-text { color: #1e293b; font-size: 11px; }
    .code-box {
      margin: 5px 0 0;
      background: #0b1224;
      color: #6ee7b7;
      padding: 6px 8px;
      border-radius: 6px;
      font-size: 9.5px;
      white-space: pre-wrap;
      word-break: break-all;
      border-left: 3px solid #10b981;
    }
    .val-cell { font-size: 10.5px; word-break: break-all; }
    .val-ok { color: #047857; font-weight: 600; }
    .val-miss { color: #be123c; font-style: italic; }
    /* Pills */
    .pill {
      display: inline-block;
      padding: 2px 8px;
      border-radius: 999px;
      font-family: 'JetBrains Mono', monospace;
      font-size: 9.5px;
      font-weight: 700;
      white-space: nowrap;
    }
    .sev-critical, .st-fail { background: #ffe4e6; color: #be123c; border: 1px solid #fda4af; }
    .sev-high { background: #ffedd5; color: #c2410c; border: 1px solid #fdba74; }
    .sev-medium, .st-warn { background: #fef3c7; color: #b45309; border: 1px solid #fcd34d; }
    .sev-low { background: #e0f2fe; color: #0369a1; border: 1px solid #7dd3fc; }
    .sev-info, .st-pass { background: #d1fae5; color: #047857; border: 1px solid #6ee7b7; }
    /* Footer */
    .footer {
      margin-top: 24px;
      padding: 14px 20px;
      border-radius: 12px;
      background: linear-gradient(90deg, #050914 0%, #0f172a 100%);
      color: #cbd5e1;
      display: flex;
      justify-content: space-between;
      align-items: center;
      font-size: 11px;
    }
    .footer-brand {
      font-family: 'Outfit', sans-serif;
      font-weight: 700;
      color: #67e8f9;
    }
    .footer-author {
      font-family: Georgia, serif;
      font-style: italic;
      color: #6ee7b7;
      font-weight: 600;
    }
    @media print {
      body { padding: 0; background: #ffffff; }
      .sheet { box-shadow: none; border: none; border-radius: 0; }
      tr { page-break-inside: avoid; }
    }
  </style>
</head>
<body>
  <div class="sheet">
    <div class="hero">
      <div class="hero-left">
        <div class="logo-wrap">
          <img src="${logoUrl}" alt="SecureScan" />
        </div>
        <div>
          <div class="badge-top mono">Authorized Defensive Security Audit</div>
          <h1>SecureScan Executive Security Report</h1>
          <div class="hero-meta">
            Target: <span class="mono hero-url">${esc(report.target_url)}</span><br/>
            Audited: <span class="mono">${esc(new Date(report.created_at).toUTCString())}</span> • Report ID: <span class="mono">${esc(report.id.slice(0, 8))}</span>
          </div>
        </div>
      </div>

      <div class="score-ring">
        <svg class="ring-svg" viewBox="0 0 92 92">
          <circle cx="46" cy="46" r="${radius}" fill="none" stroke="rgba(148,163,184,0.22)" stroke-width="8" />
          <circle cx="46" cy="46" r="${radius}" fill="none" stroke="${ringColor}" stroke-width="8" stroke-linecap="round"
            stroke-dasharray="${circumference}" stroke-dashoffset="${dashOffset}" transform="rotate(-90 46 46)" />
          <text x="46" y="51" text-anchor="middle" fill="#ffffff" font-family="Outfit, sans-serif" font-size="18" font-weight="800">${esc(report.overall_score)}</text>
        </svg>
        <div>
          <div class="ring-label mono">Posture Grade</div>
          <div class="ring-grade">Grade ${esc(report.grade)}</div>
          <div class="ring-score mono">${esc(report.overall_score)} / 100</div>
        </div>
      </div>
    </div>

    <div class="content">
      <!-- 4 Colored KPI Cards -->
      <div class="kpis">
        <div class="kpi kpi-sky">
          <div class="kpi-label mono">HTTP Headers</div>
          <div class="kpi-val">${esc(report.header_analysis.score)}/100</div>
          <div class="bar-track"><div class="bar-fill" style="width:${report.header_analysis.score}%;background:#0284c7;"></div></div>
        </div>
        <div class="kpi kpi-em">
          <div class="kpi-label mono">SSL / TLS</div>
          <div class="kpi-val">${esc(report.ssl_tls.score)}/100</div>
          <div class="bar-track"><div class="bar-fill" style="width:${report.ssl_tls.score}%;background:#059669;"></div></div>
        </div>
        <div class="kpi kpi-vi">
          <div class="kpi-label mono">API Security</div>
          <div class="kpi-val">${report.api_security.checked ? `${esc(report.api_security.score)}/100` : 'N/A'}</div>
          <div class="bar-track"><div class="bar-fill" style="width:${report.api_security.checked ? report.api_security.score : 0}%;background:#7c3aed;"></div></div>
        </div>
        <div class="kpi kpi-rs">
          <div class="kpi-label mono">Findings Summary</div>
          <div class="sev-strip">
            <span class="sev-chip sev-critical">C:${esc(report.severity_summary.critical)}</span>
            <span class="sev-chip sev-high">H:${esc(report.severity_summary.high)}</span>
            <span class="sev-chip sev-medium">M:${esc(report.severity_summary.medium)}</span>
            <span class="sev-chip sev-low">L:${esc(report.severity_summary.low)}</span>
          </div>
        </div>
      </div>

      <!-- SSL / TLS, DNS & Web Hygiene -->
      <div class="sec-head">
        <h2>SSL / TLS, DNS &amp; Web Hygiene Telemetry</h2>
        <span class="mono">PASSIVE VERIFICATION</span>
      </div>
      <table>
        <tbody>
          <tr>
            <th>TLS Protocol &amp; Cipher</th>
            <td class="mono">${esc(report.ssl_tls.protocol_version)} • ${esc(report.ssl_tls.cipher_suite)}${report.ssl_tls.cipher_bits ? ` (${report.ssl_tls.cipher_bits}-bit)` : ''}</td>
            <th>Certificate Expiry</th>
            <td class="mono bold">${report.ssl_tls.days_until_expiry !== null ? `${esc(report.ssl_tls.days_until_expiry)} days remaining` : 'N/A'}</td>
          </tr>
          <tr>
            <th>Certificate Authority</th>
            <td class="mono">${esc(report.ssl_tls.issuer)}</td>
            <th>HTTPS Redirect</th>
            <td>${pillBool(domainSec?.http_redirects_to_https, 'PASS (HTTPS)', 'CHECK REDIRECT')}</td>
          </tr>
          <tr>
            <th>DNS Email &amp; CA Posture</th>
            <td>SPF: ${pillBool(domainSec?.spf_present, 'PASS', 'MISSING')} &nbsp; DMARC: ${pillBool(domainSec?.dmarc_present, 'PASS', 'MISSING')} &nbsp; CAA: ${pillBool(domainSec?.caa_present, 'PASS', 'MISSING')}</td>
            <th>Web Hygiene</th>
            <td>Cookies: ${esc(hygiene?.cookies?.length ?? 0)} • Mixed: ${esc(hygiene?.mixed_content_urls?.length ?? 0)} • security.txt: ${hygiene?.security_txt_present ? 'Yes' : 'No'}</td>
          </tr>
        </tbody>
      </table>

      <!-- Prioritized Findings -->
      <div class="sec-head">
        <h2>Prioritized Vulnerability Findings &amp; Remediations (${report.findings.length})</h2>
        <span class="mono">OWASP TOP 10 &amp; CWE MAPPED</span>
      </div>
      <table>
        <thead>
          <tr>
            <th style="width:74px;">ID</th>
            <th style="width:86px;">Severity</th>
            <th>Finding, CWE &amp; Evidence</th>
            <th style="width:36%;">Recommended Fix &amp; Config</th>
          </tr>
        </thead>
        <tbody>
          ${findingsRows || '<tr><td colspan="4" style="text-align:center;color:#047857;font-weight:700;">All passive defensive checks passed with zero findings.</td></tr>'}
        </tbody>
      </table>

      <!-- HTTP Headers Matrix -->
      <div class="sec-head">
        <h2>HTTP Security Headers Matrix (${report.header_analysis.headers.length} Checked)</h2>
        <span class="mono">OWASP SECURE HEADERS</span>
      </div>
      <table>
        <thead>
          <tr>
            <th style="width:28%;">Header</th>
            <th style="width:12%;">Status</th>
            <th style="width:13%;">Severity</th>
            <th>Observed Value</th>
          </tr>
        </thead>
        <tbody>
          ${headerRows}
        </tbody>
      </table>

      <div class="footer">
        <div><span class="footer-brand">SecureScan PRO</span> — Scan • Analyze • Secure</div>
        <div class="footer-author">Engineered &amp; Designed by Hassan Abdikadir</div>
      </div>
    </div>
  </div>
</body>
</html>`

  const win = window.open('', '_blank', 'width=1060,height=820')
  if (!win) return
  win.document.open()
  win.document.write(html)
  win.document.close()
  setTimeout(() => {
    win.focus()
    win.print()
  }, 550)
}
