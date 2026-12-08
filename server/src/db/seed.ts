/*!
 * Shaili · Design & developed by mydesignnexus — https://www.mydesignnexus.in/
 * mydesignnexus
 */

import 'dotenv/config';
import fs from 'node:fs';
import path from 'node:path';
import { eq, inArray } from 'drizzle-orm';
import { getDb } from '../../db';
import {
  apiKeys,
  auditLog,
  baselineCorpus,
  brands,
  feedbackItems,
  jobRuns,
  memberships,
  notifications,
  outbox,
  plans,
  profileReviews,
  rewrites,
  sampleEmbeddings,
  sampleFeatures,
  scores,
  statements,
  trainingExports,
  users,
  videos,
  voiceProfiles,
  voiceSamples,
  webhooksOut,
  workspaces,
  usageEvents,
} from '../../../drizzle/schema';
import { hashPassword, sha256 } from '../domain/auth';
import { extractStyleFeatures } from '../../../shared/style/features';
import { computeEmbedding } from '../../../shared/style/embeddings';
import { buildVoiceProfileFromSamples } from '../domain/profileBuilder';
import { scoreVoiceDeterministic, type VoiceLexicon } from '../../../shared/style/scoring';
import { checkFactsAndSafety } from '../../../shared/style/facts';
import { computeSentenceDiffs, computeWordDiff } from '../../../shared/style/basicRewrite';

const FIXTURES_DIR = path.resolve(import.meta.dirname, '../../../examples/voices');

function readFixture<T>(filename: string): T {
  return JSON.parse(fs.readFileSync(path.join(FIXTURES_DIR, filename), 'utf-8')) as T;
}

export async function seedDemoData(options: { resetDemo?: boolean } = {}) {
  const db = await getDb();
  if (!db) throw new Error('Database not available for seeding');

  console.log('[seed] Starting Shaili seed (resetDemo=%s)...', Boolean(options.resetDemo));

  // 1. Seed Plans (idempotent)
  const planDefs = [
    {
      code: 'creator',
      name: 'Solo Creator',
      maxBrands: 3,
      wordsPerMonth: 100000,
      apiCallsPerMinute: 30,
      description: 'For independent writers and creators managing their own voice.',
    },
    {
      code: 'agency',
      name: 'Agency Studio',
      maxBrands: 15,
      wordsPerMonth: 750000,
      apiCallsPerMinute: 120,
      description: 'For agencies managing multiple client brands, reviewers, API keys, and MCP.',
    },
    {
      code: 'enterprise',
      name: 'Enterprise Newsroom',
      maxBrands: 60,
      wordsPerMonth: 3000000,
      apiCallsPerMinute: 300,
      description: 'High-volume editorial teams with self-hosted models and custom quotas.',
    },
  ];

  for (const p of planDefs) {
    const existing = await db.select().from(plans).where(eq(plans.code, p.code)).limit(1);
    if (existing.length === 0) {
      await db.insert(plans).values(p);
    }
  }
  const allPlans = await db.select().from(plans);
  const agencyPlan = allPlans.find(p => p.code === 'agency')!;
  const creatorPlan = allPlans.find(p => p.code === 'creator')!;

  // 2. Seed Baseline Corpus (400 generic AI texts) if empty
  const baselineFixtures = readFixture<Array<{ language: string; channel: string; text: string }>>(
    'baseline-corpus.json'
  );
  const existingBaseline = await db.select().from(baselineCorpus).limit(1);
  if (existingBaseline.length === 0) {
    const rows = baselineFixtures.map(b => ({
      language: b.language,
      channel: b.channel,
      text: b.text,
      wordCount: b.text.split(/\s+/).filter(Boolean).length,
    }));
    for (let i = 0; i < rows.length; i += 100) {
      await db.insert(baselineCorpus).values(rows.slice(i, i + 100));
    }
    console.log('[seed] Inserted %d baseline corpus rows.', rows.length);
  }

  // 3. Check if demo workspaces exist
  const existingDemoWs = await db
    .select()
    .from(workspaces)
    .where(inArray(workspaces.slug, ['hoovu-creative', 'ananya-writes']));

  if (existingDemoWs.length > 0 && !options.resetDemo) {
    console.log('[seed] Demo workspaces already exist; skipping destructive reseed.');
    return { status: 'already_seeded' };
  }

  // Clean only demo workspaces when resetting
  if (existingDemoWs.length > 0 && options.resetDemo) {
    const wsIds = existingDemoWs.map(w => w.id);
    await db.delete(feedbackItems).where(inArray(feedbackItems.workspaceId, wsIds));
    await db.delete(trainingExports).where(inArray(trainingExports.workspaceId, wsIds));
    await db.delete(rewrites).where(inArray(rewrites.workspaceId, wsIds));
    await db.delete(scores).where(inArray(scores.workspaceId, wsIds));
    await db.delete(profileReviews).where(inArray(profileReviews.workspaceId, wsIds));
    await db.delete(voiceProfiles).where(inArray(voiceProfiles.workspaceId, wsIds));
    await db.delete(sampleFeatures).where(inArray(sampleFeatures.workspaceId, wsIds));
    await db.delete(sampleEmbeddings).where(inArray(sampleEmbeddings.workspaceId, wsIds));
    await db.delete(voiceSamples).where(inArray(voiceSamples.workspaceId, wsIds));
    await db.delete(brands).where(inArray(brands.workspaceId, wsIds));
    await db.delete(apiKeys).where(inArray(apiKeys.workspaceId, wsIds));
    await db.delete(webhooksOut).where(inArray(webhooksOut.workspaceId, wsIds));
    await db.delete(usageEvents).where(inArray(usageEvents.workspaceId, wsIds));
    await db.delete(statements).where(inArray(statements.workspaceId, wsIds));
    await db.delete(notifications).where(inArray(notifications.workspaceId, wsIds));
    await db.delete(memberships).where(inArray(memberships.workspaceId, wsIds));
    await db.delete(workspaces).where(inArray(workspaces.id, wsIds));
  }

  // 4. Seed Demo Users (password: Demo@12345)
  const demoPasswordHash = await hashPassword('Demo@12345');
  const userDefs = [
    { email: 'owner@hoovu.demo', name: 'Kavya Nair', isPlatformAdmin: false },
    { email: 'editor@hoovu.demo', name: 'Rohan Deshpande', isPlatformAdmin: false },
    { email: 'reviewer@kaapikatte.demo', name: 'Deepa Hegde', isPlatformAdmin: false },
    { email: 'dev@hoovu.demo', name: 'Arjun Kulkarni', isPlatformAdmin: false },
    { email: 'ananya@ananya.demo', name: 'Ananya Rao', isPlatformAdmin: false },
    { email: 'admin@shaili.demo', name: 'Shaili Platform Admin', isPlatformAdmin: true },
  ];

  const userByEmail = new Map<string, number>();
  for (const u of userDefs) {
    const existing = await db.select().from(users).where(eq(users.email, u.email)).limit(1);
    if (existing.length > 0) {
      await db
        .update(users)
        .set({
          name: u.name,
          passwordHash: demoPasswordHash,
          isPlatformAdmin: u.isPlatformAdmin,
          role: u.isPlatformAdmin ? 'admin' : 'user',
          failedLoginAttempts: 0,
          lockedUntil: null,
        })
        .where(eq(users.id, existing[0].id));
      userByEmail.set(u.email, existing[0].id);
    } else {
      const [inserted] = await db
        .insert(users)
        .values({
          email: u.email,
          name: u.name,
          passwordHash: demoPasswordHash,
          loginMethod: 'password',
          role: u.isPlatformAdmin ? 'admin' : 'user',
          isPlatformAdmin: u.isPlatformAdmin,
        })
        .$returningId();
      userByEmail.set(u.email, inserted.id);
    }
  }

  // 5. Create Demo Workspaces
  const [hoovuWs] = await db
    .insert(workspaces)
    .values({
      slug: 'hoovu-creative',
      name: 'Hoovu Creative (demo)',
      city: 'Bengaluru',
      isDemo: true,
      planId: agencyPlan.id,
      scoreBands: { onVoice: 80, close: 65, drifting: 50 },
      settings: { defaultModelMode: 'builtin', watermarkText: 'mydesignnexus' },
    })
    .$returningId();

  const [ananyaWs] = await db
    .insert(workspaces)
    .values({
      slug: 'ananya-writes',
      name: 'Ananya Writes (demo)',
      city: 'Bengaluru',
      isDemo: true,
      planId: creatorPlan.id,
      scoreBands: { onVoice: 80, close: 65, drifting: 50 },
      settings: { defaultModelMode: 'builtin', watermarkText: 'mydesignnexus' },
    })
    .$returningId();

  // 6. Seed 4 Brands in Hoovu Creative + 1 Brand in Ananya Writes
  const brandSpecs: Array<{
    workspaceId: number;
    slug: string;
    name: string;
    description: string;
    kind: 'brand' | 'personal';
    consent: any;
    channels: string[];
    languages: string[];
    fixtureFile: string;
    lexicon: Partial<VoiceLexicon>;
    hasDraftInReview?: boolean;
  }> = [
    {
      workspaceId: hoovuWs.id,
      slug: 'kaapi-katte',
      name: 'Kaapi Katte',
      description: 'Filter-coffee chain in Basavanagudi & Indiranagar. Playful Kanglish, short lines, one coffee emoji, decoction puns.',
      kind: 'brand',
      consent: null,
      channels: ['Instagram caption', 'WhatsApp broadcast'],
      languages: ['kanglish', 'en'],
      fixtureFile: 'kaapi-katte.json',
      lexicon: {
        signaturePhrases: ['filter kaapi', 'brass-filter decoction', 'namma', 'banni maga', 'sakkath'],
        preferredTerms: [
          { use: 'filter kaapi', insteadOf: 'coffee beverage' },
          { use: 'decoction', insteadOf: 'brew extract' },
          { use: 'maga', insteadOf: 'guys' },
        ],
        avoidWords: ['elevate', 'delve', 'unlock', 'artisan experience', 'synergy', 'guys'],
        spelling: 'indian',
        scriptPreference: 'Latin Kanglish with natural Kannada words',
        signOffs: { 'Instagram caption': 'Banni, first pour is hot ☕', 'WhatsApp broadcast': 'Reply to reserve your fresh pack ☕' },
      },
      hasDraftInReview: true,
    },
    {
      workspaceId: hoovuWs.id,
      slug: 'vruksha-solar',
      name: 'Vruksha Solar',
      description: 'B2B commercial rooftop solar EPC. Crisp Indian English, numbers first, zero hype words.',
      kind: 'brand',
      consent: null,
      channels: ['LinkedIn post', 'Sales email'],
      languages: ['en'],
      fixtureFile: 'vruksha-solar.json',
      lexicon: {
        signaturePhrases: ['payback', 'net metering', 'kWh per kWp', 'BESCOM'],
        preferredTerms: [
          { use: 'generation', insteadOf: 'energy magic' },
          { use: 'payback', insteadOf: 'ROI journey' },
        ],
        avoidWords: ['elevate', 'game-changer', 'revolutionary', 'unlock', 'delve', 'synergy'],
        spelling: 'indian',
        scriptPreference: 'Crisp Indian English (lakhs, kW, ₹)',
        signOffs: { 'Sales email': 'Regards,\nVruksha Solar Engineering' },
      },
    },
    {
      workspaceId: hoovuWs.id,
      slug: 'ranga-silks',
      name: 'Ranga Silks',
      description: 'Heritage Mysuru saree house. Warm, unhurried sensory detail, Kannada phrases, zero slang.',
      kind: 'brand',
      consent: null,
      channels: ['Instagram caption', 'Festival email'],
      languages: ['en', 'kn'],
      fixtureFile: 'ranga-silks.json',
      lexicon: {
        signaturePhrases: ['handloom', 'pure mulberry', 'namma parampara', 'Namaskara', 'Silk Mark'],
        preferredTerms: [
          { use: 'drape', insteadOf: 'outfit' },
          { use: 'weavers', insteadOf: 'manufacturers' },
        ],
        avoidWords: ['elevate', 'vibe', 'slay', 'lit', 'unlock', 'guys', 'delve'],
        spelling: 'indian',
        scriptPreference: 'Warm English with dignified Kannada phrases',
        signOffs: { 'Festival email': 'With warmth,\nRanga Silks, Mysuru' },
      },
    },
    {
      workspaceId: hoovuWs.id,
      slug: 'chef-lakshmi',
      name: "Chef Lakshmi's Kitchen Notes",
      description: 'Personal voice (consent recorded). Chatty English & Kannada recipe notes measured in cups and "a pinch", with family stories.',
      kind: 'personal',
      consent: {
        confirmed: true,
        confirmedBy: 'Lakshmi Subramanian (via Kavya Nair)',
        confirmedAt: new Date(Date.now() - 30 * 86400_000).toISOString(),
        statement: 'This is my own writing, or I have the author’s written permission.',
      },
      channels: ['Newsletter', 'YouTube script'],
      languages: ['en', 'kn'],
      fixtureFile: 'chef-lakshmi.json',
      lexicon: {
        signaturePhrases: ['a pinch of', 'Amma always said', 'cast-iron tawa', 'warm ghee'],
        preferredTerms: [
          { use: 'a pinch', insteadOf: '0.5 grams' },
          { use: 'cup', insteadOf: '240 ml' },
        ],
        avoidWords: ['elevate', 'culinary mastery', 'delve', 'unlock', 'hack'],
        spelling: 'indian',
        scriptPreference: 'English and Kannada script recipes',
        signOffs: {},
      },
    },
    {
      workspaceId: ananyaWs.id,
      slug: 'ananya-essays',
      name: 'Ananya Rao Essays',
      description: 'Solo creator’s personal editorial voice (consent recorded). Sparse, reflective essays on writing and craft.',
      kind: 'personal',
      consent: {
        confirmed: true,
        confirmedBy: 'Ananya Rao',
        confirmedAt: new Date(Date.now() - 20 * 86400_000).toISOString(),
        statement: 'This is my own writing, or I have the author’s written permission.',
      },
      channels: ['Newsletter', 'Blog post'],
      languages: ['en'],
      fixtureFile: 'ananya-writes.json',
      lexicon: {
        signaturePhrases: ['red pen', 'plain speech', 'honest essay'],
        preferredTerms: [],
        avoidWords: ['elevate', 'delve', 'unlock', 'thought leadership', 'synergy'],
        spelling: 'indian',
        scriptPreference: 'Plain English',
        signOffs: {},
      },
    },
  ];

  const brandIdBySlug = new Map<string, number>();
  const profileByBrandSlug = new Map<string, any>();

  for (const spec of brandSpecs) {
    const [b] = await db
      .insert(brands)
      .values({
        workspaceId: spec.workspaceId,
        slug: spec.slug,
        name: spec.name,
        description: spec.description,
        kind: spec.kind,
        consent: spec.consent,
        channels: spec.channels,
        languages: spec.languages,
        modelMode: 'builtin',
      })
      .$returningId();
    brandIdBySlug.set(spec.slug, b.id);

    const fixtureSamples = readFixture<Array<{ text: string; channel: string; daysAgo: number }>>(
      spec.fixtureFile
    );

    const insertedSamples: Array<{
      id: number;
      text: string;
      channel: string;
      holdout: boolean;
      excluded: boolean;
      features: any;
      embedding: number[];
    }> = [];

    for (let i = 0; i < fixtureSamples.length; i++) {
      const fsamp = fixtureSamples[i];
      const features = extractStyleFeatures(fsamp.text);
      const embedding = computeEmbedding(fsamp.text);
      const holdout = i % 5 === 4; // stratified 20% holdout
      const [sRow] = await db
        .insert(voiceSamples)
        .values({
          workspaceId: spec.workspaceId,
          brandId: b.id,
          channel: fsamp.channel,
          language: features.detectedLanguage,
          script: features.detectedScript,
          text: fsamp.text,
          wordCount: features.wordCount,
          source: 'csv',
          publishedAt: new Date(Date.now() - fsamp.daysAgo * 86400_000),
          holdout,
          excluded: false,
          sha256: sha256(`${spec.slug}:${i}:${fsamp.text}`),
        })
        .$returningId();

      await db.insert(sampleFeatures).values({
        workspaceId: spec.workspaceId,
        sampleId: sRow.id,
        features: features as unknown as Record<string, unknown>,
      });
      await db.insert(sampleEmbeddings).values({
        workspaceId: spec.workspaceId,
        sampleId: sRow.id,
        vector: embedding,
      });

      insertedSamples.push({
        id: sRow.id,
        text: fsamp.text,
        channel: fsamp.channel,
        holdout,
        excluded: false,
        features,
        embedding,
      });
    }

    const built = await buildVoiceProfileFromSamples({
      brandName: spec.name,
      samples: insertedSamples,
      baselineSamples: baselineFixtures,
      existingLexicon: spec.lexicon,
      useLLM: false,
    });

    const ownerId =
      spec.workspaceId === hoovuWs.id
        ? userByEmail.get('owner@hoovu.demo')!
        : userByEmail.get('ananya@ananya.demo')!;

    const [prof] = await db
      .insert(voiceProfiles)
      .values({
        workspaceId: spec.workspaceId,
        brandId: b.id,
        version: 1,
        status: 'approved',
        traits: built.traits,
        lexicon: built.lexicon,
        channelTargets: built.channelTargets,
        calibration: built.calibration,
        confidence: built.confidence,
        builtFromSampleIds: built.builtFromSampleIds,
        approvedBy: ownerId,
        approvedAt: new Date(Date.now() - 10 * 86400_000),
        notes: 'Initial approved voice profile built from 60 real brand samples.',
      })
      .$returningId();

    await db.update(brands).set({ activeProfileId: prof.id }).where(eq(brands.id, b.id));
    profileByBrandSlug.set(spec.slug, {
      profileId: prof.id,
      version: 1,
      brandId: b.id,
      brandName: spec.name,
      lexicon: built.lexicon,
      channelTargets: built.channelTargets,
      exemplarVectors: insertedSamples.filter(s => !s.holdout).map(s => s.embedding),
    });

    // Add a v2 draft in review for Kaapi Katte
    if (spec.hasDraftInReview) {
      await db.insert(voiceProfiles).values({
        workspaceId: spec.workspaceId,
        brandId: b.id,
        version: 2,
        status: 'in_review',
        traits: built.traits,
        lexicon: {
          ...built.lexicon,
          signaturePhrases: [...built.lexicon.signaturePhrases, 'davara foam'],
        },
        channelTargets: built.channelTargets,
        calibration: built.calibration,
        confidence: built.confidence,
        builtFromSampleIds: built.builtFromSampleIds,
        notes: 'Added "davara foam" to signature phrases after September campaign feedback.',
      });
    }
  }

  // 7. Create Memberships (Reviewer limited strictly to Kaapi Katte!)
  const kaapiId = brandIdBySlug.get('kaapi-katte')!;
  await db.insert(memberships).values([
    { workspaceId: hoovuWs.id, userId: userByEmail.get('owner@hoovu.demo')!, role: 'owner', brandIds: [] },
    { workspaceId: hoovuWs.id, userId: userByEmail.get('editor@hoovu.demo')!, role: 'editor', brandIds: [] },
    {
      workspaceId: hoovuWs.id,
      userId: userByEmail.get('reviewer@kaapikatte.demo')!,
      role: 'reviewer',
      brandIds: [kaapiId],
    },
    { workspaceId: hoovuWs.id, userId: userByEmail.get('dev@hoovu.demo')!, role: 'developer', brandIds: [] },
    { workspaceId: ananyaWs.id, userId: userByEmail.get('ananya@ananya.demo')!, role: 'owner', brandIds: [] },
  ]);

  // 8. Seed Rewrites, Feedback, Scores, API Keys, Webhooks, Usage & Statements for Hoovu Creative
  const sampleRewritePairs = [
    {
      slug: 'kaapi-katte',
      channel: 'Instagram caption',
      draft: 'We are thrilled to announce that our new Chikmagalur roast is now available for ₹185 at our Basavanagudi outlet. Elevate your morning coffee experience today!',
      final: 'Fresh Chikmagalur roast just landed at namma Basavanagudi counter for ₹185. Skip the watery stuff and grab a real decoction pack, maga ☕',
      mode: 'builtin' as const,
      status: 'accepted' as const,
    },
    {
      slug: 'vruksha-solar',
      channel: 'LinkedIn post',
      draft: 'Unlock seamless energy synergy! Our revolutionary 150 kW solar plant in Peenya is a true game-changer that saves ₹1.6 lakh every month.',
      final: 'A 150 kW rooftop array in Peenya cut our client’s BESCOM bill by ₹1.6 lakh a month. Payback stands at 3.3 years at commercial tariff.',
      mode: 'builtin' as const,
      status: 'edited' as const,
    },
    {
      slug: 'ranga-silks',
      channel: 'Instagram caption',
      draft: 'Hey guys! Check out our super lit Mysuru silk sarees for Dasara. Elevate your festive vibe starting at ₹14,500!',
      final: 'Our weavers have taken twelve pure-mulberry Mysuru silks off the loom for Dasara, starting at ₹14,500. Unhurried zari, woven in Mysuru.',
      mode: 'builtin' as const,
      status: 'accepted' as const,
    },
    {
      slug: 'chef-lakshmi',
      channel: 'Newsletter',
      draft: 'Delve into culinary mastery with this easy hack for ragi rotti using 2 cups ragi flour and 1 onion.',
      final: 'When it drizzles in Malleshwaram, out comes the cast-iron tawa. Take 2 cups ragi flour, 1 chopped onion, and a pinch of salt — knead it soft.',
      mode: 'basic' as const,
      status: 'edited' as const,
    },
  ];

  const editorId = userByEmail.get('editor@hoovu.demo')!;
  const ownerId = userByEmail.get('owner@hoovu.demo')!;
  const devId = userByEmail.get('dev@hoovu.demo')!;

  const insertedRewriteIds: Array<{ id: number; brandId: number; status: string }> = [];
  for (let i = 0; i < 24; i++) {
    const p = sampleRewritePairs[i % sampleRewritePairs.length];
    const prof = profileByBrandSlug.get(p.slug);
    const sc = scoreVoiceDeterministic(p.final, p.channel, prof);
    const fc = checkFactsAndSafety(p.draft, p.final, { brandGlossary: [prof.brandName] });
    const [rw] = await db
      .insert(rewrites)
      .values({
        workspaceId: hoovuWs.id,
        brandId: prof.brandId,
        userId: editorId,
        profileVersion: 1,
        channel: p.channel,
        inputText: p.draft,
        options: { length: 0, energy: 0, formality: 0 },
        writeMode: p.mode,
        model: p.mode === 'builtin' ? 'manus-builtin-llm' : 'shaili-rules-v1',
        variants: [
          {
            index: 0,
            label: 'Balanced',
            text: p.final,
            score: sc,
            factCheck: fc,
            wordDiff: computeWordDiff(p.draft, p.final),
            sentenceDiffs: computeSentenceDiffs(p.draft, p.final),
          },
        ],
        chosenVariant: 0,
        finalText: p.final,
        status: p.status,
        wordsIn: p.draft.split(/\s+/).length,
        wordsOut: p.final.split(/\s+/).length,
        latencyMs: 680 + (i % 5) * 120,
        source: (['app', 'api', 'mcp', 'extension'] as const)[i % 4],
        createdAt: new Date(Date.now() - i * 18 * 3600_000),
      })
      .$returningId();

    insertedRewriteIds.push({ id: rw.id, brandId: prof.brandId, status: p.status });

    await db.insert(scores).values({
      workspaceId: hoovuWs.id,
      brandId: prof.brandId,
      profileVersion: 1,
      channel: p.channel,
      textSha256: sha256(p.final),
      sampleSnippet: p.final.slice(0, 140),
      total: sc.total,
      band: sc.band,
      dimensions: sc.dimensions,
      explanations: sc.explanations,
      source: (['app', 'api', 'mcp', 'extension'] as const)[i % 4],
      createdAt: new Date(Date.now() - i * 18 * 3600_000),
    });
  }

  // Pending & approved feedback items
  for (let i = 0; i < 8; i++) {
    const rw = insertedRewriteIds[i];
    await db.insert(feedbackItems).values({
      workspaceId: hoovuWs.id,
      brandId: rw.brandId,
      rewriteId: rw.id,
      kind: rw.status === 'edited' ? 'edited' : 'accepted',
      status: i < 5 ? 'pending' : 'approved',
      reviewerId: i < 5 ? null : ownerId,
      reviewedAt: i < 5 ? null : new Date(Date.now() - 2 * 86400_000),
    });
  }

  // Seed 2 training exports
  await db.insert(trainingExports).values([
    {
      workspaceId: hoovuWs.id,
      brandId: kaapiId,
      filePath: '/api/v1/training-exports/kaapi-katte-v1.jsonl',
      pairs: 42,
      createdBy: ownerId,
    },
    {
      workspaceId: hoovuWs.id,
      brandId: brandIdBySlug.get('vruksha-solar')!,
      filePath: '/api/v1/training-exports/vruksha-solar-v1.jsonl',
      pairs: 38,
      createdBy: ownerId,
    },
  ]);

  // Seed Demo API Key (known demo key for docs/testing: sh_live_hoovu_demo_key_2026)
  const demoKeyRaw = 'sh_live_hoovu_demo_key_2026';
  const [apiKeyRow] = await db
    .insert(apiKeys)
    .values({
      workspaceId: hoovuWs.id,
      name: 'Agency CMS & MCP Pipeline',
      prefix: 'sh_live_hoovu',
      lastFour: '2026',
      keyHash: sha256(demoKeyRaw),
      scopes: ['rewrite', 'score', 'brands', 'mcp'],
      brandIds: [],
      createdBy: devId,
      lastUsedAt: new Date(Date.now() - 2 * 3600_000),
    })
    .$returningId();

  // Seed Webhook
  await db.insert(webhooksOut).values({
    workspaceId: hoovuWs.id,
    url: 'https://hooks.hoovu-creative.example/shaili-events',
    secret: 'whsec_demo_hoovu_hmac_secret',
    events: ['profile.approved', 'rewrite.accepted', 'usage.80_percent'],
    active: true,
  });

  // Seed 45 days of usage events
  const hoovuBrandIds = [
    brandIdBySlug.get('kaapi-katte')!,
    brandIdBySlug.get('vruksha-solar')!,
    brandIdBySlug.get('ranga-silks')!,
    brandIdBySlug.get('chef-lakshmi')!,
  ];
  const usageRows = [];
  for (let d = 0; d < 45; d++) {
    const bId = hoovuBrandIds[d % hoovuBrandIds.length];
    const src = (['app', 'api', 'mcp', 'extension', 'docs'] as const)[d % 5];
    usageRows.push({
      workspaceId: hoovuWs.id,
      brandId: bId,
      userId: src === 'app' ? editorId : null,
      apiKeyId: src === 'api' || src === 'mcp' ? apiKeyRow.id : null,
      channel: ['Instagram caption', 'LinkedIn post', 'WhatsApp broadcast', 'Sales email'][d % 4],
      words: 1450 + ((d * 317) % 2400),
      calls: 12 + (d % 19),
      source: src,
      createdAt: new Date(Date.now() - d * 86400_000),
    });
  }
  await db.insert(usageEvents).values(usageRows);

  // Seed Statements
  const nowDate = new Date();
  const curMonth = `${nowDate.getFullYear()}-${String(nowDate.getMonth() + 1).padStart(2, '0')}`;
  const prevDate = new Date(nowDate.getFullYear(), nowDate.getMonth() - 1, 1);
  const prevMonth = `${prevDate.getFullYear()}-${String(prevDate.getMonth() + 1).padStart(2, '0')}`;

  await db.insert(statements).values([
    {
      workspaceId: hoovuWs.id,
      periodMonth: curMonth,
      totalWords: 84620,
      totalCalls: 612,
      quotaWords: 750000,
      breakdown: {
        'Kaapi Katte': 29400,
        'Vruksha Solar': 24100,
        'Ranga Silks': 19820,
        "Chef Lakshmi's Kitchen Notes": 11300,
      },
    },
    {
      workspaceId: hoovuWs.id,
      periodMonth: prevMonth,
      totalWords: 112400,
      totalCalls: 845,
      quotaWords: 750000,
      breakdown: {
        'Kaapi Katte': 38200,
        'Vruksha Solar': 34100,
        'Ranga Silks': 25900,
        "Chef Lakshmi's Kitchen Notes": 14200,
      },
    },
  ]);

  // Seed Notifications, Job Runs, Audit Log
  await db.insert(notifications).values([
    {
      workspaceId: hoovuWs.id,
      title: 'Kaapi Katte v2 profile waiting for review',
      body: 'Rohan Deshpande submitted profile v2 with updated signature phrases.',
      href: `/app/brands/${kaapiId}/profile`,
    },
    {
      workspaceId: hoovuWs.id,
      title: '5 feedback edits ready to approve',
      body: 'Approve edited rewrites so they join the next profile build.',
      href: '/app/review',
    },
  ]);

  await db.insert(jobRuns).values([
    { jobName: 'usage-rollup', status: 'ok', durationMs: 142, summary: 'Rolled up 45 days of usage events.' },
    { jobName: 'profile-calibration', status: 'ok', durationMs: 318, summary: 'Calibrated 5 brand profiles against 400 baseline texts.' },
    { jobName: 'link-code-cleanup', status: 'ok', durationMs: 24, summary: 'Cleaned expired extension link codes.' },
  ]);

  await db.insert(auditLog).values([
    {
      workspaceId: hoovuWs.id,
      actorId: ownerId,
      actorEmail: 'owner@hoovu.demo',
      action: 'profile.approved',
      targetType: 'voice_profile',
      targetId: String(profileByBrandSlug.get('kaapi-katte').profileId),
      meta: { brand: 'Kaapi Katte', version: 1 },
    },
    {
      workspaceId: hoovuWs.id,
      actorId: devId,
      actorEmail: 'dev@hoovu.demo',
      action: 'api_key.created',
      targetType: 'api_key',
      targetId: String(apiKeyRow.id),
      meta: { name: 'Agency CMS & MCP Pipeline' },
    },
  ]);

  // Seed placeholder video record (updated after film pipeline runs in Phase 19)
  const existingFilm = await db.select().from(videos).where(eq(videos.slug, 'shaili-product-film')).limit(1);
  if (existingFilm.length === 0) {
    await db.insert(videos).values({
      slug: 'shaili-product-film',
      kind: 'product_film',
      title: 'See Shaili in 2 minutes',
      description: 'Narrated walkthrough of Shaili: learning a voice from 50 samples, reviewing traits with real quotes, red-pencil rewrites, fact checks, explainable voice scores, multi-channel Kanglish, and API/MCP/Chrome integration.',
      durationSec: 116,
      appVersion: '1.0.0',
      syncPassed: false,
      chapters: [
        { number: '01', title: 'Introduction', startSec: 0, endSec: 12 },
        { number: '02', title: 'Teach your voice', startSec: 12, endSec: 26 },
        { number: '03', title: 'Voice profile', startSec: 26, endSec: 40 },
        { number: '04', title: 'Red-pencil rewrite', startSec: 40, endSec: 54 },
        { number: '05', title: 'Facts kept', startSec: 54, endSec: 68 },
        { number: '06', title: 'Voice score', startSec: 68, endSec: 82 },
        { number: '07', title: 'Every channel', startSec: 82, endSec: 96 },
        { number: '08', title: 'API & extension', startSec: 96, endSec: 108 },
      ],
    });
  }

  console.log('[seed] Shaili demo data seeded successfully.');
  return { status: 'seeded', hoovuWorkspaceId: hoovuWs.id, ananyaWorkspaceId: ananyaWs.id };
}

// Run when invoked directly via `npm run seed`
const isDirect =
  process.argv[1] &&
  (process.argv[1].endsWith('seed.ts') || process.argv[1].endsWith('seed.js'));

if (isDirect) {
  const reset = process.argv.includes('--reset');
  seedDemoData({ resetDemo: reset })
    .then(res => {
      console.log('[seed] Done:', res);
      process.exit(0);
    })
    .catch(err => {
      console.error('[seed] Error:', err);
      process.exit(1);
    });
}
