/*!
 * Shaili · Design & developed by mydesignnexus — https://www.mydesignnexus.in/
 * mydesignnexus
 */

export interface StyleFeatures {
  wordCount: number;
  sentenceCount: number;
  paragraphCount: number;
  avgSentenceLength: number;
  sentenceLengthStd: number;
  sentenceLengthP25: number;
  sentenceLengthP75: number;
  wordsPerParagraph: number;
  readabilityScore: number;
  vocabRichness: number;
  rareWordRate: number;
  contractionRate: number;
  firstPersonRate: number;
  secondPersonRate: number;
  thirdPersonRate: number;
  questionRate: number;
  exclamationRate: number;
  emojiPer100Words: number;
  emojis: string[];
  hashtagCount: number;
  mentionCount: number;
  allCapsWordRate: number;
  dashRate: number;
  ellipsisRate: number;
  colonRate: number;
  oxfordCommaRate: number;
  spellingVariant: 'indian' | 'british' | 'american' | 'neutral';
  digitNumberRate: number;
  lineBreakRate: number;
  scriptMix: {
    latin: number;
    kannada: number;
    devanagari: number;
  };
  codeMixRatio: number;
  detectedLanguage: 'en' | 'kn' | 'hi' | 'kanglish' | 'hinglish';
  detectedScript: 'latin' | 'kannada' | 'devanagari' | 'mixed';
  topBigrams: string[];
  openingPattern: string;
  closingPattern: string;
}

const KANGLISH_MARKERS = new Set([
  'maga', 'macha', 'guru', 'namma', 'yen', 'yenu', 'idu', 'adu', 'beku', 'beda',
  'super', 'sakkath', 'chindi', 'banni', 'hogi', 'kudi', 'kaapi', 'filter', 'tindi',
  'bengaluru', 'anna', 'akka', 're', 'ri', 'yaake', 'illi', 'alli', 'swalpa', 'tumba',
  'chennagide', 'ayyo', 'hege', 'naale', 'ivattu', 'mane', 'ooru', 'huduga', 'kelsa',
]);

const HINGLISH_MARKERS = new Set([
  'yaar', 'bhai', 'dost', 'kya', 'hai', 'hain', 'nahi', 'haan', 'achha', 'theek',
  'mast', 'bilkul', 'zaroor', 'abhi', 'kal', 'aaj', 'ghar', 'chai', 'sab', 'bahut',
  'thoda', 'dekho', 'suno', 'chalo', 'karo', 'mein', 'aur', 'par', 'lekin', 'kyunki',
]);

const FIRST_PERSON = new Set(['i', 'me', 'my', 'mine', 'we', 'us', 'our', 'ours', 'namma', 'naanu', 'hum', 'main']);
const SECOND_PERSON = new Set(['you', 'your', 'yours', 'neevu', 'neenu', 'aap', 'tum']);
const THIRD_PERSON = new Set(['he', 'she', 'it', 'they', 'them', 'their', 'his', 'her', 'its']);
const CONTRACTIONS = /\b(i'm|you're|we're|they're|it's|that's|don't|doesn't|didn't|won't|can't|couldn't|shouldn't|wouldn't|isn't|aren't|wasn't|weren't|haven't|hasn't|let's|we've|you've|i've|there's|here's|what's)\b/gi;
const BRITISH_INDIAN = /\b(colour|flavour|favour|honour|centre|metre|programme|organise|realise|recognise|travelling|cancelled|lakhs?|crores?|prepone)\b/gi;
const AMERICAN = /\b(color|flavor|favor|honor|center|meter|program|organize|realize|recognize|traveling|canceled)\b/gi;
const EMOJI_REGEX = /\p{Extended_Pictographic}/gu;

const STOP_WORDS = new Set([
  'the', 'a', 'an', 'and', 'or', 'but', 'in', 'on', 'at', 'to', 'for', 'of', 'with',
  'by', 'from', 'is', 'are', 'was', 'were', 'be', 'been', 'being', 'have', 'has', 'had',
  'do', 'does', 'did', 'will', 'would', 'could', 'should', 'this', 'that', 'these', 'those',
  'it', 'its', 'as', 'if', 'into', 'out', 'up', 'down', 'so', 'than', 'then', 'about',
]);

export function segmentSentences(text: string): string[] {
  const trimmed = text.trim();
  if (!trimmed) return [];
  try {
    const seg = new Intl.Segmenter('en', { granularity: 'sentence' });
    const out: string[] = [];
    for (const s of seg.segment(trimmed)) {
      const clean = s.segment.trim();
      if (clean.length > 0) out.push(clean);
    }
    return out;
  } catch {
    return trimmed
      .split(/(?<=[.!?।])\s+|\n+/)
      .map(s => s.trim())
      .filter(Boolean);
  }
}

export function segmentWords(text: string): string[] {
  const trimmed = text.trim();
  if (!trimmed) return [];
  try {
    const seg = new Intl.Segmenter('en', { granularity: 'word' });
    const out: string[] = [];
    for (const w of seg.segment(trimmed)) {
      if (w.isWordLike) out.push(w.segment);
    }
    return out;
  } catch {
    return trimmed.split(/\s+/).filter(Boolean);
  }
}

function percentile(sorted: number[], p: number): number {
  if (sorted.length === 0) return 0;
  const idx = (sorted.length - 1) * p;
  const lo = Math.floor(idx);
  const hi = Math.ceil(idx);
  if (lo === hi) return sorted[lo];
  return sorted[lo] + (sorted[hi] - sorted[lo]) * (idx - lo);
}

function countSyllablesApprox(word: string): number {
  const clean = word.toLowerCase().replace(/[^a-z]/g, '');
  if (!clean) return 1;
  if (clean.length <= 3) return 1;
  const groups = clean.replace(/(?:[^laeiouy]es|ed|[^laeiouy]e)$/, '').match(/[aeiouy]{1,2}/g);
  return Math.max(1, groups ? groups.length : 1);
}

export function extractStyleFeatures(text: string): StyleFeatures {
  const clean = text.trim();
  const paragraphs = clean ? clean.split(/\n\s*\n/).map(p => p.trim()).filter(Boolean) : [];
  const sentences = segmentSentences(clean);
  const words = segmentWords(clean);
  const wordCount = words.length;
  const sentenceCount = Math.max(sentences.length, wordCount > 0 ? 1 : 0);
  const paragraphCount = Math.max(paragraphs.length, wordCount > 0 ? 1 : 0);

  const sentenceLengths = sentences.map(s => segmentWords(s).length).filter(n => n > 0);
  const avgSentenceLength =
    sentenceLengths.length > 0
      ? sentenceLengths.reduce((a, b) => a + b, 0) / sentenceLengths.length
      : 0;
  const variance =
    sentenceLengths.length > 1
      ? sentenceLengths.reduce((acc, n) => acc + (n - avgSentenceLength) ** 2, 0) /
        sentenceLengths.length
      : 0;
  const sentenceLengthStd = Math.sqrt(variance);
  const sortedLens = [...sentenceLengths].sort((a, b) => a - b);
  const sentenceLengthP25 = percentile(sortedLens, 0.25);
  const sentenceLengthP75 = percentile(sortedLens, 0.75);

  const lowerWords = words.map(w => w.toLowerCase());
  const uniqueWords = new Set(lowerWords);
  const vocabRichness = wordCount > 0 ? uniqueWords.size / wordCount : 0;
  const rareWords = lowerWords.filter(w => w.length >= 8 && !STOP_WORDS.has(w));
  const rareWordRate = wordCount > 0 ? rareWords.length / wordCount : 0;

  const totalSyllables = words.reduce((a, w) => a + countSyllablesApprox(w), 0);
  const readabilityScore =
    wordCount > 0 && sentenceCount > 0
      ? Math.max(0, Math.min(100, 206.835 - 1.015 * (wordCount / sentenceCount) - 84.6 * (totalSyllables / wordCount)))
      : 60;

  const contractionMatches = clean.match(CONTRACTIONS) || [];
  const contractionRate = wordCount > 0 ? contractionMatches.length / wordCount : 0;

  let firstP = 0;
  let secondP = 0;
  let thirdP = 0;
  let latinWords = 0;
  let kannadaWords = 0;
  let devanagariWords = 0;
  let kanglishHits = 0;
  let hinglishHits = 0;
  let allCapsWords = 0;
  let digitNumbers = 0;

  for (const w of words) {
    const lw = w.toLowerCase();
    if (FIRST_PERSON.has(lw)) firstP++;
    if (SECOND_PERSON.has(lw)) secondP++;
    if (THIRD_PERSON.has(lw)) thirdP++;
    if (/[\u0C80-\u0CFF]/.test(w)) kannadaWords++;
    else if (/[\u0900-\u097F]/.test(w)) devanagariWords++;
    else if (/[A-Za-z]/.test(w)) latinWords++;

    if (KANGLISH_MARKERS.has(lw)) kanglishHits++;
    if (HINGLISH_MARKERS.has(lw)) hinglishHits++;
    if (w.length >= 3 && w === w.toUpperCase() && /[A-Z]/.test(w)) allCapsWords++;
    if (/^\d+([.,]\d+)?$/.test(w)) digitNumbers++;
  }

  const totalScriptWords = Math.max(1, latinWords + kannadaWords + devanagariWords);
  const scriptMix = {
    latin: Number((latinWords / totalScriptWords).toFixed(3)),
    kannada: Number((kannadaWords / totalScriptWords).toFixed(3)),
    devanagari: Number((devanagariWords / totalScriptWords).toFixed(3)),
  };

  let detectedScript: StyleFeatures['detectedScript'] = 'latin';
  const activeScripts = [
    scriptMix.latin > 0.15 ? 'latin' : null,
    scriptMix.kannada > 0.15 ? 'kannada' : null,
    scriptMix.devanagari > 0.15 ? 'devanagari' : null,
  ].filter(Boolean);

  if (activeScripts.length > 1) detectedScript = 'mixed';
  else if (scriptMix.kannada >= 0.5) detectedScript = 'kannada';
  else if (scriptMix.devanagari >= 0.5) detectedScript = 'devanagari';

  const codeMixTokens = kanglishHits + hinglishHits + (detectedScript === 'mixed' ? Math.min(latinWords, kannadaWords + devanagariWords) : 0);
  const codeMixRatio = wordCount > 0 ? Number(Math.min(1, codeMixTokens / Math.max(1, wordCount * 0.25)).toFixed(3)) : 0;

  let detectedLanguage: StyleFeatures['detectedLanguage'] = 'en';
  if (scriptMix.kannada >= 0.5) detectedLanguage = 'kn';
  else if (scriptMix.devanagari >= 0.5) detectedLanguage = 'hi';
  else if (kanglishHits >= 1 || (scriptMix.kannada > 0.08 && scriptMix.latin > 0.2)) detectedLanguage = 'kanglish';
  else if (hinglishHits >= 1 || (scriptMix.devanagari > 0.08 && scriptMix.latin > 0.2)) detectedLanguage = 'hinglish';

  const emojis = clean.match(EMOJI_REGEX) || [];
  const emojiPer100Words = wordCount > 0 ? (emojis.length / wordCount) * 100 : 0;
  const hashtagCount = (clean.match(/#[\p{L}\p{N}_]+/gu) || []).length;
  const mentionCount = (clean.match(/@[A-Za-z0-9_.-]+/g) || []).length;

  const questionCount = (clean.match(/\?/g) || []).length;
  const exclamationCount = (clean.match(/!/g) || []).length;
  const dashCount = (clean.match(/[—–]| - /g) || []).length;
  const ellipsisCount = (clean.match(/\.\.\.|…/g) || []).length;
  const colonCount = (clean.match(/:/g) || []).length;
  const oxfordCommaCount = (clean.match(/,\s+and\s+/gi) || []).length;
  const lineBreaks = (clean.match(/\n/g) || []).length;

  const biCount = (clean.match(BRITISH_INDIAN) || []).length;
  const usCount = (clean.match(AMERICAN) || []).length;
  const spellingVariant: StyleFeatures['spellingVariant'] =
    biCount > usCount ? 'indian' : usCount > biCount ? 'american' : 'neutral';

  // Bigrams excluding pure stopword pairs
  const bigramCounts = new Map<string, number>();
  for (let i = 0; i < lowerWords.length - 1; i++) {
    const a = lowerWords[i];
    const b = lowerWords[i + 1];
    if (a.length < 2 || b.length < 2) continue;
    if (STOP_WORDS.has(a) && STOP_WORDS.has(b)) continue;
    const key = `${a} ${b}`;
    bigramCounts.set(key, (bigramCounts.get(key) || 0) + 1);
  }
  const topBigrams = Array.from(bigramCounts.entries())
    .sort((a, b) => b[1] - a[1])
    .slice(0, 8)
    .map(([k]) => k);

  const openingPattern = sentences[0] ? sentences[0].split(/\s+/).slice(0, 4).join(' ') : '';
  const closingPattern =
    sentences.length > 0 ? sentences[sentences.length - 1].split(/\s+/).slice(-4).join(' ') : '';

  return {
    wordCount,
    sentenceCount,
    paragraphCount,
    avgSentenceLength: Number(avgSentenceLength.toFixed(2)),
    sentenceLengthStd: Number(sentenceLengthStd.toFixed(2)),
    sentenceLengthP25: Number(sentenceLengthP25.toFixed(2)),
    sentenceLengthP75: Number(sentenceLengthP75.toFixed(2)),
    wordsPerParagraph: Number((wordCount / Math.max(1, paragraphCount)).toFixed(2)),
    readabilityScore: Number(readabilityScore.toFixed(1)),
    vocabRichness: Number(vocabRichness.toFixed(3)),
    rareWordRate: Number(rareWordRate.toFixed(3)),
    contractionRate: Number(contractionRate.toFixed(3)),
    firstPersonRate: Number((firstP / Math.max(1, wordCount)).toFixed(3)),
    secondPersonRate: Number((secondP / Math.max(1, wordCount)).toFixed(3)),
    thirdPersonRate: Number((thirdP / Math.max(1, wordCount)).toFixed(3)),
    questionRate: Number((questionCount / Math.max(1, sentenceCount)).toFixed(3)),
    exclamationRate: Number((exclamationCount / Math.max(1, sentenceCount)).toFixed(3)),
    emojiPer100Words: Number(emojiPer100Words.toFixed(2)),
    emojis: Array.from(new Set(emojis)).slice(0, 10),
    hashtagCount,
    mentionCount,
    allCapsWordRate: Number((allCapsWords / Math.max(1, wordCount)).toFixed(3)),
    dashRate: Number((dashCount / Math.max(1, sentenceCount)).toFixed(3)),
    ellipsisRate: Number((ellipsisCount / Math.max(1, sentenceCount)).toFixed(3)),
    colonRate: Number((colonCount / Math.max(1, sentenceCount)).toFixed(3)),
    oxfordCommaRate: Number((oxfordCommaCount / Math.max(1, sentenceCount)).toFixed(3)),
    spellingVariant,
    digitNumberRate: Number((digitNumbers / Math.max(1, wordCount)).toFixed(3)),
    lineBreakRate: Number((lineBreaks / Math.max(1, sentenceCount)).toFixed(3)),
    scriptMix,
    codeMixRatio,
    detectedLanguage,
    detectedScript,
    topBigrams,
    openingPattern,
    closingPattern,
  };
}

export interface ChannelTargetRange {
  mean: number;
  std: number;
  min: number;
  max: number;
}

export interface ChannelTargets {
  sampleCount: number;
  avgSentenceLength: ChannelTargetRange;
  wordsPerParagraph: ChannelTargetRange;
  contractionRate: ChannelTargetRange;
  firstPersonRate: ChannelTargetRange;
  secondPersonRate: ChannelTargetRange;
  questionRate: ChannelTargetRange;
  exclamationRate: ChannelTargetRange;
  emojiPer100Words: ChannelTargetRange;
  codeMixRatio: ChannelTargetRange;
  vocabRichness: ChannelTargetRange;
  dominantLanguage: StyleFeatures['detectedLanguage'];
  dominantScript: StyleFeatures['detectedScript'];
}

function makeRange(values: number[]): ChannelTargetRange {
  if (values.length === 0) return { mean: 0, std: 1, min: 0, max: 0 };
  const mean = values.reduce((a, b) => a + b, 0) / values.length;
  const variance = values.reduce((acc, v) => acc + (v - mean) ** 2, 0) / values.length;
  const std = Math.max(0.01, Math.sqrt(variance));
  const sorted = [...values].sort((a, b) => a - b);
  return {
    mean: Number(mean.toFixed(3)),
    std: Number(std.toFixed(3)),
    min: Number(percentile(sorted, 0.1).toFixed(3)),
    max: Number(percentile(sorted, 0.9).toFixed(3)),
  };
}

export function aggregateChannelTargets(featureList: StyleFeatures[]): ChannelTargets {
  const langCounts = new Map<StyleFeatures['detectedLanguage'], number>();
  const scriptCounts = new Map<StyleFeatures['detectedScript'], number>();
  for (const f of featureList) {
    langCounts.set(f.detectedLanguage, (langCounts.get(f.detectedLanguage) || 0) + 1);
    scriptCounts.set(f.detectedScript, (scriptCounts.get(f.detectedScript) || 0) + 1);
  }
  const dominantLanguage =
    Array.from(langCounts.entries()).sort((a, b) => b[1] - a[1])[0]?.[0] ?? 'en';
  const dominantScript =
    Array.from(scriptCounts.entries()).sort((a, b) => b[1] - a[1])[0]?.[0] ?? 'latin';

  return {
    sampleCount: featureList.length,
    avgSentenceLength: makeRange(featureList.map(f => f.avgSentenceLength)),
    wordsPerParagraph: makeRange(featureList.map(f => f.wordsPerParagraph)),
    contractionRate: makeRange(featureList.map(f => f.contractionRate)),
    firstPersonRate: makeRange(featureList.map(f => f.firstPersonRate)),
    secondPersonRate: makeRange(featureList.map(f => f.secondPersonRate)),
    questionRate: makeRange(featureList.map(f => f.questionRate)),
    exclamationRate: makeRange(featureList.map(f => f.exclamationRate)),
    emojiPer100Words: makeRange(featureList.map(f => f.emojiPer100Words)),
    codeMixRatio: makeRange(featureList.map(f => f.codeMixRatio)),
    vocabRichness: makeRange(featureList.map(f => f.vocabRichness)),
    dominantLanguage,
    dominantScript,
  };
}
