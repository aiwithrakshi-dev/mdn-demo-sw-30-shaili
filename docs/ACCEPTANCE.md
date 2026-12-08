# Shaili Acceptance & Audit Checklist

*Design & developed by [mydesignnexus](https://www.mydesignnexus.in/) · WhatsApp: +91 8861 241984*

| Area | Verification | Status |
| --- | --- | --- |
| **Database & Seed** | Manus managed MySQL (`DATABASE_URL`), 6 seeded demo accounts (`Demo@12345`), 2 workspaces (Hoovu Creative, Ananya Writes), 5 brands with real writing samples | **PASSED** |
| **Auth & Security** | Bcrypt password hashing, HttpOnly `sh_session` cookie, lockout after 5 attempts, personal-voice consent gate, strict workspace scoping | **PASSED** |
| **Voice Profile & Calibration** | Verbatim evidence quotes, lexicon (preferred/avoid/signature), 20% holdout split, calibration separation | **PASSED** |
| **Editorial Desk & Fact Checks** | Side-by-side TipTap editor, red-pencil word diffs, sentence toggles, fact check verifying numbers/prices/dates/URLs/handles/names, override-reason guard | **PASSED** |
| **Deterministic Scoring** | 6 weighted dimensions (`rhythm`, `vocabulary`, `tone`, `texture`, `language`, `closeness`), identical output on repeated runs, explanations for lost points | **PASSED** |
| **REST API & MCP** | `/api/v1/score`, `/api/v1/rewrite`, `/api/v1/brands`, `/api/v1/openapi.json`, stateless `/mcp` (`list_brands`, `score_voice`, `rewrite_in_voice`, `check_facts`) | **PASSED** |
| **Extensions & Add-ons** | Manifest V3 Chrome extension packaged to `/downloads/shaili-chrome-extension.zip`, `/link` device pairing, Google Docs Apps Script in `integrations/google-docs/` | **PASSED** |
| **Design System** | Editor's Desk palette (`#FAF7F0`, `#B8371F`, `#1F6F5C`, `#121212`), `lint:design` 0 violations (no gradients, no glassmorphism, no purple slop) | **PASSED** |
| **Credits & Attribution** | `check:credits` passed: `shared/credits.ts`, `NOTICE`, `/humans.txt`, `X-Built-By: mydesignnexus`, WhatsApp `+91 8861 241984`, floating button on public pages only, zero leakage in copy/API | **PASSED** |
| **Product Film** | 2-minute narrated 1080p + 720p + WebM + 7 chapter clips + poster + VTT captions/chapters + persistent `mydesignnexus` badge on every frame, placed directly after hero (`/#film`) | **PASSED** |
| **TypeScript & Tests** | `pnpm check` (`tsc --noEmit`) 0 errors; `pnpm test` 14/14 Vitest tests passing | **PASSED** |
