<!-- Shaili · Design & developed by mydesignnexus — https://www.mydesignnexus.in/ -->
# Design Skills Used

Source repository: `https://github.com/aiwithrakshi-dev/claude-design-skills` (cloned locally into sandbox and reviewed before each phase).

| Skill | Category | How Applied in Shaili |
|---|---|---|
| `no-ai-design-slop` | Foundations | Enforced warm editorial paper/ink palette, eliminated gradients, glassmorphism, sparkle icons, fake customer logos, and decorative noise across all routes. |
| `beautiful-shadows` | Foundations | Defined `--shadow-1` (popovers) and `--shadow-2` (dialogs, BrowserFrame) as layered neutral shadows; kept editor paper flat with 1px `--line`. |
| `design-taste-frontend` | Foundations | Structured landing page with one clear focal point per section, real live UI (demo scorer), honest product proof, and quiet micro-interactions. |
| `ux-design-from-scratch` | Foundations | Built bottom-up: tokens (`tokens.css`) -> primitives (`components/ui/`) -> domain components -> screens -> full flows. |
| `ux-color`, `ux-typography`, `ux-layout-spacing-grids`, `ux-iconography` | Foundations | WCAG 2.2 AA contrast in light & dark, Newsreader + Instrument Sans + Spline Sans Mono + Noto Kannada/Devanagari scale, 68ch editor measure, 1.5px lucide icons. |
| `gsap-core`, `gsap-react`, `gsap-scrolltrigger`, `emil-design-eng`, `animation-performance` | Motion & 3D | Scoped `useGSAP`, transform/opacity/SVG-stroke-only animations, red-pencil diff draw, ScoreDial settle, reduced-motion instant fallback via `gsap.matchMedia()`. |
| `3d-feature-objects` | Motion & 3D | Lazy-loaded React Three Fiber "The Press" letterpress scene restricted to landing hero, auth side panel, and onboarding completion with static fallback. |
| `ux-login-signup`, `ux-dashboard`, `ux-tables`, `ux-cards`, `ux-inputs-and-forms`, `ux-empty-states`, `ux-landing-page` | Screens & Components | Demo account chips, skeleton loaders, actionable empty states, error retry states, accessible forms with inline validation. |
| `ux-heuristics-audit`, `ux-accessibility-audit`, `ux-mobile-responsiveness-audit`, `workflow-score-to-target`, `iterate-until-verified` | Audit & Verification | Guided `scripts/ui-audit.ts`, `docs/UI_AUDIT_REPORT.md`, and responsive 360px–1920px verification in both themes. |
