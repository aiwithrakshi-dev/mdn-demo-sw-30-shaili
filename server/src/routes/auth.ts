/*!
 * Shaili · Design & developed by mydesignnexus — https://www.mydesignnexus.in/
 * mydesignnexus
 */

import { Router } from 'express';
import { and, eq, gt, isNull } from 'drizzle-orm';
import { getDb } from '../../db';
import {
  invites,
  memberships,
  outbox,
  passwordResets,
  plans,
  sessions,
  users,
  workspaces,
} from '../../../drizzle/schema';
import {
  LOCKOUT_DURATION_MS,
  LOCKOUT_MAX_ATTEMPTS,
  SESSION_TTL_MS,
  STEP_UP_TTL_MS,
  clearSessionCookie,
  hashPassword,
  randomToken,
  recordAudit,
  resolveSessionFromRequest,
  setSessionCookie,
  sha256,
  validatePasswordStrength,
  verifyPassword,
} from '../domain/auth';
import { loginSchema, signupSchema } from '../../../shared/schemas';
import { CREDIT } from '../../../shared/credits';

export const authRouter = Router();

const DEMO_MODE = process.env.DEMO_MODE !== 'false';

authRouter.get('/me', async (req, res) => {
  const auth = await resolveSessionFromRequest(req);
  if (!auth) {
    return res.json({ authenticated: false, demoMode: DEMO_MODE, user: null });
  }
  const db = await getDb();
  let userWorkspaces: Array<{ id: number; name: string; slug: string; role: string; isDemo: boolean }> = [];
  if (db) {
    const mems = await db
      .select({
        workspaceId: memberships.workspaceId,
        role: memberships.role,
        name: workspaces.name,
        slug: workspaces.slug,
        isDemo: workspaces.isDemo,
      })
      .from(memberships)
      .innerJoin(workspaces, eq(memberships.workspaceId, workspaces.id))
      .where(eq(memberships.userId, auth.userId));
    userWorkspaces = mems.map(m => ({
      id: m.workspaceId,
      name: m.name,
      slug: m.slug,
      role: m.role,
      isDemo: m.isDemo,
    }));
  }

  return res.json({
    authenticated: true,
    demoMode: DEMO_MODE,
    user: {
      id: auth.userId,
      email: auth.email,
      name: auth.name,
      role: auth.role,
      isPlatformAdmin: auth.isPlatformAdmin,
      workspaceId: auth.workspaceId,
      workspaceName: auth.workspaceName,
      workspaceSlug: auth.workspaceSlug,
      isDemoWorkspace: auth.isDemoWorkspace,
      allowedBrandIds: auth.allowedBrandIds,
      stepUpActive: Boolean(auth.stepUpUntil && auth.stepUpUntil.getTime() > Date.now()),
    },
    workspaces: userWorkspaces,
  });
});

authRouter.post('/login', async (req, res) => {
  const parsed = loginSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({
      error: { code: 'VALIDATION_ERROR', message: 'Invalid email or password format.', fields: parsed.error.flatten().fieldErrors },
    });
  }

  const db = await getDb();
  if (!db) return res.status(503).json({ error: { code: 'DB_UNAVAILABLE', message: 'Database unavailable.' } });

  const email = parsed.data.email.trim().toLowerCase();
  const [user] = await db.select().from(users).where(eq(users.email, email)).limit(1);

  if (!user) {
    return res.status(401).json({ error: { code: 'INVALID_CREDENTIALS', message: 'Incorrect email or password.' } });
  }

  if (user.lockedUntil && user.lockedUntil.getTime() > Date.now()) {
    const mins = Math.ceil((user.lockedUntil.getTime() - Date.now()) / 60000);
    return res.status(423).json({
      error: {
        code: 'ACCOUNT_LOCKED',
        message: `Account locked after repeated failed attempts. Try again in ${mins} minute(s).`,
      },
    });
  }

  const ok = await verifyPassword(parsed.data.password, user.passwordHash);
  if (!ok) {
    const nextAttempts = (user.failedLoginAttempts || 0) + 1;
    const lockedUntil = nextAttempts >= LOCKOUT_MAX_ATTEMPTS ? new Date(Date.now() + LOCKOUT_DURATION_MS) : null;
    await db
      .update(users)
      .set({ failedLoginAttempts: nextAttempts, lockedUntil })
      .where(eq(users.id, user.id));

    await recordAudit({
      actorId: user.id,
      actorEmail: user.email,
      action: lockedUntil ? 'auth.locked_out' : 'auth.login_failed',
      meta: { attempts: nextAttempts },
    });

    if (lockedUntil) {
      return res.status(423).json({
        error: {
          code: 'ACCOUNT_LOCKED',
          message: 'Account locked for 15 minutes after 5 failed sign-in attempts.',
        },
      });
    }
    return res.status(401).json({ error: { code: 'INVALID_CREDENTIALS', message: 'Incorrect email or password.' } });
  }

  await db
    .update(users)
    .set({ failedLoginAttempts: 0, lockedUntil: null, lastSignedIn: new Date() })
    .where(eq(users.id, user.id));

  const [firstMem] = await db
    .select()
    .from(memberships)
    .where(eq(memberships.userId, user.id))
    .limit(1);

  const rawToken = randomToken(32);
  await db.insert(sessions).values({
    userId: user.id,
    workspaceId: firstMem?.workspaceId ?? null,
    tokenHash: sha256(rawToken),
    expiresAt: new Date(Date.now() + SESSION_TTL_MS),
  });

  setSessionCookie(req, res, rawToken);
  await recordAudit({
    workspaceId: firstMem?.workspaceId ?? null,
    actorId: user.id,
    actorEmail: user.email,
    action: 'auth.login',
  });

  return res.json({
    ok: true,
    redirectTo: user.isPlatformAdmin ? '/admin' : '/app',
  });
});

authRouter.post('/signup', async (req, res) => {
  const parsed = signupSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({
      error: { code: 'VALIDATION_ERROR', message: 'Please check the form fields.', fields: parsed.error.flatten().fieldErrors },
    });
  }

  const strengthErr = validatePasswordStrength(parsed.data.password);
  if (strengthErr) {
    return res.status(400).json({ error: { code: 'WEAK_PASSWORD', message: strengthErr } });
  }

  const db = await getDb();
  if (!db) return res.status(503).json({ error: { code: 'DB_UNAVAILABLE', message: 'Database unavailable.' } });

  const email = parsed.data.email.trim().toLowerCase();
  const existing = await db.select().from(users).where(eq(users.email, email)).limit(1);
  if (existing.length > 0) {
    return res.status(409).json({ error: { code: 'EMAIL_EXISTS', message: 'An account with this email already exists.' } });
  }

  const [defaultPlan] = await db.select().from(plans).limit(1);
  const passwordHash = await hashPassword(parsed.data.password);

  const [user] = await db
    .insert(users)
    .values({
      name: parsed.data.name.trim(),
      email,
      passwordHash,
      loginMethod: 'password',
      role: 'user',
      isPlatformAdmin: false,
    })
    .$returningId();

  const slugBase = parsed.data.workspaceName
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')
    .slice(0, 40) || 'workspace';
  const slug = `${slugBase}-${randomToken(3)}`;

  const [ws] = await db
    .insert(workspaces)
    .values({
      slug,
      name: parsed.data.workspaceName.trim(),
      isDemo: false,
      planId: defaultPlan?.id ?? 1,
      scoreBands: { onVoice: 80, close: 65, drifting: 50 },
      settings: { defaultModelMode: 'builtin', watermarkText: CREDIT.watermark },
    })
    .$returningId();

  await db.insert(memberships).values({
    workspaceId: ws.id,
    userId: user.id,
    role: 'owner',
    brandIds: [],
  });

  const rawToken = randomToken(32);
  await db.insert(sessions).values({
    userId: user.id,
    workspaceId: ws.id,
    tokenHash: sha256(rawToken),
    expiresAt: new Date(Date.now() + SESSION_TTL_MS),
  });

  setSessionCookie(req, res, rawToken);
  await recordAudit({ workspaceId: ws.id, actorId: user.id, actorEmail: email, action: 'auth.signup' });

  return res.status(201).json({ ok: true, workspaceId: ws.id, redirectTo: '/app' });
});

authRouter.post('/logout', async (req, res) => {
  const auth = await resolveSessionFromRequest(req);
  const db = await getDb();
  if (auth && db) {
    await db.delete(sessions).where(eq(sessions.id, auth.sessionId));
    await recordAudit({ workspaceId: auth.workspaceId, actorId: auth.userId, actorEmail: auth.email, action: 'auth.logout' });
  }
  clearSessionCookie(req, res);
  return res.json({ ok: true });
});

authRouter.post('/step-up', async (req, res) => {
  const auth = await resolveSessionFromRequest(req);
  if (!auth) return res.status(401).json({ error: { code: 'UNAUTHORIZED', message: 'Sign in required.' } });
  const password = String(req.body?.password || '');
  const db = await getDb();
  if (!db) return res.status(503).json({ error: { code: 'DB_UNAVAILABLE', message: 'Database unavailable.' } });

  const [user] = await db.select().from(users).where(eq(users.id, auth.userId)).limit(1);
  if (!user || !(await verifyPassword(password, user.passwordHash))) {
    return res.status(401).json({ error: { code: 'INVALID_PASSWORD', message: 'Password did not match.' } });
  }

  const stepUpUntil = new Date(Date.now() + STEP_UP_TTL_MS);
  await db.update(sessions).set({ stepUpUntil }).where(eq(sessions.id, auth.sessionId));
  await recordAudit({ workspaceId: auth.workspaceId, actorId: auth.userId, actorEmail: auth.email, action: 'auth.step_up' });
  return res.json({ ok: true, validUntil: stepUpUntil.toISOString() });
});

authRouter.post('/switch-workspace', async (req, res) => {
  const auth = await resolveSessionFromRequest(req);
  if (!auth) return res.status(401).json({ error: { code: 'UNAUTHORIZED', message: 'Sign in required.' } });
  const workspaceId = Number(req.body?.workspaceId);
  const db = await getDb();
  if (!db || !Number.isFinite(workspaceId)) {
    return res.status(400).json({ error: { code: 'INVALID_WORKSPACE', message: 'Invalid workspace.' } });
  }

  const [mem] = await db
    .select()
    .from(memberships)
    .where(and(eq(memberships.userId, auth.userId), eq(memberships.workspaceId, workspaceId)))
    .limit(1);
  if (!mem) {
    return res.status(404).json({ error: { code: 'NOT_FOUND', message: 'Workspace not found.' } });
  }

  await db.update(sessions).set({ workspaceId }).where(eq(sessions.id, auth.sessionId));
  return res.json({ ok: true, workspaceId });
});

authRouter.post('/forgot-password', async (req, res) => {
  const email = String(req.body?.email || '').trim().toLowerCase();
  const db = await getDb();
  if (!db || !email) {
    return res.json({ ok: true, message: 'If an account matches that email, a reset link has been prepared.' });
  }

  const [user] = await db.select().from(users).where(eq(users.email, email)).limit(1);
  if (!user) {
    return res.json({ ok: true, message: 'If an account matches that email, a reset link has been prepared.' });
  }

  const rawToken = randomToken(24);
  const expiresAt = new Date(Date.now() + 30 * 60 * 1000);
  await db.insert(passwordResets).values({
    userId: user.id,
    tokenHash: sha256(rawToken),
    expiresAt,
  });

  const resetPath = `/reset-password/${rawToken}`;
  await db.insert(outbox).values({
    toEmail: user.email,
    subject: 'Reset your Shaili password',
    body: `Use this single-use link within 30 minutes: ${resetPath}\n\n${CREDIT.line}`,
    actionUrl: resetPath,
  });

  return res.json({
    ok: true,
    message: 'Reset link sent to the simulated outbox.',
    ...(DEMO_MODE ? { demoLink: resetPath, demoNotice: 'Demo mode: this link would be emailed.' } : {}),
  });
});

authRouter.post('/reset-password', async (req, res) => {
  const token = String(req.body?.token || '');
  const password = String(req.body?.password || '');
  const strengthErr = validatePasswordStrength(password);
  if (strengthErr) return res.status(400).json({ error: { code: 'WEAK_PASSWORD', message: strengthErr } });

  const db = await getDb();
  if (!db) return res.status(503).json({ error: { code: 'DB_UNAVAILABLE', message: 'Database unavailable.' } });

  const [rec] = await db
    .select()
    .from(passwordResets)
    .where(and(eq(passwordResets.tokenHash, sha256(token)), isNull(passwordResets.usedAt), gt(passwordResets.expiresAt, new Date())))
    .limit(1);

  if (!rec) {
    return res.status(400).json({ error: { code: 'INVALID_TOKEN', message: 'This reset link is invalid or has expired.' } });
  }

  const newHash = await hashPassword(password);
  await db
    .update(users)
    .set({ passwordHash: newHash, failedLoginAttempts: 0, lockedUntil: null })
    .where(eq(users.id, rec.userId));
  await db.update(passwordResets).set({ usedAt: new Date() }).where(eq(passwordResets.id, rec.id));
  await db.delete(sessions).where(eq(sessions.userId, rec.userId));

  return res.json({ ok: true, message: 'Password updated. Sign in with your new password.' });
});

authRouter.get('/invite/:token', async (req, res) => {
  const db = await getDb();
  if (!db) return res.status(503).json({ error: { code: 'DB_UNAVAILABLE', message: 'Database unavailable.' } });

  const [inv] = await db
    .select({
      id: invites.id,
      email: invites.email,
      role: invites.role,
      workspaceId: invites.workspaceId,
      workspaceName: workspaces.name,
      expiresAt: invites.expiresAt,
      acceptedAt: invites.acceptedAt,
    })
    .from(invites)
    .innerJoin(workspaces, eq(invites.workspaceId, workspaces.id))
    .where(and(eq(invites.tokenHash, sha256(req.params.token)), isNull(invites.acceptedAt), gt(invites.expiresAt, new Date())))
    .limit(1);

  if (!inv) return res.status(404).json({ error: { code: 'INVALID_INVITE', message: 'Invite not found or expired.' } });
  return res.json({ invite: inv });
});

authRouter.post('/invite/:token/accept', async (req, res) => {
  const name = String(req.body?.name || '').trim();
  const password = String(req.body?.password || '');
  const strengthErr = validatePasswordStrength(password);
  if (!name || strengthErr) {
    return res.status(400).json({ error: { code: 'VALIDATION_ERROR', message: strengthErr || 'Name is required.' } });
  }

  const db = await getDb();
  if (!db) return res.status(503).json({ error: { code: 'DB_UNAVAILABLE', message: 'Database unavailable.' } });

  const [inv] = await db
    .select()
    .from(invites)
    .where(and(eq(invites.tokenHash, sha256(req.params.token)), isNull(invites.acceptedAt), gt(invites.expiresAt, new Date())))
    .limit(1);

  if (!inv) return res.status(404).json({ error: { code: 'INVALID_INVITE', message: 'Invite not found or expired.' } });

  const passwordHash = await hashPassword(password);
  let [user] = await db.select().from(users).where(eq(users.email, inv.email)).limit(1);
  if (!user) {
    const [created] = await db
      .insert(users)
      .values({ name, email: inv.email, passwordHash, loginMethod: 'password', role: 'user', isPlatformAdmin: false })
      .$returningId();
    user = (await db.select().from(users).where(eq(users.id, created.id)).limit(1))[0];
  }

  await db.insert(memberships).values({
    workspaceId: inv.workspaceId,
    userId: user.id,
    role: inv.role,
    brandIds: inv.brandIds || [],
  });
  await db.update(invites).set({ acceptedAt: new Date() }).where(eq(invites.id, inv.id));

  const rawToken = randomToken(32);
  await db.insert(sessions).values({
    userId: user.id,
    workspaceId: inv.workspaceId,
    tokenHash: sha256(rawToken),
    expiresAt: new Date(Date.now() + SESSION_TTL_MS),
  });
  setSessionCookie(req, res, rawToken);
  return res.json({ ok: true, redirectTo: '/app' });
});
