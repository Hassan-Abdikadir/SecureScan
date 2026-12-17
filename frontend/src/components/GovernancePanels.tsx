import { useEffect, useState } from 'react'
import { KeyRound, Plus, Trash2, Copy, Check, ScrollText, ShieldCheck } from 'lucide-react'
import { api } from '../services/api'
import { useScans } from '../context/ScanContext'
import type { ApiKeyItem, AuditLogItem } from '../types/scan'

export function GovernancePanels() {
  const { activeReport } = useScans()
  const [keys, setKeys] = useState<ApiKeyItem[]>([])
  const [logs, setLogs] = useState<AuditLogItem[]>([])
  const [keyName, setKeyName] = useState('')
  const [createdSecret, setCreatedSecret] = useState<string | null>(null)
  const [copiedKey, setCopiedKey] = useState<string | null>(null)

  const loadAll = () => {
    api.listApiKeys().then(setKeys).catch(() => {})
    api.listAuditLogs().then(setLogs).catch(() => {})
  }

  useEffect(() => {
    loadAll()
  }, [])

  const copyText = (k: string, text: string) => {
    void navigator.clipboard.writeText(text)
    setCopiedKey(k)
    setTimeout(() => setCopiedKey(null), 1800)
  }

  const handleCreateKey = async () => {
    if (!keyName.trim()) return
    const res = await api.createApiKey(keyName.trim())
    setCreatedSecret(res.plaintext_key)
    setKeyName('')
    loadAll()
  }

  const handleRevoke = async (id: string) => {
    await api.revokeApiKey(id)
    loadAll()
  }

  const badgeHost = activeReport?.hostname || 'example.com'
  const badgeUrl = `${window.location.origin}${api.getBadgeUrl(badgeHost)}`
  const markdownEmbed = `![SecureScan Posture](${badgeUrl})`

  return (
    <div className="space-y-6">
      {/* Row 1: Developer API Keys + Live SVG Security Trust Badge */}
      <div className="grid gap-6 lg:grid-cols-2">
        {/* Developer API Keys */}
        <div className="glass-panel rounded-2xl p-6">
          <div className="mb-3 flex items-center gap-2">
            <KeyRound className="h-5 w-5 text-cyan-300" />
            <div>
              <h3 className="font-display text-base font-bold text-white">
                Developer &amp; CI/CD API Keys
              </h3>
              <p className="text-xs text-slate-300">
                SHA-256 hashed tokens for GitHub Actions and automated pipelines
              </p>
            </div>
          </div>

          <div className="flex gap-2">
            <input
              type="text"
              placeholder="e.g. GitHub Actions Prod"
              value={keyName}
              onChange={(e) => setKeyName(e.target.value)}
              className="flex-1 rounded-xl border border-white/15 bg-[#060b18] px-3.5 py-2 text-xs text-white placeholder-slate-400 focus:border-cyan-400/60 focus:outline-none"
            />
            <button
              type="button"
              onClick={() => void handleCreateKey()}
              disabled={!keyName.trim()}
              className="inline-flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-sky-400 to-emerald-400 px-4 py-2 text-xs font-bold text-slate-950 disabled:opacity-45"
            >
              <Plus className="h-3.5 w-3.5" /> Generate
            </button>
          </div>

          {createdSecret && (
            <div className="mt-3 rounded-xl border border-emerald-400/40 bg-emerald-500/15 p-3">
              <div className="font-mono text-[11px] font-bold text-emerald-200">
                Copy this key now — it will not be shown again:
              </div>
              <div className="mt-1.5 flex items-center justify-between gap-2 rounded-lg bg-[#040710] px-3 py-2 font-mono text-xs text-emerald-300">
                <span className="truncate">{createdSecret}</span>
                <button
                  type="button"
                  onClick={() => copyText('new-key', createdSecret)}
                  className="shrink-0 text-slate-300 hover:text-emerald-300"
                >
                  {copiedKey === 'new-key' ? <Check className="h-4 w-4 text-emerald-400" /> : <Copy className="h-4 w-4" />}
                </button>
              </div>
            </div>
          )}

          <div className="mt-4 space-y-2">
            {keys.length === 0 ? (
              <p className="text-xs italic text-slate-400">No active API keys issued yet.</p>
            ) : (
              keys.map((k) => (
                <div
                  key={k.id}
                  className="flex items-center justify-between rounded-xl border border-white/[0.08] bg-slate-950/75 px-3.5 py-2.5"
                >
                  <div>
                    <div className="text-xs font-bold text-white">{k.name}</div>
                    <div className="font-mono text-[11px] text-cyan-300">{k.key_prefix}</div>
                  </div>
                  <button
                    type="button"
                    onClick={() => void handleRevoke(k.id)}
                    title="Revoke key"
                    className="rounded-lg border border-white/10 p-1.5 text-slate-300 hover:border-rose-400/50 hover:text-rose-300"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              ))
            )}
          </div>
        </div>

        {/* Live Embeddable SVG Trust Badge */}
        <div className="glass-panel rounded-2xl p-6">
          <div className="mb-3 flex items-center gap-2">
            <ShieldCheck className="h-5 w-5 text-emerald-300" />
            <div>
              <h3 className="font-display text-base font-bold text-white">
                Live Embeddable Security Trust Badge
              </h3>
              <p className="text-xs text-slate-300">
                Embed your live SecureScan grade in GitHub README.md or your site footer
              </p>
            </div>
          </div>

          <div className="flex items-center justify-center rounded-xl border border-white/10 bg-[#040710] p-6">
            <img
              src={api.getBadgeUrl(badgeHost)}
              alt={`SecureScan badge for ${badgeHost}`}
              className="h-7"
            />
          </div>

          <div className="mt-4 space-y-2">
            <div className="font-mono text-[11px] uppercase tracking-wider text-slate-400">
              Markdown Embed ({badgeHost})
            </div>
            <div className="relative rounded-xl border border-white/10 bg-[#040710] p-3 pr-11 font-mono text-xs text-cyan-300">
              <span className="break-all">{markdownEmbed}</span>
              <button
                type="button"
                onClick={() => copyText('badge-md', markdownEmbed)}
                className="absolute right-2.5 top-2.5 rounded-md border border-white/10 bg-slate-900 p-1 text-slate-300 hover:text-emerald-300"
              >
                {copiedKey === 'badge-md' ? <Check className="h-3.5 w-3.5 text-emerald-400" /> : <Copy className="h-3.5 w-3.5" />}
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Row 2: Immutable SOC 2 Audit Trail */}
      <div className="glass-panel rounded-2xl p-6">
        <div className="mb-4 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <ScrollText className="h-5 w-5 text-violet-300" />
            <div>
              <h3 className="font-display text-base font-bold text-white">
                SOC 2 Governance Audit Trail ({logs.length})
              </h3>
              <p className="text-xs text-slate-300">
                Immutable activity log of scans, scope changes, and API key operations
              </p>
            </div>
          </div>
        </div>

        {logs.length === 0 ? (
          <p className="text-xs text-slate-400">No audit events recorded yet.</p>
        ) : (
          <div className="max-h-72 overflow-y-auto rounded-xl border border-white/[0.08] bg-slate-950/75">
            <table className="w-full text-left font-mono text-xs">
              <thead>
                <tr className="border-b border-white/[0.08] text-[10.5px] uppercase tracking-wider text-slate-400">
                  <th className="px-4 py-2.5">Action</th>
                  <th className="px-4 py-2.5">Target</th>
                  <th className="px-4 py-2.5">Detail</th>
                  <th className="px-4 py-2.5 text-right">Time</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/[0.05]">
                {logs.slice(0, 25).map((log) => (
                  <tr key={log.id} className="hover:bg-white/[0.025]">
                    <td className="px-4 py-2.5 font-bold text-cyan-300">{log.action}</td>
                    <td className="px-4 py-2.5 text-white">{log.target || '—'}</td>
                    <td className="max-w-sm truncate px-4 py-2.5 text-slate-300">{log.detail}</td>
                    <td className="px-4 py-2.5 text-right text-slate-400">
                      {new Date(log.created_at).toLocaleString()}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  )
}
