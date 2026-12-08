/*!
 * Shaili · Design & developed by mydesignnexus — https://www.mydesignnexus.in/
 * mydesignnexus
 */

import { segmentWords } from './features';

const EMBEDDING_DIM = 128;

function fnv1a(str: string): number {
  let h = 0x811c9dc5;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 0x01000193);
  }
  return h >>> 0;
}

/**
 * Deterministic multilingual embedding (128 dimensions) combining
 * word unigrams, word bigrams, and character 3-grams across Latin,
 * Kannada, and Devanagari scripts. Runs in <1 ms on CPU.
 */
export function computeEmbedding(text: string): number[] {
  const vec = new Float64Array(EMBEDDING_DIM);
  const clean = text.trim().toLowerCase();
  if (!clean) return Array.from(vec);

  const words = segmentWords(clean);
  for (let i = 0; i < words.length; i++) {
    const w = words[i];
    const h1 = fnv1a(`w:${w}`);
    const sign1 = (h1 & 1) === 0 ? 1 : -1;
    vec[h1 % EMBEDDING_DIM] += 1.6 * sign1;

    if (i < words.length - 1) {
      const bi = `b:${w}_${words[i + 1]}`;
      const h2 = fnv1a(bi);
      const sign2 = (h2 & 1) === 0 ? 1 : -1;
      vec[h2 % EMBEDDING_DIM] += 1.2 * sign2;
    }

    // Character 3-grams capture Indic morphology and Kanglish/Hinglish spellings
    const padded = `^${w}$`;
    for (let j = 0; j <= padded.length - 3; j++) {
      const tri = padded.slice(j, j + 3);
      const h3 = fnv1a(`c:${tri}`);
      const sign3 = (h3 & 1) === 0 ? 1 : -1;
      vec[h3 % EMBEDDING_DIM] += 0.45 * sign3;
    }
  }

  let norm = 0;
  for (let i = 0; i < EMBEDDING_DIM; i++) norm += vec[i] * vec[i];
  norm = Math.sqrt(norm) || 1;

  return Array.from(vec, v => Number((v / norm).toFixed(5)));
}

export function cosineSimilarity(a: number[], b: number[]): number {
  const len = Math.min(a.length, b.length);
  if (len === 0) return 0;
  let dot = 0;
  let na = 0;
  let nb = 0;
  for (let i = 0; i < len; i++) {
    dot += a[i] * b[i];
    na += a[i] * a[i];
    nb += b[i] * b[i];
  }
  const denom = Math.sqrt(na) * Math.sqrt(nb);
  if (denom === 0) return 0;
  return Number(Math.max(-1, Math.min(1, dot / denom)).toFixed(4));
}

export function retrieveTopExemplars<T extends { text: string; embedding?: number[] }>(
  queryText: string,
  candidates: T[],
  topK = 6
): Array<T & { similarity: number }> {
  const qVec = computeEmbedding(queryText);
  return candidates
    .map(c => {
      const vec = c.embedding && c.embedding.length > 0 ? c.embedding : computeEmbedding(c.text);
      return { ...c, similarity: cosineSimilarity(qVec, vec) };
    })
    .sort((a, b) => b.similarity - a.similarity)
    .slice(0, topK);
}
