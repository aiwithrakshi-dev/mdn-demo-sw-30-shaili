/*!
 * Shaili · Design & developed by mydesignnexus — https://www.mydesignnexus.in/
 * mydesignnexus
 */

import { z } from 'zod';

export const CHANNELS = [
  'Instagram caption',
  'WhatsApp broadcast',
  'LinkedIn post',
  'Sales email',
  'Festival email',
  'YouTube script',
  'Newsletter',
  'Blog post',
  'Ad copy',
] as const;

export const LANGUAGES = ['en', 'kn', 'hi', 'kanglish', 'hinglish'] as const;

export const ROLES = ['platform_admin', 'owner', 'editor', 'reviewer', 'developer'] as const;
export type UserRole = (typeof ROLES)[number];

export const WRITE_MODES = ['builtin', 'self_hosted', 'basic'] as const;
export type WriteMode = (typeof WRITE_MODES)[number];

export const loginSchema = z.object({
  email: z.string().email('Enter a valid email address'),
  password: z.string().min(1, 'Password is required'),
});

export const signupSchema = z.object({
  name: z.string().min(2, 'Enter your full name').max(120),
  email: z.string().email('Enter a valid email address'),
  password: z
    .string()
    .min(10, 'Password must be at least 10 characters')
    .regex(/[A-Za-z]/, 'Include at least one letter')
    .regex(/[0-9]/, 'Include at least one number'),
  workspaceName: z.string().min(2, 'Workspace name is required').max(120),
});

export const createBrandSchema = z.object({
  name: z.string().min(2, 'Brand name is required').max(120),
  description: z.string().max(500).optional().default(''),
  kind: z.enum(['brand', 'personal']).default('brand'),
  consentConfirmed: z.boolean().optional(),
  consentStatement: z.string().optional(),
  channels: z.array(z.string()).min(1, 'Select at least one channel'),
  languages: z.array(z.string()).min(1, 'Select at least one language'),
  modelMode: z.enum(WRITE_MODES).default('builtin'),
  modelBaseUrl: z.string().url().optional().or(z.literal('')),
});

export const addSamplesSchema = z.object({
  samples: z
    .array(
      z.object({
        text: z.string().min(10, 'Sample must be at least 10 characters'),
        channel: z.string().min(1),
        source: z.enum(['paste', 'file', 'csv', 'feedback']).default('paste'),
        publishedAt: z.string().optional(),
      })
    )
    .min(1),
});

export const rewriteRequestSchema = z.object({
  brandId: z.number().int().positive(),
  text: z.string().min(5, 'Enter draft text to rewrite').max(30000),
  channel: z.string().min(1),
  nudges: z
    .object({
      length: z.number().min(-2).max(2).default(0),
      energy: z.number().min(-2).max(2).default(0),
      formality: z.number().min(-2).max(2).default(0),
    })
    .optional()
    .default({ length: 0, energy: 0, formality: 0 }),
  variants: z.number().int().min(1).max(3).default(3),
  writeMode: z.enum(WRITE_MODES).optional(),
  useDraftProfile: z.boolean().optional().default(false),
  source: z.enum(['app', 'api', 'mcp', 'extension', 'docs']).optional().default('app'),
});

export const scoreRequestSchema = z.object({
  brandId: z.number().int().positive(),
  text: z.string().min(5, 'Enter text to score').max(30000),
  channel: z.string().min(1),
  source: z.enum(['app', 'api', 'mcp', 'extension', 'try']).optional().default('app'),
});

export const createApiKeySchema = z.object({
  name: z.string().min(2).max(100),
  scopes: z.array(z.enum(['rewrite', 'score', 'brands', 'mcp'])).min(1),
  brandIds: z.array(z.number().int().positive()).default([]),
  password: z.string().optional(),
});
