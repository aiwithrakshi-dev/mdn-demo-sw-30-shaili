/*!
 * Shaili · Design & developed by mydesignnexus — https://www.mydesignnexus.in/
 * mydesignnexus
 */

import {
  ChannelTargets,
  StyleFeatures,
  extractStyleFeatures,
  segmentSentences,
  segmentWords,
} from './features';
import { computeEmbedding, cosineSimilarity } from './embeddings';

export interface VoiceTrait {
  id: string;
  name: string;
  description: string;
  quotes: Array<{ text: string; sampleId: string }>;
}

export interface VoiceLexicon {
  signaturePhrases: string[];
  preferredTerms: Array<{ use: string; insteadOf: string }>;
  avoidWords: string[];
  spelling: 'indian' | 'british' | 'american' | 'neutral';
  scriptPreference: string;
  signOffs: Record<string, string>;
}

export interface ScoreBands {
  onVoice: number;
  close: number;
  drifting: number;
}

export const DEFAULT_SCORE_BANDS: ScoreBands = {
  onVoice: 80,
  close: 65,
  drifting: 50,
};

export interface DimensionWeights {
  rhythm: number;
  vocabulary: number;
  tone: number;
  texture: number;
  language: number;
  closeness: number;
}

export const DEFAULT_WEIGHTS: DimensionWeights = {
  rhythm: 20,
  vocabulary: 20,
  tone: 20,
  texture: 15,
  language: 10,
  closeness: 15,
};

export interface ScoreExplanation {
  dimension: keyof DimensionWeights;
  pointsLost: number;
  reason: string;
  spans: string[];
}

export interface VoiceScoreResult {
  total: number;
  band: 'On voice' | 'Close' | 'Drifting' | 'Off voice';
  dimensions: {
    rhythm: number;
    vocabulary: number;
    tone: number;
    texture: number;
    language: number;
    closeness: number;
  };
  explanations: ScoreExplanation[];
  features: StyleFeatures;
}

export interface ProfileForScoring {
  brandName: string;
  lexicon: VoiceLexicon;
  channelTargets: Record<string, ChannelTargets>;
  exemplarVectors?: number[][];
  weights?: DimensionWeights;
}

function clamp(v: number, lo: number, hi: number): number {
  return Math.max(lo, Math.min(hi, v));
}

function zPenalty(value: number, target: { mean: number; std: number; min: number; max: number }, scale = 14): number {
  if (value >= target.min && value <= target.max) return 0;
  const dist = value < target.min ? target.min - value : value - target.max;
  const z = dist / Math.max(target.std, 0.25);
  return clamp(Math.round(z * scale), 0, 55);
}

export function getScoreBand(total: number, bands: ScoreBands = DEFAULT_SCORE_BANDS): VoiceScoreResult['band'] {
  if (total >= bands.onVoice) return 'On voice';
  if (total >= bands.close) return 'Close';
  if (total >= bands.drifting) return 'Drifting';
  return 'Off voice';
}

export function scoreVoiceDeterministic(
  text: string,
  channel: string,
  profile: ProfileForScoring,
  bands: ScoreBands = DEFAULT_SCORE_BANDS
): VoiceScoreResult {
  const features = extractStyleFeatures(text);
  const targets =
    profile.channelTargets[channel] ||
    Object.values(profile.channelTargets)[0];
  const weights = profile.weights || DEFAULT_WEIGHTS;
  const explanations: ScoreExplanation[] = [];

  // 1. Rhythm (sentence & paragraph length)
  let rhythm = 100;
  if (targets) {
    const sentPen = zPenalty(features.avgSentenceLength, targets.avgSentenceLength, 16);
    if (sentPen > 0) {
      rhythm -= sentPen;
      const sentences = segmentSentences(text);
      const longSents = sentences
        .filter(s => segmentWords(s).length > Math.max(18, targets.avgSentenceLength.max + 4))
        .slice(0, 3);
      explanations.push({
        dimension: 'rhythm',
        pointsLost: Math.round((sentPen * weights.rhythm) / 100),
        reason: `Average sentence length is ${features.avgSentenceLength.toFixed(1)} words; ${profile.brandName} usually writes ${Math.round(targets.avgSentenceLength.min)} to ${Math.round(targets.avgSentenceLength.max)} words on ${channel}.`,
        spans: longSents.length > 0 ? longSents.map(s => s.slice(0, 70)) : [],
      });
    }
    const paraPen = zPenalty(features.wordsPerParagraph, targets.wordsPerParagraph, 10);
    if (paraPen > 0) {
      rhythm -= Math.min(25, paraPen);
      explanations.push({
        dimension: 'rhythm',
        pointsLost: Math.round((Math.min(25, paraPen) * weights.rhythm) / 100),
        reason: `Paragraphs average ${Math.round(features.wordsPerParagraph)} words; target range is ${Math.round(targets.wordsPerParagraph.min)} to ${Math.round(targets.wordsPerParagraph.max)}.`,
        spans: [],
      });
    }
  }
  rhythm = clamp(Math.round(rhythm), 0, 100);

  // 2. Vocabulary (avoided words, preferred terms, signature phrases)
  let vocabulary = 92;
  const lowerText = text.toLowerCase();
  const avoidHits: string[] = [];
  for (const w of profile.lexicon.avoidWords || []) {
    const re = new RegExp(`\\b${w.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\b`, 'i');
    if (re.test(text)) avoidHits.push(w);
  }
  if (avoidHits.length > 0) {
    const pen = Math.min(55, avoidHits.length * 16);
    vocabulary -= pen;
    explanations.push({
      dimension: 'vocabulary',
      pointsLost: Math.round((pen * weights.vocabulary) / 100),
      reason: `Contains avoided terms: ${avoidHits.map(w => `'${w}'`).join(', ')}.`,
      spans: avoidHits,
    });
  }

  const wrongPrefHits: string[] = [];
  for (const p of profile.lexicon.preferredTerms || []) {
    if (p.insteadOf && lowerText.includes(p.insteadOf.toLowerCase())) {
      wrongPrefHits.push(p.insteadOf);
    }
  }
  if (wrongPrefHits.length > 0) {
    const pen = Math.min(25, wrongPrefHits.length * 10);
    vocabulary -= pen;
    explanations.push({
      dimension: 'vocabulary',
      pointsLost: Math.round((pen * weights.vocabulary) / 100),
      reason: `Uses ${wrongPrefHits.map(w => `'${w}'`).join(', ')} where ${profile.brandName} has preferred terms.`,
      spans: wrongPrefHits,
    });
  }

  const sigHits = (profile.lexicon.signaturePhrases || []).filter(sp =>
    lowerText.includes(sp.toLowerCase())
  );
  if (sigHits.length > 0) {
    vocabulary = Math.min(100, vocabulary + Math.min(8, sigHits.length * 4));
  }
  vocabulary = clamp(Math.round(vocabulary), 0, 100);

  // 3. Tone (person, contractions, questions, exclamations)
  let tone = 96;
  if (targets) {
    const exclPen = zPenalty(features.exclamationRate, targets.exclamationRate, 14);
    const contrPen = zPenalty(features.contractionRate, targets.contractionRate, 12);
    const fpPen = zPenalty(features.firstPersonRate, targets.firstPersonRate, 10);
    const totalTonePen = Math.min(55, Math.round((exclPen + contrPen + fpPen) * 0.7));
    if (totalTonePen > 4) {
      tone -= totalTonePen;
      const reasonParts: string[] = [];
      if (exclPen > 4) reasonParts.push('exclamation energy differs from brand norm');
      if (contrPen > 4) reasonParts.push('contraction formality sits outside brand range');
      if (fpPen > 4) reasonParts.push('first-person voice density is off target');
      explanations.push({
        dimension: 'tone',
        pointsLost: Math.round((totalTonePen * weights.tone) / 100),
        reason: `Tone drift: ${reasonParts.join('; ') || 'register differs from channel target'}.`,
        spans: [],
      });
    }
  }
  tone = clamp(Math.round(tone), 0, 100);

  // 4. Texture (emoji, spelling, punctuation)
  let texture = 96;
  if (targets) {
    const emojiPen = zPenalty(features.emojiPer100Words, targets.emojiPer100Words, 12);
    if (emojiPen > 4) {
      texture -= Math.min(35, emojiPen);
      explanations.push({
        dimension: 'texture',
        pointsLost: Math.round((Math.min(35, emojiPen) * weights.texture) / 100),
        reason: `Emoji density is ${features.emojiPer100Words.toFixed(1)} per 100 words; ${profile.brandName} typically uses ${targets.emojiPer100Words.min.toFixed(1)} to ${targets.emojiPer100Words.max.toFixed(1)}.`,
        spans: features.emojis,
      });
    }
  }
  if (
    profile.lexicon.spelling &&
    profile.lexicon.spelling !== 'neutral' &&
    features.spellingVariant !== 'neutral' &&
    features.spellingVariant !== profile.lexicon.spelling
  ) {
    texture -= 14;
    explanations.push({
      dimension: 'texture',
      pointsLost: Math.round((14 * weights.texture) / 100),
      reason: `Spelling looks ${features.spellingVariant}; ${profile.brandName} uses ${profile.lexicon.spelling} English.`,
      spans: [],
    });
  }
  texture = clamp(Math.round(texture), 0, 100);

  // 5. Language & script mix
  let language = 98;
  if (targets) {
    if (targets.dominantLanguage !== features.detectedLanguage) {
      const bothEnglishFamily =
        (targets.dominantLanguage === 'kanglish' && features.detectedLanguage === 'en') ||
        (targets.dominantLanguage === 'hinglish' && features.detectedLanguage === 'en');
      const pen = bothEnglishFamily ? 24 : 38;
      language -= pen;
      explanations.push({
        dimension: 'language',
        pointsLost: Math.round((pen * weights.language) / 100),
        reason: `Detected ${features.detectedLanguage}; ${profile.brandName} writes ${targets.dominantLanguage} on ${channel}.`,
        spans: [],
      });
    } else if (targets.codeMixRatio.max > 0.1) {
      const cmPen = zPenalty(features.codeMixRatio, targets.codeMixRatio, 10);
      if (cmPen > 6) {
        language -= Math.min(20, cmPen);
        explanations.push({
          dimension: 'language',
          pointsLost: Math.round((Math.min(20, cmPen) * weights.language) / 100),
          reason: `Code-mix balance sits outside the usual ${profile.brandName} range.`,
          spans: [],
        });
      }
    }
  }
  language = clamp(Math.round(language), 0, 100);

  // 6. Closeness (embedding similarity to brand exemplars)
  let closeness = 78;
  if (profile.exemplarVectors && profile.exemplarVectors.length > 0) {
    const qVec = computeEmbedding(text);
    const sims = profile.exemplarVectors.map(v => cosineSimilarity(qVec, v)).sort((a, b) => b - a);
    const topMean = sims.slice(0, Math.min(5, sims.length)).reduce((a, b) => a + b, 0) / Math.min(5, sims.length);
    // Map cosine [0.05..0.55] -> [35..98]
    closeness = clamp(Math.round(35 + ((topMean - 0.05) / 0.5) * 63), 25, 98);
    if (closeness < 70) {
      explanations.push({
        dimension: 'closeness',
        pointsLost: Math.round(((100 - closeness) * weights.closeness) / 100),
        reason: `Phrasing sits closer to generic copy than to ${profile.brandName}'s real samples.`,
        spans: [],
      });
    }
  }

  const totalWeight =
    weights.rhythm +
    weights.vocabulary +
    weights.tone +
    weights.texture +
    weights.language +
    weights.closeness;

  const total = clamp(
    Math.round(
      (rhythm * weights.rhythm +
        vocabulary * weights.vocabulary +
        tone * weights.tone +
        texture * weights.texture +
        language * weights.language +
        closeness * weights.closeness) /
        Math.max(1, totalWeight)
    ),
    0,
    100
  );

  return {
    total,
    band: getScoreBand(total, bands),
    dimensions: { rhythm, vocabulary, tone, texture, language, closeness },
    explanations: explanations.filter(e => e.pointsLost > 0 || e.spans.length > 0),
    features,
  };
}

export interface CalibrationReport {
  heldOutMedian: number;
  baselineMedian: number;
  separation: number;
  confidence: 'Low' | 'Medium' | 'High';
  heldOutScores: number[];
  baselineScores: number[];
  sampleCount: number;
}

function median(arr: number[]): number {
  if (arr.length === 0) return 0;
  const s = [...arr].sort((a, b) => a - b);
  const mid = Math.floor(s.length / 2);
  return s.length % 2 === 0 ? Math.round((s[mid - 1] + s[mid]) / 2) : s[mid];
}

export function computeCalibration(
  heldOutSamples: Array<{ text: string; channel: string }>,
  baselineSamples: Array<{ text: string; channel: string }>,
  profile: ProfileForScoring,
  totalTrainingSamples: number
): CalibrationReport {
  const heldOutScores = heldOutSamples.map(s => scoreVoiceDeterministic(s.text, s.channel, profile).total);
  const baselineScores = baselineSamples
    .slice(0, 100)
    .map(s => scoreVoiceDeterministic(s.text, s.channel, profile).total);

  const heldOutMedian = median(heldOutScores);
  const baselineMedian = median(baselineScores);
  const separation = heldOutMedian - baselineMedian;

  let confidence: CalibrationReport['confidence'] = 'Low';
  if (totalTrainingSamples >= 40 && separation >= 18) confidence = 'High';
  else if (totalTrainingSamples >= 25 && separation >= 10) confidence = 'Medium';

  return {
    heldOutMedian,
    baselineMedian,
    separation,
    confidence,
    heldOutScores,
    baselineScores,
    sampleCount: totalTrainingSamples,
  };
}
