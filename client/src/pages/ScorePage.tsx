/*!
 * Shaili · Design & developed by mydesignnexus — https://www.mydesignnexus.in/
 * mydesignnexus
 */

import React, { useState } from 'react';
import { Link, useRoute } from 'wouter';
import { useQuery } from '@tanstack/react-query';
import { PenTool } from 'lucide-react';
import { AppShell } from '@/components/shaili/AppShell';
import { DimensionRows, ScoreDial } from '@/components/shaili/VoiceComponents';
import { apiFetch } from '@/lib/api';

export default function ScorePage() {
  const [, params] = useRoute('/app/brands/:id/score');
  const brandId = Number(params?.id);

  const { data: brandData } = useQuery({
    queryKey: ['brand', brandId],
    queryFn: () => apiFetch<{ brand: any }>(`/api/v1/brands/${brandId}`),
    enabled: !!brandId,
  });

  const brand = brandData?.brand;
  const channels: string[] = brand?.channels || ['Instagram caption', 'Email'];
  const [channel, setChannel] = useState(channels[0]);
  const [text, setText] = useState(
    'We are thrilled to announce our new ₹185 roast in Basavanagudi. Elevate your morning synergy today!'
  );
  const [result, setResult] = useState<any>(null);
  const [loading, setLoading] = useState(false);

  async function runScore(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    try {
      const res = await apiFetch('/api/v1/score', {
        method: 'POST',
        body: JSON.stringify({ brandId, channel, text }),
      });
      setResult(res);
    } finally {
      setLoading(false);
    }
  }

  return (
    <AppShell
      title={brand ? `${brand.name} · Voice Scorer` : 'Voice Scorer'}
      subtitle="Deterministic 0–100 score across six measurable dimensions. Same input always yields the same score."
      actions={
        <Link
          href={`/app/brands/${brandId}/write`}
          className="inline-flex items-center gap-2 h-10 px-4 rounded-[10px] bg-[var(--primary)] text-[var(--on-primary)] font-medium no-underline"
        >
          <PenTool className="h-4 w-4" />
          <span>Rewrite in voice</span>
        </Link>
      }
    >
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <form onSubmit={runScore} className="lg:col-span-7 sh-paper p-6 space-y-4">
          <label className="block space-y-1">
            <span className="type-label text-[var(--ink-2)]">Channel</span>
            <select
              value={channel}
              onChange={e => setChannel(e.target.value)}
              className="w-full h-10 px-3 rounded-[6px] border border-[var(--line)] bg-[var(--bg)]"
            >
              {channels.map(c => (
                <option key={c} value={c}>{c}</option>
              ))}
            </select>
          </label>
          <label className="block space-y-1">
            <span className="type-label text-[var(--ink-2)]">Text to score</span>
            <textarea
              rows={8}
              value={text}
              onChange={e => setText(e.target.value)}
              className="w-full p-3 rounded-[6px] border border-[var(--line)] bg-[var(--bg)] type-editor"
            />
          </label>
          <button type="submit" disabled={loading} className="h-10 px-5 rounded-[10px] bg-[var(--primary)] text-[var(--on-primary)] font-medium">
            {loading ? 'Scoring…' : 'Calculate voice score'}
          </button>
        </form>

        <div className="lg:col-span-5 sh-paper p-6 space-y-5">
          {result ? (
            <>
              <ScoreDial score={result.score.total} band={result.score.band} />
              <DimensionRows dimensions={result.score.dimensions} explanations={result.score.explanations} />
            </>
          ) : (
            <p className="type-body-sm text-[var(--ink-2)]">Run the scorer to inspect every dimension and explanation.</p>
          )}
        </div>
      </div>
    </AppShell>
  );
}
