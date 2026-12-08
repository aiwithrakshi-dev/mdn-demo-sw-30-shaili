<!-- Shaili · Design & developed by mydesignnexus — https://www.mydesignnexus.in/ -->
# Shaili Implementation Plan

Design & developed by mydesignnexus — https://www.mydesignnexus.in/

- [x] **Phase 1 — Skills & Plan:** Clone design skills, read core UX/motion/anti-slop skills, write `DESIGN.md`, `docs/PLAN.md`, `docs/DECISIONS.md`, `docs/SKILLS_USED.md`.
- [ ] **Phase 2 — Design System & Credits:** Implement `shared/credits.ts`, `client/src/styles/tokens.css`, Google Fonts, `client/src/motion/tokens.ts`, `Credit` & `WhatsAppButton`, `LogoMark`, `Letterpress3D`, living style guide `/app/design-system`, `lint:design`, `check:credits`.
- [ ] **Phase 3 — Data Model, Fixture Corpora & Seed:** Full Drizzle MySQL schema (`drizzle/schema.ts`), 4 fictional brand corpora (60 samples each) + 400 baseline texts in `examples/voices/`, idempotent `npm run seed`.
- [ ] **Phase 4 — Auth, Roles, Step-up & Isolation:** Email/password auth (`sh_session` cookie with `SameSite=None; Secure` for Preview), lockout after 5 failures, step-up password verification, role middleware, workspace isolation, demo chips, reset & invite flows.
- [ ] **Phase 5 — Samples & Style Features:** Deterministic `Intl.Segmenter` style feature extractor (`shared/style/`), sample paste/file/CSV upload, deduplication, language/script detection, stratified 20% holdout.
- [ ] **Phase 6 — Traits, Lexicon, Profiles, Review & Approval:** Profile builder with verbatim quote verification, lexicon extraction, channel targets, ProfileDiff, reviewer workflow.
- [ ] **Phase 7 — Embeddings, Exemplars, Scoring & Calibration:** Local multilingual vector embeddings, exemplar retrieval, 6-dimension deterministic voice scoring with span explanations, calibration distributions & confidence meter.
- [ ] **Phase 8 — Fact & Safety Checks:** Pure fact extractor & verifier (numbers, prices, dates, links, handles, names), new-claim detector, 12-word copying detector, personal-voice consent guard.
- [ ] **Phase 9 — Rewriting (3 Modes + SSE Streaming):** Built-in Manus LLM, Self-hosted OpenAI-compatible `MODEL_BASE_URL`, and rule-based Basic rewrite; SSE streaming, variant scoring, fact checks, sentence-aligned word diffs.
- [ ] **Phase 10 — Side-by-Side Editor:** Two TipTap paper columns, red-pencil DiffView, SentenceToggles, VariantTabs, ChannelPicker, VoiceNudge, ModeChip, ScoreDial, DimensionRows, FactCheckList.
- [ ] **Phase 11 — Feedback, Training Export & Profile Versions:** Review queue for profiles & feedback, approving feedback into next profile version, JSONL training export + `docs/ADAPTERS.md`.
- [ ] **Phase 12 — Public API, MCP, Webhooks & Metering:** REST `/api/v1/*`, OpenAPI 3.1 rendered at `/docs`, stateless MCP server at `/mcp`, HMAC webhooks, word metering.
- [ ] **Phase 13 — Chrome Extension & Google Docs Add-on:** Manifest V3 extension in `extension/` + zip build, `/link` device code flow, Google Docs Apps Script in `integrations/google-docs/` + simulated preview.
- [ ] **Phase 14 — Usage, Statements, Settings, Admin & Jobs:** Usage dashboard, PDF/CSV statements ("Usage statement: no payment collected"), workspace/team/bands/models/data settings, platform admin console, DB job queue & cron.
- [ ] **Phase 15 — Landing Page, `/try`, `/guides` & Contact Us:** Exact Section 12.1 order with 3D hero, film section directly after hero, live demo scorer, Contact us with WhatsApp +91 8861 241984.
- [ ] **Phase 16 — Tests, Performance & Hardening:** Vitest unit & API tests, `docs/TEST_REPORT.md`, security headers, zero TS errors.
- [ ] **Phase 17 — Post-Build UI Audit:** `docs/SCREEN_INVENTORY.md`, `scripts/ui-audit.ts`, `docs/UI_AUDIT_REPORT.md`.
- [ ] **Phase 18 — Feature Execution Audit:** `docs/FEATURE_MATRIX.md`, `scripts/click-audit.ts`, `docs/FEATURE_AUDIT_REPORT.md`, restart persistence check.
- [ ] **Phase 19 — Product Film:** `film/` workspace, Manus TTS voiceover, music bed, real app screen captures, 1080p/720p/WebM + chapter clips + VTT captions + transcript, sync report, embedded at `/#film` and `/guides`.
- [ ] **Phase 20 — Final Acceptance Checklist & Deliverables:** `docs/ACCEPTANCE.md`, `README.md`, checkpoint & publish.
