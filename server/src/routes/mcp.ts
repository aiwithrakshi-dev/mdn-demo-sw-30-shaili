/*!
 * Shaili · Design & developed by mydesignnexus — https://www.mydesignnexus.in/
 * mydesignnexus
 */

import type { Express, Request, Response } from 'express';
import { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { StreamableHTTPServerTransport } from '@modelcontextprotocol/sdk/server/streamableHttp.js';
import { z } from 'zod';
import { and, eq, inArray } from 'drizzle-orm';
import { getDb } from '../../db';
import { brands, sampleEmbeddings, voiceProfiles, voiceSamples, workspaces } from '../../../drizzle/schema';
import { resolveApiCaller } from './writing';
import { scoreVoiceDeterministic } from '../../../shared/style/scoring';
import { checkFactsAndSafety } from '../../../shared/style/facts';
import { runRewriteEngine } from '../domain/rewriter';
import { computeEmbedding } from '../../../shared/style/embeddings';

export function registerMcpEndpoint(app: Express) {
  app.post('/mcp', async (req: Request, res: Response) => {
    const caller = await resolveApiCaller(req);
    if (!caller) {
      return res.status(401).json({
        error: { code: 'UNAUTHORIZED', message: 'Pass Authorization: Bearer sh_live_... to call /mcp.' },
      });
    }

    const server = new McpServer({
      name: 'shaili-brand-voice',
      version: '1.0.0',
    });

    server.registerTool(
      'list_brands',
      {
        title: 'List Brands',
        description: 'List brands accessible to the current API key in this Shaili workspace.',
        annotations: { readOnlyHint: true },
        inputSchema: {},
      },
      async () => {
        const db = await getDb();
        if (!db) throw new Error('Database unavailable');
        const rows = await db.select().from(brands).where(eq(brands.workspaceId, caller.workspaceId));
        const filtered =
          caller.allowedBrandIds.length > 0
            ? rows.filter(b => caller.allowedBrandIds.includes(b.id))
            : rows;
        return {
          content: [
            {
              type: 'text',
              text: JSON.stringify(
                filtered.map(b => ({
                  id: b.id,
                  name: b.name,
                  channels: b.channels,
                  languages: b.languages,
                  modelMode: b.modelMode,
                })),
                null,
                2
              ),
            },
          ],
        };
      }
    );

    server.registerTool(
      'score_voice',
      {
        title: 'Score Voice',
        description: 'Deterministically score text (0–100) against a brand’s approved voice profile.',
        annotations: { readOnlyHint: true },
        inputSchema: {
          brandId: z.number().int().positive(),
          channel: z.string(),
          text: z.string().min(5),
        },
      },
      async ({ brandId, channel, text }) => {
        if (caller.allowedBrandIds.length > 0 && !caller.allowedBrandIds.includes(brandId)) {
          throw new Error('Brand not accessible with this API key.');
        }
        const db = await getDb();
        if (!db) throw new Error('Database unavailable');
        const [ws] = await db.select().from(workspaces).where(eq(workspaces.id, caller.workspaceId)).limit(1);
        const [brand] = await db
          .select()
          .from(brands)
          .where(and(eq(brands.id, brandId), eq(brands.workspaceId, caller.workspaceId)))
          .limit(1);
        if (!brand || !brand.activeProfileId) throw new Error('Brand or approved profile not found.');

        const [prof] = await db
          .select()
          .from(voiceProfiles)
          .where(eq(voiceProfiles.id, brand.activeProfileId))
          .limit(1);
        const samples = await db
          .select()
          .from(voiceSamples)
          .where(and(eq(voiceSamples.brandId, brandId), eq(voiceSamples.holdout, false), eq(voiceSamples.excluded, false)));
        const embRows =
          samples.length > 0
            ? await db.select().from(sampleEmbeddings).where(inArray(sampleEmbeddings.sampleId, samples.map(s => s.id)))
            : [];
        const score = scoreVoiceDeterministic(
          text,
          channel,
          {
            brandName: brand.name,
            lexicon: prof.lexicon,
            channelTargets: prof.channelTargets,
            exemplarVectors: embRows.map(e => e.vector),
          },
          ws?.scoreBands
        );
        return { content: [{ type: 'text', text: JSON.stringify({ brand: brand.name, profileVersion: prof.version, score }, null, 2) }] };
      }
    );

    server.registerTool(
      'rewrite_in_voice',
      {
        title: 'Rewrite In Voice',
        description: 'Rewrite a draft into the brand’s approved voice without altering facts.',
        inputSchema: {
          brandId: z.number().int().positive(),
          channel: z.string(),
          text: z.string().min(5),
          variants: z.number().int().min(1).max(3).optional(),
        },
      },
      async ({ brandId, channel, text, variants }) => {
        if (caller.allowedBrandIds.length > 0 && !caller.allowedBrandIds.includes(brandId)) {
          throw new Error('Brand not accessible with this API key.');
        }
        const db = await getDb();
        if (!db) throw new Error('Database unavailable');
        const [ws] = await db.select().from(workspaces).where(eq(workspaces.id, caller.workspaceId)).limit(1);
        const [brand] = await db
          .select()
          .from(brands)
          .where(and(eq(brands.id, brandId), eq(brands.workspaceId, caller.workspaceId)))
          .limit(1);
        if (!brand || !brand.activeProfileId) throw new Error('Brand or approved profile not found.');

        const [prof] = await db.select().from(voiceProfiles).where(eq(voiceProfiles.id, brand.activeProfileId)).limit(1);
        const samples = await db
          .select()
          .from(voiceSamples)
          .where(and(eq(voiceSamples.brandId, brandId), eq(voiceSamples.holdout, false), eq(voiceSamples.excluded, false)));

        const result = await runRewriteEngine({
          brandName: brand.name,
          channel,
          draft: text,
          writeMode: brand.modelMode,
          modelBaseUrl: brand.modelBaseUrl,
          traits: prof.traits,
          profile: {
            brandName: brand.name,
            lexicon: prof.lexicon,
            channelTargets: prof.channelTargets,
            exemplarVectors: samples.map(s => computeEmbedding(s.text)),
          },
          trainingSamples: samples.map(s => ({ text: s.text, channel: s.channel })),
          nudges: { length: 0, energy: 0, formality: 0 },
          variantCount: variants || 2,
          scoreBands: ws?.scoreBands,
        });

        return {
          content: [
            {
              type: 'text',
              text: JSON.stringify(
                {
                  brand: brand.name,
                  writeMode: result.writeMode,
                  draftScore: result.draftScore.total,
                  variants: result.variants.map(v => ({
                    label: v.label,
                    text: v.text,
                    score: v.score.total,
                    band: v.score.band,
                    factsPassed: v.factCheck.passed,
                  })),
                },
                null,
                2
              ),
            },
          ],
        };
      }
    );

    server.registerTool(
      'check_facts',
      {
        title: 'Check Facts',
        description: 'Verify that every number, price, date, link, handle, and name from a draft survived unchanged in a rewrite.',
        annotations: { readOnlyHint: true },
        inputSchema: {
          draft: z.string(),
          rewrite: z.string(),
        },
      },
      async ({ draft, rewrite }) => {
        const result = checkFactsAndSafety(draft, rewrite);
        return { content: [{ type: 'text', text: JSON.stringify(result, null, 2) }] };
      }
    );

    const transport = new StreamableHTTPServerTransport({ sessionIdGenerator: undefined });
    res.on('close', () => {
      transport.close().catch(() => {});
      server.close().catch(() => {});
    });
    await server.connect(transport);
    await transport.handleRequest(req, res, req.body);
  });
}
