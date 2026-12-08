/*!
 * Shaili · Design & developed by mydesignnexus — https://www.mydesignnexus.in/
 * mydesignnexus
 */

import React, { useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Check, MessageSquare, RotateCcw } from 'lucide-react';
import { AppShell } from '@/components/shaili/AppShell';
import { StatusPill } from '@/components/shaili/VoiceComponents';
import { apiFetch } from '@/lib/api';

export default function ReviewQueuePage() {
  const qc = useQueryClient();
  const { data, isLoading } = useQuery({
    queryKey: ['reviews'],
    queryFn: () => apiFetch<{ items: any[] }>('/api/v1/reviews'),
  });
  const [notes, setNotes] = useState<Record<number, string>>({});
  const [msg, setMsg] = useState<string | null>(null);

  async function decide(id: number, decision: 'approved' | 'changes_requested') {
    setMsg(null);
    await apiFetch(`/api/v1/reviews/${id}/decide`, {
      method: 'POST',
      body: JSON.stringify({ decision, note: notes[id] || '' }),
    });
    setMsg(`Review #${id} marked ${decision.replace('_', ' ')}.`);
    await qc.invalidateQueries({ queryKey: ['reviews'] });
  }

  const items = data?.items || [];

  return (
    <AppShell
      title="Review Queue"
      subtitle="Drafts sent for editorial sign-off before publication."
    >
      {msg && <div className="p-3 rounded-[8px] bg-[var(--added-soft)] text-[var(--added)] type-body-sm">{msg}</div>}

      {isLoading ? (
        <div className="sh-paper p-8 h-40 animate-pulse" />
      ) : items.length === 0 ? (
        <div className="sh-paper p-10 text-center space-y-2">
          <h2 className="type-h2 m-0">Queue is clear</h2>
          <p className="type-body-sm text-[var(--ink-2)] m-0">
            Any rewrite sent via “Send to Review” in the editor appears here for brand reviewers and owners.
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          {items.map((item: any) => (
            <div key={item.id} className="sh-paper p-5 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-semibold text-[var(--ink)]">{item.brandName || `Brand #${item.brandId}`}</span>
                  <StatusPill label={item.channel || 'Draft'} tone="neutral" />
                  <StatusPill
                    label={item.status}
                    tone={item.status === 'approved' ? 'added' : item.status === 'changes_requested' ? 'off' : 'drift'}
                  />
                  {item.scoreAfter != null && (
                    <StatusPill label={`Voice score ${item.scoreAfter}/100`} tone={item.scoreAfter >= 75 ? 'added' : 'drift'} />
                  )}
                </div>
                <span className="font-mono text-[11px] text-[var(--ink-2)]">
                  {new Date(item.createdAt).toLocaleString()}
                </span>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="p-3.5 rounded-[8px] border border-[var(--line)] bg-[var(--bg)] space-y-1">
                  <p className="type-label text-[var(--ink-2)] m-0">Original draft</p>
                  <p className="type-editor text-[14px] leading-[22px] m-0 text-[var(--ink-2)]">{item.originalText}</p>
                </div>
                <div className="p-3.5 rounded-[8px] border border-[var(--line)] bg-[var(--bg)] space-y-1">
                  <p className="type-label text-[var(--primary)] m-0">Proposed rewrite</p>
                  <p className="type-editor text-[14px] leading-[22px] m-0 text-[var(--ink)]">{item.rewrittenText}</p>
                </div>
              </div>

              {item.status === 'pending' && (
                <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-[var(--line)]">
                  <div className="flex-1 min-w-[220px] flex items-center gap-2">
                    <MessageSquare className="h-4 w-4 text-[var(--ink-2)] shrink-0" />
                    <input
                      value={notes[item.id] || ''}
                      onChange={e => setNotes(n => ({ ...n, [item.id]: e.target.value }))}
                      placeholder="Optional editorial note…"
                      className="w-full h-9 px-3 rounded-[6px] border border-[var(--line)] bg-[var(--bg)] type-body-sm"
                    />
                  </div>
                  <button
                    type="button"
                    onClick={() => decide(item.id, 'approved')}
                    className="inline-flex items-center gap-1.5 h-9 px-4 rounded-[8px] bg-[var(--added)] text-white type-body-sm font-medium"
                  >
                    <Check className="h-4 w-4" />
                    <span>Approve</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => decide(item.id, 'changes_requested')}
                    className="inline-flex items-center gap-1.5 h-9 px-4 rounded-[8px] border border-[var(--off)] text-[var(--off)] type-body-sm font-medium"
                  >
                    <RotateCcw className="h-4 w-4" />
                    <span>Request changes</span>
                  </button>
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </AppShell>
  );
}
