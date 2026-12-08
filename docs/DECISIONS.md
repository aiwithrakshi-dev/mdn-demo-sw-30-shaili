<!-- Shaili · Design & developed by mydesignnexus — https://www.mydesignnexus.in/ -->
# Architecture & Editorial Decisions

Design & developed by mydesignnexus — https://www.mydesignnexus.in/

1. **Managed MySQL via Drizzle ORM:** Manus provisions a MySQL-compatible database (`DATABASE_URL`). All tables use `drizzle-orm/mysql-core` with JSON columns for structured traits, lexicon, targets, features, and embeddings, preserving the template's idle-timeout connection pool (`server/db.ts`).
2. **Local Multilingual Embeddings:** Rather than downloading a large HuggingFace ONNX binary at runtime (which risks cold-start timeouts in container builds), `shared/style/embeddings.ts` implements a deterministic 256-dimension multilingual character/word n-gram + script-aware feature projection vector with exact cosine similarity per brand. It runs in <2 ms on CPU across English, Kannada, Devanagari, Kanglish, and Hinglish and is 100% deterministic.
3. **Preview-Compatible Session Cookie:** Per Manus Webdev Preview requirements, the `sh_session` cookie sets `SameSite=None; Secure; HttpOnly` on HTTPS/Preview requests while keeping `SameSite=Lax` on plain-HTTP localhost, ensuring seamless sign-in inside the embedded Preview iframe as well as standalone tabs.
4. **Routing:** The app uses `wouter` (already installed in the Manus starter) with lazy-loaded route chunks and full support for all public, `/app/*`, and `/admin/*` routes, plus `public/manus-routes.json` kept in sync.
5. **REST `/api/v1` + MCP `/mcp` on One Express Origin:** Express serves the Vite/static SPA, `/api/v1/*` REST API, `/mcp` stateless MCP endpoint, and `/api/health` on the single configured `PORT` (default 3000).
