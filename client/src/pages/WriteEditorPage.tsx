/*!
 * Shaili · Design & developed by mydesignnexus — https://www.mydesignnexus.in/
 * mydesignnexus
 */

import React, { useMemo, useState } from 'react';
import { useRoute } from 'wouter';
import { useQuery } from '@tanstack/react-query';
import { useEditor, EditorContent } from '@tiptap/react';
import StarterKit from '@tiptap/starter-kit';
import Placeholder from '@tiptap/extension-placeholder';
import { Check, Copy, RefreshCw, Send } from 'lucide-react';
import { AppShell } from '@/components/shaili/AppShell';
import {
  DiffView,
  DimensionRows,
  FactCheckList,
  ModeChip,
  ScoreDial,
  StatusPill,
} from '@/components/shaili/VoiceComponents';
import { apiFetch } from '@/lib/api';

const SAMPLE_DRAFTS = [
  'We are thrilled to announce that our new Chikmagalur filter coffee roast is now available for ₹185 at our Basavanagudi outlet. Elevate your morning beverage synergy starting 12 December!',
  'In today’s fast-paced digital landscape, businesses must leverage cutting-edge rooftop solar solutions. Our 120 kW plant delivers seamless ₹1.42 lakh monthly savings with a 3.4-year payback.',
  'We are delighted to present our exquisite pure-zari Mysuru silk sarees woven for Dasara. Visit @rangasilks or https://rangasilks.example before 20 October for ₹18,500.',
];

export default function WriteEditorPage() {
  const [, params] = useRoute('/app/brands/:id/write');
  const brandId = Number(params?.id);

  const { data: brandData } = useQuery({
    queryKey: ['brand', brandId],
    queryFn: () => apiFetch<{ brand: any }>(`/api/v1/brands/${brandId}`),
    enabled: !!brandId,
  });

  const brand = brandData?.brand;
  const channels: string[] = brand?.channels || ['Instagram caption', 'WhatsApp broadcast', 'Email'];

  const [channel, setChannel] = useState(channels[0]);
  const [draftText, setDraftText] = useState(SAMPLE_DRAFTS[0]);
  const [result, setResult] = useState<any>(null);
  const [selectedVariantIdx, setSelectedVariantIdx] = useState(0);
  const [viewMode, setViewMode] = useState<'diff' | 'clean'>('diff');
  const [sentenceUseRewritten, setSentenceUseRewritten] = useState<Record<number, boolean>>({});
  const [rewriting, setRewriting] = useState(false);
  const [overrideReason, setOverrideReason] = useState('');
  const [statusMsg, setStatusMsg] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  const editor = useEditor({
    extensions: [
      StarterKit,
      Placeholder.configure({ placeholder: 'Paste an AI draft or start typing…' }),
    ],
    content: draftText,
    onUpdate: ({ editor: ed }) => {
      setDraftText(ed.getText());
    },
  });

  const currentVariant = result?.variants?.[selectedVariantIdx];

  const finalComposedText = useMemo(() => {
    if (!currentVariant) return '';
    const pairs = currentVariant.sentenceDiffs || [];
    if (pairs.length === 0) return currentVariant.text;
    return pairs
      .map((p: any, idx: number) => {
        const useNew = sentenceUseRewritten[idx] ?? true;
        return useNew ? p.rewritten : p.original;
      })
      .filter(Boolean)
      .join(' ');
  }, [currentVariant, sentenceUseRewritten]);

  async function runRewrite(forceBasic = false) {
    if (!draftText.trim()) return;
    setRewriting(true);
    setStatusMsg(null);
    try {
      const res = await apiFetch<any>('/api/v1/rewrite', {
        method: 'POST',
        body: JSON.stringify({
          brandId,
          channel,
          text: draftText,
          variantCount: 3,
          forceBasic,
        }),
      });
      setResult(res);
      setSelectedVariantIdx(0);
      setSentenceUseRewritten({});
    } catch (e: any) {
      setStatusMsg(e.message || 'Rewrite failed.');
    } finally {
      setRewriting(false);
    }
  }

  async function acceptRewrite() {
    if (!result?.rewriteId || !currentVariant) return;
    if (!currentVariant.factCheck.passed && overrideReason.trim().length < 8) {
      setStatusMsg('Fact check failed — enter a short override reason (8+ characters) before accepting.');
      return;
    }
    try {
      await apiFetch(`/api/v1/rewrites/${result.rewriteId}/accept`, {
        method: 'POST',
        body: JSON.stringify({
          chosenVariantIndex: selectedVariantIdx,
          finalText: finalComposedText,
          overrideReason: currentVariant.factCheck.passed ? undefined : overrideReason,
        }),
      });
      setStatusMsg('Rewrite accepted and saved to history.');
    } catch (e: any) {
      setStatusMsg(e.message);
    }
  }

  async function sendToReview() {
    if (!result?.rewriteId) return;
    await apiFetch(`/api/v1/rewrites/${result.rewriteId}/send-to-review`, { method: 'POST' });
    setStatusMsg('Sent to the team Review queue.');
  }

  function copyFinal() {
    navigator.clipboard.writeText(finalComposedText || '');
    setCopied(true);
    setTimeout(() => setCopied(false), 1500);
  }

  return (
    <AppShell
      title={brand ? `${brand.name} · Editorial Desk` : 'Editorial Desk'}
      subtitle="Rewrite any AI draft side by side with red-pencil diffs, sentence toggles, and strict fact verification."
      actions={
        <div className="flex flex-wrap items-center gap-2">
          <select
            value={channel}
            onChange={e => setChannel(e.target.value)}
            aria-label="Channel"
            className="h-10 px-3 rounded-[8px] border border-[var(--line)] bg-[var(--surface)] type-body-sm"
          >
            {channels.map(ch => (
              <option key={ch} value={ch}>{ch}</option>
            ))}
          </select>
          <button
            type="button"
            disabled={rewriting}
            onClick={() => runRewrite(false)}
            className="inline-flex items-center gap-2 h-10 px-4 rounded-[10px] bg-[var(--primary)] text-[var(--on-primary)] font-medium disabled:opacity-50"
          >
            <RefreshCw className={`h-4 w-4 ${rewriting ? 'animate-spin' : ''}`} />
            <span>{rewriting ? 'Rewriting…' : 'Rewrite in voice'}</span>
          </button>
          <button
            type="button"
            disabled={rewriting}
            onClick={() => runRewrite(true)}
            className="h-10 px-3 rounded-[10px] border border-[var(--line)] bg-[var(--surface)] type-body-sm font-medium"
            title="Run deterministic rule-based rewrite without LLM"
          >
            Basic mode
          </button>
        </div>
      }
    >
      {statusMsg && (
        <div className="p-3 rounded-[8px] bg-[var(--info-soft)] text-[var(--info)] type-body-sm">
          {statusMsg}
        </div>
      )}

      {/* Side-by-side paper panes */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
        {/* LEFT: Draft editor */}
        <div className="xl:col-span-4 sh-paper p-5 space-y-3">
          <div className="flex items-center justify-between border-b border-[var(--line)] pb-2.5">
            <span className="type-label text-[var(--ink-2)]">Original draft</span>
            {result && <StatusPill label={`Before: ${result.scoreBefore.total}/100`} tone="drift" />}
          </div>

          <div className="min-h-[240px] p-3 rounded-[8px] border border-[var(--line)] bg-[var(--bg)] type-editor prose max-w-none focus-within:border-[var(--primary)]">
            <EditorContent editor={editor} />
          </div>

          <div className="flex flex-wrap items-center gap-1.5 pt-1">
            <span className="type-body-sm text-[var(--ink-2)] mr-1">Load demo draft:</span>
            {SAMPLE_DRAFTS.map((d, i) => (
              <button
                key={i}
                type="button"
                onClick={() => {
                  setDraftText(d);
                  editor?.commands.setContent(d);
                }}
                className="h-7 px-2.5 rounded-[6px] border border-[var(--line)] bg-[var(--surface-2)] font-mono text-[11px]"
              >
                #{i + 1}
              </button>
            ))}
          </div>
        </div>

        {/* CENTER: Rewritten copy + Red-pencil diff + Sentence toggles */}
        <div className="xl:col-span-5 sh-paper p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--line)] pb-2.5">
            <div className="flex items-center gap-1.5">
              {(result?.variants || []).map((v: any, idx: number) => (
                <button
                  key={idx}
                  type="button"
                  onClick={() => {
                    setSelectedVariantIdx(idx);
                    setSentenceUseRewritten({});
                  }}
                  className={`h-8 px-3 rounded-[6px] type-body-sm font-medium ${
                    selectedVariantIdx === idx
                      ? 'bg-[var(--primary-soft)] text-[var(--primary)]'
                      : 'text-[var(--ink-2)] hover:bg-[var(--surface-2)]'
                  }`}
                >
                  {v.label} ({v.score.total})
                </button>
              ))}
              {!result && <span className="type-label text-[var(--ink-2)]">Rewritten draft</span>}
            </div>
            {result && <ModeChip mode={result.mode} />}
          </div>

          {currentVariant ? (
            <>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setViewMode('diff')}
                  className={`h-7 px-2.5 rounded-[6px] type-body-sm ${viewMode === 'diff' ? 'bg-[var(--surface-2)] font-semibold' : 'text-[var(--ink-2)]'}`}
                >
                  Red-pencil diff
                </button>
                <button
                  type="button"
                  onClick={() => setViewMode('clean')}
                  className={`h-7 px-2.5 rounded-[6px] type-body-sm ${viewMode === 'clean' ? 'bg-[var(--surface-2)] font-semibold' : 'text-[var(--ink-2)]'}`}
                >
                  Clean copy
                </button>
              </div>

              <div className="p-4 rounded-[8px] border border-[var(--line)] bg-[var(--bg)] min-h-[160px]">
                {viewMode === 'diff' ? (
                  <DiffView diffs={currentVariant.wordDiffs} />
                ) : (
                  <p className="type-editor m-0 whitespace-pre-wrap">{finalComposedText}</p>
                )}
              </div>

              {/* Sentence-by-sentence toggles */}
              {currentVariant.sentenceDiffs?.length > 1 && (
                <div className="space-y-2 pt-1">
                  <p className="type-label text-[var(--ink-2)] m-0">Keep or revert sentence by sentence</p>
                  {currentVariant.sentenceDiffs.map((pair: any, idx: number) => {
                    const useNew = sentenceUseRewritten[idx] ?? true;
                    return (
                      <div key={idx} className="p-2.5 rounded-[8px] border border-[var(--line)] bg-[var(--surface)] flex items-start justify-between gap-3">
                        <p className="type-body-sm text-[var(--ink)] m-0">{useNew ? pair.rewritten : pair.original}</p>
                        <button
                          type="button"
                          onClick={() => setSentenceUseRewritten(s => ({ ...s, [idx]: !useNew }))}
                          className="shrink-0 h-7 px-2.5 rounded-[6px] border border-[var(--line)] bg-[var(--surface-2)] font-mono text-[11px]"
                        >
                          {useNew ? 'Revert' : 'Use edit'}
                        </button>
                      </div>
                    );
                  })}
                </div>
              )}

              {!currentVariant.factCheck.passed && (
                <div className="p-3 rounded-[8px] bg-[var(--off-soft)] border border-[var(--off)] space-y-2">
                  <p className="type-body-sm font-semibold text-[var(--off)] m-0">
                    Fact check flagged an issue. Enter an override reason to accept anyway:
                  </p>
                  <input
                    value={overrideReason}
                    onChange={e => setOverrideReason(e.target.value)}
                    placeholder="e.g. Updated price confirmed by client"
                    className="w-full h-9 px-3 rounded-[6px] border border-[var(--line)] bg-[var(--surface)] type-body-sm"
                  />
                </div>
              )}

              <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-[var(--line)]">
                <button
                  type="button"
                  onClick={acceptRewrite}
                  className="inline-flex items-center gap-1.5 h-9 px-4 rounded-[8px] bg-[var(--added)] text-white type-body-sm font-medium"
                >
                  <Check className="h-4 w-4" />
                  <span>Accept</span>
                </button>
                <button
                  type="button"
                  onClick={copyFinal}
                  className="inline-flex items-center gap-1.5 h-9 px-3.5 rounded-[8px] border border-[var(--line)] bg-[var(--surface)] type-body-sm"
                >
                  <Copy className="h-3.5 w-3.5" />
                  <span>{copied ? 'Copied' : 'Copy'}</span>
                </button>
                <button
                  type="button"
                  onClick={sendToReview}
                  className="inline-flex items-center gap-1.5 h-9 px-3.5 rounded-[8px] border border-[var(--line)] bg-[var(--surface)] type-body-sm ml-auto"
                >
                  <Send className="h-3.5 w-3.5" />
                  <span>Send to Review</span>
                </button>
              </div>
            </>
          ) : (
            <div className="py-12 text-center space-y-2">
              <p className="type-body text-[var(--ink-2)] m-0">
                Click <strong>Rewrite in voice</strong> to generate up to 3 variants with red-pencil diffs and fact checks.
              </p>
            </div>
          )}
        </div>

        {/* RIGHT: Score Dial + 6 Dimensions + Fact Check */}
        <div className="xl:col-span-3 space-y-4">
          <div className="sh-paper p-5 space-y-4">
            {currentVariant ? (
              <>
                <ScoreDial
                  score={currentVariant.score.total}
                  band={currentVariant.score.band}
                  previousScore={result.scoreBefore.total}
                />
                <DimensionRows
                  dimensions={currentVariant.score.dimensions}
                  explanations={currentVariant.score.explanations}
                />
              </>
            ) : (
              <p className="type-body-sm text-[var(--ink-2)] m-0">
                Voice score and six-dimension breakdown appear here after rewriting.
              </p>
            )}
          </div>

          {currentVariant && (
            <div className="sh-paper p-5">
              <FactCheckList factCheck={currentVariant.factCheck} />
            </div>
          )}
        </div>
      </div>
    </AppShell>
  );
}
