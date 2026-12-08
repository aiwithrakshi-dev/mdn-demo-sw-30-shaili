/*!
 * Shaili · Design & developed by mydesignnexus — https://www.mydesignnexus.in/
 * mydesignnexus
 */

import DiffMatchPatch from 'diff-match-patch';
import { ChannelTargets, segmentSentences } from './features';
import { VoiceLexicon } from './scoring';

export interface DiffSegment {
  type: 'equal' | 'delete' | 'insert';
  text: string;
}

export interface SentenceDiffPair {
  index: number;
  original: string;
  rewritten: string;
  diffs: DiffSegment[];
  changed: boolean;
}

const GENERIC_AI_REPLACEMENTS: Array<[RegExp, string]> = [
  [/\belevate\b/gi, 'lift'],
  [/\bdelve into\b/gi, 'look closely at'],
  [/\bdelve\b/gi, 'dig'],
  [/\bunlock\b/gi, 'open up'],
  [/\bseamless(ly)?\b/gi, 'smooth$1'],
  [/\bgame[- ]changer\b/gi, 'big shift'],
  [/\bleverage\b/gi, 'use'],
  [/\bcutting[- ]edge\b/gi, 'modern'],
  [/\bsynergy\b/gi, 'teamwork'],
  [/\bin today['’]s fast[- ]paced world,?\s*/gi, ''],
  [/\bwe are thrilled to announce\b/gi, 'Here is the news'],
  [/\bwe are excited to share\b/gi, 'Sharing'],
];

const US_TO_INDIAN: Array<[RegExp, string]> = [
  [/\bcolor\b/gi, 'colour'],
  [/\bflavor\b/gi, 'flavour'],
  [/\bfavor\b/gi, 'favour'],
  [/\bcenter\b/gi, 'centre'],
  [/\borganize\b/gi, 'organise'],
  [/\brealize\b/gi, 'realise'],
];

export function basicRewriteText(
  draft: string,
  channel: string,
  lexicon: VoiceLexicon,
  targets?: ChannelTargets,
  nudges: { length?: number; energy?: number; formality?: number } = {}
): string {
  let out = draft.trim();
  if (!out) return out;

  // 1. Apply brand preferred terms
  for (const pref of lexicon.preferredTerms || []) {
    if (pref.insteadOf && pref.use) {
      const re = new RegExp(`\\b${pref.insteadOf.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\b`, 'gi');
      out = out.replace(re, pref.use);
    }
  }

  // 2. Replace generic AI clichés and avoided words cleanly
  for (const [re, replacement] of GENERIC_AI_REPLACEMENTS) {
    out = out.replace(re, replacement);
  }

  // 3. Spelling normalization
  if (lexicon.spelling === 'indian' || lexicon.spelling === 'british') {
    for (const [re, rep] of US_TO_INDIAN) {
      out = out.replace(re, rep);
    }
  }

  // 4. Contraction adjustment based on formality nudge or channel target
  const preferCasual = (nudges.formality ?? 0) < 0 || (targets && targets.contractionRate.mean > 0.015);
  if (preferCasual) {
    out = out
      .replace(/\bwe are\b/gi, "we're")
      .replace(/\byou are\b/gi, "you're")
      .replace(/\bit is\b/gi, "it's")
      .replace(/\bdo not\b/gi, "don't")
      .replace(/\bcannot\b/gi, "can't");
  }

  // 5. Split overly long sentences if target calls for punchy rhythm
  if (targets && targets.avgSentenceLength.max <= 14) {
    out = out.replace(/,\s+(and|but|so)\s+/gi, '. ');
  }

  // 6. Clean double spaces and append channel sign-off if configured & missing
  out = out.replace(/[ \t]{2,}/g, ' ').replace(/\s+([.,!?])/g, '$1').trim();
  const signOff = lexicon.signOffs?.[channel];
  if (signOff && !out.toLowerCase().includes(signOff.toLowerCase())) {
    out = `${out}\n\n${signOff}`;
  }

  return out;
}

export function computeWordDiff(original: string, rewritten: string): DiffSegment[] {
  const dmp = new DiffMatchPatch();
  // Word-level tokenization mapped to single characters for clean word diffs
  const wordMap = new Map<string, string>();
  const words: string[] = [];
  const encode = (str: string) => {
    const tokens = str.match(/\S+|\s+/g) || [];
    let chars = '';
    for (const tok of tokens) {
      let ch = wordMap.get(tok);
      if (!ch) {
        ch = String.fromCharCode(0xe000 + words.length);
        wordMap.set(tok, ch);
        words.push(tok);
      }
      chars += ch;
    }
    return chars;
  };

  const a = encode(original);
  const b = encode(rewritten);
  const rawDiffs = dmp.diff_main(a, b, false);
  dmp.diff_cleanupSemantic(rawDiffs);

  return rawDiffs.map(([op, encoded]) => {
    let text = '';
    for (let i = 0; i < encoded.length; i++) {
      text += words[encoded.charCodeAt(i) - 0xe000] || '';
    }
    return {
      type: op === -1 ? 'delete' : op === 1 ? 'insert' : 'equal',
      text,
    };
  });
}

export function computeSentenceDiffs(original: string, rewritten: string): SentenceDiffPair[] {
  const origSents = segmentSentences(original);
  const rewSents = segmentSentences(rewritten);
  const maxLen = Math.max(origSents.length, rewSents.length);
  const pairs: SentenceDiffPair[] = [];

  for (let i = 0; i < maxLen; i++) {
    const o = origSents[i] || '';
    const r = rewSents[i] || '';
    pairs.push({
      index: i,
      original: o,
      rewritten: r,
      diffs: computeWordDiff(o, r),
      changed: o.trim() !== r.trim(),
    });
  }
  return pairs;
}
