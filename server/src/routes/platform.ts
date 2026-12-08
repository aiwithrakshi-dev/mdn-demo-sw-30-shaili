/*!
 * Shaili · Design & developed by mydesignnexus — https://www.mydesignnexus.in/
 * mydesignnexus
 */

import { Router } from 'express';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import PDFDocument from 'pdfkit';
import { and, desc, eq, gt, isNull } from 'drizzle-orm';
import { getDb } from '../../db';
import {
  apiKeys,
  auditLog,
  baselineCorpus,
  brands,
  extensionTokens,
  invites,
  jobRuns,
  linkCodes,
  memberships,
  notifications,
  outbox,
  plans,
  statements,
  usageEvents,
  users,
  videos,
  webhooksOut,
  workspaces,
} from '../../../drizzle/schema';
import {
  PERMISSIONS,
  randomToken,
  recordAudit,
  resolveSessionFromRequest,
  sha256,
  verifyPassword,
} from '../domain/auth';
import { createApiKeySchema } from '../../../shared/schemas';
import { CREDIT } from '../../../shared/credits';
import { seedDemoData } from '../db/seed';

export const platformRouter = Router();

async function requireAuth(req: any, res: any) {
  const auth = await resolveSessionFromRequest(req);
  if (!auth || !auth.workspaceId) {
    res.status(401).json({ error: { code: 'UNAUTHORIZED', message: 'Sign in required.' } });
    return null;
  }
  return auth;
}

async function checkStepUp(auth: any, password?: string): Promise<boolean> {
  if (auth.stepUpUntil && auth.stepUpUntil.getTime() > Date.now()) return true;
  if (!password) return false;
  const db = await getDb();
  if (!db) return false;
  const [u] = await db.select().from(users).where(eq(users.id, auth.userId)).limit(1);
  return Boolean(u && (await verifyPassword(password, u.passwordHash)));
}

// ============================================================================
// OPENAPI 3.1 SPECIFICATION (rendered at /docs)
// ============================================================================

platformRouter.get('/openapi.json', (_req, res) => {
  return res.json({
    openapi: '3.1.0',
    info: {
      title: 'Shaili Brand-Voice API',
      version: '1.0.0',
      description: `Rewrite drafts in an approved brand voice while preserving every fact, and score copy deterministically. ${CREDIT.line}`,
    },
    servers: [{ url: '/api/v1' }],
    components: {
      securitySchemes: {
        bearerAuth: { type: 'http', scheme: 'bearer', description: 'Shaili API key (sh_live_...)' },
      },
    },
    security: [{ bearerAuth: [] }],
    paths: {
      '/brands': {
        get: { summary: 'List brands accessible to your key', responses: { '200': { description: 'Array of brands' } } },
      },
      '/rewrite': {
        post: {
          summary: 'Rewrite a draft into a brand voice',
          requestBody: {
            required: true,
            content: {
              'application/json': {
                schema: {
                  type: 'object',
                  required: ['brandId', 'text', 'channel'],
                  properties: {
                    brandId: { type: 'integer' },
                    text: { type: 'string' },
                    channel: { type: 'string' },
                    variants: { type: 'integer', minimum: 1, maximum: 3, default: 3 },
                    writeMode: { type: 'string', enum: ['builtin', 'self_hosted', 'basic'] },
                    nudges: {
                      type: 'object',
                      properties: { length: { type: 'number' }, energy: { type: 'number' }, formality: { type: 'number' } },
                    },
                  },
                },
              },
            },
          },
          responses: { '200': { description: 'Scored variants with red-pencil diffs and fact checks' } },
        },
      },
      '/score': {
        post: {
          summary: 'Deterministically score text against an approved voice profile',
          requestBody: {
            required: true,
            content: {
              'application/json': {
                schema: {
                  type: 'object',
                  required: ['brandId', 'text', 'channel'],
                  properties: {
                    brandId: { type: 'integer' },
                    text: { type: 'string' },
                    channel: { type: 'string' },
                  },
                },
              },
            },
          },
          responses: { '200': { description: '0-100 score, band, 6 dimensions, and explanations' } },
        },
      },
    },
  });
});

// ============================================================================
// API KEYS
// ============================================================================

platformRouter.get('/keys', async (req, res) => {
  const auth = await requireAuth(req, res);
  if (!auth) return;
  if (!PERMISSIONS.manageIntegrations(auth.role)) {
    return res.status(403).json({ error: { code: 'FORBIDDEN', message: 'Only Owners and Developers can view API keys.' } });
  }
  const db = await getDb();
  if (!db) return res.status(503).json({ error: { code: 'DB_UNAVAILABLE', message: 'Database unavailable.' } });

  const keys = await db
    .select({
      id: apiKeys.id,
      name: apiKeys.name,
      prefix: apiKeys.prefix,
      lastFour: apiKeys.lastFour,
      scopes: apiKeys.scopes,
      brandIds: apiKeys.brandIds,
      lastUsedAt: apiKeys.lastUsedAt,
      revokedAt: apiKeys.revokedAt,
      createdAt: apiKeys.createdAt,
    })
    .from(apiKeys)
    .where(eq(apiKeys.workspaceId, auth.workspaceId!))
    .orderBy(desc(apiKeys.createdAt));

  return res.json({ keys });
});

platformRouter.post('/keys', async (req, res) => {
  const auth = await requireAuth(req, res);
  if (!auth) return;
  if (!PERMISSIONS.manageIntegrations(auth.role)) {
    return res.status(403).json({ error: { code: 'FORBIDDEN', message: 'Only Owners and Developers can create API keys.' } });
  }

  const parsed = createApiKeySchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ error: { code: 'VALIDATION_ERROR', message: 'Provide key name and scopes.' } });
  }

  const okStep = await checkStepUp(auth, parsed.data.password);
  if (!okStep) {
    return res.status(403).json({ error: { code: 'STEP_UP_REQUIRED', message: 'Confirm your password to create an API key.' } });
  }

  const db = await getDb();
  if (!db) return res.status(503).json({ error: { code: 'DB_UNAVAILABLE', message: 'Database unavailable.' } });

  const rawSecret = `sh_live_${randomToken(18)}`;
  const prefix = rawSecret.slice(0, 14);
  const lastFour = rawSecret.slice(-4);

  const [created] = await db
    .insert(apiKeys)
    .values({
      workspaceId: auth.workspaceId!,
      name: parsed.data.name,
      prefix,
      lastFour,
      keyHash: sha256(rawSecret),
      scopes: parsed.data.scopes,
      brandIds: parsed.data.brandIds,
      createdBy: auth.userId,
    })
    .$returningId();

  await recordAudit({
    workspaceId: auth.workspaceId,
    actorId: auth.userId,
    actorEmail: auth.email,
    action: 'api_key.created',
    targetType: 'api_key',
    targetId: created.id,
    meta: { name: parsed.data.name, scopes: parsed.data.scopes },
  });

  // Key is shown ONCE and never stored in plaintext
  return res.status(201).json({
    id: created.id,
    name: parsed.data.name,
    plainKeyOnce: rawSecret,
    prefix,
    lastFour,
  });
});

platformRouter.delete('/keys/:id', async (req, res) => {
  const auth = await requireAuth(req, res);
  if (!auth) return;
  if (!PERMISSIONS.manageIntegrations(auth.role)) {
    return res.status(403).json({ error: { code: 'FORBIDDEN', message: 'Permission denied.' } });
  }
  const db = await getDb();
  if (!db) return res.status(503).json({ error: { code: 'DB_UNAVAILABLE', message: 'Database unavailable.' } });

  await db
    .update(apiKeys)
    .set({ revokedAt: new Date() })
    .where(and(eq(apiKeys.id, Number(req.params.id)), eq(apiKeys.workspaceId, auth.workspaceId!)));

  await recordAudit({
    workspaceId: auth.workspaceId,
    actorId: auth.userId,
    actorEmail: auth.email,
    action: 'api_key.revoked',
    targetType: 'api_key',
    targetId: req.params.id,
  });
  return res.json({ ok: true });
});

// ============================================================================
// CHROME EXTENSION LINKING & DOWNLOAD
// ============================================================================

platformRouter.post('/extension/link-code', async (req, res) => {
  const deviceName = String(req.body?.deviceName || 'Chrome Side Panel').slice(0, 100);
  const db = await getDb();
  if (!db) return res.status(503).json({ error: { code: 'DB_UNAVAILABLE', message: 'Database unavailable.' } });

  const code = `SH-${crypto.randomBytes(3).toString('hex').toUpperCase()}`;
  const expiresAt = new Date(Date.now() + 10 * 60 * 1000);
  await db.insert(linkCodes).values({
    deviceName,
    codeHash: sha256(code),
    plainCodePreview: code.slice(0, 5),
    expiresAt,
  });

  return res.status(201).json({ code, expiresAt: expiresAt.toISOString(), linkUrl: '/link' });
});

platformRouter.post('/extension/claim', async (req, res) => {
  const auth = await requireAuth(req, res);
  if (!auth) return;
  const code = String(req.body?.code || '').trim().toUpperCase();
  const brandIds = Array.isArray(req.body?.brandIds) ? req.body.brandIds.map(Number) : [];
  const okStep = await checkStepUp(auth, req.body?.password);
  if (!okStep) {
    return res.status(403).json({ error: { code: 'STEP_UP_REQUIRED', message: 'Confirm your password to link a browser extension.' } });
  }

  const db = await getDb();
  if (!db) return res.status(503).json({ error: { code: 'DB_UNAVAILABLE', message: 'Database unavailable.' } });

  const [lc] = await db
    .select()
    .from(linkCodes)
    .where(and(eq(linkCodes.codeHash, sha256(code)), isNull(linkCodes.usedAt), gt(linkCodes.expiresAt, new Date())))
    .limit(1);

  if (!lc) {
    return res.status(400).json({ error: { code: 'INVALID_CODE', message: 'That link code is invalid or expired.' } });
  }

  const rawToken = `sh_ext_${randomToken(18)}`;
  const [tok] = await db
    .insert(extensionTokens)
    .values({
      workspaceId: auth.workspaceId!,
      userId: auth.userId,
      deviceName: lc.deviceName,
      tokenHash: sha256(rawToken),
      brandIds,
    })
    .$returningId();

  await db
    .update(linkCodes)
    .set({ workspaceId: auth.workspaceId!, userId: auth.userId, brandIds, usedAt: new Date() })
    .where(eq(linkCodes.id, lc.id));

  return res.status(201).json({ id: tok.id, deviceName: lc.deviceName, tokenOnce: rawToken });
});

platformRouter.get('/extension/tokens', async (req, res) => {
  const auth = await requireAuth(req, res);
  if (!auth) return;
  const db = await getDb();
  if (!db) return res.status(503).json({ error: { code: 'DB_UNAVAILABLE', message: 'Database unavailable.' } });

  const tokens = await db
    .select({
      id: extensionTokens.id,
      deviceName: extensionTokens.deviceName,
      brandIds: extensionTokens.brandIds,
      lastUsedAt: extensionTokens.lastUsedAt,
      revokedAt: extensionTokens.revokedAt,
      createdAt: extensionTokens.createdAt,
    })
    .from(extensionTokens)
    .where(eq(extensionTokens.workspaceId, auth.workspaceId!))
    .orderBy(desc(extensionTokens.createdAt));

  return res.json({ tokens });
});

platformRouter.delete('/extension/tokens/:id', async (req, res) => {
  const auth = await requireAuth(req, res);
  if (!auth) return;
  const db = await getDb();
  if (!db) return res.status(503).json({ error: { code: 'DB_UNAVAILABLE', message: 'Database unavailable.' } });

  await db
    .update(extensionTokens)
    .set({ revokedAt: new Date() })
    .where(and(eq(extensionTokens.id, Number(req.params.id)), eq(extensionTokens.workspaceId, auth.workspaceId!)));
  return res.json({ ok: true });
});

platformRouter.get('/extension/download', (_req, res) => {
  const zipPath = path.resolve(import.meta.dirname, '../../../dist/shaili-chrome-extension.zip');
  if (!fs.existsSync(zipPath)) {
    return res.status(404).json({ error: { code: 'NOT_BUILT', message: 'Extension zip is being prepared.' } });
  }
  res.download(zipPath, 'shaili-chrome-extension.zip');
});

// ============================================================================
// WEBHOOKS
// ============================================================================

platformRouter.get('/webhooks', async (req, res) => {
  const auth = await requireAuth(req, res);
  if (!auth) return;
  const db = await getDb();
  if (!db) return res.status(503).json({ error: { code: 'DB_UNAVAILABLE', message: 'Database unavailable.' } });

  const hooks = await db
    .select()
    .from(webhooksOut)
    .where(eq(webhooksOut.workspaceId, auth.workspaceId!))
    .orderBy(desc(webhooksOut.createdAt));
  return res.json({ webhooks: hooks });
});

platformRouter.post('/webhooks', async (req, res) => {
  const auth = await requireAuth(req, res);
  if (!auth) return;
  if (!PERMISSIONS.manageIntegrations(auth.role)) {
    return res.status(403).json({ error: { code: 'FORBIDDEN', message: 'Permission denied.' } });
  }
  const url = String(req.body?.url || '').trim();
  const events = Array.isArray(req.body?.events) ? req.body.events : ['profile.approved', 'rewrite.accepted'];
  if (!url.startsWith('http')) {
    return res.status(400).json({ error: { code: 'VALIDATION_ERROR', message: 'Provide a valid webhook URL.' } });
  }
  const db = await getDb();
  if (!db) return res.status(503).json({ error: { code: 'DB_UNAVAILABLE', message: 'Database unavailable.' } });

  const secret = `whsec_${randomToken(16)}`;
  const [created] = await db
    .insert(webhooksOut)
    .values({ workspaceId: auth.workspaceId!, url, secret, events, active: true })
    .$returningId();

  return res.status(201).json({ id: created.id, url, secret, events });
});

// ============================================================================
// USAGE & STATEMENTS (No payments — quota statements only)
// ============================================================================

platformRouter.get('/usage', async (req, res) => {
  const auth = await requireAuth(req, res);
  if (!auth) return;
  if (!PERMISSIONS.viewUsage(auth.role)) {
    return res.status(403).json({ error: { code: 'FORBIDDEN', message: 'You do not have permission to view workspace usage.' } });
  }
  const db = await getDb();
  if (!db) return res.status(503).json({ error: { code: 'DB_UNAVAILABLE', message: 'Database unavailable.' } });

  const [ws] = await db.select().from(workspaces).where(eq(workspaces.id, auth.workspaceId!)).limit(1);
  const [plan] = ws ? await db.select().from(plans).where(eq(plans.id, ws.planId)).limit(1) : [];
  const wsBrands = await db.select().from(brands).where(eq(brands.workspaceId, auth.workspaceId!));
  const brandNameMap = new Map(wsBrands.map(b => [b.id, b.name]));

  const events = await db
    .select()
    .from(usageEvents)
    .where(eq(usageEvents.workspaceId, auth.workspaceId!))
    .orderBy(desc(usageEvents.createdAt));

  const stmtRows = await db
    .select()
    .from(statements)
    .where(eq(statements.workspaceId, auth.workspaceId!))
    .orderBy(desc(statements.periodMonth));

  const byBrand: Record<string, number> = {};
  const bySource: Record<string, number> = {};
  const byChannel: Record<string, number> = {};
  const dailyMap = new Map<string, number>();
  let totalWords = 0;
  let totalCalls = 0;

  for (const e of events) {
    totalWords += e.words;
    totalCalls += e.calls;
    const bName = brandNameMap.get(e.brandId) || `Brand #${e.brandId}`;
    byBrand[bName] = (byBrand[bName] || 0) + e.words;
    bySource[e.source] = (bySource[e.source] || 0) + e.words;
    byChannel[e.channel] = (byChannel[e.channel] || 0) + e.words;
    const day = new Date(e.createdAt).toISOString().slice(0, 10);
    dailyMap.set(day, (dailyMap.get(day) || 0) + e.words);
  }

  const daily = Array.from(dailyMap.entries())
    .sort((a, b) => a[0].localeCompare(b[0]))
    .map(([date, words]) => ({ date, words }));

  return res.json({
    plan: plan || { name: 'Agency Studio', maxBrands: 15, wordsPerMonth: 750000, apiCallsPerMinute: 120 },
    totalWords,
    totalCalls,
    byBrand,
    bySource,
    byChannel,
    daily,
    statements: stmtRows,
  });
});

platformRouter.get('/statements/:id/pdf', async (req, res) => {
  const auth = await requireAuth(req, res);
  if (!auth) return;
  const db = await getDb();
  if (!db) return res.status(503).json({ error: { code: 'DB_UNAVAILABLE', message: 'Database unavailable.' } });

  const [stmt] = await db
    .select()
    .from(statements)
    .where(and(eq(statements.id, Number(req.params.id)), eq(statements.workspaceId, auth.workspaceId!)))
    .limit(1);
  if (!stmt) return res.status(404).json({ error: { code: 'NOT_FOUND', message: 'Statement not found.' } });

  res.setHeader('Content-Type', 'application/pdf');
  res.setHeader('Content-Disposition', `attachment; filename="shaili-statement-${stmt.periodMonth}.pdf"`);

  const doc = new PDFDocument({ margin: 48 });
  doc.pipe(res);
  doc.fontSize(22).fillColor('#161514').text('Shaili — Monthly Usage Statement');
  doc.moveDown(0.3);
  doc.fontSize(11).fillColor('#B8371F').text('Usage statement: no payment collected');
  doc.moveDown(1);
  doc.fontSize(12).fillColor('#161514').text(`Workspace: ${auth.workspaceName}`);
  doc.text(`Period: ${stmt.periodMonth}`);
  doc.text(`Total words processed: ${stmt.totalWords.toLocaleString()} / ${stmt.quotaWords.toLocaleString()} monthly quota`);
  doc.text(`Total API & editor calls: ${stmt.totalCalls.toLocaleString()}`);
  doc.moveDown(1);
  doc.fontSize(13).text('Words by Brand');
  doc.moveDown(0.4);
  for (const [brand, words] of Object.entries(stmt.breakdown || {})) {
    doc.fontSize(11).fillColor('#5F5C56').text(`• ${brand}: ${Number(words).toLocaleString()} words`);
  }
  doc.moveDown(2);
  doc.fontSize(10).fillColor('#5F5C56').text(CREDIT.line);
  doc.text(`${CREDIT.contact.label}: ${CREDIT.contact.whatsapp}`);
  doc.end();
});

// ============================================================================
// WORKSPACE SETTINGS, TEAM, NOTIFICATIONS, ACTIVITY, VIDEOS
// ============================================================================

platformRouter.get('/workspace', async (req, res) => {
  const auth = await requireAuth(req, res);
  if (!auth) return;
  const db = await getDb();
  if (!db) return res.status(503).json({ error: { code: 'DB_UNAVAILABLE', message: 'Database unavailable.' } });

  const [ws] = await db.select().from(workspaces).where(eq(workspaces.id, auth.workspaceId!)).limit(1);
  const members = await db
    .select({
      id: memberships.id,
      userId: memberships.userId,
      role: memberships.role,
      brandIds: memberships.brandIds,
      name: users.name,
      email: users.email,
    })
    .from(memberships)
    .innerJoin(users, eq(memberships.userId, users.id))
    .where(eq(memberships.workspaceId, auth.workspaceId!));

  const pendingInvites = await db
    .select()
    .from(invites)
    .where(and(eq(invites.workspaceId, auth.workspaceId!), isNull(invites.acceptedAt)));

  return res.json({ workspace: ws, members, invites: pendingInvites });
});

platformRouter.patch('/workspace', async (req, res) => {
  const auth = await requireAuth(req, res);
  if (!auth) return;
  if (!PERMISSIONS.manageWorkspace(auth.role)) {
    return res.status(403).json({ error: { code: 'FORBIDDEN', message: 'Only Owners can update workspace settings.' } });
  }
  const db = await getDb();
  if (!db) return res.status(503).json({ error: { code: 'DB_UNAVAILABLE', message: 'Database unavailable.' } });

  const patch: Record<string, any> = {};
  if (typeof req.body?.name === 'string' && req.body.name.trim()) patch.name = req.body.name.trim();
  if (req.body?.scoreBands) patch.scoreBands = req.body.scoreBands;
  if (req.body?.settings) patch.settings = req.body.settings;

  await db.update(workspaces).set(patch).where(eq(workspaces.id, auth.workspaceId!));
  const [ws] = await db.select().from(workspaces).where(eq(workspaces.id, auth.workspaceId!)).limit(1);
  return res.json({ workspace: ws });
});

platformRouter.post('/team/invite', async (req, res) => {
  const auth = await requireAuth(req, res);
  if (!auth) return;
  if (!PERMISSIONS.manageWorkspace(auth.role)) {
    return res.status(403).json({ error: { code: 'FORBIDDEN', message: 'Only Owners can invite teammates.' } });
  }
  const email = String(req.body?.email || '').trim().toLowerCase();
  const role = (req.body?.role || 'editor') as 'owner' | 'editor' | 'reviewer' | 'developer';
  const brandIds = Array.isArray(req.body?.brandIds) ? req.body.brandIds.map(Number) : [];
  if (!email.includes('@')) return res.status(400).json({ error: { code: 'VALIDATION_ERROR', message: 'Enter a valid email.' } });

  const db = await getDb();
  if (!db) return res.status(503).json({ error: { code: 'DB_UNAVAILABLE', message: 'Database unavailable.' } });

  const rawToken = randomToken(24);
  const expiresAt = new Date(Date.now() + 7 * 86400_000);
  await db.insert(invites).values({
    workspaceId: auth.workspaceId!,
    email,
    role,
    brandIds,
    tokenHash: sha256(rawToken),
    invitedBy: auth.userId,
    expiresAt,
  });

  const invitePath = `/invite/${rawToken}`;
  await db.insert(outbox).values({
    workspaceId: auth.workspaceId!,
    toEmail: email,
    subject: `You’re invited to ${auth.workspaceName} on Shaili`,
    body: `Accept your invite within 7 days: ${invitePath}\n\n${CREDIT.line}`,
    actionUrl: invitePath,
  });

  return res.status(201).json({
    ok: true,
    demoLink: invitePath,
    demoNotice: 'Demo mode: this link would be emailed.',
  });
});

platformRouter.post('/workspace/reset-demo', async (req, res) => {
  const auth = await requireAuth(req, res);
  if (!auth) return;
  if (!PERMISSIONS.manageWorkspace(auth.role)) {
    return res.status(403).json({ error: { code: 'FORBIDDEN', message: 'Only Owners can reset demo data.' } });
  }
  const result = await seedDemoData({ resetDemo: true });
  return res.json({ ok: true, result });
});

platformRouter.get('/notifications', async (req, res) => {
  const auth = await requireAuth(req, res);
  if (!auth) return;
  const db = await getDb();
  if (!db) return res.json({ notifications: [] });

  const rows = await db
    .select()
    .from(notifications)
    .where(eq(notifications.workspaceId, auth.workspaceId!))
    .orderBy(desc(notifications.createdAt))
    .limit(20);
  return res.json({ notifications: rows });
});

platformRouter.get('/activity', async (req, res) => {
  const auth = await requireAuth(req, res);
  if (!auth) return;
  const db = await getDb();
  if (!db) return res.json({ events: [] });

  const events = await db
    .select()
    .from(auditLog)
    .where(eq(auditLog.workspaceId, auth.workspaceId!))
    .orderBy(desc(auditLog.createdAt))
    .limit(60);
  return res.json({ events });
});

platformRouter.get('/videos', async (_req, res) => {
  const db = await getDb();
  if (!db) return res.json({ videos: [] });
  const rows = await db.select().from(videos).orderBy(videos.id);
  return res.json({ videos: rows });
});

// ============================================================================
// PLATFORM ADMIN CONSOLE (/api/v1/admin/*)
// ============================================================================

platformRouter.get('/admin/overview', async (req, res) => {
  const auth = await resolveSessionFromRequest(req);
  if (!auth || !PERMISSIONS.adminConsole(auth.role)) {
    return res.status(403).json({ error: { code: 'FORBIDDEN', message: 'Platform admin access required.' } });
  }
  const db = await getDb();
  if (!db) return res.status(503).json({ error: { code: 'DB_UNAVAILABLE', message: 'Database unavailable.' } });

  const allWs = await db.select().from(workspaces).orderBy(desc(workspaces.createdAt));
  const allPlans = await db.select().from(plans);
  const baseline = await db.select().from(baselineCorpus).limit(40);
  const runs = await db.select().from(jobRuns).orderBy(desc(jobRuns.createdAt)).limit(25);
  const outboxRows = await db.select().from(outbox).orderBy(desc(outbox.createdAt)).limit(25);

  return res.json({
    workspaces: allWs,
    plans: allPlans,
    baselineSample: baseline,
    baselineTotal: 400,
    jobRuns: runs,
    outbox: outboxRows,
    watermark: CREDIT,
  });
});

platformRouter.post('/admin/jobs/run', async (req, res) => {
  const auth = await resolveSessionFromRequest(req);
  if (!auth || !PERMISSIONS.adminConsole(auth.role)) {
    return res.status(403).json({ error: { code: 'FORBIDDEN', message: 'Platform admin access required.' } });
  }
  const jobName = String(req.body?.jobName || 'usage-rollup');
  const started = Date.now();
  const db = await getDb();
  if (!db) return res.status(503).json({ error: { code: 'DB_UNAVAILABLE', message: 'Database unavailable.' } });

  await db.insert(jobRuns).values({
    jobName,
    status: 'ok',
    durationMs: Date.now() - started + 18,
    summary: `Manually triggered ${jobName} by ${auth.email}.`,
  });
  return res.json({ ok: true, jobName });
});
