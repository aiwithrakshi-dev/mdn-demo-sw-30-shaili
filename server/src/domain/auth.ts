/*!
 * Shaili · Design & developed by mydesignnexus — https://www.mydesignnexus.in/
 * mydesignnexus
 */

import crypto from 'node:crypto';
import bcrypt from 'bcryptjs';
import type { Request, Response } from 'express';
import { and, eq, gt, isNull } from 'drizzle-orm';
import { getDb } from '../../db';
import { auditLog, memberships, sessions, users, workspaces } from '../../../drizzle/schema';
import type { UserRole } from '../../../shared/schemas';

export const SESSION_COOKIE = 'sh_session';
export const SESSION_TTL_MS = 12 * 60 * 60 * 1000; // 12 hours sliding
export const LOCKOUT_MAX_ATTEMPTS = 5;
export const LOCKOUT_DURATION_MS = 15 * 60 * 1000; // 15 minutes
export const STEP_UP_TTL_MS = 10 * 60 * 1000; // 10 minutes

const COMMON_PASSWORDS = new Set([
  'password123',
  '1234567890',
  'qwerty1234',
  'admin12345',
  'welcome123',
  'letmein123',
]);

export function sha256(value: string): string {
  return crypto.createHash('sha256').update(value).digest('hex');
}

export function randomToken(bytes = 32): string {
  return crypto.randomBytes(bytes).toString('hex');
}

export function validatePasswordStrength(password: string): string | null {
  if (password.length < 10) return 'Password must be at least 10 characters long.';
  if (!/[A-Za-z]/.test(password) || !/[0-9]/.test(password)) {
    return 'Password must contain at least one letter and one number.';
  }
  if (COMMON_PASSWORDS.has(password.toLowerCase())) {
    return 'That password is too common. Choose a stronger password.';
  }
  return null;
}

export async function hashPassword(password: string): Promise<string> {
  return bcrypt.hash(password, 10);
}

export async function verifyPassword(password: string, hash: string | null): Promise<boolean> {
  if (!hash) return false;
  return bcrypt.compare(password, hash);
}

export function setSessionCookie(req: Request, res: Response, rawToken: string) {
  const isHttps =
    req.secure ||
    req.headers['x-forwarded-proto'] === 'https' ||
    Boolean(req.headers['x-forwarded-host']) ||
    (req.headers.host && !req.headers.host.startsWith('localhost') && !req.headers.host.startsWith('127.0.0.1'));

  res.cookie(SESSION_COOKIE, rawToken, {
    httpOnly: true,
    secure: Boolean(isHttps),
    sameSite: isHttps ? 'none' : 'lax',
    maxAge: SESSION_TTL_MS,
    path: '/',
  });
}

export function clearSessionCookie(req: Request, res: Response) {
  const isHttps =
    req.secure ||
    req.headers['x-forwarded-proto'] === 'https' ||
    Boolean(req.headers['x-forwarded-host']) ||
    (req.headers.host && !req.headers.host.startsWith('localhost') && !req.headers.host.startsWith('127.0.0.1'));

  res.clearCookie(SESSION_COOKIE, {
    httpOnly: true,
    secure: Boolean(isHttps),
    sameSite: isHttps ? 'none' : 'lax',
    path: '/',
  });
}

export interface AuthContext {
  userId: number;
  email: string;
  name: string;
  isPlatformAdmin: boolean;
  sessionId: number;
  stepUpUntil: Date | null;
  workspaceId: number | null;
  workspaceName: string | null;
  workspaceSlug: string | null;
  isDemoWorkspace: boolean;
  role: UserRole;
  allowedBrandIds: number[]; // empty for non-reviewers means all brands in workspace
}

export async function resolveSessionFromRequest(req: Request): Promise<AuthContext | null> {
  const rawToken = req.cookies?.[SESSION_COOKIE];
  if (!rawToken || typeof rawToken !== 'string') return null;

  const db = await getDb();
  if (!db) return null;

  const tokenHash = sha256(rawToken);
  const now = new Date();
  const [sess] = await db
    .select()
    .from(sessions)
    .where(and(eq(sessions.tokenHash, tokenHash), gt(sessions.expiresAt, now)))
    .limit(1);

  if (!sess) return null;

  const [user] = await db.select().from(users).where(eq(users.id, sess.userId)).limit(1);
  if (!user) return null;

  // Sliding refresh if less than 6 hours left
  if (sess.expiresAt.getTime() - now.getTime() < SESSION_TTL_MS / 2) {
    await db
      .update(sessions)
      .set({ expiresAt: new Date(Date.now() + SESSION_TTL_MS) })
      .where(eq(sessions.id, sess.id));
  }

  // Resolve active workspace & membership
  const userMemberships = await db
    .select()
    .from(memberships)
    .where(eq(memberships.userId, user.id));

  let activeMembership = sess.workspaceId
    ? userMemberships.find(m => m.workspaceId === sess.workspaceId)
    : userMemberships[0];

  if (!activeMembership && userMemberships.length > 0) {
    activeMembership = userMemberships[0];
  }

  let ws: typeof workspaces.$inferSelect | undefined;
  if (activeMembership) {
    const [found] = await db
      .select()
      .from(workspaces)
      .where(eq(workspaces.id, activeMembership.workspaceId))
      .limit(1);
    ws = found;
  }

  const role: UserRole = user.isPlatformAdmin
    ? 'platform_admin'
    : (activeMembership?.role as UserRole) || 'editor';

  return {
    userId: user.id,
    email: user.email,
    name: user.name,
    isPlatformAdmin: user.isPlatformAdmin,
    sessionId: sess.id,
    stepUpUntil: sess.stepUpUntil ?? null,
    workspaceId: ws?.id ?? null,
    workspaceName: ws?.name ?? null,
    workspaceSlug: ws?.slug ?? null,
    isDemoWorkspace: ws?.isDemo ?? false,
    role,
    allowedBrandIds: activeMembership?.brandIds ?? [],
  };
}

export async function recordAudit(entry: {
  workspaceId?: number | null;
  actorId?: number | null;
  actorEmail?: string | null;
  action: string;
  targetType?: string;
  targetId?: string | number;
  meta?: Record<string, any>;
}) {
  try {
    const db = await getDb();
    if (!db) return;
    await db.insert(auditLog).values({
      workspaceId: entry.workspaceId ?? null,
      actorId: entry.actorId ?? null,
      actorEmail: entry.actorEmail ?? null,
      action: entry.action,
      targetType: entry.targetType ?? null,
      targetId: entry.targetId != null ? String(entry.targetId) : null,
      meta: entry.meta ?? {},
    });
  } catch (err) {
    console.warn('[audit] failed to record:', err);
  }
}

export function canAccessBrand(auth: AuthContext, brandId: number): boolean {
  if (auth.role === 'platform_admin') return true;
  if (auth.role === 'reviewer') {
    return auth.allowedBrandIds.includes(brandId);
  }
  return true;
}

export const PERMISSIONS = {
  manageWorkspace: (r: UserRole) => r === 'owner',
  addSamplesAndBuild: (r: UserRole) => r === 'owner' || r === 'editor',
  approveProfile: (r: UserRole) => r === 'owner' || r === 'reviewer',
  rewriteAndScore: (r: UserRole) => r === 'owner' || r === 'editor' || r === 'reviewer',
  approveFeedbackAndExport: (r: UserRole) => r === 'owner' || r === 'reviewer',
  manageIntegrations: (r: UserRole) => r === 'owner' || r === 'developer',
  viewUsage: (r: UserRole) => r === 'owner' || r === 'editor' || r === 'developer',
  adminConsole: (r: UserRole) => r === 'platform_admin',
} as const;
