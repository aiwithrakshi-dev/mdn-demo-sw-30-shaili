# Shaili Model Adapters & Self-Hosted Endpoints

*Design & developed by [mydesignnexus](https://www.mydesignnexus.in/) · WhatsApp: +91 8861 241984*

Shaili requires **zero external paid API keys** to run in full. Every brand supports three generation modes, with automatic graceful fallback:

1. **Built-in Model (`builtin`)** — Uses the platform's built-in LLM endpoint via `server/_core/llm.ts` for trait synthesis and multi-variant voice rewriting.
2. **Self-Hosted OpenAI-Compatible (`custom`)** — Per-brand `modelEndpoint` and optional `modelName` pointing to Ollama, vLLM, LM Studio, or any OpenAI-compatible `/v1/chat/completions` server (with SSRF checks blocking cloud metadata hosts).
3. **Rule-Based Basic Mode (`basic`)** — 100% deterministic local engine (`shared/style/basicRewrite.ts`) that replaces banned clichés, enforces sentence-length cadence, preserves all extracted facts, and computes exact word/sentence diffs even with no LLM reachable.

All voice scoring (`shared/style/scoring.ts`), feature extraction (`shared/style/features.ts`), multilingual embeddings (`shared/style/embeddings.ts`), and fact verification (`shared/style/facts.ts`) are **100% deterministic** and never depend on an LLM.
