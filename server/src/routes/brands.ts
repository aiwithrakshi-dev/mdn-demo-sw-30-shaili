/*!
 * Shaili · Design & developed by mydesignnexus — https://www.mydesignnexus.in/
 * mydesignnexus
 */

import { Router } from 'express';
import { and, desc, eq, inArray } from 'drizzle-orm';
import { getDb } from '../../db';
import {
  baselineCorpus,
  brands,
  profileReviews,
  rewrites,
  sampleEmbeddings,
  sampleFeatures,
  scores,
  voiceProfiles,
  voiceSamples,
} from '../../../drizzle/schema';
import {
  PERMISSIONS,
  canAccessBrand,
  recordAudit,
  resolveSessionFromRequest,
  sha256,
  verifyPassword,
} from '../domain/auth';
import { addSamplesSchema, createBrandSchema } from '../../../shared/schemas';
import { extractStyleFeatures } from '../../../shared/style/features';
import { computeEmbedding } from '../../../shared/style/embeddings';
import { buildVoiceProfileFromSamples } from '../domain/profileBuilder';
import { users } from '../../../drizzle/schema';

export const brandsRouter = Router();

async function requireAuth(req: any, res: any) {
  const auth = await resolveSessionFromRequest(req);
  if (!auth || !auth.workspaceId) {
    res.status(401).json({ error: { code: 'UNAUTHORIZED', message: 'Sign in required.' } });
    return null;
  }
  return auth;
}

async function verifyStepUpOrPassword(auth: any, password?: string): Promise<boolean> {
  if (auth.stepUpUntil && auth.stepUpUntil.getTime() > Date.now()) return true;
  if (!password) return false;
  const db = await getDb();
  if (!db) return false;
  const [u] = await db.select().from(users).where(eq(users.id, auth.userId)).limit(1);
  return Boolean(u && (await verifyPassword(password, u.passwordHash)));
}

// List brands in current workspace (strictly scoped by workspace & reviewer brandIds)
brandsRouter.get('/', async (req, res) => {
  const auth = await requireAuth(req, res);
  if (!auth) return;
  const db = await getDb();
  if (!db) return res.status(503).json({ error: { code: 'DB_UNAVAILABLE', message: 'Database unavailable.' } });

  const allBrands = await db
    .select()
    .from(brands)
    .where(eq(brands.workspaceId, auth.workspaceId!))
    .orderBy(desc(brands.createdAt));

  const visible = allBrands.filter(b => canAccessBrand(auth, b.id));
  const enriched = await Promise.all(
    visible.map(async b => {
      const [activeProf] = b.activeProfileId
        ? await db
            .select()
            .from(voiceProfiles)
            .where(and(eq(voiceProfiles.id, b.activeProfileId), eq(voiceProfiles.workspaceId, auth.workspaceId!)))
            .limit(1)
        : [];
      const brandSamples = await db
        .select({ id: voiceSamples.id, wordCount: voiceSamples.wordCount, holdout: voiceSamples.holdout, excluded: voiceSamples.excluded })
        .from(voiceSamples)
        .where(and(eq(voiceSamples.brandId, b.id), eq(voiceSamples.workspaceId, auth.workspaceId!)));
      const recentScores = await db
        .select({ total: scores.total })
        .from(scores)
        .where(and(eq(scores.brandId, b.id), eq(scores.workspaceId, auth.workspaceId!)))
        .orderBy(desc(scores.createdAt))
        .limit(30);
      const [lastRewrite] = await db
        .select({ id: rewrites.id, createdAt: rewrites.createdAt, channel: rewrites.channel, status: rewrites.status })
        .from(rewrites)
        .where(and(eq(rewrites.brandId, b.id), eq(rewrites.workspaceId, auth.workspaceId!)))
        .orderBy(desc(rewrites.createdAt))
        .limit(1);

      const avgScore =
        recentScores.length > 0
          ? Math.round(recentScores.reduce((a, s) => a + s.total, 0) / recentScores.length)
          : null;

      return {
        ...b,
        sampleCount: brandSamples.filter(s => !s.excluded).length,
        totalWords: brandSamples.filter(s => !s.excluded).reduce((a, s) => a + s.wordCount, 0),
        activeProfile: activeProf
          ? {
              id: activeProf.id,
              version: activeProf.version,
              status: activeProf.status,
              confidence: activeProf.confidence,
              traitCount: activeProf.traits?.length ?? 0,
            }
          : null,
        avgScoreThisMonth: avgScore,
        lastRewrite: lastRewrite ?? null,
      };
    })
  );

  return res.json({ brands: enriched });
});

// Create a brand (enforces personal-voice consent!)
brandsRouter.post('/', async (req, res) => {
  const auth = await requireAuth(req, res);
  if (!auth) return;
  if (!PERMISSIONS.manageWorkspace(auth.role)) {
    return res.status(403).json({ error: { code: 'FORBIDDEN', message: 'Only workspace owners can create brands.' } });
  }

  const parsed = createBrandSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({
      error: { code: 'VALIDATION_ERROR', message: 'Please check brand details.', fields: parsed.error.flatten().fieldErrors },
    });
  }

  if (parsed.data.kind === 'personal' && !parsed.data.consentConfirmed) {
    return res.status(400).json({
      error: {
        code: 'CONSENT_REQUIRED',
        message: 'A personal voice cannot be created without recorded author consent ("This is my own writing, or I have the author’s written permission").',
      },
    });
  }

  const db = await getDb();
  if (!db) return res.status(503).json({ error: { code: 'DB_UNAVAILABLE', message: 'Database unavailable.' } });

  const slug = `${parsed.data.name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')}-${Date.now().toString(36).slice(-4)}`;
  const consent =
    parsed.data.kind === 'personal'
      ? {
          confirmed: true,
          confirmedBy: auth.name,
          confirmedAt: new Date().toISOString(),
          statement:
            parsed.data.consentStatement ||
            'This is my own writing, or I have the author’s written permission.',
        }
      : null;

  const [created] = await db
    .insert(brands)
    .values({
      workspaceId: auth.workspaceId!,
      slug,
      name: parsed.data.name.trim(),
      description: parsed.data.description,
      kind: parsed.data.kind,
      consent,
      channels: parsed.data.channels,
      languages: parsed.data.languages,
      modelMode: parsed.data.modelMode,
      modelBaseUrl: parsed.data.modelBaseUrl || null,
    })
    .$returningId();

  await recordAudit({
    workspaceId: auth.workspaceId,
    actorId: auth.userId,
    actorEmail: auth.email,
    action: parsed.data.kind === 'personal' ? 'brand.personal_consent_recorded' : 'brand.created',
    targetType: 'brand',
    targetId: created.id,
    meta: { name: parsed.data.name, kind: parsed.data.kind },
  });

  const [brand] = await db.select().from(brands).where(eq(brands.id, created.id)).limit(1);
  return res.status(201).json({ brand });
});

// Get single brand overview
brandsRouter.get('/:id', async (req, res) => {
  const auth = await requireAuth(req, res);
  if (!auth) return;
  const brandId = Number(req.params.id);
  if (!Number.isFinite(brandId) || !canAccessBrand(auth, brandId)) {
    return res.status(404).json({ error: { code: 'NOT_FOUND', message: 'Brand not found.' } });
  }

  const db = await getDb();
  if (!db) return res.status(503).json({ error: { code: 'DB_UNAVAILABLE', message: 'Database unavailable.' } });

  const [brand] = await db
    .select()
    .from(brands)
    .where(and(eq(brands.id, brandId), eq(brands.workspaceId, auth.workspaceId!)))
    .limit(1);

  if (!brand) return res.status(404).json({ error: { code: 'NOT_FOUND', message: 'Brand not found.' } });

  const profiles = await db
    .select()
    .from(voiceProfiles)
    .where(and(eq(voiceProfiles.brandId, brand.id), eq(voiceProfiles.workspaceId, auth.workspaceId!)))
    .orderBy(desc(voiceProfiles.version));

  const samples = await db
    .select({ id: voiceSamples.id, channel: voiceSamples.channel, language: voiceSamples.language, wordCount: voiceSamples.wordCount, holdout: voiceSamples.holdout, excluded: voiceSamples.excluded })
    .from(voiceSamples)
    .where(and(eq(voiceSamples.brandId, brand.id), eq(voiceSamples.workspaceId, auth.workspaceId!)));

  const recentRewrites = await db
    .select()
    .from(rewrites)
    .where(and(eq(rewrites.brandId, brand.id), eq(rewrites.workspaceId, auth.workspaceId!)))
    .orderBy(desc(rewrites.createdAt))
    .limit(10);

  return res.json({
    brand,
    profiles,
    stats: {
      totalSamples: samples.filter(s => !s.excluded).length,
      trainingSamples: samples.filter(s => !s.excluded && !s.holdout).length,
      heldOutSamples: samples.filter(s => !s.excluded && s.holdout).length,
      totalWords: samples.filter(s => !s.excluded).reduce((a, s) => a + s.wordCount, 0),
    },
    recentRewrites,
  });
});

// Update brand settings (model mode, base url, channels)
brandsRouter.patch('/:id', async (req, res) => {
  const auth = await requireAuth(req, res);
  if (!auth) return;
  if (!PERMISSIONS.manageWorkspace(auth.role)) {
    return res.status(403).json({ error: { code: 'FORBIDDEN', message: 'Only workspace owners can update brand settings.' } });
  }
  const brandId = Number(req.params.id);
  const db = await getDb();
  if (!db) return res.status(503).json({ error: { code: 'DB_UNAVAILABLE', message: 'Database unavailable.' } });

  const [existing] = await db
    .select()
    .from(brands)
    .where(and(eq(brands.id, brandId), eq(brands.workspaceId, auth.workspaceId!)))
    .limit(1);
  if (!existing) return res.status(404).json({ error: { code: 'NOT_FOUND', message: 'Brand not found.' } });

  const patch: Record<string, any> = {};
  if (typeof req.body?.name === 'string' && req.body.name.trim()) patch.name = req.body.name.trim();
  if (typeof req.body?.description === 'string') patch.description = req.body.description;
  if (['builtin', 'self_hosted', 'basic'].includes(req.body?.modelMode)) patch.modelMode = req.body.modelMode;
  if (typeof req.body?.modelBaseUrl === 'string') patch.modelBaseUrl = req.body.modelBaseUrl || null;
  if (Array.isArray(req.body?.channels) && req.body.channels.length > 0) patch.channels = req.body.channels;

  await db.update(brands).set(patch).where(eq(brands.id, brandId));
  const [updated] = await db.select().from(brands).where(eq(brands.id, brandId)).limit(1);
  return res.json({ brand: updated });
});

// Delete brand (step-up required)
brandsRouter.delete('/:id', async (req, res) => {
  const auth = await requireAuth(req, res);
  if (!auth) return;
  if (!PERMISSIONS.manageWorkspace(auth.role)) {
    return res.status(403).json({ error: { code: 'FORBIDDEN', message: 'Only workspace owners can delete brands.' } });
  }
  const okStep = await verifyStepUpOrPassword(auth, req.body?.password);
  if (!okStep) {
    return res.status(403).json({ error: { code: 'STEP_UP_REQUIRED', message: 'Confirm your password to delete a brand.' } });
  }

  const brandId = Number(req.params.id);
  const db = await getDb();
  if (!db) return res.status(503).json({ error: { code: 'DB_UNAVAILABLE', message: 'Database unavailable.' } });

  const [existing] = await db
    .select()
    .from(brands)
    .where(and(eq(brands.id, brandId), eq(brands.workspaceId, auth.workspaceId!)))
    .limit(1);
  if (!existing) return res.status(404).json({ error: { code: 'NOT_FOUND', message: 'Brand not found.' } });

  await db.delete(voiceSamples).where(and(eq(voiceSamples.brandId, brandId), eq(voiceSamples.workspaceId, auth.workspaceId!)));
  await db.delete(voiceProfiles).where(and(eq(voiceProfiles.brandId, brandId), eq(voiceProfiles.workspaceId, auth.workspaceId!)));
  await db.delete(brands).where(eq(brands.id, brandId));

  await recordAudit({
    workspaceId: auth.workspaceId,
    actorId: auth.userId,
    actorEmail: auth.email,
    action: 'brand.deleted',
    targetType: 'brand',
    targetId: brandId,
    meta: { name: existing.name },
  });
  return res.json({ ok: true });
});

// ============================================================================
// SAMPLES
// ============================================================================

brandsRouter.get('/:id/samples', async (req, res) => {
  const auth = await requireAuth(req, res);
  if (!auth) return;
  const brandId = Number(req.params.id);
  if (!Number.isFinite(brandId) || !canAccessBrand(auth, brandId)) {
    return res.status(404).json({ error: { code: 'NOT_FOUND', message: 'Brand not found.' } });
  }

  const db = await getDb();
  if (!db) return res.status(503).json({ error: { code: 'DB_UNAVAILABLE', message: 'Database unavailable.' } });

  const [brand] = await db
    .select()
    .from(brands)
    .where(and(eq(brands.id, brandId), eq(brands.workspaceId, auth.workspaceId!)))
    .limit(1);
  if (!brand) return res.status(404).json({ error: { code: 'NOT_FOUND', message: 'Brand not found.' } });

  const rows = await db
    .select()
    .from(voiceSamples)
    .where(and(eq(voiceSamples.brandId, brandId), eq(voiceSamples.workspaceId, auth.workspaceId!)))
    .orderBy(desc(voiceSamples.createdAt));

  // Compute corpus stats
  const byChannel: Record<string, number> = {};
  const byLanguage: Record<string, number> = {};
  let totalWords = 0;
  let heldOutCount = 0;
  for (const r of rows) {
    if (r.excluded) continue;
    byChannel[r.channel] = (byChannel[r.channel] || 0) + 1;
    byLanguage[r.language] = (byLanguage[r.language] || 0) + 1;
    totalWords += r.wordCount;
    if (r.holdout) heldOutCount++;
  }

  return res.json({
    samples: rows,
    stats: {
      total: rows.filter(r => !r.excluded).length,
      excluded: rows.filter(r => r.excluded).length,
      heldOut: heldOutCount,
      totalWords,
      byChannel,
      byLanguage,
    },
  });
});

brandsRouter.post('/:id/samples', async (req, res) => {
  const auth = await requireAuth(req, res);
  if (!auth) return;
  if (!PERMISSIONS.addSamplesAndBuild(auth.role)) {
    return res.status(403).json({ error: { code: 'FORBIDDEN', message: 'You do not have permission to add samples.' } });
  }
  const brandId = Number(req.params.id);
  const parsed = addSamplesSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ error: { code: 'VALIDATION_ERROR', message: 'Provide valid sample text.' } });
  }

  const db = await getDb();
  if (!db) return res.status(503).json({ error: { code: 'DB_UNAVAILABLE', message: 'Database unavailable.' } });

  const [brand] = await db
    .select()
    .from(brands)
    .where(and(eq(brands.id, brandId), eq(brands.workspaceId, auth.workspaceId!)))
    .limit(1);
  if (!brand) return res.status(404).json({ error: { code: 'NOT_FOUND', message: 'Brand not found.' } });

  const existingSamples = await db
    .select({ sha256: voiceSamples.sha256 })
    .from(voiceSamples)
    .where(and(eq(voiceSamples.brandId, brandId), eq(voiceSamples.workspaceId, auth.workspaceId!)));
  const existingHashes = new Set(existingSamples.map(s => s.sha256));

  let added = 0;
  let skippedDuplicates = 0;

  for (let i = 0; i < parsed.data.samples.length; i++) {
    const item = parsed.data.samples[i];
    const cleanText = item.text.trim();
    const hash = sha256(cleanText.toLowerCase().replace(/\s+/g, ' '));
    if (existingHashes.has(hash)) {
      skippedDuplicates++;
      continue;
    }
    existingHashes.add(hash);

    const features = extractStyleFeatures(cleanText);
    const embedding = computeEmbedding(cleanText);
    const holdout = (existingHashes.size % 5) === 0; // stratified 20% holdout

    const [inserted] = await db
      .insert(voiceSamples)
      .values({
        workspaceId: auth.workspaceId!,
        brandId,
        channel: item.channel,
        language: features.detectedLanguage,
        script: features.detectedScript,
        text: cleanText,
        wordCount: features.wordCount,
        source: item.source,
        publishedAt: item.publishedAt ? new Date(item.publishedAt) : new Date(),
        holdout,
        excluded: false,
        sha256: hash,
      })
      .$returningId();

    await db.insert(sampleFeatures).values({
      workspaceId: auth.workspaceId!,
      sampleId: inserted.id,
      features: features as unknown as Record<string, unknown>,
    });
    await db.insert(sampleEmbeddings).values({
      workspaceId: auth.workspaceId!,
      sampleId: inserted.id,
      vector: embedding,
    });
    added++;
  }

  return res.status(201).json({ added, skippedDuplicates });
});

brandsRouter.patch('/:id/samples/:sampleId', async (req, res) => {
  const auth = await requireAuth(req, res);
  if (!auth) return;
  if (!PERMISSIONS.addSamplesAndBuild(auth.role)) {
    return res.status(403).json({ error: { code: 'FORBIDDEN', message: 'Permission denied.' } });
  }
  const brandId = Number(req.params.id);
  const sampleId = Number(req.params.sampleId);
  const db = await getDb();
  if (!db) return res.status(503).json({ error: { code: 'DB_UNAVAILABLE', message: 'Database unavailable.' } });

  await db
    .update(voiceSamples)
    .set({ excluded: Boolean(req.body?.excluded) })
    .where(
      and(
        eq(voiceSamples.id, sampleId),
        eq(voiceSamples.brandId, brandId),
        eq(voiceSamples.workspaceId, auth.workspaceId!)
      )
    );
  return res.json({ ok: true });
});

// ============================================================================
// PROFILES: BUILD, EDIT, SUBMIT, APPROVE
// ============================================================================

brandsRouter.get('/:id/profiles', async (req, res) => {
  const auth = await requireAuth(req, res);
  if (!auth) return;
  const brandId = Number(req.params.id);
  if (!Number.isFinite(brandId) || !canAccessBrand(auth, brandId)) {
    return res.status(404).json({ error: { code: 'NOT_FOUND', message: 'Brand not found.' } });
  }
  const db = await getDb();
  if (!db) return res.status(503).json({ error: { code: 'DB_UNAVAILABLE', message: 'Database unavailable.' } });

  const profiles = await db
    .select()
    .from(voiceProfiles)
    .where(and(eq(voiceProfiles.brandId, brandId), eq(voiceProfiles.workspaceId, auth.workspaceId!)))
    .orderBy(desc(voiceProfiles.version));

  const reviews = await db
    .select()
    .from(profileReviews)
    .where(eq(profileReviews.workspaceId, auth.workspaceId!))
    .orderBy(desc(profileReviews.createdAt));

  return res.json({ profiles, reviews });
});

brandsRouter.post('/:id/profiles/build', async (req, res) => {
  const auth = await requireAuth(req, res);
  if (!auth) return;
  if (!PERMISSIONS.addSamplesAndBuild(auth.role)) {
    return res.status(403).json({ error: { code: 'FORBIDDEN', message: 'Only Owners and Editors can build profiles.' } });
  }
  const brandId = Number(req.params.id);
  const db = await getDb();
  if (!db) return res.status(503).json({ error: { code: 'DB_UNAVAILABLE', message: 'Database unavailable.' } });

  const [brand] = await db
    .select()
    .from(brands)
    .where(and(eq(brands.id, brandId), eq(brands.workspaceId, auth.workspaceId!)))
    .limit(1);
  if (!brand) return res.status(404).json({ error: { code: 'NOT_FOUND', message: 'Brand not found.' } });

  const samples = await db
    .select()
    .from(voiceSamples)
    .where(and(eq(voiceSamples.brandId, brandId), eq(voiceSamples.workspaceId, auth.workspaceId!)));

  const activeSamples = samples.filter(s => !s.excluded);
  if (activeSamples.length < 5) {
    return res.status(400).json({
      error: { code: 'INSUFFICIENT_SAMPLES', message: 'Add at least 5 samples (50 recommended) before building a profile.' },
    });
  }

  const embRows = await db
    .select()
    .from(sampleEmbeddings)
    .where(inArray(sampleEmbeddings.sampleId, activeSamples.map(s => s.id)));
  const embMap = new Map(embRows.map(e => [e.sampleId, e.vector]));

  const baselineRows = await db.select().from(baselineCorpus).limit(100);
  const existingProfiles = await db
    .select()
    .from(voiceProfiles)
    .where(and(eq(voiceProfiles.brandId, brandId), eq(voiceProfiles.workspaceId, auth.workspaceId!)))
    .orderBy(desc(voiceProfiles.version));

  const nextVersion = (existingProfiles[0]?.version || 0) + 1;
  const built = await buildVoiceProfileFromSamples({
    brandName: brand.name,
    samples: activeSamples.map(s => ({
      id: s.id,
      text: s.text,
      channel: s.channel,
      holdout: s.holdout,
      excluded: s.excluded,
      embedding: embMap.get(s.id),
    })),
    baselineSamples: baselineRows.map(b => ({ text: b.text, channel: b.channel })),
    existingLexicon: existingProfiles[0]?.lexicon,
    useLLM: Boolean(req.body?.useLLM),
  });

  const [created] = await db
    .insert(voiceProfiles)
    .values({
      workspaceId: auth.workspaceId!,
      brandId,
      version: nextVersion,
      status: 'draft',
      traits: built.traits,
      lexicon: built.lexicon,
      channelTargets: built.channelTargets,
      calibration: built.calibration,
      confidence: built.confidence,
      builtFromSampleIds: built.builtFromSampleIds,
      notes: req.body?.notes || `Built v${nextVersion} from ${built.builtFromSampleIds.length} training samples.`,
    })
    .$returningId();

  const [profile] = await db.select().from(voiceProfiles).where(eq(voiceProfiles.id, created.id)).limit(1);
  return res.status(201).json({ profile });
});

// Edit traits / lexicon / submit for review
brandsRouter.patch('/:id/profiles/:profileId', async (req, res) => {
  const auth = await requireAuth(req, res);
  if (!auth) return;
  const brandId = Number(req.params.id);
  const profileId = Number(req.params.profileId);
  if (!canAccessBrand(auth, brandId)) {
    return res.status(404).json({ error: { code: 'NOT_FOUND', message: 'Profile not found.' } });
  }
  if (!PERMISSIONS.addSamplesAndBuild(auth.role) && !PERMISSIONS.approveProfile(auth.role)) {
    return res.status(403).json({ error: { code: 'FORBIDDEN', message: 'Permission denied.' } });
  }

  const db = await getDb();
  if (!db) return res.status(503).json({ error: { code: 'DB_UNAVAILABLE', message: 'Database unavailable.' } });

  const [prof] = await db
    .select()
    .from(voiceProfiles)
    .where(and(eq(voiceProfiles.id, profileId), eq(voiceProfiles.brandId, brandId), eq(voiceProfiles.workspaceId, auth.workspaceId!)))
    .limit(1);
  if (!prof) return res.status(404).json({ error: { code: 'NOT_FOUND', message: 'Profile not found.' } });

  const patch: Record<string, any> = {};
  if (Array.isArray(req.body?.traits)) patch.traits = req.body.traits;
  if (req.body?.lexicon) patch.lexicon = req.body.lexicon;
  if (typeof req.body?.notes === 'string') patch.notes = req.body.notes;
  if (req.body?.status === 'in_review' && prof.status === 'draft') patch.status = 'in_review';

  await db.update(voiceProfiles).set(patch).where(eq(voiceProfiles.id, profileId));
  const [updated] = await db.select().from(voiceProfiles).where(eq(voiceProfiles.id, profileId)).limit(1);
  return res.json({ profile: updated });
});

// Approve or request changes on a profile version (Owner or assigned Reviewer + step-up)
brandsRouter.post('/:id/profiles/:profileId/review', async (req, res) => {
  const auth = await requireAuth(req, res);
  if (!auth) return;
  const brandId = Number(req.params.id);
  const profileId = Number(req.params.profileId);

  if (!PERMISSIONS.approveProfile(auth.role) || !canAccessBrand(auth, brandId)) {
    return res.status(403).json({
      error: { code: 'FORBIDDEN', message: 'Only workspace owners or assigned brand reviewers can approve profiles.' },
    });
  }

  const decision = req.body?.decision as 'approved' | 'changes_requested';
  if (!['approved', 'changes_requested'].includes(decision)) {
    return res.status(400).json({ error: { code: 'INVALID_DECISION', message: 'Specify approved or changes_requested.' } });
  }

  if (decision === 'approved') {
    const okStep = await verifyStepUpOrPassword(auth, req.body?.password);
    if (!okStep) {
      return res.status(403).json({
        error: { code: 'STEP_UP_REQUIRED', message: 'Confirm your password to approve a voice profile.' },
      });
    }
  }

  const db = await getDb();
  if (!db) return res.status(503).json({ error: { code: 'DB_UNAVAILABLE', message: 'Database unavailable.' } });

  const [prof] = await db
    .select()
    .from(voiceProfiles)
    .where(and(eq(voiceProfiles.id, profileId), eq(voiceProfiles.brandId, brandId), eq(voiceProfiles.workspaceId, auth.workspaceId!)))
    .limit(1);
  if (!prof) return res.status(404).json({ error: { code: 'NOT_FOUND', message: 'Profile not found.' } });

  if (decision === 'approved') {
    // Retire previously approved versions
    await db
      .update(voiceProfiles)
      .set({ status: 'retired' })
      .where(and(eq(voiceProfiles.brandId, brandId), eq(voiceProfiles.status, 'approved')));

    await db
      .update(voiceProfiles)
      .set({ status: 'approved', approvedBy: auth.userId, approvedAt: new Date() })
      .where(eq(voiceProfiles.id, profileId));

    await db.update(brands).set({ activeProfileId: profileId }).where(eq(brands.id, brandId));
  } else {
    await db.update(voiceProfiles).set({ status: 'draft' }).where(eq(voiceProfiles.id, profileId));
  }

  await db.insert(profileReviews).values({
    workspaceId: auth.workspaceId!,
    profileId,
    reviewerId: auth.userId,
    decision,
    comments: String(req.body?.comments || ''),
  });

  await recordAudit({
    workspaceId: auth.workspaceId,
    actorId: auth.userId,
    actorEmail: auth.email,
    action: `profile.${decision}`,
    targetType: 'voice_profile',
    targetId: profileId,
    meta: { brandId, version: prof.version },
  });

  const [updated] = await db.select().from(voiceProfiles).where(eq(voiceProfiles.id, profileId)).limit(1);
  return res.json({ profile: updated });
});
