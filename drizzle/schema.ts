/*!
 * Shaili · Design & developed by mydesignnexus — https://www.mydesignnexus.in/
 * mydesignnexus
 */

import {
  boolean,
  int,
  json,
  mysqlEnum,
  mysqlTable,
  text,
  timestamp,
  varchar,
  index,
} from 'drizzle-orm/mysql-core';

// ============================================================================
// IDENTITY & MULTI-TENANCY
// ============================================================================

export const users = mysqlTable('users', {
  id: int('id').autoincrement().primaryKey(),
  openId: varchar('openId', { length: 64 }).unique(),
  name: varchar('name', { length: 160 }).notNull(),
  email: varchar('email', { length: 320 }).notNull().unique(),
  passwordHash: varchar('password_hash', { length: 255 }),
  loginMethod: varchar('loginMethod', { length: 64 }).default('password'),
  role: mysqlEnum('role', ['user', 'admin']).default('user').notNull(),
  isPlatformAdmin: boolean('is_platform_admin').default(false).notNull(),
  failedLoginAttempts: int('failed_login_attempts').default(0).notNull(),
  lockedUntil: timestamp('locked_until'),
  createdAt: timestamp('createdAt').defaultNow().notNull(),
  updatedAt: timestamp('updatedAt').defaultNow().onUpdateNow().notNull(),
  lastSignedIn: timestamp('lastSignedIn').defaultNow().notNull(),
});

export const sessions = mysqlTable(
  'sessions',
  {
    id: int('id').autoincrement().primaryKey(),
    userId: int('user_id').notNull(),
    workspaceId: int('workspace_id'),
    tokenHash: varchar('token_hash', { length: 128 }).notNull().unique(),
    stepUpUntil: timestamp('step_up_until'),
    expiresAt: timestamp('expires_at').notNull(),
    createdAt: timestamp('created_at').defaultNow().notNull(),
    updatedAt: timestamp('updated_at').defaultNow().onUpdateNow().notNull(),
  },
  t => [index('idx_sessions_user').on(t.userId)]
);

export const plans = mysqlTable('plans', {
  id: int('id').autoincrement().primaryKey(),
  code: varchar('code', { length: 64 }).notNull().unique(),
  name: varchar('name', { length: 120 }).notNull(),
  maxBrands: int('max_brands').notNull(),
  wordsPerMonth: int('words_per_month').notNull(),
  apiCallsPerMinute: int('api_calls_per_minute').notNull(),
  description: text('description'),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().onUpdateNow().notNull(),
});

export const workspaces = mysqlTable('workspaces', {
  id: int('id').autoincrement().primaryKey(),
  slug: varchar('slug', { length: 80 }).notNull().unique(),
  name: varchar('name', { length: 160 }).notNull(),
  city: varchar('city', { length: 120 }),
  isDemo: boolean('is_demo').default(false).notNull(),
  planId: int('plan_id').notNull(),
  scoreBands: json('score_bands')
    .$type<{ onVoice: number; close: number; drifting: number }>()
    .notNull(),
  settings: json('settings')
    .$type<{
      defaultModelMode?: 'builtin' | 'self_hosted' | 'basic';
      demoBannerDismissed?: boolean;
      watermarkText?: string;
    }>()
    .notNull(),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().onUpdateNow().notNull(),
});

export const memberships = mysqlTable(
  'memberships',
  {
    id: int('id').autoincrement().primaryKey(),
    workspaceId: int('workspace_id').notNull(),
    userId: int('user_id').notNull(),
    role: mysqlEnum('role', ['owner', 'editor', 'reviewer', 'developer']).notNull(),
    brandIds: json('brand_ids').$type<number[]>().notNull(),
    createdAt: timestamp('created_at').defaultNow().notNull(),
    updatedAt: timestamp('updated_at').defaultNow().onUpdateNow().notNull(),
  },
  t => [index('idx_memberships_ws_user').on(t.workspaceId, t.userId)]
);

export const invites = mysqlTable(
  'invites',
  {
    id: int('id').autoincrement().primaryKey(),
    workspaceId: int('workspace_id').notNull(),
    email: varchar('email', { length: 320 }).notNull(),
    role: mysqlEnum('role', ['owner', 'editor', 'reviewer', 'developer']).notNull(),
    brandIds: json('brand_ids').$type<number[]>().notNull(),
    tokenHash: varchar('token_hash', { length: 128 }).notNull().unique(),
    invitedBy: int('invited_by').notNull(),
    expiresAt: timestamp('expires_at').notNull(),
    acceptedAt: timestamp('accepted_at'),
    createdAt: timestamp('created_at').defaultNow().notNull(),
  },
  t => [index('idx_invites_ws').on(t.workspaceId)]
);

export const passwordResets = mysqlTable('password_resets', {
  id: int('id').autoincrement().primaryKey(),
  userId: int('user_id').notNull(),
  tokenHash: varchar('token_hash', { length: 128 }).notNull().unique(),
  expiresAt: timestamp('expires_at').notNull(),
  usedAt: timestamp('used_at'),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

// ============================================================================
// VOICES: BRANDS, SAMPLES, FEATURES, EMBEDDINGS, PROFILES
// ============================================================================

export const brands = mysqlTable(
  'brands',
  {
    id: int('id').autoincrement().primaryKey(),
    workspaceId: int('workspace_id').notNull(),
    slug: varchar('slug', { length: 100 }).notNull(),
    name: varchar('name', { length: 160 }).notNull(),
    description: text('description'),
    kind: mysqlEnum('kind', ['brand', 'personal']).default('brand').notNull(),
    consent: json('consent').$type<{
      confirmed: boolean;
      confirmedBy: string;
      confirmedAt: string;
      statement: string;
    } | null>(),
    channels: json('channels').$type<string[]>().notNull(),
    languages: json('languages').$type<string[]>().notNull(),
    modelMode: mysqlEnum('model_mode', ['builtin', 'self_hosted', 'basic'])
      .default('builtin')
      .notNull(),
    modelBaseUrl: varchar('model_base_url', { length: 500 }),
    activeProfileId: int('active_profile_id'),
    createdAt: timestamp('created_at').defaultNow().notNull(),
    updatedAt: timestamp('updated_at').defaultNow().onUpdateNow().notNull(),
  },
  t => [index('idx_brands_ws').on(t.workspaceId)]
);

export const voiceSamples = mysqlTable(
  'voice_samples',
  {
    id: int('id').autoincrement().primaryKey(),
    workspaceId: int('workspace_id').notNull(),
    brandId: int('brand_id').notNull(),
    channel: varchar('channel', { length: 80 }).notNull(),
    language: varchar('language', { length: 32 }).notNull(),
    script: varchar('script', { length: 32 }).notNull(),
    text: text('text').notNull(),
    wordCount: int('word_count').notNull(),
    source: mysqlEnum('source', ['paste', 'file', 'csv', 'feedback']).default('paste').notNull(),
    publishedAt: timestamp('published_at'),
    holdout: boolean('holdout').default(false).notNull(),
    excluded: boolean('excluded').default(false).notNull(),
    sha256: varchar('sha256', { length: 64 }).notNull(),
    createdAt: timestamp('created_at').defaultNow().notNull(),
    updatedAt: timestamp('updated_at').defaultNow().onUpdateNow().notNull(),
  },
  t => [
    index('idx_samples_ws_brand').on(t.workspaceId, t.brandId),
    index('idx_samples_sha').on(t.brandId, t.sha256),
  ]
);

export const sampleFeatures = mysqlTable(
  'sample_features',
  {
    id: int('id').autoincrement().primaryKey(),
    workspaceId: int('workspace_id').notNull(),
    sampleId: int('sample_id').notNull().unique(),
    features: json('features').$type<Record<string, unknown>>().notNull(),
    createdAt: timestamp('created_at').defaultNow().notNull(),
  },
  t => [index('idx_sample_features_ws').on(t.workspaceId)]
);

export const sampleEmbeddings = mysqlTable(
  'sample_embeddings',
  {
    id: int('id').autoincrement().primaryKey(),
    workspaceId: int('workspace_id').notNull(),
    sampleId: int('sample_id').notNull().unique(),
    model: varchar('model', { length: 80 }).default('shaili-multilingual-hash-128').notNull(),
    vector: json('vector').$type<number[]>().notNull(),
    createdAt: timestamp('created_at').defaultNow().notNull(),
  },
  t => [index('idx_sample_embeddings_ws').on(t.workspaceId)]
);

export const voiceProfiles = mysqlTable(
  'voice_profiles',
  {
    id: int('id').autoincrement().primaryKey(),
    workspaceId: int('workspace_id').notNull(),
    brandId: int('brand_id').notNull(),
    version: int('version').notNull(),
    status: mysqlEnum('status', ['draft', 'in_review', 'approved', 'retired'])
      .default('draft')
      .notNull(),
    traits: json('traits')
      .$type<Array<{ id: string; name: string; description: string; quotes: Array<{ text: string; sampleId: string }> }>>()
      .notNull(),
    lexicon: json('lexicon')
      .$type<{
        signaturePhrases: string[];
        preferredTerms: Array<{ use: string; insteadOf: string }>;
        avoidWords: string[];
        spelling: 'indian' | 'british' | 'american' | 'neutral';
        scriptPreference: string;
        signOffs: Record<string, string>;
      }>()
      .notNull(),
    channelTargets: json('channel_targets').$type<Record<string, any>>().notNull(),
    calibration: json('calibration').$type<Record<string, any>>().notNull(),
    confidence: mysqlEnum('confidence', ['Low', 'Medium', 'High']).default('Medium').notNull(),
    builtFromSampleIds: json('built_from_sample_ids').$type<number[]>().notNull(),
    approvedBy: int('approved_by'),
    approvedAt: timestamp('approved_at'),
    notes: text('notes'),
    createdAt: timestamp('created_at').defaultNow().notNull(),
    updatedAt: timestamp('updated_at').defaultNow().onUpdateNow().notNull(),
  },
  t => [index('idx_profiles_ws_brand').on(t.workspaceId, t.brandId)]
);

export const profileReviews = mysqlTable(
  'profile_reviews',
  {
    id: int('id').autoincrement().primaryKey(),
    workspaceId: int('workspace_id').notNull(),
    profileId: int('profile_id').notNull(),
    reviewerId: int('reviewer_id').notNull(),
    decision: mysqlEnum('decision', ['approved', 'changes_requested', 'comment']).notNull(),
    comments: text('comments'),
    createdAt: timestamp('created_at').defaultNow().notNull(),
  },
  t => [index('idx_profile_reviews_ws').on(t.workspaceId)]
);

// ============================================================================
// WRITING: REWRITES, SCORES, FEEDBACK, TRAINING EXPORTS
// ============================================================================

export const rewrites = mysqlTable(
  'rewrites',
  {
    id: int('id').autoincrement().primaryKey(),
    workspaceId: int('workspace_id').notNull(),
    brandId: int('brand_id').notNull(),
    userId: int('user_id'),
    profileVersion: int('profile_version').notNull(),
    channel: varchar('channel', { length: 80 }).notNull(),
    inputText: text('input_text').notNull(),
    options: json('options').$type<{
      length?: number;
      energy?: number;
      formality?: number;
      useDraftProfile?: boolean;
    }>(),
    writeMode: mysqlEnum('write_mode', ['builtin', 'self_hosted', 'basic']).notNull(),
    model: varchar('model', { length: 120 }).notNull(),
    variants: json('variants').$type<any[]>().notNull(),
    chosenVariant: int('chosen_variant').default(0).notNull(),
    finalText: text('final_text'),
    sentenceDecisions: json('sentence_decisions').$type<Record<string, 'accept' | 'reject'>>(),
    overrideReason: text('override_reason'),
    status: mysqlEnum('status', ['draft', 'accepted', 'edited', 'rejected'])
      .default('draft')
      .notNull(),
    wordsIn: int('words_in').default(0).notNull(),
    wordsOut: int('words_out').default(0).notNull(),
    latencyMs: int('latency_ms').default(0).notNull(),
    source: mysqlEnum('source', ['app', 'api', 'mcp', 'extension', 'docs'])
      .default('app')
      .notNull(),
    createdAt: timestamp('created_at').defaultNow().notNull(),
    updatedAt: timestamp('updated_at').defaultNow().onUpdateNow().notNull(),
  },
  t => [index('idx_rewrites_ws_brand').on(t.workspaceId, t.brandId)]
);

export const scores = mysqlTable(
  'scores',
  {
    id: int('id').autoincrement().primaryKey(),
    workspaceId: int('workspace_id').notNull(),
    brandId: int('brand_id').notNull(),
    profileVersion: int('profile_version').notNull(),
    channel: varchar('channel', { length: 80 }).notNull(),
    textSha256: varchar('text_sha256', { length: 64 }).notNull(),
    sampleSnippet: varchar('sample_snippet', { length: 240 }),
    total: int('total').notNull(),
    band: varchar('band', { length: 32 }).notNull(),
    dimensions: json('dimensions').$type<Record<string, number>>().notNull(),
    explanations: json('explanations').$type<any[]>().notNull(),
    source: varchar('source', { length: 32 }).default('app').notNull(),
    createdAt: timestamp('created_at').defaultNow().notNull(),
  },
  t => [index('idx_scores_ws_brand').on(t.workspaceId, t.brandId)]
);

export const feedbackItems = mysqlTable(
  'feedback_items',
  {
    id: int('id').autoincrement().primaryKey(),
    workspaceId: int('workspace_id').notNull(),
    brandId: int('brand_id').notNull(),
    rewriteId: int('rewrite_id').notNull(),
    kind: mysqlEnum('kind', ['accepted', 'edited', 'rejected']).notNull(),
    status: mysqlEnum('status', ['pending', 'approved', 'declined']).default('pending').notNull(),
    reviewerId: int('reviewer_id'),
    reviewedAt: timestamp('reviewed_at'),
    notes: text('notes'),
    createdAt: timestamp('created_at').defaultNow().notNull(),
    updatedAt: timestamp('updated_at').defaultNow().onUpdateNow().notNull(),
  },
  t => [index('idx_feedback_ws_brand').on(t.workspaceId, t.brandId)]
);

export const trainingExports = mysqlTable(
  'training_exports',
  {
    id: int('id').autoincrement().primaryKey(),
    workspaceId: int('workspace_id').notNull(),
    brandId: int('brand_id').notNull(),
    filePath: varchar('file_path', { length: 500 }).notNull(),
    pairs: int('pairs').notNull(),
    createdBy: int('created_by').notNull(),
    createdAt: timestamp('created_at').defaultNow().notNull(),
  },
  t => [index('idx_exports_ws').on(t.workspaceId)]
);

// ============================================================================
// PLATFORM: API KEYS, EXTENSION, WEBHOOKS, USAGE, BASELINE, JOBS, VIDEOS
// ============================================================================

export const apiKeys = mysqlTable(
  'api_keys',
  {
    id: int('id').autoincrement().primaryKey(),
    workspaceId: int('workspace_id').notNull(),
    name: varchar('name', { length: 120 }).notNull(),
    prefix: varchar('prefix', { length: 24 }).notNull(),
    lastFour: varchar('last_four', { length: 8 }).notNull(),
    keyHash: varchar('key_hash', { length: 128 }).notNull().unique(),
    scopes: json('scopes').$type<string[]>().notNull(),
    brandIds: json('brand_ids').$type<number[]>().notNull(),
    createdBy: int('created_by').notNull(),
    expiresAt: timestamp('expires_at'),
    lastUsedAt: timestamp('last_used_at'),
    revokedAt: timestamp('revoked_at'),
    createdAt: timestamp('created_at').defaultNow().notNull(),
  },
  t => [index('idx_api_keys_ws').on(t.workspaceId)]
);

export const extensionTokens = mysqlTable(
  'extension_tokens',
  {
    id: int('id').autoincrement().primaryKey(),
    workspaceId: int('workspace_id').notNull(),
    userId: int('user_id').notNull(),
    deviceName: varchar('device_name', { length: 120 }).notNull(),
    tokenHash: varchar('token_hash', { length: 128 }).notNull().unique(),
    brandIds: json('brand_ids').$type<number[]>().notNull(),
    lastUsedAt: timestamp('last_used_at'),
    revokedAt: timestamp('revoked_at'),
    createdAt: timestamp('created_at').defaultNow().notNull(),
  },
  t => [index('idx_ext_tokens_ws').on(t.workspaceId)]
);

export const linkCodes = mysqlTable('link_codes', {
  id: int('id').autoincrement().primaryKey(),
  workspaceId: int('workspace_id'),
  userId: int('user_id'),
  deviceName: varchar('device_name', { length: 120 }).notNull(),
  codeHash: varchar('code_hash', { length: 128 }).notNull().unique(),
  plainCodePreview: varchar('plain_code_preview', { length: 16 }),
  brandIds: json('brand_ids').$type<number[]>(),
  expiresAt: timestamp('expires_at').notNull(),
  usedAt: timestamp('used_at'),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const usageEvents = mysqlTable(
  'usage_events',
  {
    id: int('id').autoincrement().primaryKey(),
    workspaceId: int('workspace_id').notNull(),
    brandId: int('brand_id').notNull(),
    userId: int('user_id'),
    apiKeyId: int('api_key_id'),
    channel: varchar('channel', { length: 80 }).notNull(),
    words: int('words').notNull(),
    calls: int('calls').default(1).notNull(),
    source: mysqlEnum('source', ['app', 'api', 'mcp', 'extension', 'docs']).notNull(),
    createdAt: timestamp('created_at').defaultNow().notNull(),
  },
  t => [index('idx_usage_ws_date').on(t.workspaceId, t.createdAt)]
);

export const statements = mysqlTable(
  'statements',
  {
    id: int('id').autoincrement().primaryKey(),
    workspaceId: int('workspace_id').notNull(),
    periodMonth: varchar('period_month', { length: 16 }).notNull(),
    totalWords: int('total_words').notNull(),
    totalCalls: int('total_calls').notNull(),
    quotaWords: int('quota_words').notNull(),
    breakdown: json('breakdown').$type<Record<string, any>>().notNull(),
    createdAt: timestamp('created_at').defaultNow().notNull(),
  },
  t => [index('idx_statements_ws').on(t.workspaceId)]
);

export const webhooksOut = mysqlTable(
  'webhooks_out',
  {
    id: int('id').autoincrement().primaryKey(),
    workspaceId: int('workspace_id').notNull(),
    url: varchar('url', { length: 500 }).notNull(),
    secret: varchar('secret', { length: 128 }).notNull(),
    events: json('events').$type<string[]>().notNull(),
    active: boolean('active').default(true).notNull(),
    createdAt: timestamp('created_at').defaultNow().notNull(),
  },
  t => [index('idx_webhooks_ws').on(t.workspaceId)]
);

export const webhookDeliveries = mysqlTable(
  'webhook_deliveries',
  {
    id: int('id').autoincrement().primaryKey(),
    workspaceId: int('workspace_id').notNull(),
    webhookId: int('webhook_id').notNull(),
    event: varchar('event', { length: 64 }).notNull(),
    payload: json('payload').$type<Record<string, any>>().notNull(),
    statusCode: int('status_code'),
    attempts: int('attempts').default(1).notNull(),
    deliveredAt: timestamp('delivered_at'),
    createdAt: timestamp('created_at').defaultNow().notNull(),
  },
  t => [index('idx_wh_deliv_ws').on(t.workspaceId)]
);

export const baselineCorpus = mysqlTable('baseline_corpus', {
  id: int('id').autoincrement().primaryKey(),
  language: varchar('language', { length: 32 }).notNull(),
  channel: varchar('channel', { length: 80 }).notNull(),
  text: text('text').notNull(),
  wordCount: int('word_count').notNull(),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const outbox = mysqlTable('outbox', {
  id: int('id').autoincrement().primaryKey(),
  workspaceId: int('workspace_id'),
  toEmail: varchar('to_email', { length: 320 }).notNull(),
  subject: varchar('subject', { length: 240 }).notNull(),
  body: text('body').notNull(),
  actionUrl: varchar('action_url', { length: 500 }),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const notifications = mysqlTable(
  'notifications',
  {
    id: int('id').autoincrement().primaryKey(),
    workspaceId: int('workspace_id').notNull(),
    userId: int('user_id'),
    title: varchar('title', { length: 200 }).notNull(),
    body: text('body').notNull(),
    href: varchar('href', { length: 255 }),
    readAt: timestamp('read_at'),
    createdAt: timestamp('created_at').defaultNow().notNull(),
  },
  t => [index('idx_notif_ws').on(t.workspaceId)]
);

export const auditLog = mysqlTable(
  'audit_log',
  {
    id: int('id').autoincrement().primaryKey(),
    workspaceId: int('workspace_id'),
    actorId: int('actor_id'),
    actorEmail: varchar('actor_email', { length: 320 }),
    action: varchar('action', { length: 120 }).notNull(),
    targetType: varchar('target_type', { length: 80 }),
    targetId: varchar('target_id', { length: 80 }),
    meta: json('meta').$type<Record<string, any>>(),
    createdAt: timestamp('created_at').defaultNow().notNull(),
  },
  t => [index('idx_audit_ws').on(t.workspaceId)]
);

export const jobs = mysqlTable('jobs', {
  id: int('id').autoincrement().primaryKey(),
  workspaceId: int('workspace_id'),
  kind: varchar('kind', { length: 80 }).notNull(),
  status: mysqlEnum('status', ['queued', 'running', 'completed', 'failed'])
    .default('queued')
    .notNull(),
  payload: json('payload').$type<Record<string, any>>(),
  result: json('result').$type<Record<string, any>>(),
  attempts: int('attempts').default(0).notNull(),
  lockedAt: timestamp('locked_at'),
  finishedAt: timestamp('finished_at'),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const jobRuns = mysqlTable('job_runs', {
  id: int('id').autoincrement().primaryKey(),
  jobName: varchar('job_name', { length: 100 }).notNull(),
  status: mysqlEnum('status', ['ok', 'failed']).default('ok').notNull(),
  durationMs: int('duration_ms').default(0).notNull(),
  summary: text('summary'),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const videos = mysqlTable('videos', {
  id: int('id').autoincrement().primaryKey(),
  slug: varchar('slug', { length: 100 }).notNull().unique(),
  kind: mysqlEnum('kind', ['product_film', 'chapter_clip']).notNull(),
  chapter: varchar('chapter', { length: 32 }),
  title: varchar('title', { length: 200 }).notNull(),
  description: text('description'),
  mp4Url1080: varchar('mp4_url_1080', { length: 500 }),
  mp4Url720: varchar('mp4_url_720', { length: 500 }),
  webmUrl: varchar('webm_url', { length: 500 }),
  posterUrl: varchar('poster_url', { length: 500 }),
  captionsUrl: varchar('captions_url', { length: 500 }),
  chaptersUrl: varchar('chapters_url', { length: 500 }),
  transcript: text('transcript'),
  chapters: json('chapters').$type<Array<{ number: string; title: string; startSec: number; endSec: number }>>(),
  durationSec: int('duration_sec').default(115).notNull(),
  appVersion: varchar('app_version', { length: 32 }).default('1.0.0').notNull(),
  syncPassed: boolean('sync_passed').default(false).notNull(),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().onUpdateNow().notNull(),
});

export type User = typeof users.$inferSelect;
export type InsertUser = typeof users.$inferInsert;
