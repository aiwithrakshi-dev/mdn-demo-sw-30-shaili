/*!
 * Shaili · Design & developed by mydesignnexus — https://www.mydesignnexus.in/
 * mydesignnexus
 */

import React from 'react';
import { useQuery } from '@tanstack/react-query';
import { AppShell } from '@/components/shaili/AppShell';
import { StatusPill } from '@/components/shaili/VoiceComponents';
import { apiFetch } from '@/lib/api';

export function UsagePage() {
  const { data } = useQuery({
    queryKey: ['usage'],
    queryFn: () => apiFetch<{ plan: any; period: string; wordsUsed: number; wordLimit: number; rewritesCount: number; scoresCount: number }>('/api/v1/usage'),
  });

  const pct = data?.wordLimit ? Math.min(100, Math.round((data.wordsUsed / data.wordLimit) * 100)) : 0;

  return (
    <AppShell
      title="Usage & Quotas"
      subtitle="Monthly word usage statement. No payments are collected in this app."
    >
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="sh-paper p-5 space-y-1">
          <p className="type-label text-[var(--ink-2)] m-0">Plan</p>
          <p className="type-h2 m-0">{data?.plan?.name || 'Agency'}</p>
          <p className="type-body-sm text-[var(--ink-2)] m-0">Period {data?.period || 'Current month'}</p>
        </div>
        <div className="sh-paper p-5 space-y-1">
          <p className="type-label text-[var(--ink-2)] m-0">Words rewritten</p>
          <p className="font-mono text-[26px] font-bold m-0">{(data?.wordsUsed || 0).toLocaleString()}</p>
          <p className="type-body-sm text-[var(--ink-2)] m-0">of {(data?.wordLimit || 250000).toLocaleString()} ({pct}%)</p>
        </div>
        <div className="sh-paper p-5 space-y-1">
          <p className="type-label text-[var(--ink-2)] m-0">Activity</p>
          <p className="font-mono text-[26px] font-bold m-0">{data?.rewritesCount || 0} rewrites</p>
          <p className="type-body-sm text-[var(--ink-2)] m-0">{data?.scoresCount || 0} voice checks</p>
        </div>
      </div>

      <div className="sh-paper p-6 space-y-3">
        <div className="flex items-center justify-between">
          <span className="type-body-sm font-medium">Monthly quota progress</span>
          <span className="font-mono text-[12px] text-[var(--ink-2)]">{pct}%</span>
        </div>
        <div className="h-3 rounded-full bg-[var(--surface-2)] overflow-hidden">
          <div className="h-full bg-[var(--primary)]" style={{ width: `${pct}%` }} />
        </div>
      </div>
    </AppShell>
  );
}

export function ActivityPage() {
  const { data } = useQuery({
    queryKey: ['activity'],
    queryFn: () => apiFetch<{ events: any[] }>('/api/v1/activity'),
  });

  return (
    <AppShell
      title="Activity Log"
      subtitle="Auditable trail of voice profile builds, approvals, rewrites, API keys, and logins."
    >
      <div className="sh-paper divide-y divide-[var(--line)]">
        {(data?.events || []).length === 0 ? (
          <div className="p-8 text-center type-body-sm text-[var(--ink-2)]">No activity recorded yet.</div>
        ) : (
          (data?.events || []).map((ev: any) => (
            <div key={ev.id} className="p-4 flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2.5">
                <StatusPill label={ev.action} tone="neutral" />
                <span className="type-body-sm text-[var(--ink)]">{ev.summary || ev.targetType}</span>
              </div>
              <span className="font-mono text-[11px] text-[var(--ink-2)]">
                {new Date(ev.createdAt).toLocaleString()}
              </span>
            </div>
          ))
        )}
      </div>
    </AppShell>
  );
}
