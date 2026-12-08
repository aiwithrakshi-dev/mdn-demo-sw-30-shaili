# Shaili

**MDN-DEMO-SW-30** · demo project by [MyDesignNexus](https://github.com/aiwithrakshi-dev)

| | |
|---|---|
| Demo number | MDN-DEMO-SW-30 |
| Live demo | https://shaili-7bpnfxsw.manus.space/ |
| Prompt | https://drive.google.com/file/d/1kBPhNRrtjURsPxdq0GUzYRikuoDN0PEq/view?usp=sharing |
| Source archive | https://drive.google.com/file/d/1uouIhJVQMVFkocCkdN_5M9woRNOTnJ-S/view?usp=sharing |
| Platform | manus.im |
| Developer | Rakshith |
| Licence | [MIT](LICENSE) |

---

# Shaili (ಶೈಲಿ / शैली) — Brand Voice Engine

**Your voice, not the AI's.**

Shaili is a multi-tenant brand-voice web application that learns how a brand actually writes from real writing samples (English, Kannada, Hindi, Kanglish, and Hinglish), generates human-approved voice profiles backed by verbatim quotes, rewrites AI drafts side by side with red-pencil diffs while preserving every fact, and scores voice drift deterministically across six dimensions.

*Design & developed by [mydesignnexus](https://www.mydesignnexus.in/) · WhatsApp Contact: [+91 8861 241984](https://wa.me/918861241984)*

---

## Core Capabilities

- **50-Sample Learning & Automatic Holdout:** Upload or paste samples (TXT, DOCX, CSV). 20% are automatically held out to measure calibration separation between the brand's real writing and generic baseline copy.
- **Human-Approved Voice Profiles:** Readable style traits with verbatim evidence quotes, preferred/banned/signature lexicon, channel targets, and versioned human approval.
- **Side-by-Side Editorial Desk:** TipTap draft editor paired with up to 3 rewrite variants, classic red-pencil word diffs, sentence-by-sentence keep/revert toggles, and built-in/custom/Basic mode transparency.
- **Facts Are Sacred:** Automatic extraction and verification of numbers, prices (`₹`, `$`, `%`), dates, URLs, emails, `@handles`, `#hashtags`, proper names, new claims, and 12-word sample copying. Failing variants cannot be accepted without an explicit override reason.
- **Deterministic 0–100 Voice Score:** Six weighted dimensions — Rhythm, Vocabulary, Tone, Texture, Language, and Closeness — with every lost point clearly explained. Same text always produces the same score.
- **Integrations:** REST API (`/api/v1`), OpenAPI 3.1 (`/api/v1/openapi.json`), stateless MCP v2 server (`/mcp`), downloadable Chrome Manifest V3 extension (`/extension`, `/link`), Google Docs Apps Script add-on (`integrations/google-docs/`), and HMAC-SHA256 webhooks.

## Demo Accounts (Password: `Demo@12345`)

| Email | Role | Scope |
| --- | --- | --- |
| `owner@hoovu.demo` | Owner | Hoovu Creative (Kaapi Katte, Vruksha Solar, Ranga Silks, Chef Lakshmi's Notes) |
| `editor@hoovu.demo` | Editor | Hoovu Creative |
| `reviewer@kaapikatte.demo` | Reviewer | Kaapi Katte only |
| `dev@hoovu.demo` | Developer | API Keys, MCP & Webhooks |
| `ananya@ananya.demo` | Owner | Ananya Writes (Personal voice with recorded consent) |
| `admin@shaili.demo` | Platform Admin | `/admin` console & demo reset |

Demo Bearer API key for Hoovu Creative: `sh_live_hoovu_demo_key_2026`.

## Scripts

```bash
pnpm dev                 # Start Express + Vite dev server on port 3000
pnpm seed                # Seed all demo workspaces, brands, samples, and profiles
pnpm check               # TypeScript strict check (tsc --noEmit)
pnpm test                # Run Vitest unit & integration suite
npx tsx scripts/check-credits.ts   # Verify mydesignnexus attribution & WhatsApp contact
npx tsx scripts/lint-design.ts     # Verify Editor Desk design tokens & zero slop
npx tsx scripts/build-extension.ts # Package Chrome extension zip
```

---

Design & developed by [mydesignnexus](https://www.mydesignnexus.in/) · WhatsApp: +91 8861 241984
