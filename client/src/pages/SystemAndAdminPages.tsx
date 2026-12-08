/*!
 * Shaili · Design & developed by mydesignnexus — https://www.mydesignnexus.in/
 * mydesignnexus
 */

import React, { useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { RefreshCw } from 'lucide-react';
import { AppShell } from '@/components/shaili/AppShell';
import { ScoreDial, StatusPill, VoiceFingerprint } from '@/components/shaili/VoiceComponents';
import { Credit, TelLink, WhatsAppButton } from '@/components/shaili/Credit';
import { apiFetch } from '@/lib/api';
import { CREDIT } from '@shared/credits';

export function DesignSystemPage() {
  return (
    <AppShell
      title="Design System · The Editor’s Desk"
      subtitle="Paper, ink, and a red proofing pencil. Every colour, type style, and voice component in Shaili."
    >
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="sh-paper p-6 space-y-4">
          <h2 className="type-h2 m-0">Palette</h2>
          <div className="grid grid-cols-2 gap-3">
            {[
              { name: 'Paper (--bg)', css: 'var(--bg)' },
              { name: 'Surface (--surface)', css: 'var(--surface)' },
              { name: 'Red pencil (--primary)', css: 'var(--primary)' },
              { name: 'Proof green (--added)', css: 'var(--added)' },
              { name: 'Drift amber (--warn)', css: 'var(--warn)' },
              { name: 'Off-voice (--off)', css: 'var(--off)' },
            ].map(sw => (
              <div key={sw.name} className="flex items-center gap-3 p-2 rounded-[8px] border border-[var(--line)]">
                <div className="h-9 w-9 rounded-[6px] border border-[var(--line)] shrink-0" style={{ backgroundColor: sw.css }} />
                <span className="font-mono text-[12px]">{sw.name}</span>
              </div>
            ))}
          </div>
        </div>

        <div className="sh-paper p-6 space-y-4">
          <h2 className="type-h2 m-0">Voice Components</h2>
          <div className="flex flex-wrap items-center gap-6">
            <ScoreDial score={88} band="On voice" previousScore={44} />
            <VoiceFingerprint dimensions={{ rhythm: 88, vocabulary: 91, tone: 85, texture: 82, language: 90, closeness: 84 }} />
          </div>
          <div className="flex flex-wrap gap-2">
            <StatusPill label="On voice" tone="added" />
            <StatusPill label="Drifting" tone="drift" />
            <StatusPill label="Off voice" tone="off" />
            <StatusPill label="Holdout" tone="info" />
          </div>
        </div>
      </div>
    </AppShell>
  );
}

export function AboutPage() {
  return (
    <AppShell
      title="About & Credits"
      subtitle="Built with craft for multilingual editorial teams."
    >
      <div className="sh-paper p-8 max-w-2xl space-y-5">
        <h2 className="type-h2 m-0">{CREDIT.line}</h2>
        <p className="type-body text-[var(--ink-2)] m-0">
          Shaili (ಶೈಲಿ / शैली) is designed and engineered by{' '}
          <a href={CREDIT.url} target="_blank" rel="noopener noreferrer" className="text-[var(--primary)] font-semibold">
            {CREDIT.name}
          </a>
          . Every voice profile, red-pencil diff, fact check, and deterministic 6-dimension score is built so teams keep their real writing voice without losing speed.
        </p>
        <div className="flex flex-wrap items-center gap-3 pt-2">
          <WhatsAppButton variant="inline" label={`WhatsApp ${CREDIT.contact.whatsapp}`} />
          <TelLink />
        </div>
        <div className="pt-4 border-t border-[var(--line)]">
          <Credit showContact />
        </div>
      </div>
    </AppShell>
  );
}

export function AdminConsolePage() {
  const qc = useQueryClient();
  const { data } = useQuery({
    queryKey: ['admin-overview'],
    queryFn: () => apiFetch<{ workspaces: any[]; usersCount: number; brandsCount: number; rewritesCount: number }>('/api/v1/admin/overview'),
  });
  const [resetting, setResetting] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);

  async function resetDemo() {
    setResetting(true);
    setMsg(null);
    try {
      await apiFetch('/api/v1/admin/reset-demo', { method: 'POST' });
      setMsg('Demo workspaces reset cleanly.');
      await qc.invalidateQueries();
    } finally {
      setResetting(false);
    }
  }

  return (
    <AppShell
      title="Platform Admin Console"
      subtitle="Inspect workspaces, monitor platform totals, and reset seeded demo data."
      actions={
        <button
          type="button"
          disabled={resetting}
          onClick={resetDemo}
          className="inline-flex items-center gap-2 h-10 px-4 rounded-[10px] bg-[var(--primary)] text-[var(--on-primary)] font-medium"
        >
          <RefreshCw className={`h-4 w-4 ${resetting ? 'animate-spin' : ''}`} />
          <span>{resetting ? 'Resetting…' : 'Reset demo data'}</span>
        </button>
      }
    >
      {msg && <div className="p-3 rounded-[8px] bg-[var(--added-soft)] text-[var(--added)] type-body-sm">{msg}</div>}

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="sh-paper p-5">
          <p className="type-label text-[var(--ink-2)] m-0">Users</p>
          <p className="font-mono text-[28px] font-bold m-0">{data?.usersCount ?? '—'}</p>
        </div>
        <div className="sh-paper p-5">
          <p className="type-label text-[var(--ink-2)] m-0">Brands</p>
          <p className="font-mono text-[28px] font-bold m-0">{data?.brandsCount ?? '—'}</p>
        </div>
        <div className="sh-paper p-5">
          <p className="type-label text-[var(--ink-2)] m-0">Total rewrites</p>
          <p className="font-mono text-[28px] font-bold m-0">{data?.rewritesCount ?? '—'}</p>
        </div>
      </div>

      <div className="sh-paper p-5 space-y-3">
        <h2 className="type-h3 m-0">Workspaces</h2>
        <div className="space-y-2">
          {(data?.workspaces || []).map((w: any) => (
            <div key={w.id} className="p-3 rounded-[8px] border border-[var(--line)] bg-[var(--bg)] flex items-center justify-between">
              <div>
                <p className="font-semibold text-[14px] m-0">{w.name}</p>
                <p className="font-mono text-[11px] text-[var(--ink-2)] m-0">slug: {w.slug} · plan: {w.planCode}</p>
              </div>
              <StatusPill label={w.suspendedAt ? 'Suspended' : 'Active'} tone={w.suspendedAt ? 'off' : 'added'} />
            </div>
          ))}
        </div>
      </div>
    </AppShell>
  );
}
