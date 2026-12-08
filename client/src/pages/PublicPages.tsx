/*!
 * Shaili · Design & developed by mydesignnexus — https://www.mydesignnexus.in/
 * mydesignnexus
 */

import React, { useEffect, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Link } from 'wouter';
import { Download, KeyRound, Play, Terminal } from 'lucide-react';
import { PublicLayout } from '@/components/shaili/PublicLayout';
import { DimensionRows, ScoreDial, StatusPill } from '@/components/shaili/VoiceComponents';
import { apiFetch } from '@/lib/api';
import { CREDIT } from '@shared/credits';

export function TryPage() {
  const { data } = useQuery({
    queryKey: ['public-demo-brands'],
    queryFn: () => apiFetch<{ brands: any[] }>('/api/v1/public/demo-brands'),
  });
  const brands = data?.brands || [];
  const [brandId, setBrandId] = useState(0);
  const [channel, setChannel] = useState('Instagram caption');
  const [text, setText] = useState(
    'We are excited to elevate your morning beverage journey with our new ₹185 roast in Basavanagudi!'
  );
  const [result, setResult] = useState<any>(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (brands.length > 0 && brandId === 0) {
      setBrandId(brands[0].id);
      setChannel(brands[0].channels?.[0] || 'Instagram caption');
    }
  }, [brands, brandId]);

  async function onScore(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    try {
      const res = await apiFetch('/api/v1/public/try-score', {
        method: 'POST',
        body: JSON.stringify({ brandId, channel, text }),
      });
      setResult(res);
    } finally {
      setLoading(false);
    }
  }

  return (
    <PublicLayout>
      <div className="max-w-[1120px] mx-auto px-4 md:px-6 py-12 space-y-6">
        <div className="space-y-2">
          <StatusPill label="Public demo · Rate-limited" tone="info" />
          <h1 className="type-h1 text-[var(--ink)] m-0">Try Shaili’s deterministic voice scorer</h1>
          <p className="type-body text-[var(--ink-2)] m-0">
            Test any draft against our seeded demo brands. Every lost point names its exact cause.
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <form onSubmit={onScore} className="lg:col-span-7 sh-paper p-6 space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <label className="space-y-1">
                <span className="type-label text-[var(--ink-2)]">Demo brand</span>
                <select
                  value={brandId}
                  onChange={e => setBrandId(Number(e.target.value))}
                  className="w-full h-10 px-3 rounded-[6px] border border-[var(--line)] bg-[var(--surface-2)]"
                >
                  {brands.map((b: any) => (
                    <option key={b.id} value={b.id}>{b.name}</option>
                  ))}
                </select>
              </label>
              <label className="space-y-1">
                <span className="type-label text-[var(--ink-2)]">Channel</span>
                <select
                  value={channel}
                  onChange={e => setChannel(e.target.value)}
                  className="w-full h-10 px-3 rounded-[6px] border border-[var(--line)] bg-[var(--surface-2)]"
                >
                  {(brands.find((b: any) => b.id === brandId)?.channels || ['Instagram caption']).map((c: string) => (
                    <option key={c} value={c}>{c}</option>
                  ))}
                </select>
              </label>
            </div>
            <textarea
              rows={6}
              value={text}
              onChange={e => setText(e.target.value)}
              className="w-full p-3 rounded-[6px] border border-[var(--line)] bg-[var(--bg)] type-editor"
            />
            <button type="submit" disabled={loading} className="h-10 px-5 rounded-[10px] bg-[var(--primary)] text-[var(--on-primary)] font-medium">
              {loading ? 'Scoring…' : 'Score text'}
            </button>
          </form>

          <div className="lg:col-span-5 sh-paper p-6 space-y-4">
            {result ? (
              <>
                <ScoreDial score={result.score.total} band={result.score.band} />
                <DimensionRows dimensions={result.score.dimensions} explanations={result.score.explanations} />
              </>
            ) : (
              <p className="type-body-sm text-[var(--ink-2)]">Click “Score text” to inspect all six dimensions.</p>
            )}
          </div>
        </div>
      </div>
    </PublicLayout>
  );
}

export function DocsPage() {
  const { data: spec } = useQuery({
    queryKey: ['openapi-spec'],
    queryFn: () => apiFetch<any>('/api/v1/openapi.json'),
  });

  return (
    <PublicLayout>
      <div className="max-w-[1120px] mx-auto px-4 md:px-6 py-12 space-y-8">
        <div className="space-y-2">
          <StatusPill label="OpenAPI 3.1 · Stateless MCP v2" tone="info" />
          <h1 className="type-h1 text-[var(--ink)] m-0">Shaili API &amp; MCP Reference</h1>
          <p className="type-body text-[var(--ink-2)] m-0">
            Authenticate with a workspace Bearer key (<code className="font-mono text-[13px]">sh_live_...</code>). Demo key for Hoovu Creative: <code className="font-mono text-[13px]">sh_live_hoovu_demo_key_2026</code>.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="sh-paper p-6 space-y-3">
            <h2 className="type-h2 m-0 flex items-center gap-2"><Terminal className="h-4 w-4 text-[var(--primary)]" /> REST Endpoints</h2>
            {spec?.paths &&
              Object.entries(spec.paths).map(([p, methods]: any) =>
                Object.entries(methods).map(([m, info]: any) => (
                  <div key={`${m}-${p}`} className="p-3 rounded-[8px] bg-[var(--bg)] border border-[var(--line)]">
                    <span className="font-mono text-[12px] font-bold uppercase text-[var(--primary)] mr-2">{m}</span>
                    <span className="font-mono text-[13px] text-[var(--ink)]">/api/v1{p}</span>
                    <p className="type-body-sm text-[var(--ink-2)] m-0 mt-1">{info.summary}</p>
                  </div>
                ))
              )}
          </div>

          <div className="sh-paper p-6 space-y-3">
            <h2 className="type-h2 m-0">MCP Server (`/mcp`)</h2>
            <p className="type-body-sm text-[var(--ink-2)] m-0">
              Connect any MCP-compatible agent using Streamable HTTP at <code className="font-mono">/mcp</code> with header <code className="font-mono">Authorization: Bearer sh_live_...</code>.
            </p>
            <ul className="space-y-2 m-0 pl-4 type-body-sm text-[var(--ink)]">
              <li><code className="font-mono">list_brands</code> (read-only) — list brands scoped to your key</li>
              <li><code className="font-mono">score_voice</code> (read-only) — deterministic 0–100 score &amp; explanations</li>
              <li><code className="font-mono">rewrite_in_voice</code> — rewrite drafts in approved voice with fact checks</li>
              <li><code className="font-mono">check_facts</code> (read-only) — verify numbers, dates, links, handles, and names</li>
            </ul>
          </div>
        </div>
      </div>
    </PublicLayout>
  );
}

export function ExtensionGuidePage() {
  return (
    <PublicLayout>
      <div className="max-w-[960px] mx-auto px-4 md:px-6 py-12 space-y-6">
        <h1 className="type-h1 m-0">Shaili Chrome Extension (Manifest V3)</h1>
        <p className="type-body text-[var(--ink-2)] m-0">
          Select text on any web page, pick a brand and channel in the side panel, inspect the voice score and fact check, and paste or replace back into ordinary fields.
        </p>
        <div className="sh-paper p-6 space-y-4">
          <h2 className="type-h2 m-0">Install locally (Load unpacked)</h2>
          <ol className="space-y-2 type-body text-[var(--ink)] pl-5">
            <li>Download the pre-built extension archive below and unzip it.</li>
            <li>Open <code className="font-mono text-[13px]">chrome://extensions</code> and enable <strong>Developer mode</strong>.</li>
            <li>Click <strong>Load unpacked</strong> and select the unzipped <code className="font-mono text-[13px]">extension/</code> folder.</li>
            <li>Open the Shaili side panel, request a link code, and confirm it at <Link href="/link" className="text-[var(--primary)]">/link</Link>.</li>
          </ol>
          <div className="flex flex-wrap gap-3 pt-2">
            <a
              href="/api/v1/extension/download"
              className="inline-flex items-center gap-2 h-10 px-5 rounded-[10px] bg-[var(--primary)] text-[var(--on-primary)] font-medium no-underline"
            >
              <Download className="h-4 w-4" />
              <span>Download shaili-chrome-extension.zip</span>
            </a>
            <Link
              href="/link"
              className="inline-flex items-center gap-2 h-10 px-5 rounded-[10px] border border-[var(--line)] bg-[var(--surface)] text-[var(--ink)] font-medium no-underline"
            >
              <KeyRound className="h-4 w-4" />
              <span>Link a device</span>
            </Link>
          </div>
        </div>
      </div>
    </PublicLayout>
  );
}

export function LinkDevicePage() {
  const [code, setCode] = useState('');
  const [password, setPassword] = useState('');
  const [result, setResult] = useState<any>(null);
  const [err, setErr] = useState<string | null>(null);

  async function onClaim(e: React.FormEvent) {
    e.preventDefault();
    setErr(null);
    try {
      const res = await apiFetch('/api/v1/extension/claim', {
        method: 'POST',
        body: JSON.stringify({ code, password }),
      });
      setResult(res);
    } catch (e: any) {
      setErr(e.message || 'Could not link device. Sign in first.');
    }
  }

  return (
    <PublicLayout showFloatingWhatsApp={false}>
      <div className="max-w-md mx-auto px-4 py-16 space-y-6">
        <div className="space-y-1">
          <h1 className="type-h1 m-0">Link Chrome Extension</h1>
          <p className="type-body-sm text-[var(--ink-2)] m-0">
            Enter the code shown in the Shaili side panel and confirm your password to issue a revocable device token.
          </p>
        </div>
        <form onSubmit={onClaim} className="sh-paper p-6 space-y-4">
          <label className="block space-y-1">
            <span className="type-label text-[var(--ink-2)]">Link code</span>
            <input required value={code} onChange={e => setCode(e.target.value)} placeholder="SH-A1B2C3" className="w-full h-10 px-3 rounded-[6px] border border-[var(--line)] font-mono uppercase bg-[var(--bg)]" />
          </label>
          <label className="block space-y-1">
            <span className="type-label text-[var(--ink-2)]">Confirm password</span>
            <input type="password" required value={password} onChange={e => setPassword(e.target.value)} className="w-full h-10 px-3 rounded-[6px] border border-[var(--line)] bg-[var(--bg)]" />
          </label>
          {err && <p className="type-body-sm text-[var(--off)] m-0">{err}</p>}
          <button type="submit" className="w-full h-10 rounded-[10px] bg-[var(--primary)] text-[var(--on-primary)] font-medium">
            Approve device link
          </button>
          {result && (
            <div className="p-3 rounded-[8px] bg-[var(--added-soft)] text-[var(--added)] space-y-1 type-body-sm">
              <p className="font-semibold m-0">Linked {result.deviceName}</p>
              <p className="m-0">Paste this token into the extension (shown once):</p>
              <code className="block p-2 rounded bg-[var(--surface)] text-[var(--ink)] font-mono text-[12px] break-all">
                {result.tokenOnce}
              </code>
            </div>
          )}
        </form>
      </div>
    </PublicLayout>
  );
}

export function GuidesPage() {
  const { data } = useQuery({
    queryKey: ['public-videos'],
    queryFn: () => apiFetch<{ videos: any[] }>('/api/v1/videos'),
  });
  const clips = (data?.videos || []).filter((v: any) => v.kind === 'chapter_clip');
  const mainFilm = (data?.videos || []).find((v: any) => v.kind === 'product_film');

  return (
    <PublicLayout>
      <div className="max-w-[1200px] mx-auto px-4 md:px-6 py-12 space-y-8">
        <div className="space-y-2">
          <h1 className="type-h1 m-0">Shaili Feature Clips &amp; Guides</h1>
          <p className="type-body text-[var(--ink-2)] m-0">
            Short chapter clips from the Shaili product film, each covering one workflow end to end.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {(clips.length > 0
            ? clips
            : (mainFilm?.chapters || []).filter((c: any) => c.number !== '01').map((c: any) => ({
                slug: `chapter-${c.number}`,
                chapter: c.number,
                title: c.title,
                description: `Watch chapter ${c.number} inside the full product film.`,
                mp4Url1080: mainFilm?.mp4Url1080,
                posterUrl: mainFilm?.posterUrl,
              }))
          ).map((clip: any) => (
            <div key={clip.slug} className="sh-paper overflow-hidden flex flex-col">
              <div className="bg-[#121212] relative" style={{ aspectRatio: '16 / 9' }}>
                {clip.mp4Url1080 ? (
                  <video controls playsInline preload="none" poster={clip.posterUrl || undefined} className="w-full h-full object-cover">
                    <source src={clip.mp4Url1080} type="video/mp4" />
                  </video>
                ) : (
                  <div className="w-full h-full flex items-center justify-center text-white/70 gap-2 type-body-sm">
                    <Play className="h-4 w-4" /> Chapter {clip.chapter}
                  </div>
                )}
              </div>
              <div className="p-4 space-y-1">
                <span className="type-label text-[var(--primary)]">Chapter {clip.chapter}</span>
                <h2 className="type-h3 m-0 text-[var(--ink)]">{clip.title}</h2>
                <p className="type-body-sm text-[var(--ink-2)] m-0">{clip.description}</p>
              </div>
            </div>
          ))}
        </div>
      </div>
    </PublicLayout>
  );
}

export function LegalPage({ kind }: { kind: 'privacy' | 'terms' }) {
  return (
    <PublicLayout>
      <div className="max-w-3xl mx-auto px-4 md:px-6 py-12 space-y-5">
        <h1 className="type-h1 m-0">{kind === 'privacy' ? 'Privacy Policy' : 'Terms of Service'}</h1>
        <p className="type-body text-[var(--ink-2)]">
          Shaili keeps every workspace’s samples, profiles, drafts, and rewrites strictly isolated. Brand samples are never used to train shared models outside their workspace. Personal voices require explicit recorded consent from the author and are deleted on request from Settings → Data.
        </p>
        <p className="type-body text-[var(--ink-2)]">
          No payments are collected through this application. Monthly usage statements record word quotas only.
        </p>
        <p className="type-body-sm text-[var(--ink-2)]">
          {CREDIT.line} · {CREDIT.contact.label}: {CREDIT.contact.whatsapp}
        </p>
      </div>
    </PublicLayout>
  );
}
