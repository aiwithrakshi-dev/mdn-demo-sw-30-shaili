/*!
 * Shaili · Design & developed by mydesignnexus — https://www.mydesignnexus.in/
 * mydesignnexus
 */

import { describe, expect, it } from 'vitest';
import { extractStyleFeatures, aggregateChannelTargets } from '../../../shared/style/features';
import { checkFactsAndSafety } from '../../../shared/style/facts';
import { scoreVoiceDeterministic, computeCalibration } from '../../../shared/style/scoring';
import { basicRewriteText, computeWordDiff } from '../../../shared/style/basicRewrite';
import { computeEmbedding, cosineSimilarity } from '../../../shared/style/embeddings';

describe('Shaili deterministic style engine', () => {
  const samples = [
    'Rain outside, piping hot degree kaapi inside. Namma Basavanagudi counter smells like roasted Chikmagalur peaberry right now.',
    'Fresh Chikmagalur roast at ₹185, banni maga! Drop by our Jayanagar counter before 7 PM.',
    'Two tumblers, one brass davara, zero shortcuts. That is how Basavanagudi wakes up every morning.',
  ];

  const sampleFeatures = samples.map(s => extractStyleFeatures(s));
  const channelTargets = aggregateChannelTargets(sampleFeatures);
  const lexicon = {
    preferredTerms: [{ insteadOf: 'beverage', use: 'kaapi' }],
    avoidWords: ['synergy', 'elevate', 'delve', 'thrilled'],
    signaturePhrases: ['banni maga', 'degree kaapi'],
    scriptPreference: 'latin',
    signOffs: { 'Instagram caption': 'Banni maga' },
    spelling: 'indian' as const,
  };
  const profileForScoring = {
    brandName: 'Kaapi Katte',
    lexicon,
    channelTargets: { 'Instagram caption': channelTargets },
    exemplarVectors: samples.map(s => computeEmbedding(s)),
  };

  it('extracts multilingual features including Kannada and English scripts', () => {
    const enFeat = extractStyleFeatures(samples[0]);
    expect(enFeat.wordCount).toBeGreaterThan(10);
    expect(enFeat.sentenceCount).toBeGreaterThanOrEqual(2);

    const knFeat = extractStyleFeatures('ಮಳೆಗಾಲದ ಸಂಜೆ ಬಿಸಿ ಬಿಸಿ ಅವಲಕ್ಕಿ ಒಗ್ಗರಣೆ ಇದ್ದರೆ ಬೇರೆ ಏನೂ ಬೇಡ. ಚಿಟಿಕೆ ಅರಿಶಿನ ಹಾಕಿ.');
    expect(knFeat.wordCount).toBeGreaterThan(5);
    expect(knFeat.detectedLanguage).toBe('kn');
  });

  it('produces identical deterministic scores on repeated runs', () => {
    const draft = 'We are thrilled to elevate your morning beverage synergy for ₹185 at Basavanagudi.';
    const s1 = scoreVoiceDeterministic(draft, 'Instagram caption', profileForScoring);
    const s2 = scoreVoiceDeterministic(draft, 'Instagram caption', profileForScoring);
    expect(s1.total).toBe(s2.total);
    expect(s1.dimensions).toEqual(s2.dimensions);
    expect(s1.explanations.length).toBeGreaterThan(0);
  });

  it('flags changed prices, dates, or handles in checkFactsAndSafety', () => {
    const orig = 'Visit @kaapikatte on 12 December for our ₹185 roast at https://kaapikatte.example.';
    const okRewrite = 'Drop by @kaapikatte on 12 December for a ₹185 cup — details at https://kaapikatte.example.';
    const badRewrite = 'Drop by @kaapikatte on 15 December for a ₹195 cup — guaranteed best in India!';

    const passRes = checkFactsAndSafety(orig, okRewrite, { trainingSamples: samples });
    expect(passRes.passed).toBe(true);

    const failRes = checkFactsAndSafety(orig, badRewrite, { trainingSamples: samples });
    expect(failRes.passed).toBe(false);
    expect(failRes.issues.length).toBeGreaterThan(0);
  });

  it('runs deterministic basicRewriteText and preserves facts without mydesignnexus leakage', () => {
    const orig = 'We are thrilled to announce our ₹185 Chikmagalur roast in Basavanagudi. Elevate your morning synergy!';
    const out = basicRewriteText(orig, 'Instagram caption', lexicon, channelTargets);
    expect(out).toContain('₹185');
    expect(out.toLowerCase()).not.toContain('mydesignnexus');
    const diffs = computeWordDiff(orig, out);
    expect(diffs.length).toBeGreaterThan(0);
  });

  it('computes meaningful cosine similarity for multilingual embeddings', () => {
    const a = computeEmbedding('Chikmagalur filter coffee in Basavanagudi');
    const b = computeEmbedding('Basavanagudi filter coffee from Chikmagalur');
    const c = computeEmbedding('Rooftop solar kilowatt inverter net metering');
    expect(cosineSimilarity(a, b)).toBeGreaterThan(cosineSimilarity(a, c));
  });

  it('calibrates separation between held-out brand samples and baseline', () => {
    const cal = computeCalibration(
      samples.map(s => ({ text: s, channel: 'Instagram caption' })),
      [
        { text: 'We leverage enterprise synergy to optimize cross-functional deliverables.', channel: 'Instagram caption' },
        { text: 'Quarterly compliance metrics indicate steady operational throughput.', channel: 'Instagram caption' },
      ],
      profileForScoring,
      samples.length
    );
    expect(cal.heldOutMedian).toBeGreaterThan(cal.baselineMedian);
  });
});
