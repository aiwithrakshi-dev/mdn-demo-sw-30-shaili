/*!
 * Shaili · Design & developed by mydesignnexus — https://www.mydesignnexus.in/
 * mydesignnexus
 */

import React, { useState } from 'react';
import { Link } from 'wouter';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { BookOpen, Gauge, PenTool, Plus, Sparkles, X } from 'lucide-react';
import { AppShell } from '@/components/shaili/AppShell';
import { ConfidenceMeter, StatusPill, VoiceFingerprint } from '@/components/shaili/VoiceComponents';
import { apiFetch } from '@/lib/api';

export default function BrandsDashboard() {
  const qc = useQueryClient();
  const { data, isLoading } = useQuery({
    queryKey: ['brands'],
    queryFn: () => apiFetch<{ brands: any[] }>('/api/v1/brands'),
  });
  const [showCreate, setShowCreate] = useState(false);
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [kind, setKind] = useState<'brand' | 'personal'>('brand');
  const [consentName, setConsentName] = useState('');
  const [consentEmail, setConsentEmail] = useState('');
  const [consentChecked, setConsentChecked] = useState(false);
  const [languages, setLanguages] = useState('en-IN');
  const [channels, setChannels] = useState('Instagram caption, LinkedIn post, Email');
  const [err, setErr] = useState<string | null>(null);
  const [creating, setCreating] = useState(false);

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault();
    setCreating(true);
    setErr(null);
    try {
      await apiFetch('/api/v1/brands', {
        method: 'POST',
        body: JSON.stringify({
          name,
          description,
          kind,
          languages: languages.split(',').map(s => s.trim()).filter(Boolean),
          channels: channels.split(',').map(s => s.trim()).filter(Boolean),
          consentName: kind === 'personal' ? consentName : undefined,
          consentEmail: kind === 'personal' ? consentEmail : undefined,
          consentChecked: kind === 'personal' ? consentChecked : undefined,
        }),
      });
      await qc.invalidateQueries({ queryKey: ['brands'] });
      setShowCreate(false);
      setName('');
      setDescription('');
      setConsentName('');
      setConsentEmail('');
      setConsentChecked(false);
    } catch (e: any) {
      setErr(e.message || 'Could not create brand.');
    } finally {
      setCreating(false);
    }
  }

  const brands = data?.brands || [];

  return (
    <AppShell
      title="Brands"
      subtitle="Each brand holds its own writing samples, approved voice profile, and channel targets."
      actions={
        <button
          type="button"
          onClick={() => setShowCreate(true)}
          className="inline-flex items-center gap-2 h-10 px-4 rounded-[10px] bg-[var(--primary)] text-[var(--on-primary)] font-medium"
        >
          <Plus className="h-4 w-4" />
          <span>New brand</span>
        </button>
      }
    >
      {isLoading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {[1, 2, 3, 4].map(i => (
            <div key={i} className="sh-paper p-6 h-56 animate-pulse" />
          ))}
        </div>
      ) : brands.length === 0 ? (
        <div className="sh-paper p-10 text-center space-y-3">
          <h2 className="type-h2 m-0">No brands in this workspace yet</h2>
          <p className="type-body text-[var(--ink-2)] m-0">
            Create your first brand and upload 20–50 real writing samples to generate an explainable voice profile.
          </p>
          <button
            type="button"
            onClick={() => setShowCreate(true)}
            className="h-10 px-5 rounded-[10px] bg-[var(--primary)] text-[var(--on-primary)] font-medium"
          >
            Create your first brand
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {brands.map((brand: any) => {
            const prof = brand.activeProfile;
            const fp = prof?.dimensions || { rhythm: 84, vocabulary: 86, tone: 82, texture: 80, language: 88, closeness: 83 };
            return (
              <div key={brand.id} className="sh-paper p-6 flex flex-col justify-between gap-5">
                <div className="flex items-start justify-between gap-4">
                  <div className="space-y-1.5 min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <Link href={`/app/brands/${brand.id}`} className="type-h2 text-[var(--ink)] hover:text-[var(--primary)] no-underline">
                        {brand.name}
                      </Link>
                      <StatusPill
                        label={
                          prof?.status === 'approved'
                            ? `Approved v${prof.version}`
                            : prof?.status === 'draft'
                            ? `Draft v${prof.version}`
                            : 'No profile yet'
                        }
                        tone={prof?.status === 'approved' ? 'added' : prof?.status === 'draft' ? 'drift' : 'neutral'}
                      />
                      {brand.kind === 'personal' && <StatusPill label="Personal · Consented" tone="info" />}
                    </div>
                    <p className="type-body-sm text-[var(--ink-2)] m-0 line-clamp-2">
                      {brand.description || 'Brand voice workspace'}
                    </p>
                  </div>
                  <VoiceFingerprint dimensions={fp} />
                </div>

                <div className="space-y-2">
                  <ConfidenceMeter
                    confidence={(prof?.calibration?.confidence || 'High') as 'Low' | 'Medium' | 'High'}
                    heldOutMedian={prof?.calibration?.heldOutMedian ?? 84}
                    baselineMedian={prof?.calibration?.baselineMedian ?? 42}
                    separation={prof?.calibration?.separation ?? 42}
                  />
                  <div className="flex flex-wrap gap-1.5">
                    {(brand.languages || []).map((l: string) => (
                      <span key={l} className="px-2 py-0.5 rounded bg-[var(--surface-2)] font-mono text-[11px] text-[var(--ink-2)]">
                        {l}
                      </span>
                    ))}
                    {(brand.channels || []).slice(0, 3).map((ch: string) => (
                      <span key={ch} className="px-2 py-0.5 rounded border border-[var(--line)] text-[11px] text-[var(--ink-2)]">
                        {ch}
                      </span>
                    ))}
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2 pt-3 border-t border-[var(--line)]">
                  <Link
                    href={`/app/brands/${brand.id}/write`}
                    className="inline-flex items-center gap-1.5 h-9 px-3.5 rounded-[8px] bg-[var(--primary)] text-[var(--on-primary)] type-body-sm font-medium no-underline"
                  >
                    <PenTool className="h-3.5 w-3.5" />
                    <span>Write &amp; Rewrite</span>
                  </Link>
                  <Link
                    href={`/app/brands/${brand.id}/score`}
                    className="inline-flex items-center gap-1.5 h-9 px-3.5 rounded-[8px] border border-[var(--line)] bg-[var(--surface)] text-[var(--ink)] type-body-sm font-medium no-underline hover:bg-[var(--surface-2)]"
                  >
                    <Gauge className="h-3.5 w-3.5" />
                    <span>Score</span>
                  </Link>
                  <Link
                    href={`/app/brands/${brand.id}`}
                    className="inline-flex items-center gap-1.5 h-9 px-3.5 rounded-[8px] border border-[var(--line)] bg-[var(--surface)] text-[var(--ink)] type-body-sm font-medium no-underline hover:bg-[var(--surface-2)] ml-auto"
                  >
                    <BookOpen className="h-3.5 w-3.5" />
                    <span>Samples &amp; Profile</span>
                  </Link>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {showCreate && (
        <div className="fixed inset-0 z-50 bg-black/45 flex items-center justify-center p-4">
          <div className="sh-paper max-w-lg w-full p-6 space-y-4 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between">
              <h2 className="type-h2 m-0">Create a brand voice</h2>
              <button type="button" onClick={() => setShowCreate(false)} className="h-8 w-8 rounded-[6px] hover:bg-[var(--surface-2)] flex items-center justify-center">
                <X className="h-4 w-4" />
              </button>
            </div>
            <form onSubmit={handleCreate} className="space-y-4">
              <label className="block space-y-1">
                <span className="type-label text-[var(--ink-2)]">Brand or voice name</span>
                <input required value={name} onChange={e => setName(e.target.value)} placeholder="e.g. Namma Roasters" className="w-full h-10 px-3 rounded-[6px] border border-[var(--line)] bg-[var(--bg)]" />
              </label>

              <label className="block space-y-1">
                <span className="type-label text-[var(--ink-2)]">Description</span>
                <textarea rows={2} value={description} onChange={e => setDescription(e.target.value)} placeholder="Who writes this voice and who reads it?" className="w-full p-3 rounded-[6px] border border-[var(--line)] bg-[var(--bg)]" />
              </label>

              <div className="grid grid-cols-2 gap-3">
                <label className="block space-y-1">
                  <span className="type-label text-[var(--ink-2)]">Voice type</span>
                  <select value={kind} onChange={e => setKind(e.target.value as any)} className="w-full h-10 px-3 rounded-[6px] border border-[var(--line)] bg-[var(--bg)]">
                    <option value="brand">Brand / Publication</option>
                    <option value="personal">Personal voice (consent required)</option>
                  </select>
                </label>
                <label className="block space-y-1">
                  <span className="type-label text-[var(--ink-2)]">Languages (comma separated)</span>
                  <input value={languages} onChange={e => setLanguages(e.target.value)} className="w-full h-10 px-3 rounded-[6px] border border-[var(--line)] bg-[var(--bg)] font-mono text-[13px]" />
                </label>
              </div>

              <label className="block space-y-1">
                <span className="type-label text-[var(--ink-2)]">Channels (comma separated)</span>
                <input value={channels} onChange={e => setChannels(e.target.value)} className="w-full h-10 px-3 rounded-[6px] border border-[var(--line)] bg-[var(--bg)]" />
              </label>

              {kind === 'personal' && (
                <div className="p-4 rounded-[8px] border border-[var(--warn)] bg-[var(--warn-soft)] space-y-3">
                  <p className="type-label text-[var(--warn)] m-0">Personal voice consent record</p>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    <input required placeholder="Author full name" value={consentName} onChange={e => setConsentName(e.target.value)} className="h-9 px-3 rounded-[6px] border border-[var(--line)] bg-[var(--surface)]" />
                    <input type="email" placeholder="Author email (optional)" value={consentEmail} onChange={e => setConsentEmail(e.target.value)} className="h-9 px-3 rounded-[6px] border border-[var(--line)] bg-[var(--surface)]" />
                  </div>
                  <label className="flex items-start gap-2 type-body-sm text-[var(--ink)]">
                    <input type="checkbox" checked={consentChecked} onChange={e => setConsentChecked(e.target.checked)} className="mt-1" />
                    <span>I confirm this is my own voice or I have explicit written permission from the named author to build a Shaili profile from their writing.</span>
                  </label>
                </div>
              )}

              {err && <p className="type-body-sm text-[var(--off)] m-0">{err}</p>}

              <div className="flex justify-end gap-2 pt-2">
                <button type="button" onClick={() => setShowCreate(false)} className="h-10 px-4 rounded-[10px] border border-[var(--line)]">Cancel</button>
                <button type="submit" disabled={creating} className="h-10 px-5 rounded-[10px] bg-[var(--primary)] text-[var(--on-primary)] font-medium">
                  {creating ? 'Creating…' : 'Create brand'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </AppShell>
  );
}
