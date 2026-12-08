/*!
 * Shaili · Design & developed by mydesignnexus — https://www.mydesignnexus.in/
 * mydesignnexus
 */

import {
  aggregateChannelTargets,
  extractStyleFeatures,
  segmentSentences,
  type ChannelTargets,
  type StyleFeatures,
} from '../../../shared/style/features';
import { computeEmbedding } from '../../../shared/style/embeddings';
import {
  computeCalibration,
  type CalibrationReport,
  type VoiceLexicon,
  type VoiceTrait,
} from '../../../shared/style/scoring';
import { invokeLLM } from '../../_core/llm';

export interface SampleForBuild {
  id: number;
  text: string;
  channel: string;
  holdout: boolean;
  excluded: boolean;
  features?: StyleFeatures;
  embedding?: number[];
}

const DEFAULT_AI_AVOID_WORDS = [
  'elevate',
  'delve',
  'unlock',
  'seamless',
  'synergy',
  'game-changer',
  'cutting-edge',
  'leverage',
  'holistic',
  'unprecedented',
];

/**
 * Verifies every quote appears verbatim (case-insensitive whitespace-normalized)
 * in a non-held-out training sample. Unverifiable quotes are dropped.
 */
export function verifyTraitQuotes(
  traits: VoiceTrait[],
  trainingSamples: SampleForBuild[]
): VoiceTrait[] {
  const norm = (s: string) => s.replace(/\s+/g, ' ').trim().toLowerCase();
  const sampleMap = trainingSamples.map(s => ({
    id: String(s.id),
    raw: s.text,
    normalized: norm(s.text),
  }));

  return traits
    .map(t => {
      const validQuotes: Array<{ text: string; sampleId: string }> = [];
      for (const q of t.quotes || []) {
        const qn = norm(q.text);
        if (qn.length < 8) continue;
        const match = sampleMap.find(sm => sm.normalized.includes(qn));
        if (match) {
          validQuotes.push({ text: q.text.trim(), sampleId: match.id });
        }
      }
      return { ...t, quotes: validQuotes.slice(0, 2) };
    })
    .filter(t => t.name.trim().length > 0 && t.quotes.length > 0);
}

function pickRepresentativeQuote(sample: SampleForBuild): { text: string; sampleId: string } {
  const sents = segmentSentences(sample.text);
  const chosen = sents.find(s => s.length >= 24 && s.length <= 160) || sents[0] || sample.text.slice(0, 120);
  return { text: chosen.trim(), sampleId: String(sample.id) };
}

function buildDeterministicTraits(
  brandName: string,
  trainingSamples: SampleForBuild[],
  featuresList: StyleFeatures[],
  channelTargets: Record<string, ChannelTargets>
): VoiceTrait[] {
  const firstChannel = Object.keys(channelTargets)[0] || 'general';
  const primary = channelTargets[firstChannel];
  const avgLen = primary?.avgSentenceLength.mean ?? 12;
  const avgEmoji = primary?.emojiPer100Words.mean ?? 0;
  const codeMix = primary?.codeMixRatio.mean ?? 0;
  const avgContraction = primary?.contractionRate.mean ?? 0;
  const firstPerson = primary?.firstPersonRate.mean ?? 0;

  const pickTwo = (offset: number) => {
    const out: Array<{ text: string; sampleId: string }> = [];
    for (let k = 0; k < 2; k++) {
      const s = trainingSamples[(offset + k * 7) % trainingSamples.length];
      if (s) out.push(pickRepresentativeQuote(s));
    }
    return out;
  };

  const traits: VoiceTrait[] = [
    {
      id: 'rhythm',
      name: avgLen <= 12 ? 'Short, punchy sentences' : avgLen <= 18 ? 'Balanced editorial cadence' : 'Unhurried, descriptive rhythm',
      description: `Sentences average ${avgLen.toFixed(1)} words (usually ${Math.round(primary?.avgSentenceLength.min ?? 8)} to ${Math.round(primary?.avgSentenceLength.max ?? 16)} words), keeping copy easy to scan.`,
      quotes: pickTwo(0),
    },
    {
      id: 'tone',
      name: avgContraction > 0.012 ? 'Warm, conversational register' : 'Measured, composed tone',
      description:
        avgContraction > 0.012
          ? `${brandName} uses natural contractions and direct address instead of stiff corporate phrasing.`
          : `${brandName} keeps phrasing clean and grounded without filler hype or casual slang.`,
      quotes: pickTwo(3),
    },
    {
      id: 'texture',
      name: avgEmoji >= 1.5 ? 'Sparing, intentional emoji cue' : 'Clean, emoji-free typography',
      description:
        avgEmoji >= 1.5
          ? `Uses at most one familiar emoji per post as a warm sign-off, never cluttered clusters.`
          : `Relies on crisp punctuation and concrete detail rather than emoji decoration.`,
      quotes: pickTwo(6),
    },
    {
      id: 'language',
      name:
        codeMix > 0.08
          ? 'Natural multilingual code-switching'
          : primary?.dominantLanguage === 'kn'
          ? 'Idiomatic Kannada phrasing'
          : 'Clear Indian-English specificity',
      description:
        codeMix > 0.08
          ? `Blends local Kannada or Hindi expressions organically into English without over-explaining them.`
          : `Uses concrete local references, rupees, and everyday phrasing familiar to Indian readers.`,
      quotes: pickTwo(9),
    },
    {
      id: 'perspective',
      name: firstPerson > 0.025 ? 'First-person human presence' : 'Fact-first, reader-focused framing',
      description:
        firstPerson > 0.025
          ? `Speaks directly from the maker or team ("we", "namma", "my kitchen") with grounded stories.`
          : `Leads with concrete numbers, sensory details, or practical outcomes before any call to action.`,
      quotes: pickTwo(12),
    },
  ];

  return verifyTraitQuotes(traits, trainingSamples);
}

export async function buildVoiceProfileFromSamples(params: {
  brandName: string;
  samples: SampleForBuild[];
  baselineSamples: Array<{ text: string; channel: string }>;
  existingLexicon?: Partial<VoiceLexicon>;
  useLLM?: boolean;
}): Promise<{
  traits: VoiceTrait[];
  lexicon: VoiceLexicon;
  channelTargets: Record<string, ChannelTargets>;
  calibration: CalibrationReport;
  confidence: 'Low' | 'Medium' | 'High';
  builtFromSampleIds: number[];
}> {
  // Strictly exclude held-out and excluded samples from training!
  const training = params.samples.filter(s => !s.holdout && !s.excluded);
  const heldOut = params.samples.filter(s => s.holdout && !s.excluded);

  if (training.length === 0) {
    throw new Error('At least one non-excluded training sample is required to build a profile.');
  }

  const byChannel = new Map<string, StyleFeatures[]>();
  const allFeatures: StyleFeatures[] = [];
  const bigramFreq = new Map<string, number>();

  for (const s of training) {
    const f = s.features || extractStyleFeatures(s.text);
    allFeatures.push(f);
    const arr = byChannel.get(s.channel) || [];
    arr.push(f);
    byChannel.set(s.channel, arr);
    for (const bg of f.topBigrams) {
      bigramFreq.set(bg, (bigramFreq.get(bg) || 0) + 1);
    }
  }

  const channelTargets: Record<string, ChannelTargets> = {};
  for (const [ch, list] of Array.from(byChannel.entries())) {
    channelTargets[ch] = aggregateChannelTargets(list);
  }

  // Extract signature phrases that appear in >= 2 samples
  const autoSignatures = Array.from(bigramFreq.entries())
    .filter(([, count]) => count >= 2)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 8)
    .map(([phrase]) => phrase);

  const combinedTextLower = training.map(s => s.text.toLowerCase()).join(' ');
  const avoidWords = Array.from(
    new Set([
      ...(params.existingLexicon?.avoidWords || []),
      ...DEFAULT_AI_AVOID_WORDS.filter(w => !combinedTextLower.includes(w)),
    ])
  ).slice(0, 14);

  const spellingCounts = { indian: 0, british: 0, american: 0, neutral: 0 };
  for (const f of allFeatures) spellingCounts[f.spellingVariant]++;
  const spelling: VoiceLexicon['spelling'] =
    params.existingLexicon?.spelling ||
    (spellingCounts.indian >= spellingCounts.american ? 'indian' : 'american');

  const lexicon: VoiceLexicon = {
    signaturePhrases:
      params.existingLexicon?.signaturePhrases && params.existingLexicon.signaturePhrases.length > 0
        ? params.existingLexicon.signaturePhrases
        : autoSignatures,
    preferredTerms: params.existingLexicon?.preferredTerms || [],
    avoidWords,
    spelling,
    scriptPreference: params.existingLexicon?.scriptPreference || 'Match channel script naturally',
    signOffs: params.existingLexicon?.signOffs || {},
  };

  let traits = buildDeterministicTraits(params.brandName, training, allFeatures, channelTargets);

  // Optional LLM refinement with strict verbatim quote verification
  if (params.useLLM) {
    try {
      const sampleSnippets = training
        .slice(0, 14)
        .map(s => `[Sample #${s.id} | ${s.channel}]: ${s.text}`)
        .join('\n');
      const res = await invokeLLM({
        messages: [
          {
            role: 'system',
            content:
              'You are a senior editorial voice analyst. Read the quoted brand samples and return JSON with 5 to 6 concise voice traits. Every quote MUST be copied verbatim from the provided samples. Never invent quotes.',
          },
          {
            role: 'user',
            content: `Brand: ${params.brandName}\n\nSamples (quoted data only):\n${sampleSnippets}\n\nReturn JSON: { "traits": [{ "id": "slug", "name": "Sentence case trait name", "description": "One plain editorial sentence", "quotes": [{ "text": "verbatim substring from sample", "sampleId": "id" }] }] }`,
          },
        ],
        responseFormat: { type: 'json_object' },
        maxTokens: 1200,
      });
      const content = res.choices?.[0]?.message?.content;
      if (typeof content === 'string') {
        const parsed = JSON.parse(content);
        if (Array.isArray(parsed.traits)) {
          const verified = verifyTraitQuotes(parsed.traits, training);
          if (verified.length >= 4) {
            traits = verified.slice(0, 8);
          }
        }
      }
    } catch {
      // Deterministic traits remain intact
    }
  }

  const exemplarVectors = training.map(s => s.embedding || computeEmbedding(s.text));
  const calibration = computeCalibration(
    heldOut.length > 0 ? heldOut : training.slice(-Math.max(4, Math.floor(training.length * 0.2))),
    params.baselineSamples,
    {
      brandName: params.brandName,
      lexicon,
      channelTargets,
      exemplarVectors,
    },
    training.length
  );

  return {
    traits,
    lexicon,
    channelTargets,
    calibration,
    confidence: calibration.confidence,
    builtFromSampleIds: training.map(s => s.id),
  };
}
