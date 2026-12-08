/*!
 * Shaili · Design & developed by mydesignnexus — https://www.mydesignnexus.in/
 * mydesignnexus
 */

import React, { Suspense, lazy, useEffect, useRef, useState } from 'react';
import { Link } from 'wouter';
import { useQuery } from '@tanstack/react-query';
import Lenis from 'lenis';
import {
  ArrowRight,
  CheckCircle2,
  Code2,
  FileText,
  Globe2,
  Lock,
  Play,
  ShieldCheck,
  Terminal,
} from 'lucide-react';
import { PublicLayout } from '@/components/shaili/PublicLayout';
import { ProofMark } from '@/components/shaili/LogoMark';
import { TelLink, WhatsAppButton } from '@/components/shaili/Credit';
import { DimensionRows, ScoreDial, StatusPill } from '@/components/shaili/VoiceComponents';
import { apiFetch } from '@/lib/api';
import { CREDIT } from '@shared/credits';

const Letterpress3D = lazy(() => import('@/components/shaili/Letterpress3D'));

const DEFAULT_DEMO_TEXT =
  'We are thrilled to announce that our new Chikmagalur coffee roast is now available for ₹185 at our Basavanagudi outlet. Elevate your morning beverage synergy today!';

export default function LandingPage() {
  const playBtnRef = useRef<HTMLButtonElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const [videoPlaying, setVideoPlaying] = useState(false);
  const [transcriptOpen, setTranscriptOpen] = useState(false);

  // Live demo scorer state
  const { data: demoBrandsData } = useQuery({
    queryKey: ['public-demo-brands'],
    queryFn: () => apiFetch<{ brands: any[] }>('/api/v1/public/demo-brands'),
  });
  const { data: videosData } = useQuery({
    queryKey: ['public-videos'],
    queryFn: () => apiFetch<{ videos: any[] }>('/api/v1/videos'),
  });

  const demoBrands = demoBrandsData?.brands || [];
  const [selectedBrandId, setSelectedBrandId] = useState<number>(0);
  const [selectedChannel, setSelectedChannel] = useState<string>('Instagram caption');
  const [tryText, setTryText] = useState<string>(DEFAULT_DEMO_TEXT);
  const [scoreResult, setScoreResult] = useState<any>(null);
  const [scoring, setScoring] = useState(false);
  const [scoreErr, setScoreErr] = useState<string | null>(null);

  useEffect(() => {
    if (demoBrands.length > 0 && selectedBrandId === 0) {
      setSelectedBrandId(demoBrands[0].id);
      setSelectedChannel(demoBrands[0].channels?.[0] || 'Instagram caption');
    }
  }, [demoBrands, selectedBrandId]);

  // Lenis smooth scroll on landing page only (respects reduced motion)
  useEffect(() => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const lenis = new Lenis({ duration: 0.9, smoothWheel: true });
    let rafId = 0;
    const raf = (time: number) => {
      lenis.raf(time);
      rafId = requestAnimationFrame(raf);
    };
    rafId = requestAnimationFrame(raf);
    return () => {
      cancelAnimationFrame(rafId);
      lenis.destroy();
    };
  }, []);

  const productFilm = (videosData?.videos || []).find((v: any) => v.kind === 'product_film');
  const chapters = productFilm?.chapters || [
    { number: '01', title: 'Introduction', startSec: 0 },
    { number: '02', title: 'Teach your voice', startSec: 12 },
    { number: '03', title: 'Voice profile', startSec: 26 },
    { number: '04', title: 'Red-pencil rewrite', startSec: 40 },
    { number: '05', title: 'Facts kept', startSec: 54 },
    { number: '06', title: 'Voice score', startSec: 68 },
    { number: '07', title: 'Every channel', startSec: 82 },
    { number: '08', title: 'API & extension', startSec: 96 },
  ];

  function scrollToFilm() {
    const el = document.getElementById('film');
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'start' });
      setTimeout(() => playBtnRef.current?.focus(), 450);
    }
  }

  function startFilmAt(sec = 0) {
    setVideoPlaying(true);
    setTimeout(() => {
      if (videoRef.current) {
        videoRef.current.currentTime = sec;
        videoRef.current.play().catch(() => {});
      }
    }, 60);
  }

  async function runDemoScore(e: React.FormEvent) {
    e.preventDefault();
    if (!selectedBrandId) return;
    setScoring(true);
    setScoreErr(null);
    try {
      const res = await apiFetch('/api/v1/public/try-score', {
        method: 'POST',
        body: JSON.stringify({ brandId: selectedBrandId, channel: selectedChannel, text: tryText }),
      });
      setScoreResult(res);
    } catch (err: any) {
      setScoreErr(err.message || 'Could not score text.');
    } finally {
      setScoring(false);
    }
  }

  const activeBrand = demoBrands.find((b: any) => b.id === selectedBrandId);

  return (
    <PublicLayout>
      {/* 1. INTRODUCTION (HERO) */}
      <section className="max-w-[1440px] mx-auto px-4 md:px-6 pt-12 pb-16 md:pt-20 md:pb-20">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
          <div className="lg:col-span-6 space-y-6">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-[6px] border border-[var(--line)] bg-[var(--surface)] type-label text-[var(--primary)]">
              <ProofMark kind="caret" />
              <span>Brand voice engine · ಶೈಲಿ / शैली</span>
            </div>

            <h1 className="type-display text-[var(--ink)] m-0">
              Your voice, not the AI’s.
            </h1>

            <p className="type-body text-[var(--ink-2)] max-w-xl m-0 text-[17px] leading-[28px]">
              Shaili learns how your brand actually writes from 50 real samples, turns any AI draft into your voice without touching a single fact, and scores every line across English, Kannada, Hindi, Kanglish, and Hinglish.
            </p>

            <div className="flex flex-wrap items-center gap-3 pt-2">
              <Link
                href="/try"
                className="inline-flex items-center justify-center gap-2 h-12 px-6 rounded-[10px] bg-[var(--primary)] text-[var(--on-primary)] font-medium hover:opacity-95 no-underline"
              >
                <span>Try it on a demo brand</span>
                <ArrowRight className="h-4 w-4" strokeWidth={1.75} />
              </Link>
              <button
                type="button"
                onClick={scrollToFilm}
                className="inline-flex items-center justify-center gap-2 h-12 px-6 rounded-[10px] border border-[var(--line)] bg-[var(--surface)] text-[var(--ink)] hover:bg-[var(--surface-2)] font-medium"
              >
                <Play className="h-4 w-4 text-[var(--primary)]" strokeWidth={1.75} />
                <span>Watch the product film</span>
              </button>
            </div>

            <div className="flex flex-wrap gap-2 pt-1">
              <StatusPill label="Learns from 50 real samples" tone="neutral" />
              <StatusPill label="Facts never change" tone="added" />
              <StatusPill label="English · Kanglish · Kannada · Hindi" tone="info" />
            </div>
          </div>

          <div className="lg:col-span-6">
            <Suspense
              fallback={
                <div
                  className="rounded-[16px] border border-[var(--line)] bg-[var(--surface)]"
                  style={{ aspectRatio: '16 / 10' }}
                />
              }
            >
              <Letterpress3D mode="hero" />
            </Suspense>
          </div>
        </div>
      </section>

      {/* 2. PRODUCT FILM — IMMEDIATELY AFTER THE INTRODUCTION */}
      <section
        id="film"
        aria-labelledby="film-heading"
        className="border-y border-[var(--line)] bg-[var(--surface)] py-16 md:py-20"
      >
        <div className="max-w-[1168px] mx-auto px-4 md:px-6 space-y-6">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div className="space-y-2">
              <div className="inline-flex items-center gap-2 type-label text-[var(--primary)]">
                <ProofMark kind="pilcrow" />
                <span>Product walkthrough</span>
              </div>
              <h2 id="film-heading" className="type-h1 text-[var(--ink)] m-0">
                See Shaili in 2 minutes
              </h2>
            </div>
            <div className="flex items-center gap-3">
              <span className="type-body-sm text-[var(--ink-2)]">
                {productFilm?.durationSec ? `${Math.floor(productFilm.durationSec / 60)}:${String(productFilm.durationSec % 60).padStart(2, '0')}` : '1:56'} · Voiceover generated with AI
              </span>
              <WhatsAppButton variant="outline" label="Questions? Chat on WhatsApp" />
            </div>
          </div>

          {/* Reserved 16:9 frame */}
          <div
            className="relative w-full max-w-[1120px] mx-auto rounded-[16px] overflow-hidden border border-[var(--line)] bg-[#121212] sh-shadow-2"
            style={{ aspectRatio: '16 / 9' }}
          >
            {videoPlaying && productFilm?.mp4Url1080 ? (
              <video
                ref={videoRef}
                controls
                playsInline
                preload="none"
                poster={productFilm.posterUrl || undefined}
                className="w-full h-full object-cover"
              >
                {productFilm.webmUrl && <source src={productFilm.webmUrl} type="video/webm" />}
                <source src={productFilm.mp4Url1080} type="video/mp4" />
                {productFilm.captionsUrl && (
                  <track kind="captions" src={productFilm.captionsUrl} srcLang="en" label="English" default />
                )}
                {productFilm.chaptersUrl && (
                  <track kind="chapters" src={productFilm.chaptersUrl} srcLang="en" label="Chapters" />
                )}
              </video>
            ) : (
              <div className="relative w-full h-full flex flex-col justify-between p-6 md:p-10 bg-[var(--bg)]">
                {productFilm?.posterUrl ? (
                  <img
                    src={productFilm.posterUrl}
                    alt="Shaili 2-minute narrated product walkthrough poster"
                    className="absolute inset-0 w-full h-full object-cover"
                    loading="lazy"
                  />
                ) : (
                  <div className="relative z-10 grid grid-cols-1 md:grid-cols-12 gap-6 h-full items-center">
                    <div className="md:col-span-5 space-y-3">
                      <span className="inline-block px-2.5 py-1 rounded-[6px] bg-[var(--primary-soft)] text-[var(--primary)] type-label">
                        BRAND VOICE FOR EVERY DRAFT
                      </span>
                      <p className="font-serif text-[28px] md:text-[36px] leading-[1.1] font-semibold text-[var(--ink)] m-0">
                        Your voice, not the AI’s.
                      </p>
                      <p className="type-body-sm text-[var(--ink-2)] m-0">
                        8 chapters covering 50-sample learning, verified quotes, red-pencil diffs, fact checks, voice scores, Kanglish, and API/MCP.
                      </p>
                    </div>
                    <div className="md:col-span-7 sh-paper p-5 space-y-3">
                      <div className="flex items-center justify-between border-b border-[var(--line)] pb-2">
                        <span className="font-mono text-[12px] text-[var(--ink-2)]">shaili.app/app/brands/kaapi-katte/write</span>
                        <StatusPill label="Voice score 41 → 88" tone="added" />
                      </div>
                      <p className="type-editor text-[15px] leading-[24px] m-0">
                        <del className="diff-del">We are thrilled to announce</del>{' '}
                        <ins className="diff-ins">Fresh Chikmagalur roast just landed at namma</ins> Basavanagudi counter for ₹185.
                      </p>
                    </div>
                  </div>
                )}

                <div className="absolute inset-0 flex items-center justify-center z-20 bg-black/15">
                  <button
                    ref={playBtnRef}
                    type="button"
                    onClick={() => startFilmAt(0)}
                    aria-label="Play Shaili 2-minute product film"
                    className="inline-flex items-center gap-3 h-14 px-7 rounded-full bg-[var(--primary)] text-[var(--on-primary)] font-semibold sh-shadow-2 hover:scale-[1.03] transition-transform"
                  >
                    <Play className="h-5 w-5 fill-current" />
                    <span>Play product film</span>
                  </button>
                </div>

                {/* Persistent mydesignnexus badge */}
                <div className="absolute right-4 bottom-4 z-20 px-3 py-1.5 rounded-[8px] bg-[#2B1D18] text-white text-left leading-tight">
                  <div className="font-sans font-bold text-[12px]">{CREDIT.watermark}</div>
                  <div className="font-sans text-[10px] opacity-80">{CREDIT.watermarkSub}</div>
                </div>
              </div>
            )}
          </div>

          {/* Chapter chips + transcript */}
          <div className="space-y-4">
            <div className="flex flex-wrap gap-2">
              {chapters.map((ch: any) => (
                <button
                  key={ch.number}
                  type="button"
                  onClick={() => startFilmAt(ch.startSec)}
                  className="inline-flex items-center gap-1.5 h-8 px-3 rounded-[8px] border border-[var(--line)] bg-[var(--bg)] hover:bg-[var(--surface-2)] type-body-sm text-[var(--ink)]"
                >
                  <span className="font-mono text-[11px] text-[var(--primary)]">{ch.number}</span>
                  <span>{ch.title}</span>
                </button>
              ))}
              <button
                type="button"
                onClick={() => setTranscriptOpen(o => !o)}
                className="inline-flex items-center gap-1.5 h-8 px-3 rounded-[8px] border border-[var(--line)] bg-[var(--surface)] text-[var(--ink-2)] hover:text-[var(--ink)] type-body-sm ml-auto"
              >
                <FileText className="h-3.5 w-3.5" />
                <span>{transcriptOpen ? 'Hide transcript' : 'Read the transcript'}</span>
              </button>
            </div>

            {transcriptOpen && (
              <div className="sh-paper p-5 space-y-2 type-body-sm text-[var(--ink-2)] max-h-64 overflow-y-auto">
                <p className="font-semibold text-[var(--ink)] m-0">Product film transcript</p>
                <p className="whitespace-pre-line m-0">
                  {productFilm?.transcript ||
                    'Welcome to Shaili. It learns how your brand really writes, and turns every AI draft into your voice.\n\nUpload 50 real posts, emails, or scripts. Shaili holds out 20% automatically to test accuracy, extracts measurable style traits backed by verbatim quotes, and waits for human approval.\n\nPaste any AI draft side by side. Shaili marks every edit with a red pencil, keeps every number, price, date, and link untouched, and explains every lost point in a deterministic 0–100 voice score.\n\nUse Shaili across Instagram, WhatsApp, LinkedIn, and email — in English, Kannada, Hindi, Kanglish, and Hinglish — or connect your workflows via REST API, MCP, and Chrome extension.\n\nDesigned and developed by MyDesignNexus. Contact us on WhatsApp at +91 8861 241984 to get started free today.'}
                </p>
              </div>
            )}
          </div>
        </div>
      </section>

      {/* 3. THE PROBLEM IN THREE SHORT STATEMENTS */}
      <section className="max-w-[1440px] mx-auto px-4 md:px-6 py-16 md:py-20">
        <div className="max-w-2xl space-y-2 mb-10">
          <div className="inline-flex items-center gap-2 type-label text-[var(--primary)]">
            <ProofMark kind="delete" />
            <span>Why drafts stall</span>
          </div>
          <h2 className="type-h1 text-[var(--ink)] m-0">Every AI draft sounds like the same bank brochure.</h2>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {[
            {
              title: 'Style prompts drift after two paragraphs.',
              body: 'Telling a model "be warm and playful" produces generic clichés like "elevate" and "delve" instead of your actual cadence.',
            },
            {
              title: 'Teams spend longer fixing than writing.',
              body: 'A Bengaluru agency writing Kanglish captions for a filter-coffee chain ends up rewriting 80% of every draft by hand.',
            },
            {
              title: 'Rewrites quietly break facts.',
              body: 'Unchecked models round prices, drop dates, invent guarantees, or alter handles — turning a quick edit into a compliance review.',
            },
          ].map(item => (
            <div key={item.title} className="sh-paper p-6 space-y-2">
              <h3 className="type-h3 text-[var(--ink)] m-0">{item.title}</h3>
              <p className="type-body text-[var(--ink-2)] m-0">{item.body}</p>
            </div>
          ))}
        </div>
      </section>

      {/* 4. THE EDITORIAL PIPELINE STORY */}
      <section className="border-y border-[var(--line)] bg-[var(--surface)] py-16 md:py-20">
        <div className="max-w-[1440px] mx-auto px-4 md:px-6 space-y-10">
          <div className="max-w-2xl space-y-2">
            <div className="inline-flex items-center gap-2 type-label text-[var(--primary)]">
              <ProofMark kind="caret" />
              <span>How Shaili works</span>
            </div>
            <h2 className="type-h1 text-[var(--ink)] m-0">From 50 real samples to an approved, auditable voice.</h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-5 gap-4">
            {[
              { step: 'Samples in', desc: 'Paste, upload DOCX/TXT, or map a CSV export. 20% are held out automatically for calibration.' },
              { step: 'Readable profile', desc: '5 to 8 traits backed by verbatim quotes from your real writing, plus lexicon and channel targets.' },
              { step: 'Red-pencil rewrite', desc: 'Up to three variants with word-level strike-throughs, underlines, and sentence-by-sentence toggles.' },
              { step: 'Explainable score', desc: 'Deterministic 0–100 score across Rhythm, Vocabulary, Tone, Texture, Language, and Closeness.' },
              { step: 'Facts untouched', desc: 'Every price, date, link, @handle, and name is verified unchanged; new claims are flagged.' },
            ].map(s => (
              <div key={s.step} className="p-5 rounded-[10px] border border-[var(--line)] bg-[var(--bg)] space-y-2">
                <h3 className="type-h3 text-[var(--ink)] m-0">{s.step}</h3>
                <p className="type-body-sm text-[var(--ink-2)] m-0">{s.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 5. LIVE "SCORE YOUR TEXT" DEMO PANEL */}
      <section className="max-w-[1440px] mx-auto px-4 md:px-6 py-16 md:py-20">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          <div className="lg:col-span-7 space-y-4">
            <div className="space-y-1">
              <StatusPill label="Live demo scorer · Rate-limited" tone="info" />
              <h2 className="type-h1 text-[var(--ink)] m-0 pt-2">Score any text against a demo brand</h2>
              <p className="type-body text-[var(--ink-2)] m-0">
                Paste a draft below and see exactly which words, sentence lengths, or clichés cause voice drift.
              </p>
            </div>

            <form onSubmit={runDemoScore} className="sh-paper p-5 space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <label className="block space-y-1">
                  <span className="type-label text-[var(--ink-2)]">Demo brand</span>
                  <select
                    value={selectedBrandId}
                    onChange={e => {
                      const id = Number(e.target.value);
                      setSelectedBrandId(id);
                      const found = demoBrands.find((b: any) => b.id === id);
                      if (found?.channels?.[0]) setSelectedChannel(found.channels[0]);
                    }}
                    className="w-full h-10 px-3 rounded-[6px] border border-[var(--line)] bg-[var(--surface-2)] text-[var(--ink)] type-body-sm"
                  >
                    {demoBrands.map((b: any) => (
                      <option key={b.id} value={b.id}>
                        {b.name}
                      </option>
                    ))}
                  </select>
                </label>

                <label className="block space-y-1">
                  <span className="type-label text-[var(--ink-2)]">Channel</span>
                  <select
                    value={selectedChannel}
                    onChange={e => setSelectedChannel(e.target.value)}
                    className="w-full h-10 px-3 rounded-[6px] border border-[var(--line)] bg-[var(--surface-2)] text-[var(--ink)] type-body-sm"
                  >
                    {(activeBrand?.channels || ['Instagram caption', 'WhatsApp broadcast']).map((ch: string) => (
                      <option key={ch} value={ch}>
                        {ch}
                      </option>
                    ))}
                  </select>
                </label>
              </div>

              <label className="block space-y-1">
                <span className="type-label text-[var(--ink-2)]">Draft text</span>
                <textarea
                  rows={5}
                  value={tryText}
                  onChange={e => setTryText(e.target.value)}
                  className="w-full p-3 rounded-[6px] border border-[var(--line)] bg-[var(--bg)] text-[var(--ink)] type-editor text-[16px] leading-[26px]"
                  placeholder="Paste an AI draft or caption to check voice drift…"
                />
              </label>

              {scoreErr && <p className="type-body-sm text-[var(--off)] m-0">{scoreErr}</p>}

              <div className="flex flex-wrap items-center justify-between gap-3">
                <button
                  type="submit"
                  disabled={scoring || !selectedBrandId}
                  className="h-10 px-5 rounded-[10px] bg-[var(--primary)] text-[var(--on-primary)] font-medium disabled:opacity-50"
                >
                  {scoring ? 'Scoring…' : 'Score this draft'}
                </button>
                <Link href="/login" className="type-body-sm text-[var(--primary)] hover:underline">
                  Sign in to rewrite it side by side →
                </Link>
              </div>
            </form>
          </div>

          <div className="lg:col-span-5 sh-paper p-6 space-y-5">
            {scoreResult ? (
              <>
                <ScoreDial score={scoreResult.score.total} band={scoreResult.score.band} />
                <DimensionRows
                  dimensions={scoreResult.score.dimensions}
                  explanations={scoreResult.score.explanations}
                />
              </>
            ) : (
              <div className="space-y-3 py-6">
                <p className="type-label text-[var(--ink-2)] m-0">Deterministic voice score</p>
                <p className="type-body text-[var(--ink-2)] m-0">
                  Run the scorer on the left to inspect all six dimensions — Rhythm, Vocabulary, Tone, Texture, Language, and Closeness — with every lost point explained.
                </p>
              </div>
            )}
          </div>
        </div>
      </section>

      {/* 6. EVERY CHANNEL AND LANGUAGE */}
      <section className="border-y border-[var(--line)] bg-[var(--surface)] py-16 md:py-20">
        <div className="max-w-[1440px] mx-auto px-4 md:px-6 grid grid-cols-1 md:grid-cols-2 gap-10 items-center">
          <div className="space-y-4">
            <div className="inline-flex items-center gap-2 type-label text-[var(--primary)]">
              <Globe2 className="h-4 w-4" strokeWidth={1.5} />
              <span>Multilingual by design</span>
            </div>
            <h2 className="type-h1 text-[var(--ink)] m-0">
              Instagram to email. English to Kanglish.
            </h2>
            <p className="type-body text-[var(--ink-2)] m-0">
              Shaili segments sentences and words natively with <code className="font-mono text-[13px]">Intl.Segmenter</code> across Latin, Kannada, and Devanagari scripts. Keep one brand voice across casual Kanglish Instagram captions, crisp Indian-English sales emails, and Kannada festival notes.
            </p>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {[
              { brand: 'Kaapi Katte', meta: 'Instagram caption · Kanglish', sample: 'Rain outside, piping hot degree kaapi inside. Namma Basavanagudi counter smells like roasted Chikmagalur peaberry right now ☕' },
              { brand: 'Vruksha Solar', meta: 'LinkedIn post · Indian English', sample: 'A 120 kW rooftop plant in Peenya cut monthly BESCOM spend by ₹1.42 lakh. Payback stands at 3.4 years.' },
              { brand: 'Ranga Silks', meta: 'Festival email · English & Kannada', sample: 'Namaskara, our Mysuru weavers have taken twelve pure-zari drapes off the loom for Dasara.' },
              { brand: "Chef Lakshmi's Notes", meta: 'Newsletter · Kannada', sample: 'ಮಳೆಗಾಲದ ಸಂಜೆ ಬಿಸಿ ಬಿಸಿ ಅವಲಕ್ಕಿ ಒಗ್ಗರಣೆ ಇದ್ದರೆ ಬೇರೆ ಏನೂ ಬೇಡ. ಚಿಟಿಕೆ ಅರಿಶಿನ, ಕರಿಬೇವು ಹಾಕಿ ಕಲಸಿ.' },
            ].map(ex => (
              <div key={ex.brand} className="p-4 rounded-[10px] border border-[var(--line)] bg-[var(--bg)] space-y-1.5">
                <p className="type-label text-[var(--primary)] m-0">{ex.brand}</p>
                <p className="type-body-sm text-[var(--ink-2)] m-0">{ex.meta}</p>
                <p className="font-serif text-[15px] leading-[24px] text-[var(--ink)] m-0 pt-1">“{ex.sample}”</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 7. FOR DEVELOPERS: API, MCP & CHROME EXTENSION */}
      <section className="max-w-[1440px] mx-auto px-4 md:px-6 py-16 md:py-20">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
          <div className="lg:col-span-5 space-y-4">
            <div className="inline-flex items-center gap-2 type-label text-[var(--primary)]">
              <Terminal className="h-4 w-4" strokeWidth={1.5} />
              <span>For developers &amp; teams</span>
            </div>
            <h2 className="type-h1 text-[var(--ink)] m-0">Your voice wherever you write.</h2>
            <p className="type-body text-[var(--ink-2)] m-0">
              Call <code className="font-mono text-[13px]">POST /api/v1/rewrite</code> and <code className="font-mono text-[13px]">/score</code> from your CMS, connect AI agents to our stateless MCP server at <code className="font-mono text-[13px]">/mcp</code>, or rewrite text directly inside Chrome with the Manifest V3 side panel.
            </p>
            <div className="flex flex-wrap gap-3 pt-1">
              <Link
                href="/docs"
                className="inline-flex items-center gap-2 h-10 px-4 rounded-[10px] border border-[var(--line)] bg-[var(--surface)] text-[var(--ink)] font-medium no-underline hover:bg-[var(--surface-2)]"
              >
                <Code2 className="h-4 w-4" />
                <span>API &amp; MCP Docs</span>
              </Link>
              <Link
                href="/extension"
                className="inline-flex items-center gap-2 h-10 px-4 rounded-[10px] border border-[var(--line)] bg-[var(--surface)] text-[var(--ink)] font-medium no-underline hover:bg-[var(--surface-2)]"
              >
                <span>Chrome extension guide</span>
              </Link>
            </div>
          </div>

          <div className="lg:col-span-7 sh-paper p-5 bg-[#161514] text-[#EEEBE4] overflow-x-auto">
            <pre className="font-mono text-[13px] leading-[21px] m-0">
{`curl -X POST https://your-shaili-host/api/v1/score \\
  -H "Authorization: Bearer sh_live_hoovu_demo_key_2026" \\
  -H "Content-Type: application/json" \\
  -d '{
    "brandId": 1,
    "channel": "Instagram caption",
    "text": "Fresh Chikmagalur roast at ₹185, banni maga ☕"
  }'`}
            </pre>
          </div>
        </div>
      </section>

      {/* 8. TRUST */}
      <section className="border-y border-[var(--line)] bg-[var(--surface)] py-16">
        <div className="max-w-[1440px] mx-auto px-4 md:px-6 grid grid-cols-1 md:grid-cols-3 gap-6">
          {[
            { icon: ShieldCheck, title: 'Facts are sacred', body: 'Numbers, prices, dates, URLs, emails, handles, and names are checked automatically on every variant. Failing variants cannot be accepted without an explicit override reason.' },
            { icon: CheckCircle2, title: 'Consented voices only', body: 'Personal voices require recorded author consent. Shaili refuses to build a personal voice without permission and never imitates unconsented people.' },
            { icon: Lock, title: 'Your data stays yours', body: 'Strict workspace isolation on every query. Samples and drafts never train models outside your workspace, and you can export or delete everything anytime.' },
          ].map(card => {
            const Icon = card.icon;
            return (
              <div key={card.title} className="p-6 rounded-[10px] border border-[var(--line)] bg-[var(--bg)] space-y-2">
                <Icon className="h-5 w-5 text-[var(--primary)]" strokeWidth={1.5} />
                <h3 className="type-h3 text-[var(--ink)] m-0">{card.title}</h3>
                <p className="type-body-sm text-[var(--ink-2)] m-0">{card.body}</p>
              </div>
            );
          })}
        </div>
      </section>

      {/* 9. FAQ & FINAL CTA */}
      <section className="max-w-[1440px] mx-auto px-4 md:px-6 py-16 space-y-10">
        <div className="max-w-3xl space-y-6">
          <h2 className="type-h1 text-[var(--ink)] m-0">Common questions</h2>
          {[
            {
              q: 'Do I need to bring my own OpenAI or Anthropic API key?',
              a: 'No. Shaili uses the built-in model out of the box, supports any self-hosted OpenAI-compatible endpoint per brand, and always includes a deterministic rule-based Basic rewrite mode.',
            },
            {
              q: 'How many samples do I need to teach a brand voice?',
              a: 'We recommend 50 real posts, emails, or scripts (around 5,000 words) for High confidence, though you can build your first draft profile from 20 samples.',
            },
            {
              q: 'Does Shaili ever add watermarks or credits inside my rewritten copy?',
              a: 'Never. Customer copy, API rewrite bodies, and scores stay 100% clean.',
            },
          ].map(item => (
            <div key={item.q} className="border-b border-[var(--line)] pb-4 space-y-1">
              <h3 className="type-h3 text-[var(--ink)] m-0">{item.q}</h3>
              <p className="type-body text-[var(--ink-2)] m-0">{item.a}</p>
            </div>
          ))}
        </div>

        {/* 10. CONTACT US (WhatsApp +91 8861 241984) */}
        <div className="sh-paper p-8 flex flex-wrap items-center justify-between gap-6">
          <div className="space-y-2 max-w-xl">
            <p className="type-label text-[var(--primary)] m-0">Contact us</p>
            <h2 className="type-h1 text-[var(--ink)] m-0">Talk to the team behind Shaili</h2>
            <p className="type-body text-[var(--ink-2)] m-0">
              Need help onboarding an agency workspace, setting up a self-hosted adapter, or wiring MCP into your publishing stack? Reach us directly on WhatsApp at{' '}
              <strong className="text-[var(--ink)]">{CREDIT.contact.whatsapp}</strong>.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-3">
            <WhatsAppButton variant="inline" label={`WhatsApp ${CREDIT.contact.whatsapp}`} />
            <TelLink />
          </div>
        </div>
      </section>
    </PublicLayout>
  );
}
