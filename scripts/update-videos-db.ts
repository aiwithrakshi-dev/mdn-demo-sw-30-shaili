/*!
 * Shaili · Design & developed by mydesignnexus — https://www.mydesignnexus.in/
 * mydesignnexus
 */

import 'dotenv/config';
import fs from 'fs';
import path from 'path';
import { eq } from 'drizzle-orm';
import { getDb } from '../server/db';
import { videos } from '../drizzle/schema';

async function main() {
  const metaPath = path.resolve(process.cwd(), 'film/film_meta.json');
  const meta = JSON.parse(fs.readFileSync(metaPath, 'utf8'));
  const db = await getDb();
  if (!db) throw new Error('Database unavailable');

  // Upsert main product film
  const existingMain = await db.select().from(videos).where(eq(videos.slug, 'shaili-product-film')).limit(1);
  const mainValues = {
    slug: 'shaili-product-film',
    title: 'See Shaili in 2 minutes',
    kind: 'product_film' as const,
    chapter: '00',
    description: 'Two-minute narrated walkthrough of Shaili: 50-sample learning, verified voice profiles, red-pencil diffs, fact checks, deterministic voice scores, multilingual support, and REST API / MCP.',
    durationSec: meta.durationSec,
    mp4Url1080: '/videos/shaili-product-film-1080p.mp4',
    mp4Url720: '/videos/shaili-product-film-720p.mp4',
    webmUrl: '/videos/shaili-product-film.webm',
    posterUrl: '/videos/shaili-poster.jpg',
    captionsUrl: '/videos/shaili-captions.vtt',
    chaptersUrl: '/videos/shaili-chapters.vtt',
    transcript: meta.transcript,
    chapters: meta.chapters,
  };

  if (existingMain.length > 0) {
    await db.update(videos).set(mainValues).where(eq(videos.id, existingMain[0].id));
  } else {
    await db.insert(videos).values(mainValues);
  }

  // Upsert chapter clips (02..08)
  for (const ch of meta.chapters) {
    if (ch.number === '01') continue;
    const slug = `chapter-${ch.number}`;
    const existing = await db.select().from(videos).where(eq(videos.slug, slug)).limit(1);
    const clipValues = {
      slug,
      title: ch.title,
      kind: 'chapter_clip' as const,
      chapter: ch.number,
      description: ch.description,
      durationSec: ch.durationSec,
      mp4Url1080: `/videos/chapter-${ch.number}.mp4`,
      mp4Url720: `/videos/chapter-${ch.number}.mp4`,
      webmUrl: null,
      posterUrl: `/videos/chapter-${ch.number}.jpg`,
      captionsUrl: '/videos/shaili-captions.vtt',
      chaptersUrl: null,
      transcript: ch.text,
      chapters: [ch],
    };
    if (existing.length > 0) {
      await db.update(videos).set(clipValues).where(eq(videos.id, existing[0].id));
    } else {
      await db.insert(videos).values(clipValues);
    }
  }

  console.log(`[update-videos-db] Synced main product film (${meta.durationSec}s) + 7 chapter clips.`);
  process.exit(0);
}

main().catch(err => {
  console.error(err);
  process.exit(1);
});
