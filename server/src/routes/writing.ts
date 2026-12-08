/*!
 * Shaili · Design & developed by mydesignnexus — https://www.mydesignnexus.in/
 * mydesignnexus
 */

import { Router } from 'express';
import { and, desc, eq, inArray } from 'drizzle-orm';
import { getDb } from '../../db';
import {
  apiKeys,
  brands,
  extensionTokens,
  feedbackItems,
  rewrites,
  sampleEmbeddings,
  sampleFeatures,
  scores,
  trainingExports,
  usageEvents,
  users,
  voiceProfiles,
  voiceSamples,
  workspaces,
} from '../../../drizzle/schema';
import {
  PERMISSIONS,
  canAccessBrand,
  recordAudit,
  resolveSessionFromRequest,
  sha256,
  verifyPassword,
} from '../domain/auth';
import { rewriteRequestSchema, scoreRequestSchema } from '../../../shared/schemas';
import { runRewriteEngine } from '../domain/rewriter';
import { scoreVoiceDeterministic } from '../../../shared/style/scoring';
import { checkFactsAndSafety } from '../../../shared/style/facts';
import { extractStyleFeatures } from '../../../shared/style/features';
import { computeEmbedding } from '../../../shared/style/embeddings';

export const writingRouter = Router();

// Simple in-memory rate limiter for public /try endpoint
const tryRateMap = new Map<string, { count: number; resetAt: number }>();

export interface ApiCallerContext {
  workspaceId: number;
  userId: number | null;
  apiKeyId: number | null;
  role: 'owner' | 'editor' | 'reviewer' | 'developer' | 'platform_admin' | 'api_key' | 'extension';
  allowedBrandIds: number[];
  email: string;
}

export async function resolveApiCaller(req: any): Promise<ApiCallerContext | null> {
  // 1. Check Bearer API Key or Extension Token
  const authHeader = String(req.headers?.authorization || '');
  if (authHeader.startsWith('Bearer ')) {
    const raw = authHeader.slice(7).trim();
    const db = await getDb();
    if (!db || !raw) return null;
    const hash = sha256(raw);

    if (raw.startsWith('sh_ext_')) {
      const [tok] = await db
        .select()
        .from(extensionTokens)
        .where(eq(extensionTokens.tokenHash, hash))
        .limit(1);
      if (!tok || tok.revokedAt) return null;
      await db.update(extensionTokens).set({ lastUsedAt: new Date() }).where(eq(extensionTokens.id, tok.id));
      return {
        workspaceId: tok.workspaceId,
        userId: tok.userId,
        apiKeyId: null,
        role: 'extension',
        allowedBrandIds: tok.brandIds || [],
        email: `extension:${tok.deviceName}`,
      };
    }

    const [key] = await db.select().from(apiKeys).where(eq(apiKeys.keyHash, hash)).limit(1);
    if (!key || key.revokedAt || (key.expiresAt && key.expiresAt.getTime() < Date.now())) return null;
    await db.update(apiKeys).set({ lastUsedAt: new Date() }).where(eq(apiKeys.id, key.id));
    return {
      workspaceId: key.workspaceId,
      userId: null,
      apiKeyId: key.id,
      role: 'api_key',
      allowedBrandIds: key.brandIds || [],
      email: `apikey:${key.prefix}`,
    };
  }

  // 2. Fallback to session cookie
  const sess = await resolveSessionFromRequest(req);
  if (!sess || !sess.workspaceId) return null;
  return {
    workspaceId: sess.workspaceId,
    userId: sess.userId,
    apiKeyId: null,
    role: sess.role,
    allowedBrandIds: sess.allowedBrandIds,
    email: sess.email,
  };
}

function callerCanUseBrand(caller: ApiCallerContext, brandId: number): boolean {
  if (caller.role === 'reviewer' || caller.role === 'api_key' || caller.role === 'extension') {
    if (caller.allowedBrandIds.length > 0) {
      return caller.allowedBrandIds.includes(brandId);
    }
  }
  return true;
}

async function loadBrandScoringContext(workspaceId: number, brandId: number, allowDraft = false) {
  const db = await getDb();
  if (!db) throw new Error('Database unavailable');

  const [ws] = await db.select().from(workspaces).where(eq(workspaces.id, workspaceId)).limit(1);
  const [brand] = await db
    .select()
    .from(brands)
    .where(and(eq(brands.id, brandId), eq(brands.workspaceId, workspaceId)))
    .limit(1);
  if (!brand) return null;

  let profile: typeof voiceProfiles.$inferSelect | undefined;
  if (allowDraft) {
    const [latest] = await db
      .select()
      .from(voiceProfiles)
      .where(and(eq(voiceProfiles.brandId, brandId), eq(voiceProfiles.workspaceId, workspaceId)))
      .orderBy(desc(voiceProfiles.version))
      .limit(1);
    profile = latest;
  } else if (brand.activeProfileId) {
    const [active] = await db
      .select()
      .from(voiceProfiles)
      .where(and(eq(voiceProfiles.id, brand.activeProfileId), eq(voiceProfiles.workspaceId, workspaceId)))
      .limit(1);
    profile = active;
  }

  if (!profile) return { brand, ws, profile: null, trainingSamples: [] };

  const samples = await db
    .select()
    .from(voiceSamples)
    .where(
      and(
        eq(voiceSamples.brandId, brandId),
        eq(voiceSamples.workspaceId, workspaceId),
        eq(voiceSamples.holdout, false),
        eq(voiceSamples.excluded, false)
      )
    );

  const embRows =
    samples.length > 0
      ? await db
          .select()
          .from(sampleEmbeddings)
          .where(inArray(sampleEmbeddings.sampleId, samples.map(s => s.id)))
      : [];
  const embMap = new Map(embRows.map(e => [e.sampleId, e.vector]));

  const trainingSamples = samples.map(s => ({
    id: s.id,
    text: s.text,
    channel: s.channel,
    embedding: embMap.get(s.id),
  }));

  return { brand, ws, profile, trainingSamples };
}

// ============================================================================
// PUBLIC DEMO SCORER (/try and Landing page live scorer)
// ============================================================================

writingRouter.get('/public/demo-brands', async (_req, res) => {
  const db = await getDb();
  if (!db) return res.json({ brands: [] });

  const [demoWs] = await db.select().from(workspaces).where(eq(workspaces.slug, 'hoovu-creative')).limit(1);
  if (!demoWs) return res.json({ brands: [] });

  const demoBrands = await db
    .select({
      id: brands.id,
      slug: brands.slug,
      name: brands.name,
      description: brands.description,
      channels: brands.channels,
      languages: brands.languages,
    })
    .from(brands)
    .where(eq(brands.workspaceId, demoWs.id));

  return res.json({ brands: demoBrands });
});

writingRouter.post('/public/try-score', async (req, res) => {
  const ip = String(req.headers['x-forwarded-for'] || req.ip || 'anon').split(',')[0].trim();
  const now = Date.now();
  const entry = tryRateMap.get(ip);
  if (entry && entry.resetAt > now && entry.count >= 25) {
    return res.status(429).json({ error: { code: 'RATE_LIMITED', message: 'Demo limit reached. Try again in a minute or sign in for full access.' } });
  }
  tryRateMap.set(ip, { count: entry && entry.resetAt > now ? entry.count + 1 : 1, resetAt: entry && entry.resetAt > now ? entry.resetAt : now + 60_000 });

  const brandId = Number(req.body?.brandId);
  const text = String(req.body?.text || '').trim();
  const channel = String(req.body?.channel || 'Instagram caption');

  if (!text || text.length < 10) {
    return res.status(400).json({ error: { code: 'VALIDATION_ERROR', message: 'Enter at least 10 characters to score.' } });
  }

  const db = await getDb();
  if (!db) return res.status(503).json({ error: { code: 'DB_UNAVAILABLE', message: 'Database unavailable.' } });

  const [demoWs] = await db.select().from(workspaces).where(eq(workspaces.slug, 'hoovu-creative')).limit(1);
  if (!demoWs) return res.status(404).json({ error: { code: 'NOT_FOUND', message: 'Demo workspace unavailable.' } });

  const ctx = await loadBrandScoringContext(demoWs.id, brandId, false);
  if (!ctx || !ctx.profile) {
    return res.status(404).json({ error: { code: 'NOT_FOUND', message: 'Demo brand not found.' } });
  }

  const score = scoreVoiceDeterministic(
    text,
    channel,
    {
      brandName: ctx.brand.name,
      lexicon: ctx.profile.lexicon,
      channelTargets: ctx.profile.channelTargets,
      exemplarVectors: ctx.trainingSamples.map(s => s.embedding || computeEmbedding(s.text)),
    },
    ctx.ws?.scoreBands
  );

  return res.json({
    demo: true,
    brandName: ctx.brand.name,
    channel,
    profileVersion: ctx.profile.version,
    score,
  });
});

// ============================================================================
// DETERMINISTIC VOICE SCORING (/api/v1/score)
// ============================================================================

writingRouter.post('/score', async (req, res) => {
  const caller = await resolveApiCaller(req);
  if (!caller) return res.status(401).json({ error: { code: 'UNAUTHORIZED', message: 'Authentication required.' } });
  if (caller.role === 'developer') {
    return res.status(403).json({ error: { code: 'FORBIDDEN', message: 'Developers use API keys to call /api/v1/score.' } });
  }

  const parsed = scoreRequestSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ error: { code: 'VALIDATION_ERROR', message: 'Provide brandId, channel, and text.' } });
  }

  if (!callerCanUseBrand(caller, parsed.data.brandId)) {
    return res.status(404).json({ error: { code: 'NOT_FOUND', message: 'Brand not found.' } });
  }

  const ctx = await loadBrandScoringContext(caller.workspaceId, parsed.data.brandId, false);
  if (!ctx) return res.status(404).json({ error: { code: 'NOT_FOUND', message: 'Brand not found.' } });
  if (!ctx.profile) {
    return res.status(400).json({ error: { code: 'NO_APPROVED_PROFILE', message: 'Approve a voice profile before scoring.' } });
  }

  const score = scoreVoiceDeterministic(
    parsed.data.text,
    parsed.data.channel,
    {
      brandName: ctx.brand.name,
      lexicon: ctx.profile.lexicon,
      channelTargets: ctx.profile.channelTargets,
      exemplarVectors: ctx.trainingSamples.map(s => s.embedding || computeEmbedding(s.text)),
    },
    ctx.ws?.scoreBands
  );

  const db = await getDb();
  if (db) {
    const source = caller.role === 'api_key' ? 'api' : caller.role === 'extension' ? 'extension' : parsed.data.source;
    await db.insert(scores).values({
      workspaceId: caller.workspaceId,
      brandId: ctx.brand.id,
      profileVersion: ctx.profile.version,
      channel: parsed.data.channel,
      textSha256: sha256(parsed.data.text),
      sampleSnippet: parsed.data.text.slice(0, 180),
      total: score.total,
      band: score.band,
      dimensions: score.dimensions,
      explanations: score.explanations,
      source,
    });
  }

  return res.json({
    brandId: ctx.brand.id,
    brandName: ctx.brand.name,
    profileVersion: ctx.profile.version,
    channel: parsed.data.channel,
    score,
  });
});

// ============================================================================
// REWRITING (/api/v1/rewrite & /api/v1/rewrite/stream)
// ============================================================================

writingRouter.post('/rewrite', async (req, res) => {
  const caller = await resolveApiCaller(req);
  if (!caller) return res.status(401).json({ error: { code: 'UNAUTHORIZED', message: 'Authentication required.' } });
  if (caller.role === 'developer') {
    return res.status(403).json({ error: { code: 'FORBIDDEN', message: 'Developers rewrite via API keys.' } });
  }

  const parsed = rewriteRequestSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ error: { code: 'VALIDATION_ERROR', message: 'Invalid rewrite request.', fields: parsed.error.flatten().fieldErrors } });
  }

  if (!callerCanUseBrand(caller, parsed.data.brandId)) {
    return res.status(404).json({ error: { code: 'NOT_FOUND', message: 'Brand not found.' } });
  }

  const allowDraft = Boolean(parsed.data.useDraftProfile) && (caller.role === 'owner' || caller.role === 'editor');
  const ctx = await loadBrandScoringContext(caller.workspaceId, parsed.data.brandId, allowDraft);
  if (!ctx) return res.status(404).json({ error: { code: 'NOT_FOUND', message: 'Brand not found.' } });
  if (!ctx.profile) {
    return res.status(400).json({ error: { code: 'NO_APPROVED_PROFILE', message: 'No approved voice profile found for this brand.' } });
  }

  const result = await runRewriteEngine({
    brandName: ctx.brand.name,
    channel: parsed.data.channel,
    draft: parsed.data.text,
    writeMode: parsed.data.writeMode || ctx.brand.modelMode,
    modelBaseUrl: ctx.brand.modelBaseUrl,
    traits: ctx.profile.traits,
    profile: {
      brandName: ctx.brand.name,
      lexicon: ctx.profile.lexicon,
      channelTargets: ctx.profile.channelTargets,
      exemplarVectors: ctx.trainingSamples.map(s => s.embedding || computeEmbedding(s.text)),
    },
    trainingSamples: ctx.trainingSamples,
    nudges: parsed.data.nudges,
    variantCount: parsed.data.variants,
    scoreBands: ctx.ws?.scoreBands,
  });

  const db = await getDb();
  const wordsIn = parsed.data.text.trim().split(/\s+/).filter(Boolean).length;
  const wordsOut = result.variants.reduce((acc, v) => acc + v.text.split(/\s+/).filter(Boolean).length, 0);
  const source = caller.role === 'api_key' ? 'api' : caller.role === 'extension' ? 'extension' : parsed.data.source;

  let rewriteId = 0;
  if (db) {
    const [inserted] = await db
      .insert(rewrites)
      .values({
        workspaceId: caller.workspaceId,
        brandId: ctx.brand.id,
        userId: caller.userId,
        profileVersion: ctx.profile.version,
        channel: parsed.data.channel,
        inputText: parsed.data.text,
        options: { ...parsed.data.nudges, useDraftProfile: ctx.profile.status !== 'approved' },
        writeMode: result.writeMode,
        model: result.model,
        variants: result.variants,
        chosenVariant: 0,
        finalText: result.variants[0]?.text || parsed.data.text,
        status: 'draft',
        wordsIn,
        wordsOut,
        latencyMs: result.latencyMs,
        source,
      })
      .$returningId();
    rewriteId = inserted.id;

    await db.insert(usageEvents).values({
      workspaceId: caller.workspaceId,
      brandId: ctx.brand.id,
      userId: caller.userId,
      apiKeyId: caller.apiKeyId,
      channel: parsed.data.channel,
      words: wordsIn + wordsOut,
      calls: 1,
      source,
    });
  }

  return res.json({
    id: rewriteId,
    brandId: ctx.brand.id,
    brandName: ctx.brand.name,
    profileVersion: ctx.profile.version,
    profileStatus: ctx.profile.status,
    channel: parsed.data.channel,
    ...result,
  });
});

// List rewrites for a brand (History)
writingRouter.get('/brands/:id/rewrites', async (req, res) => {
  const caller = await resolveApiCaller(req);
  if (!caller) return res.status(401).json({ error: { code: 'UNAUTHORIZED', message: 'Sign in required.' } });
  const brandId = Number(req.params.id);
  if (!callerCanUseBrand(caller, brandId)) return res.status(404).json({ error: { code: 'NOT_FOUND', message: 'Brand not found.' } });

  const db = await getDb();
  if (!db) return res.status(503).json({ error: { code: 'DB_UNAVAILABLE', message: 'Database unavailable.' } });

  const rows = await db
    .select()
    .from(rewrites)
    .where(and(eq(rewrites.brandId, brandId), eq(rewrites.workspaceId, caller.workspaceId)))
    .orderBy(desc(rewrites.createdAt))
    .limit(50);

  return res.json({ rewrites: rows });
});

// Update rewrite decision (accept / edit / reject + fact-check override guard)
writingRouter.patch('/rewrites/:id', async (req, res) => {
  const caller = await resolveApiCaller(req);
  if (!caller) return res.status(401).json({ error: { code: 'UNAUTHORIZED', message: 'Sign in required.' } });

  const rewriteId = Number(req.params.id);
  const db = await getDb();
  if (!db) return res.status(503).json({ error: { code: 'DB_UNAVAILABLE', message: 'Database unavailable.' } });

  const [existing] = await db
    .select()
    .from(rewrites)
    .where(and(eq(rewrites.id, rewriteId), eq(rewrites.workspaceId, caller.workspaceId)))
    .limit(1);
  if (!existing) return res.status(404).json({ error: { code: 'NOT_FOUND', message: 'Rewrite not found.' } });

  const finalText = typeof req.body?.finalText === 'string' ? req.body.finalText : existing.finalText || '';
  const status = (req.body?.status || existing.status) as 'draft' | 'accepted' | 'edited' | 'rejected';
  const overrideReason = typeof req.body?.overrideReason === 'string' ? req.body.overrideReason.trim() : '';

  // Invariant: no rewrite with a failed fact check is marked accepted without an explicit override reason
  if (status === 'accepted' || status === 'edited') {
    const fc = checkFactsAndSafety(existing.inputText, finalText);
    if (!fc.passed && !overrideReason) {
      return res.status(400).json({
        error: {
          code: 'FACT_CHECK_FAILED',
          message: 'Fact check failed. Fix the flagged facts or provide an override reason before accepting.',
          issues: fc.issues,
        },
      });
    }
  }

  await db
    .update(rewrites)
    .set({
      chosenVariant: typeof req.body?.chosenVariant === 'number' ? req.body.chosenVariant : existing.chosenVariant,
      finalText,
      sentenceDecisions: req.body?.sentenceDecisions ?? existing.sentenceDecisions,
      overrideReason: overrideReason || existing.overrideReason,
      status,
    })
    .where(eq(rewrites.id, rewriteId));

  // Automatically create feedback item for review queue when accepted or edited
  if (status === 'accepted' || status === 'edited') {
    const existingFb = await db
      .select()
      .from(feedbackItems)
      .where(and(eq(feedbackItems.rewriteId, rewriteId), eq(feedbackItems.workspaceId, caller.workspaceId)))
      .limit(1);
    if (existingFb.length === 0) {
      await db.insert(feedbackItems).values({
        workspaceId: caller.workspaceId,
        brandId: existing.brandId,
        rewriteId,
        kind: status,
        status: 'pending',
      });
    }
  }

  const [updated] = await db.select().from(rewrites).where(eq(rewrites.id, rewriteId)).limit(1);
  return res.json({ rewrite: updated });
});

// ============================================================================
// FEEDBACK QUEUE & TRAINING EXPORTS
// ============================================================================

writingRouter.get('/review-queue', async (req, res) => {
  const auth = await resolveSessionFromRequest(req);
  if (!auth || !auth.workspaceId) return res.status(401).json({ error: { code: 'UNAUTHORIZED', message: 'Sign in required.' } });

  const db = await getDb();
  if (!db) return res.status(503).json({ error: { code: 'DB_UNAVAILABLE', message: 'Database unavailable.' } });

  const allBrands = await db.select().from(brands).where(eq(brands.workspaceId, auth.workspaceId));
  const brandMap = new Map(allBrands.map(b => [b.id, b]));
  const visibleBrandIds = allBrands.filter(b => canAccessBrand(auth, b.id)).map(b => b.id);

  if (visibleBrandIds.length === 0) {
    return res.json({ profilesInReview: [], feedbackPending: [], exports: [] });
  }

  const profilesInReview = await db
    .select()
    .from(voiceProfiles)
    .where(and(eq(voiceProfiles.workspaceId, auth.workspaceId), inArray(voiceProfiles.brandId, visibleBrandIds)))
    .orderBy(desc(voiceProfiles.createdAt));

  const fbRows = await db
    .select({
      id: feedbackItems.id,
      brandId: feedbackItems.brandId,
      rewriteId: feedbackItems.rewriteId,
      kind: feedbackItems.kind,
      status: feedbackItems.status,
      createdAt: feedbackItems.createdAt,
      inputText: rewrites.inputText,
      finalText: rewrites.finalText,
      channel: rewrites.channel,
      writeMode: rewrites.writeMode,
    })
    .from(feedbackItems)
    .innerJoin(rewrites, eq(feedbackItems.rewriteId, rewrites.id))
    .where(and(eq(feedbackItems.workspaceId, auth.workspaceId), inArray(feedbackItems.brandId, visibleBrandIds)))
    .orderBy(desc(feedbackItems.createdAt))
    .limit(50);

  const exportsList = await db
    .select()
    .from(trainingExports)
    .where(and(eq(trainingExports.workspaceId, auth.workspaceId), inArray(trainingExports.brandId, visibleBrandIds)))
    .orderBy(desc(trainingExports.createdAt));

  return res.json({
    profilesInReview: profilesInReview
      .filter(p => p.status === 'in_review' || p.status === 'draft')
      .map(p => ({ ...p, brandName: brandMap.get(p.brandId)?.name || 'Brand' })),
    feedbackItems: fbRows.map(f => ({ ...f, brandName: brandMap.get(f.brandId)?.name || 'Brand' })),
    exports: exportsList.map(e => ({ ...e, brandName: brandMap.get(e.brandId)?.name || 'Brand' })),
  });
});

writingRouter.post('/feedback/:id/decision', async (req, res) => {
  const auth = await resolveSessionFromRequest(req);
  if (!auth || !auth.workspaceId) return res.status(401).json({ error: { code: 'UNAUTHORIZED', message: 'Sign in required.' } });
  if (!PERMISSIONS.approveFeedbackAndExport(auth.role)) {
    return res.status(403).json({ error: { code: 'FORBIDDEN', message: 'Only Owners and Reviewers can approve feedback.' } });
  }

  const fbId = Number(req.params.id);
  const decision = req.body?.decision as 'approved' | 'declined';
  if (!['approved', 'declined'].includes(decision)) {
    return res.status(400).json({ error: { code: 'INVALID_DECISION', message: 'Use approved or declined.' } });
  }

  const db = await getDb();
  if (!db) return res.status(503).json({ error: { code: 'DB_UNAVAILABLE', message: 'Database unavailable.' } });

  const [fb] = await db
    .select()
    .from(feedbackItems)
    .where(and(eq(feedbackItems.id, fbId), eq(feedbackItems.workspaceId, auth.workspaceId)))
    .limit(1);
  if (!fb || !canAccessBrand(auth, fb.brandId)) {
    return res.status(404).json({ error: { code: 'NOT_FOUND', message: 'Feedback item not found.' } });
  }

  await db
    .update(feedbackItems)
    .set({ status: decision, reviewerId: auth.userId, reviewedAt: new Date() })
    .where(eq(feedbackItems.id, fbId));

  // If approved, promote finalText into voice_samples for the NEXT profile build (never mutating current approved profile!)
  if (decision === 'approved') {
    const [rw] = await db.select().from(rewrites).where(eq(rewrites.id, fb.rewriteId)).limit(1);
    if (rw && rw.finalText) {
      const features = extractStyleFeatures(rw.finalText);
      const embedding = computeEmbedding(rw.finalText);
      const [inserted] = await db
        .insert(voiceSamples)
        .values({
          workspaceId: auth.workspaceId,
          brandId: rw.brandId,
          channel: rw.channel,
          language: features.detectedLanguage,
          script: features.detectedScript,
          text: rw.finalText,
          wordCount: features.wordCount,
          source: 'feedback',
          publishedAt: new Date(),
          holdout: false,
          excluded: false,
          sha256: sha256(`fb:${fb.id}:${rw.finalText}`),
        })
        .$returningId();

      await db.insert(sampleFeatures).values({
        workspaceId: auth.workspaceId,
        sampleId: inserted.id,
        features: features as unknown as Record<string, unknown>,
      });
      await db.insert(sampleEmbeddings).values({
        workspaceId: auth.workspaceId,
        sampleId: inserted.id,
        vector: embedding,
      });
    }
  }

  return res.json({ ok: true, status: decision });
});

writingRouter.post('/training-exports', async (req, res) => {
  const auth = await resolveSessionFromRequest(req);
  if (!auth || !auth.workspaceId) return res.status(401).json({ error: { code: 'UNAUTHORIZED', message: 'Sign in required.' } });
  if (!PERMISSIONS.approveFeedbackAndExport(auth.role)) {
    return res.status(403).json({ error: { code: 'FORBIDDEN', message: 'Only Owners and Reviewers can export training data.' } });
  }

  const brandId = Number(req.body?.brandId);
  if (!canAccessBrand(auth, brandId)) return res.status(404).json({ error: { code: 'NOT_FOUND', message: 'Brand not found.' } });

  // Step-up check
  const stepUpOk =
    Boolean(auth.stepUpUntil && auth.stepUpUntil.getTime() > Date.now()) ||
    Boolean(req.body?.password && (await (async () => {
      const db = await getDb();
      if (!db) return false;
      const [u] = await db.select().from(users).where(eq(users.id, auth.userId)).limit(1);
      return u ? verifyPassword(String(req.body.password), u.passwordHash) : false;
    })()));

  if (!stepUpOk) {
    return res.status(403).json({ error: { code: 'STEP_UP_REQUIRED', message: 'Confirm your password to export training JSONL.' } });
  }

  const db = await getDb();
  if (!db) return res.status(503).json({ error: { code: 'DB_UNAVAILABLE', message: 'Database unavailable.' } });

  const brandRewrites = await db
    .select()
    .from(rewrites)
    .where(and(eq(rewrites.brandId, brandId), eq(rewrites.workspaceId, auth.workspaceId)));

  const pairs = brandRewrites.filter(r => r.finalText && (r.status === 'accepted' || r.status === 'edited'));
  const jsonlLines = pairs.map(p =>
    JSON.stringify({
      messages: [
        { role: 'system', content: `Rewrite the following draft for ${p.channel} in the approved brand voice while keeping every fact intact.` },
        { role: 'user', content: p.inputText },
        { role: 'assistant', content: p.finalText },
      ],
    })
  );

  const [exp] = await db
    .insert(trainingExports)
    .values({
      workspaceId: auth.workspaceId,
      brandId,
      filePath: `/api/v1/training-exports/download/${brandId}`,
      pairs: pairs.length,
      createdBy: auth.userId,
    })
    .$returningId();

  await recordAudit({
    workspaceId: auth.workspaceId,
    actorId: auth.userId,
    actorEmail: auth.email,
    action: 'training_export.created',
    targetType: 'brand',
    targetId: brandId,
    meta: { pairs: pairs.length, exportId: exp.id },
  });

  return res.status(201).json({
    id: exp.id,
    pairs: pairs.length,
    jsonl: jsonlLines.join('\n'),
  });
});

writingRouter.get('/training-exports/download/:brandId', async (req, res) => {
  const auth = await resolveSessionFromRequest(req);
  if (!auth || !auth.workspaceId) return res.status(401).json({ error: { code: 'UNAUTHORIZED', message: 'Sign in required.' } });
  const brandId = Number(req.params.brandId);
  if (!canAccessBrand(auth, brandId)) return res.status(404).json({ error: { code: 'NOT_FOUND', message: 'Brand not found.' } });

  const db = await getDb();
  if (!db) return res.status(503).json({ error: { code: 'DB_UNAVAILABLE', message: 'Database unavailable.' } });

  const brandRewrites = await db
    .select()
    .from(rewrites)
    .where(and(eq(rewrites.brandId, brandId), eq(rewrites.workspaceId, auth.workspaceId)));

  const pairs = brandRewrites.filter(r => r.finalText && (r.status === 'accepted' || r.status === 'edited'));
  const jsonl = pairs
    .map(p =>
      JSON.stringify({
        messages: [
          { role: 'system', content: `Rewrite for ${p.channel} in brand voice while keeping facts intact.` },
          { role: 'user', content: p.inputText },
          { role: 'assistant', content: p.finalText },
        ],
      })
    )
    .join('\n');

  res.setHeader('Content-Type', 'application/x-ndjson; charset=utf-8');
  res.setHeader('Content-Disposition', `attachment; filename="shaili-brand-${brandId}-training.jsonl"`);
  return res.send(jsonl);
});
