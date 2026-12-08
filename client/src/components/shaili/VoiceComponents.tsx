/*!
 * Shaili · Design & developed by mydesignnexus — https://www.mydesignnexus.in/
 * mydesignnexus
 */

import React from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Cpu,
  Info,
  Server,
  SlidersHorizontal,
  XCircle,
} from 'lucide-react';
import {
  PolarAngleAxis,
  PolarGrid,
  Radar,
  RadarChart,
  ResponsiveContainer,
} from 'recharts';
import { useCountTo } from '@/motion/primitives';
import type { DiffSegment } from '@shared/style/basicRewrite';
import type { FactCheckResult } from '@shared/style/facts';
import type { ScoreExplanation, VoiceScoreResult } from '@shared/style/scoring';

export function getBandColor(band: string): { text: string; bg: string; border: string } {
  switch (band) {
    case 'On voice':
      return { text: 'var(--added)', bg: 'var(--added-soft)', border: 'var(--added)' };
    case 'Close':
      return { text: 'var(--close)', bg: 'var(--close-soft)', border: 'var(--close)' };
    case 'Drifting':
      return { text: 'var(--drift)', bg: 'var(--drift-soft)', border: 'var(--drift)' };
    default:
      return { text: 'var(--off)', bg: 'var(--off-soft)', border: 'var(--off)' };
  }
}

export function StatusPill({
  label,
  tone = 'neutral',
}: {
  label: string;
  tone?: 'added' | 'close' | 'drift' | 'off' | 'info' | 'primary' | 'neutral';
}) {
  const map = {
    added: { bg: 'var(--added-soft)', color: 'var(--added)' },
    close: { bg: 'var(--close-soft)', color: 'var(--close)' },
    drift: { bg: 'var(--drift-soft)', color: 'var(--drift)' },
    off: { bg: 'var(--off-soft)', color: 'var(--off)' },
    info: { bg: 'var(--info-soft)', color: 'var(--info)' },
    primary: { bg: 'var(--primary-soft)', color: 'var(--primary)' },
    neutral: { bg: 'var(--surface-2)', color: 'var(--ink-2)' },
  }[tone];

  return (
    <span
      className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-[6px] type-label"
      style={{ backgroundColor: map.bg, color: map.color }}
    >
      {label}
    </span>
  );
}

export function ModeChip({ mode }: { mode: 'builtin' | 'self_hosted' | 'basic' }) {
  if (mode === 'builtin') {
    return (
      <span
        className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-[6px] type-label"
        style={{ backgroundColor: 'var(--info-soft)', color: 'var(--info)' }}
      >
        <Cpu className="h-3.5 w-3.5" strokeWidth={1.5} aria-hidden="true" />
        Built-in model
      </span>
    );
  }
  if (mode === 'self_hosted') {
    return (
      <span
        className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-[6px] type-label"
        style={{ backgroundColor: 'var(--surface-2)', color: 'var(--ink)' }}
      >
        <Server className="h-3.5 w-3.5" strokeWidth={1.5} aria-hidden="true" />
        Self-hosted model
      </span>
    );
  }
  return (
    <span
      className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-[6px] type-label"
      style={{ backgroundColor: 'var(--close-soft)', color: 'var(--close)' }}
    >
      <SlidersHorizontal className="h-3.5 w-3.5" strokeWidth={1.5} aria-hidden="true" />
      Basic rewrite
    </span>
  );
}

export function ScoreDial({
  score,
  band,
  previousScore,
  compact = false,
}: {
  score: number;
  band: string;
  previousScore?: number;
  compact?: boolean;
}) {
  const animated = useCountTo(score, previousScore ?? Math.max(0, score - 12));
  const colors = getBandColor(band);
  const clamped = Math.max(0, Math.min(100, score));
  const circumference = 2 * Math.PI * 44;
  const dashOffset = circumference * (1 - clamped / 100);

  return (
    <div className="flex items-center gap-4">
      <div className="relative shrink-0" style={{ width: compact ? 76 : 104, height: compact ? 76 : 104 }}>
        <svg viewBox="0 0 104 104" className="w-full h-full -rotate-90" aria-hidden="true">
          <circle cx="52" cy="52" r="44" fill="none" stroke="var(--line)" strokeWidth="8" />
          <circle
            cx="52"
            cy="52"
            r="44"
            fill="none"
            stroke={colors.text}
            strokeWidth="8"
            strokeLinecap="round"
            strokeDasharray={circumference}
            strokeDashoffset={dashOffset}
            style={{ transition: 'stroke-dashoffset 0.5s cubic-bezier(0.22, 1, 0.36, 1)' }}
          />
        </svg>
        <div className="absolute inset-0 flex flex-col items-center justify-center">
          <span
            className={`font-serif font-semibold tabular-nums leading-none text-[var(--ink)] ${compact ? 'text-[24px]' : 'text-[34px]'}`}
          >
            {animated}
          </span>
        </div>
      </div>
      <div className="min-w-0">
        <p className="type-label text-[var(--ink-2)] m-0">Voice score</p>
        <p className="font-semibold text-[16px] text-[var(--ink)] m-0 mt-0.5">
          Voice score {score} · <span style={{ color: colors.text }}>{band}</span>
        </p>
        {typeof previousScore === 'number' && previousScore !== score && (
          <p className="type-body-sm text-[var(--ink-2)] m-0 mt-1">
            Draft was {previousScore}{' '}
            <span style={{ color: score > previousScore ? 'var(--added)' : 'var(--off)' }}>
              ({score > previousScore ? '+' : ''}
              {score - previousScore} pts)
            </span>
          </p>
        )}
      </div>
    </div>
  );
}

export function DimensionRows({
  dimensions,
  explanations,
}: {
  dimensions: VoiceScoreResult['dimensions'];
  explanations: ScoreExplanation[];
}) {
  const labels: Array<{ key: keyof VoiceScoreResult['dimensions']; label: string }> = [
    { key: 'rhythm', label: 'Rhythm' },
    { key: 'vocabulary', label: 'Vocabulary' },
    { key: 'tone', label: 'Tone' },
    { key: 'texture', label: 'Texture' },
    { key: 'language', label: 'Language' },
    { key: 'closeness', label: 'Closeness' },
  ];

  return (
    <div className="space-y-3">
      {labels.map(({ key, label }) => {
        const val = dimensions[key] ?? 0;
        const dimExp = explanations.filter(e => e.dimension === key);
        const barColor =
          val >= 80 ? 'var(--added)' : val >= 65 ? 'var(--close)' : val >= 50 ? 'var(--drift)' : 'var(--off)';
        return (
          <div key={key} className="space-y-1">
            <div className="flex items-center justify-between type-body-sm">
              <span className="font-medium text-[var(--ink)]">{label}</span>
              <span className="tabular-nums font-semibold text-[var(--ink)]">{val} / 100</span>
            </div>
            <div className="h-1.5 w-full rounded-full bg-[var(--surface-2)] overflow-hidden">
              <div
                className="h-full rounded-full"
                style={{ width: `${val}%`, backgroundColor: barColor, transition: 'width 0.35s ease-out' }}
              />
            </div>
            {dimExp.map((exp, idx) => (
              <div key={idx} className="type-body-sm text-[var(--ink-2)] pt-0.5">
                <span>{exp.reason}</span>
                {exp.spans.length > 0 && (
                  <div className="flex flex-wrap gap-1 mt-1">
                    {exp.spans.map((sp, sIdx) => (
                      <span
                        key={sIdx}
                        className="px-1.5 py-0.5 rounded-[4px] font-mono text-[11px]"
                        style={{ backgroundColor: 'var(--primary-soft)', color: 'var(--primary)' }}
                      >
                        {sp}
                      </span>
                    ))}
                  </div>
                )}
              </div>
            ))}
          </div>
        );
      })}
    </div>
  );
}

export function VoiceFingerprint({
  dimensions,
  draftDimensions,
}: {
  dimensions: VoiceScoreResult['dimensions'];
  draftDimensions?: VoiceScoreResult['dimensions'];
}) {
  const data = [
    { dim: 'Rhythm', current: dimensions.rhythm, draft: draftDimensions?.rhythm ?? 50 },
    { dim: 'Vocabulary', current: dimensions.vocabulary, draft: draftDimensions?.vocabulary ?? 50 },
    { dim: 'Tone', current: dimensions.tone, draft: draftDimensions?.tone ?? 50 },
    { dim: 'Texture', current: dimensions.texture, draft: draftDimensions?.texture ?? 50 },
    { dim: 'Language', current: dimensions.language, draft: draftDimensions?.language ?? 50 },
    { dim: 'Closeness', current: dimensions.closeness, draft: draftDimensions?.closeness ?? 50 },
  ];

  return (
    <div className="w-full h-[220px]" aria-label="Voice fingerprint radar chart across six dimensions">
      <ResponsiveContainer width="100%" height="100%">
        <RadarChart data={data}>
          <PolarGrid stroke="var(--line)" />
          <PolarAngleAxis dataKey="dim" tick={{ fill: 'var(--ink-2)', fontSize: 12 }} />
          {draftDimensions && (
            <Radar
              name="Draft"
              dataKey="draft"
              stroke="var(--ink-2)"
              fill="var(--ink-2)"
              fillOpacity={0.12}
              strokeDasharray="3 3"
            />
          )}
          <Radar
            name="Voice"
            dataKey="current"
            stroke="var(--primary)"
            fill="var(--primary)"
            fillOpacity={0.2}
            strokeWidth={2}
          />
        </RadarChart>
      </ResponsiveContainer>
    </div>
  );
}

export function DiffView({ diffs, isIndic = false }: { diffs: DiffSegment[]; isIndic?: boolean }) {
  return (
    <div
      className={`${isIndic ? 'type-editor-indic' : 'type-editor'} whitespace-pre-wrap text-[var(--ink)]`}
      aria-label="Word-level red pencil diff"
    >
      {diffs.map((seg, i) => {
        if (seg.type === 'delete') {
          return (
            <del key={i} className="diff-del" aria-label={`deleted: ${seg.text}`}>
              {seg.text}
            </del>
          );
        }
        if (seg.type === 'insert') {
          return (
            <ins key={i} className="diff-ins" aria-label={`inserted: ${seg.text}`}>
              {seg.text}
            </ins>
          );
        }
        return <span key={i}>{seg.text}</span>;
      })}
    </div>
  );
}

export function FactCheckList({ factCheck }: { factCheck: FactCheckResult }) {
  const { passed, issues, extractedFacts } = factCheck;
  const totalFacts =
    extractedFacts.numbers.length +
    extractedFacts.urls.length +
    extractedFacts.emails.length +
    extractedFacts.handles.length +
    extractedFacts.dates.length +
    extractedFacts.entities.length;

  return (
    <div className="space-y-2.5">
      <div
        className="flex items-center gap-2 px-3 py-2 rounded-[8px] border"
        style={{
          backgroundColor: passed ? 'var(--added-soft)' : 'var(--off-soft)',
          borderColor: passed ? 'var(--added)' : 'var(--off)',
          color: passed ? 'var(--added)' : 'var(--off)',
        }}
      >
        {passed ? (
          <CheckCircle2 className="h-4 w-4 shrink-0" strokeWidth={1.75} aria-hidden="true" />
        ) : (
          <XCircle className="h-4 w-4 shrink-0" strokeWidth={1.75} aria-hidden="true" />
        )}
        <span className="type-body-sm font-semibold">
          {passed
            ? `All ${totalFacts} extracted facts kept unchanged`
            : `${issues.filter(i => i.severity === 'fail').length} fact-check failure(s) detected`}
        </span>
      </div>

      {issues.length > 0 && (
        <ul className="space-y-1.5 m-0 p-0 list-none">
          {issues.map((iss, idx) => (
            <li
              key={idx}
              className="flex items-start gap-2 p-2.5 rounded-[8px] border border-[var(--line)] bg-[var(--surface-2)] type-body-sm"
            >
              {iss.severity === 'fail' ? (
                <XCircle className="h-4 w-4 mt-0.5 shrink-0 text-[var(--off)]" strokeWidth={1.5} />
              ) : (
                <AlertTriangle className="h-4 w-4 mt-0.5 shrink-0 text-[var(--close)]" strokeWidth={1.5} />
              )}
              <div className="min-w-0">
                <p className="m-0 text-[var(--ink)]">{iss.message}</p>
                {iss.span && (
                  <code className="inline-block mt-1 px-1.5 py-0.5 rounded bg-[var(--surface)] text-[var(--primary)] font-mono text-[11px]">
                    {iss.span}
                  </code>
                )}
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

export function ConfidenceMeter({
  confidence,
  heldOutMedian,
  baselineMedian,
  separation,
}: {
  confidence: 'Low' | 'Medium' | 'High';
  heldOutMedian: number;
  baselineMedian: number;
  separation: number;
}) {
  const tone = confidence === 'High' ? 'added' : confidence === 'Medium' ? 'close' : 'drift';
  return (
    <div className="p-4 rounded-[10px] border border-[var(--line)] bg-[var(--surface)] space-y-2">
      <div className="flex items-center justify-between">
        <span className="type-label text-[var(--ink-2)]">Profile confidence</span>
        <StatusPill label={`${confidence} confidence`} tone={tone} />
      </div>
      <div className="grid grid-cols-3 gap-3 pt-1">
        <div>
          <p className="type-label text-[var(--ink-2)] m-0">Held-out median</p>
          <p className="font-serif text-[24px] font-semibold tabular-nums text-[var(--added)] m-0">{heldOutMedian}</p>
        </div>
        <div>
          <p className="type-label text-[var(--ink-2)] m-0">Generic baseline</p>
          <p className="font-serif text-[24px] font-semibold tabular-nums text-[var(--ink-2)] m-0">{baselineMedian}</p>
        </div>
        <div>
          <p className="type-label text-[var(--ink-2)] m-0">Separation</p>
          <p className="font-serif text-[24px] font-semibold tabular-nums text-[var(--ink)] m-0">
            {separation >= 0 ? `+${separation}` : separation}
          </p>
        </div>
      </div>
      <p className="type-body-sm text-[var(--ink-2)] m-0 flex items-center gap-1.5">
        <Info className="h-3.5 w-3.5 shrink-0" />
        Tested automatically on 20% held-out samples never used during profile training.
      </p>
    </div>
  );
}
