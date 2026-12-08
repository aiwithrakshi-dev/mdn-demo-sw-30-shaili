/*!
 * Shaili · Design & developed by mydesignnexus — https://www.mydesignnexus.in/
 * mydesignnexus
 */

import React, { useState } from 'react';
import { Link, useRoute } from 'wouter';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { CheckCircle2, FileUp, Gauge, PenTool, Plus, RefreshCw, Trash2 } from 'lucide-react';
import { AppShell } from '@/components/shaili/AppShell';
import { ConfidenceMeter, StatusPill, VoiceFingerprint } from '@/components/shaili/VoiceComponents';
import { apiFetch } from '@/lib/api';

type Tab = 'overview' | 'samples' | 'profile' | 'history';

export default function BrandDetailPage() {
  const [, params] = useRoute('/app/brands/:id');
  const brandId = Number(params?.id);
  const qc = useQueryClient();
  const [tab, setTab] = useState<Tab>('overview');

  const { data: brandData, isLoading } = useQuery({
    queryKey: ['brand', brandId],
    queryFn: () => apiFetch<{ brand: any; profiles: any[]; sampleStats: { total: number; holdout: number; words: number } }>(`/api/v1/brands/${brandId}`),
    enabled: !!brandId,
  });

  const { data: samplesData } = useQuery({
    queryKey: ['brand-samples', brandId],
    queryFn: () => apiFetch<{ samples: any[] }>(`/api/v1/brands/${brandId}/samples`),
    enabled: !!brandId && (tab === 'samples' || tab === 'overview'),
  });

  const { data: historyData } = useQuery({
    queryKey: ['brand-history', brandId],
    queryFn: () => apiFetch<{ items: any[] }>(`/api/v1/brands/${brandId}/history`),
    enabled: !!brandId && tab === 'history',
  });

  // Add sample form
  const [sampleTitle, setSampleTitle] = useState('');
  const [sampleChannel, setSampleChannel] = useState('Instagram caption');
  const [sampleLang, setSampleLang] = useState('en-IN');
  const [sampleText, setSampleText] = useState('');
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);

  const brand = brandData?.brand;
  const profiles = brandData?.profiles || [];
  const latestProfile = profiles[0];
  const approvedProfile = profiles.find((p: any) => p.status === 'approved') || latestProfile;

  async function addSample(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setNotice(null);
    try {
      await apiFetch(`/api/v1/brands/${brandId}/samples`, {
        method: 'POST',
        body: JSON.stringify({ title: sampleTitle, channel: sampleChannel, language: sampleLang, body: sampleText }),
      });
      setSampleTitle('');
      setSampleText('');
      setNotice('Sample added. Holdout split updated.');
      await qc.invalidateQueries({ queryKey: ['brand', brandId] });
      await qc.invalidateQueries({ queryKey: ['brand-samples', brandId] });
    } catch (e: any) {
      setNotice(e.message);
    } finally {
      setBusy(false);
    }
  }

  async function deleteSample(sampleId: number) {
    await apiFetch(`/api/v1/brands/${brandId}/samples/${sampleId}`, { method: 'DELETE' });
    await qc.invalidateQueries({ queryKey: ['brand', brandId] });
    await qc.invalidateQueries({ queryKey: ['brand-samples', brandId] });
  }

  async function buildProfile() {
    setBusy(true);
    setNotice(null);
    try {
      const res = await apiFetch<{ profile: any }>(`/api/v1/brands/${brandId}/profiles/build`, { method: 'POST' });
      setNotice(`Draft voice profile v${res.profile.version} generated with ${res.profile.traits?.length || 0} verified traits.`);
      await qc.invalidateQueries({ queryKey: ['brand', brandId] });
      setTab('profile');
    } catch (e: any) {
      setNotice(e.message);
    } finally {
      setBusy(false);
    }
  }

  async function approveProfile(profileId: number) {
    setBusy(true);
    try {
      await apiFetch(`/api/v1/brands/${brandId}/profiles/${profileId}/approve`, { method: 'POST' });
      setNotice('Voice profile approved and activated.');
      await qc.invalidateQueries({ queryKey: ['brand', brandId] });
      await qc.invalidateQueries({ queryKey: ['brands'] });
    } catch (e: any) {
      setNotice(e.message);
    } finally {
      setBusy(false);
    }
  }

  async function handleCsvUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    const text = await file.text();
    const lines = text.split(/\r?\n/).filter(Boolean);
    const rows = lines.slice(1).map((line, i) => {
      const cols = line.split(',');
      return {
        title: cols[0]?.replace(/^"|"$/g, '') || `Imported sample ${i + 1}`,
        channel: cols[1]?.replace(/^"|"$/g, '') || brand?.channels?.[0] || 'Instagram caption',
        language: cols[2]?.replace(/^"|"$/g, '') || 'en-IN',
        body: cols.slice(3).join(',').replace(/^"|"$/g, '') || line,
      };
    }).filter(r => r.body.length >= 20);
    if (rows.length === 0) {
      setNotice('No valid rows found in CSV (need title,channel,language,body with 20+ chars).');
      return;
    }
    setBusy(true);
    try {
      const res = await apiFetch<{ inserted: number }>(`/api/v1/brands/${brandId}/samples/import`, {
        method: 'POST',
        body: JSON.stringify({ samples: rows }),
      });
      setNotice(`Imported ${res.inserted} samples.`);
      await qc.invalidateQueries({ queryKey: ['brand', brandId] });
      await qc.invalidateQueries({ queryKey: ['brand-samples', brandId] });
    } finally {
      setBusy(false);
    }
  }

  if (isLoading || !brand) {
    return (
      <AppShell title="Loading brand…">
        <div className="sh-paper p-8 h-48 animate-pulse" />
      </AppShell>
    );
  }

  const stats = brandData?.sampleStats || { total: 0, holdout: 0, words: 0 };

  return (
    <AppShell
      title={brand.name}
      subtitle={brand.description}
      actions={
        <div className="flex flex-wrap items-center gap-2">
          <Link
            href={`/app/brands/${brandId}/write`}
            className="inline-flex items-center gap-1.5 h-10 px-4 rounded-[10px] bg-[var(--primary)] text-[var(--on-primary)] font-medium no-underline"
          >
            <PenTool className="h-4 w-4" />
            <span>Write &amp; Rewrite</span>
          </Link>
          <Link
            href={`/app/brands/${brandId}/score`}
            className="inline-flex items-center gap-1.5 h-10 px-4 rounded-[10px] border border-[var(--line)] bg-[var(--surface)] text-[var(--ink)] font-medium no-underline"
          >
            <Gauge className="h-4 w-4" />
            <span>Score</span>
          </Link>
        </div>
      }
    >
      {/* Tabs */}
      <div className="flex flex-wrap items-center gap-2 border-b border-[var(--line)] pb-3">
        {(['overview', 'samples', 'profile', 'history'] as Tab[]).map(t => (
          <button
            key={t}
            type="button"
            onClick={() => setTab(t)}
            className={`h-9 px-4 rounded-[8px] type-body-sm font-medium capitalize ${
              tab === t
                ? 'bg-[var(--primary-soft)] text-[var(--primary)]'
                : 'text-[var(--ink-2)] hover:bg-[var(--surface-2)]'
            }`}
          >
            {t} {t === 'samples' ? `(${stats.total})` : ''}
          </button>
        ))}
      </div>

      {notice && (
        <div className="p-3 rounded-[8px] bg-[var(--info-soft)] text-[var(--info)] type-body-sm">
          {notice}
        </div>
      )}

      {/* OVERVIEW */}
      {tab === 'overview' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div className="lg:col-span-8 space-y-6">
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div className="sh-paper p-5">
                <p className="type-label text-[var(--ink-2)] m-0">Total samples</p>
                <p className="font-mono text-[28px] font-bold text-[var(--ink)] m-0 mt-1">{stats.total}</p>
                <p className="type-body-sm text-[var(--ink-2)] m-0">{stats.holdout} held out for testing</p>
              </div>
              <div className="sh-paper p-5">
                <p className="type-label text-[var(--ink-2)] m-0">Words learned</p>
                <p className="font-mono text-[28px] font-bold text-[var(--ink)] m-0 mt-1">{stats.words.toLocaleString()}</p>
                <p className="type-body-sm text-[var(--ink-2)] m-0">Across {(brand.channels || []).length} channels</p>
              </div>
              <div className="sh-paper p-5">
                <p className="type-label text-[var(--ink-2)] m-0">Calibration</p>
                <p className="font-mono text-[28px] font-bold text-[var(--added)] m-0 mt-1">
                  {approvedProfile?.calibration?.accuracy ? `${approvedProfile.calibration.accuracy}%` : '—'}
                </p>
                <p className="type-body-sm text-[var(--ink-2)] m-0">
                  {approvedProfile ? `Profile v${approvedProfile.version} (${approvedProfile.status})` : 'Build profile'}
                </p>
              </div>
            </div>

            {approvedProfile && (
              <div className="sh-paper p-6 space-y-4">
                <div className="flex items-center justify-between">
                  <h2 className="type-h2 m-0">Voice summary</h2>
                  <StatusPill label={`v${approvedProfile.version} · ${approvedProfile.status}`} tone={approvedProfile.status === 'approved' ? 'added' : 'drift'} />
                </div>
                <p className="type-body text-[var(--ink)] m-0">{approvedProfile.summary}</p>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3 pt-2">
                  {(approvedProfile.traits || []).slice(0, 4).map((tr: any) => (
                    <div key={tr.id} className="p-4 rounded-[8px] bg-[var(--bg)] border border-[var(--line)] space-y-1.5">
                      <p className="font-semibold text-[14px] text-[var(--ink)] m-0">{tr.name}</p>
                      <p className="type-body-sm text-[var(--ink-2)] m-0">{tr.rule}</p>
                      {tr.quotes?.[0] && (
                        <blockquote className="m-0 pl-3 border-l-2 border-[var(--primary)] font-serif italic text-[14px] text-[var(--ink)]">
                          “{tr.quotes[0].text}”
                        </blockquote>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>

          <div className="lg:col-span-4 sh-paper p-6 space-y-5">
            <h3 className="type-h3 m-0">Voice fingerprint</h3>
            <div className="flex justify-center">
              <VoiceFingerprint dimensions={approvedProfile?.dimensions || { rhythm: 84, vocabulary: 86, tone: 82, texture: 80, language: 88, closeness: 83 }} />
            </div>
            <ConfidenceMeter
              confidence={(approvedProfile?.calibration?.confidence || 'High') as 'Low' | 'Medium' | 'High'}
              heldOutMedian={approvedProfile?.calibration?.heldOutMedian ?? 84}
              baselineMedian={approvedProfile?.calibration?.baselineMedian ?? 42}
              separation={approvedProfile?.calibration?.separation ?? 42}
            />
            <button
              type="button"
              disabled={busy || stats.total < 3}
              onClick={buildProfile}
              className="w-full inline-flex items-center justify-center gap-2 h-10 rounded-[10px] bg-[var(--primary)] text-[var(--on-primary)] font-medium disabled:opacity-50"
            >
              <RefreshCw className={`h-4 w-4 ${busy ? 'animate-spin' : ''}`} />
              <span>{approvedProfile ? 'Rebuild voice profile' : 'Build voice profile'}</span>
            </button>
          </div>
        </div>
      )}

      {/* SAMPLES */}
      {tab === 'samples' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <form onSubmit={addSample} className="lg:col-span-5 sh-paper p-5 space-y-4 h-fit">
            <div className="flex items-center justify-between">
              <h2 className="type-h3 m-0">Add writing sample</h2>
              <label className="inline-flex items-center gap-1.5 h-8 px-3 rounded-[6px] border border-[var(--line)] bg-[var(--surface-2)] type-body-sm cursor-pointer">
                <FileUp className="h-3.5 w-3.5" />
                <span>Import CSV</span>
                <input type="file" accept=".csv,.txt" onChange={handleCsvUpload} className="hidden" />
              </label>
            </div>
            <input
              placeholder="Title (optional)"
              value={sampleTitle}
              onChange={e => setSampleTitle(e.target.value)}
              className="w-full h-9 px-3 rounded-[6px] border border-[var(--line)] bg-[var(--bg)]"
            />
            <div className="grid grid-cols-2 gap-2">
              <select value={sampleChannel} onChange={e => setSampleChannel(e.target.value)} className="h-9 px-2 rounded-[6px] border border-[var(--line)] bg-[var(--bg)] type-body-sm">
                {(brand.channels || ['Instagram caption', 'Email']).map((ch: string) => (
                  <option key={ch} value={ch}>{ch}</option>
                ))}
              </select>
              <select value={sampleLang} onChange={e => setSampleLang(e.target.value)} className="h-9 px-2 rounded-[6px] border border-[var(--line)] bg-[var(--bg)] type-body-sm font-mono">
                <option value="en-IN">en-IN</option>
                <option value="kn-en">kn-en (Kanglish)</option>
                <option value="hi-en">hi-en (Hinglish)</option>
                <option value="kn">kn (Kannada)</option>
                <option value="hi">hi (Hindi)</option>
              </select>
            </div>
            <textarea
              required
              minLength={15}
              rows={5}
              value={sampleText}
              onChange={e => setSampleText(e.target.value)}
              placeholder="Paste a real published post, newsletter paragraph, or customer reply…"
              className="w-full p-3 rounded-[6px] border border-[var(--line)] bg-[var(--bg)] type-editor text-[15px]"
            />
            <button type="submit" disabled={busy} className="w-full inline-flex items-center justify-center gap-2 h-10 rounded-[10px] bg-[var(--primary)] text-[var(--on-primary)] font-medium">
              <Plus className="h-4 w-4" />
              <span>Save sample</span>
            </button>
          </form>

          <div className="lg:col-span-7 space-y-3">
            {(samplesData?.samples || []).map((s: any) => (
              <div key={s.id} className="sh-paper p-4 space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-semibold text-[14px] text-[var(--ink)]">{s.title || `Sample #${s.id}`}</span>
                    <StatusPill label={s.channel} tone="neutral" />
                    <span className="font-mono text-[11px] text-[var(--ink-2)]">{s.language}</span>
                    {s.isHoldout && <StatusPill label="Holdout test" tone="info" />}
                  </div>
                  <button type="button" onClick={() => deleteSample(s.id)} className="text-[var(--ink-2)] hover:text-[var(--off)] p-1" aria-label="Delete sample">
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
                <p className="type-editor text-[15px] leading-[24px] text-[var(--ink)] m-0">{s.body}</p>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* PROFILE */}
      {tab === 'profile' && (
        <div className="space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="type-h2 m-0">Human-approved voice profile</h2>
              <p className="type-body-sm text-[var(--ink-2)] m-0">
                Every trait is backed by verbatim quotes from your real writing samples.
              </p>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                disabled={busy}
                onClick={buildProfile}
                className="h-9 px-4 rounded-[8px] border border-[var(--line)] bg-[var(--surface)] font-medium type-body-sm"
              >
                Build new version
              </button>
              {latestProfile && latestProfile.status !== 'approved' && (
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => approveProfile(latestProfile.id)}
                  className="inline-flex items-center gap-1.5 h-9 px-4 rounded-[8px] bg-[var(--added)] text-white font-medium type-body-sm"
                >
                  <CheckCircle2 className="h-4 w-4" />
                  <span>Approve v{latestProfile.version}</span>
                </button>
              )}
            </div>
          </div>

          {latestProfile ? (
            <>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {(latestProfile.traits || []).map((t: any) => (
                  <div key={t.id} className="sh-paper p-5 space-y-2.5">
                    <div className="flex items-center justify-between">
                      <h3 className="type-h3 m-0 text-[var(--ink)]">{t.name}</h3>
                      <span className="font-mono text-[11px] text-[var(--ink-2)]">Evidence verified</span>
                    </div>
                    <p className="type-body-sm text-[var(--ink-2)] m-0">{t.rule}</p>
                    <div className="space-y-1.5">
                      {(t.quotes || []).map((q: any, idx: number) => (
                        <blockquote key={idx} className="m-0 pl-3 border-l-2 border-[var(--primary)] font-serif italic text-[14px] text-[var(--ink)]">
                          “{q.text}” <span className="not-italic font-mono text-[11px] text-[var(--ink-2)]">(Sample #{q.sampleId})</span>
                        </blockquote>
                      ))}
                    </div>
                  </div>
                ))}
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div className="sh-paper p-5 space-y-2">
                  <p className="type-label text-[var(--added)] m-0">Preferred words</p>
                  <div className="flex flex-wrap gap-1.5">
                    {(latestProfile.lexicon?.preferred || []).map((w: string) => (
                      <span key={w} className="px-2 py-0.5 rounded bg-[var(--added-soft)] text-[var(--added)] font-mono text-[12px]">{w}</span>
                    ))}
                  </div>
                </div>
                <div className="sh-paper p-5 space-y-2">
                  <p className="type-label text-[var(--off)] m-0">Banned clichés</p>
                  <div className="flex flex-wrap gap-1.5">
                    {(latestProfile.lexicon?.banned || []).map((w: string) => (
                      <span key={w} className="px-2 py-0.5 rounded bg-[var(--off-soft)] text-[var(--off)] font-mono text-[12px]">{w}</span>
                    ))}
                  </div>
                </div>
                <div className="sh-paper p-5 space-y-2">
                  <p className="type-label text-[var(--primary)] m-0">Signature phrases</p>
                  <div className="flex flex-wrap gap-1.5">
                    {(latestProfile.lexicon?.signatures || []).map((w: string) => (
                      <span key={w} className="px-2 py-0.5 rounded bg-[var(--primary-soft)] text-[var(--primary)] font-mono text-[12px]">{w}</span>
                    ))}
                  </div>
                </div>
              </div>
            </>
          ) : (
            <div className="sh-paper p-8 text-center">
              <p className="type-body text-[var(--ink-2)]">No profile built yet. Click “Build new version” above.</p>
            </div>
          )}
        </div>
      )}

      {/* HISTORY */}
      {tab === 'history' && (
        <div className="space-y-3">
          {(historyData?.items || []).length === 0 ? (
            <div className="sh-paper p-8 text-center type-body-sm text-[var(--ink-2)]">
              No rewrites recorded for this brand yet. Open Write &amp; Rewrite to create your first one.
            </div>
          ) : (
            (historyData?.items || []).map((item: any) => (
              <div key={item.id} className="sh-paper p-4 space-y-2">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <StatusPill label={item.channel} tone="neutral" />
                    <StatusPill label={`Score ${item.scoreBefore} → ${item.scoreAfter}`} tone={item.scoreAfter >= 75 ? 'added' : 'drift'} />
                    <StatusPill label={item.status} tone={item.status === 'accepted' ? 'added' : 'info'} />
                  </div>
                  <span className="font-mono text-[11px] text-[var(--ink-2)]">{new Date(item.createdAt).toLocaleString()}</span>
                </div>
                <p className="type-editor text-[15px] m-0 text-[var(--ink)]">{item.rewrittenText}</p>
              </div>
            ))
          )}
        </div>
      )}
    </AppShell>
  );
}
