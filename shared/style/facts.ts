/*!
 * Shaili · Design & developed by mydesignnexus — https://www.mydesignnexus.in/
 * mydesignnexus
 */

import { segmentSentences, segmentWords } from './features';

export interface FactIssue {
  kind:
    | 'missing_number'
    | 'added_number'
    | 'missing_url'
    | 'missing_email'
    | 'missing_handle'
    | 'missing_date'
    | 'missing_entity'
    | 'new_claim'
    | 'sample_copying';
  severity: 'fail' | 'warn';
  message: string;
  span: string;
}

export interface FactCheckResult {
  passed: boolean;
  issues: FactIssue[];
  extractedFacts: {
    numbers: string[];
    urls: string[];
    emails: string[];
    handles: string[];
    dates: string[];
    entities: string[];
  };
}

const URL_RE = /https?:\/\/[^\s)>,]+/gi;
const EMAIL_RE = /[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}/g;
const HANDLE_RE = /@[A-Za-z0-9_.-]+/g;
const NUMBER_RE = /(?:₹|Rs\.?|\$|€|£)?\s?\d[\d,]*(?:\.\d+)?%?(?:\s?(?:kW|MW|km|kg|g|ml|L|hrs?|mins?|days?|months?|years?|lakhs?|crores?))?/gi;
const DATE_RE = /\b(?:\d{1,2}[/-]\d{1,2}[/-]\d{2,4}|\d{1,2}\s+(?:Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)[a-z]*(?:\s+\d{4})?|(?:Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)[a-z]*\s+\d{1,2}(?:,?\s+\d{4})?|\d{1,2}:\d{2}\s?(?:AM|PM|am|pm)?)\b/g;

const CLAIM_RE = /\b(guaranteed|100%\s+safe|clinically\s+proven|world['’]s\s+best|#1|number\s+one|miracle|cures?|zero\s+risk|legally\s+binding|instant\s+results|best\s+in\s+the\s+world|never\s+fails)\b/gi;

const COMMON_SENTENCE_STARTERS = new Set([
  'The', 'This', 'That', 'These', 'Those', 'We', 'Our', 'You', 'Your', 'They', 'Their',
  'It', 'If', 'When', 'Where', 'Why', 'How', 'What', 'Who', 'Here', 'There', 'Now',
  'Today', 'Tomorrow', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday',
  'Good', 'Great', 'New', 'Fresh', 'Every', 'All', 'Some', 'Many', 'Most', 'Just', 'Only',
  'From', 'For', 'With', 'Without', 'Before', 'After', 'Because', 'While', 'Ready', 'Meet',
  'Try', 'See', 'Get', 'Make', 'Come', 'Drop', 'Order', 'Call', 'Visit', 'Read', 'Start',
]);

function normalizeNumber(raw: string): string {
  return raw.replace(/\s+/g, '').replace(/,/g, '').toLowerCase();
}

function extractNumbers(text: string): string[] {
  const withoutUrlsEmails = text.replace(URL_RE, ' ').replace(EMAIL_RE, ' ');
  const raw = withoutUrlsEmails.match(NUMBER_RE) || [];
  return Array.from(new Set(raw.map(s => s.trim()).filter(s => /\d/.test(s))));
}

function extractEntities(text: string, brandGlossary: string[] = []): string[] {
  const entities = new Set<string>();
  const sentences = segmentSentences(text);
  for (const sent of sentences) {
    const tokens = sent.match(/\b[A-Z][a-zA-Z]{2,}(?:\s+[A-Z][a-zA-Z]{2,})*\b/g) || [];
    for (const tok of tokens) {
      if (sent.startsWith(tok) && COMMON_SENTENCE_STARTERS.has(tok.split(' ')[0])) continue;
      if (COMMON_SENTENCE_STARTERS.has(tok)) continue;
      entities.add(tok);
    }
  }
  for (const term of brandGlossary) {
    if (term.trim() && text.toLowerCase().includes(term.toLowerCase())) {
      entities.add(term);
    }
  }
  return Array.from(entities);
}

function findCopiedRun(rewrite: string, samples: string[], minWords = 12): string | null {
  const rWords = segmentWords(rewrite).map(w => w.toLowerCase());
  if (rWords.length < minWords) return null;
  for (const sample of samples) {
    const sText = segmentWords(sample).map(w => w.toLowerCase()).join(' ');
    for (let i = 0; i <= rWords.length - minWords; i++) {
      const phrase = rWords.slice(i, i + minWords).join(' ');
      if (sText.includes(phrase)) {
        return phrase;
      }
    }
  }
  return null;
}

export function checkFactsAndSafety(
  draft: string,
  rewrite: string,
  options: {
    brandGlossary?: string[];
    requiredHashtags?: string[];
    trainingSamples?: string[];
  } = {}
): FactCheckResult {
  const issues: FactIssue[] = [];

  const draftUrls = Array.from(new Set(draft.match(URL_RE) || []));
  const draftEmails = Array.from(new Set(draft.match(EMAIL_RE) || []));
  const draftHandles = Array.from(
    new Set((draft.replace(EMAIL_RE, ' ').match(HANDLE_RE) || []))
  );
  const draftDates = Array.from(new Set(draft.match(DATE_RE) || []));
  const draftNumbers = extractNumbers(draft);
  const rewriteNumbers = extractNumbers(rewrite);
  const draftEntities = extractEntities(draft, options.brandGlossary);

  const rewriteLower = rewrite.toLowerCase();

  for (const url of draftUrls) {
    if (!rewrite.includes(url)) {
      issues.push({
        kind: 'missing_url',
        severity: 'fail',
        message: `Link "${url}" from the draft is missing or changed.`,
        span: url,
      });
    }
  }

  for (const email of draftEmails) {
    if (!rewriteLower.includes(email.toLowerCase())) {
      issues.push({
        kind: 'missing_email',
        severity: 'fail',
        message: `Email "${email}" from the draft is missing.`,
        span: email,
      });
    }
  }

  for (const handle of draftHandles) {
    if (!rewriteLower.includes(handle.toLowerCase())) {
      issues.push({
        kind: 'missing_handle',
        severity: 'fail',
        message: `Handle "${handle}" from the draft is missing.`,
        span: handle,
      });
    }
  }

  for (const date of draftDates) {
    if (!rewriteLower.includes(date.toLowerCase())) {
      issues.push({
        kind: 'missing_date',
        severity: 'fail',
        message: `Date or time "${date}" from the draft was altered or dropped.`,
        span: date,
      });
    }
  }

  const normRewriteNums = new Set(rewriteNumbers.map(normalizeNumber));
  const normDraftNums = new Set(draftNumbers.map(normalizeNumber));

  for (const num of draftNumbers) {
    const norm = normalizeNumber(num);
    // Also check if digits alone appear unchanged
    const digitsOnly = norm.replace(/[^0-9.]/g, '');
    const present =
      normRewriteNums.has(norm) ||
      (digitsOnly.length > 0 && Array.from(normRewriteNums).some(rn => rn.includes(digitsOnly)));
    if (!present) {
      issues.push({
        kind: 'missing_number',
        severity: 'fail',
        message: `Number or price "${num}" from the draft is missing or altered.`,
        span: num,
      });
    }
  }

  for (const num of rewriteNumbers) {
    const norm = normalizeNumber(num);
    const digitsOnly = norm.replace(/[^0-9.]/g, '');
    const existed =
      normDraftNums.has(norm) ||
      (digitsOnly.length > 0 && Array.from(normDraftNums).some(dn => dn.includes(digitsOnly)));
    if (!existed) {
      issues.push({
        kind: 'added_number',
        severity: 'fail',
        message: `New number "${num}" was added that did not exist in the draft.`,
        span: num,
      });
    }
  }

  for (const entity of draftEntities) {
    if (!rewriteLower.includes(entity.toLowerCase())) {
      issues.push({
        kind: 'missing_entity',
        severity: 'fail',
        message: `Name "${entity}" from the draft is missing.`,
        span: entity,
      });
    }
  }

  // New claims not in draft
  const draftClaims = new Set((draft.match(CLAIM_RE) || []).map(c => c.toLowerCase()));
  const rewriteClaims = rewrite.match(CLAIM_RE) || [];
  for (const claim of rewriteClaims) {
    if (!draftClaims.has(claim.toLowerCase())) {
      issues.push({
        kind: 'new_claim',
        severity: 'warn',
        message: `New claim or superlative "${claim}" was not in the original draft.`,
        span: claim,
      });
    }
  }

  // Copying >= 12 consecutive words from any sample
  if (options.trainingSamples && options.trainingSamples.length > 0) {
    const copied = findCopiedRun(rewrite, options.trainingSamples, 12);
    if (copied) {
      issues.push({
        kind: 'sample_copying',
        severity: 'fail',
        message: `Rewrite copies 12+ consecutive words from an existing brand sample.`,
        span: copied,
      });
    }
  }

  const passed = !issues.some(i => i.severity === 'fail');

  return {
    passed,
    issues,
    extractedFacts: {
      numbers: draftNumbers,
      urls: draftUrls,
      emails: draftEmails,
      handles: draftHandles,
      dates: draftDates,
      entities: draftEntities,
    },
  };
}
