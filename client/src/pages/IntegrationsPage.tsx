/*!
 * Shaili · Design & developed by mydesignnexus — https://www.mydesignnexus.in/
 * mydesignnexus
 */

import React, { useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Download, KeyRound, Plus, Trash2, Webhook } from 'lucide-react';
import { AppShell } from '@/components/shaili/AppShell';
import { StatusPill } from '@/components/shaili/VoiceComponents';
import { apiFetch } from '@/lib/api';

export default function IntegrationsPage() {
  const qc = useQueryClient();
  const { data: keysData } = useQuery({
    queryKey: ['api-keys'],
    queryFn: () => apiFetch<{ keys: any[] }>('/api/v1/api-keys'),
  });
  const { data: webhooksData } = useQuery({
    queryKey: ['webhooks'],
    queryFn: () => apiFetch<{ webhooks: any[] }>('/api/v1/webhooks'),
  });

  const [keyName, setKeyName] = useState('');
  const [newKeyOnce, setNewKeyOnce] = useState<string | null>(null);
  const [hookUrl, setHookUrl] = useState('');
  const [notice, setNotice] = useState<string | null>(null);

  async function createKey(e: React.FormEvent) {
    e.preventDefault();
    const res = await apiFetch<{ rawKey: string }>('/api/v1/api-keys', {
      method: 'POST',
      body: JSON.stringify({ name: keyName, scopes: ['rewrite', 'score', 'brands:read'] }),
    });
    setNewKeyOnce(res.rawKey);
    setKeyName('');
    await qc.invalidateQueries({ queryKey: ['api-keys'] });
  }

  async function revokeKey(id: number) {
    await apiFetch(`/api/v1/api-keys/${id}`, { method: 'DELETE' });
    await qc.invalidateQueries({ queryKey: ['api-keys'] });
  }

  async function addWebhook(e: React.FormEvent) {
    e.preventDefault();
    await apiFetch('/api/v1/webhooks', {
      method: 'POST',
      body: JSON.stringify({ url: hookUrl, events: ['rewrite.accepted', 'profile.approved', 'review.decided'] }),
    });
    setHookUrl('');
    setNotice('Webhook endpoint saved.');
    await qc.invalidateQueries({ queryKey: ['webhooks'] });
  }

  return (
    <AppShell
      title="Integrations"
      subtitle="Connect Shaili to your CMS, AI agents via MCP, Chrome side panel, or Google Docs."
    >
      {notice && <div className="p-3 rounded-[8px] bg-[var(--added-soft)] text-[var(--added)] type-body-sm">{notice}</div>}

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* API Keys */}
        <div className="sh-paper p-6 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="type-h2 m-0 flex items-center gap-2"><KeyRound className="h-4 w-4 text-[var(--primary)]" /> API Keys</h2>
            <StatusPill label="/api/v1 & /mcp" tone="info" />
          </div>
          <form onSubmit={createKey} className="flex gap-2">
            <input
              required
              value={keyName}
              onChange={e => setKeyName(e.target.value)}
              placeholder="Key name (e.g. CMS Publisher)"
              className="flex-1 h-9 px-3 rounded-[6px] border border-[var(--line)] bg-[var(--bg)] type-body-sm"
            />
            <button type="submit" className="inline-flex items-center gap-1 h-9 px-3.5 rounded-[8px] bg-[var(--primary)] text-[var(--on-primary)] type-body-sm font-medium">
              <Plus className="h-3.5 w-3.5" /> Create
            </button>
          </form>

          {newKeyOnce && (
            <div className="p-3 rounded-[8px] bg-[var(--added-soft)] text-[var(--added)] space-y-1 type-body-sm">
              <p className="font-semibold m-0">Copy your new key (shown once):</p>
              <code className="block p-2 rounded bg-[var(--surface)] text-[var(--ink)] font-mono text-[12px] break-all">{newKeyOnce}</code>
            </div>
          )}

          <div className="space-y-2">
            {(keysData?.keys || []).map((k: any) => (
              <div key={k.id} className="flex items-center justify-between p-3 rounded-[8px] border border-[var(--line)] bg-[var(--bg)]">
                <div>
                  <p className="font-medium text-[14px] m-0">{k.name}</p>
                  <p className="font-mono text-[11px] text-[var(--ink-2)] m-0">{k.prefix}•••••• · {k.revokedAt ? 'Revoked' : 'Active'}</p>
                </div>
                {!k.revokedAt && (
                  <button type="button" onClick={() => revokeKey(k.id)} className="text-[var(--ink-2)] hover:text-[var(--off)] p-1" aria-label="Revoke key">
                    <Trash2 className="h-4 w-4" />
                  </button>
                )}
              </div>
            ))}
          </div>
        </div>

        {/* MCP & Extension */}
        <div className="space-y-6">
          <div className="sh-paper p-6 space-y-3">
            <h2 className="type-h2 m-0">MCP Server</h2>
            <p className="type-body-sm text-[var(--ink-2)] m-0">
              Stateless Streamable HTTP endpoint exposing <code className="font-mono">list_brands</code>, <code className="font-mono">score_voice</code>, <code className="font-mono">rewrite_in_voice</code>, and <code className="font-mono">check_facts</code>.
            </p>
            <pre className="p-3 rounded-[8px] bg-[#161514] text-[#EEEBE4] font-mono text-[12px] overflow-x-auto m-0">
{`{
  "mcpServers": {
    "shaili": {
      "url": "${window.location.origin}/mcp",
      "headers": { "Authorization": "Bearer sh_live_hoovu_demo_key_2026" }
    }
  }
}`}
            </pre>
          </div>

          <div className="sh-paper p-6 space-y-3">
            <h2 className="type-h2 m-0">Chrome Extension &amp; Google Docs</h2>
            <p className="type-body-sm text-[var(--ink-2)] m-0">
              Download the Manifest V3 Chrome extension or use the Apps Script add-on in <code className="font-mono">integrations/google-docs/</code>.
            </p>
            <div className="flex flex-wrap gap-2">
              <a
                href="/api/v1/extension/download"
                className="inline-flex items-center gap-1.5 h-9 px-4 rounded-[8px] bg-[var(--primary)] text-[var(--on-primary)] type-body-sm font-medium no-underline"
              >
                <Download className="h-4 w-4" /> Download Chrome Extension (.zip)
              </a>
            </div>
          </div>
        </div>

        {/* Webhooks */}
        <div className="lg:col-span-2 sh-paper p-6 space-y-4">
          <h2 className="type-h2 m-0 flex items-center gap-2"><Webhook className="h-4 w-4 text-[var(--primary)]" /> Webhooks (HMAC-SHA256)</h2>
          <form onSubmit={addWebhook} className="flex flex-wrap gap-2">
            <input
              type="url"
              required
              value={hookUrl}
              onChange={e => setHookUrl(e.target.value)}
              placeholder="https://hooks.example.com/shaili"
              className="flex-1 min-w-[260px] h-9 px-3 rounded-[6px] border border-[var(--line)] bg-[var(--bg)] type-body-sm"
            />
            <button type="submit" className="h-9 px-4 rounded-[8px] bg-[var(--primary)] text-[var(--on-primary)] type-body-sm font-medium">
              Add endpoint
            </button>
          </form>
          <div className="space-y-2">
            {(webhooksData?.webhooks || []).map((w: any) => (
              <div key={w.id} className="p-3 rounded-[8px] border border-[var(--line)] bg-[var(--bg)] flex items-center justify-between">
                <span className="font-mono text-[12px]">{w.url}</span>
                <StatusPill label={w.active ? 'Active' : 'Paused'} tone={w.active ? 'added' : 'neutral'} />
              </div>
            ))}
          </div>
        </div>
      </div>
    </AppShell>
  );
}
