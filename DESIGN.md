<!-- Shaili · Design & developed by mydesignnexus — https://www.mydesignnexus.in/ -->
# Shaili Design System — "The editor's desk"

Design & developed by mydesignnexus — https://www.mydesignnexus.in/

## 1. Visual Thesis
A calm editorial workspace: cream paper (`#FAF7F0`), black ink (`#161514`), and a vermilion red pencil (`#B8371F`) that marks every change the way a senior sub-editor marks a proof. Text is the hero; the interface steps back. Light is the default; dark (`#121212`) is a full theme for late edits. No surface gradients, glassmorphism, neon, purple, sparkle "AI" icons, robot imagery, emoji icons, or stock photos.

## 2. Colour Tokens (`client/src/styles/tokens.css`)
| Token | Light | Dark | Use |
|---|---|---|---|
| `--bg` | `#FAF7F0` | `#121212` | App background |
| `--surface` | `#FFFFFF` | `#1A1A19` | Editor paper, cards |
| `--surface-2` | `#F1ECE1` | `#232321` | Hover, inputs at rest, table stripes |
| `--line` | `#E0D9CB` | `#33322F` | Hairlines and paper rules |
| `--ink` | `#161514` | `#EEEBE4` | Primary text |
| `--ink-2` | `#5F5C56` | `#A8A49B` | Secondary text, credits |
| `--primary` | `#B8371F` | `#FF8A6B` | Primary actions, links, focus ring, red pencil deletions |
| `--on-primary` | `#FFFFFF` | `#2A0A04` | Text on primary |
| `--added` | `#1F6F5C` | `#5FD3B5` | Inserted words (underlined), On voice (80+) |
| `--close` | `#8A6A12` | `#E6C25A` | Close (65–79) |
| `--drift` | `#B8571F` | `#FF9F5A` | Drifting (50–64) |
| `--off` | `#8F1D3A` | `#FF7A96` | Off voice (<50), fact-check failures |
| `--info` | `#2F5E9E` | `#86AEEA` | Notices, write-mode chips |

All text meets WCAG 2.2 AA (>= 4.5:1) and graphics >= 3:1 in both themes. Diffs never rely on colour alone: deletions use strikethrough in `--primary`, insertions use underline in `--added`. Score bands always display both word and number.

## 3. Typography
- **Display & Editor:** `Newsreader` (400–700, normal & italic) + `Noto Serif Kannada` / `Noto Serif Devanagari` (400, 600)
- **Interface:** `Instrument Sans` (400–700) + `Noto Sans Kannada` / `Noto Sans Devanagari` (400, 600)
- **Code & Keys:** `Spline Sans Mono` (400)

Scale:
- `display`: `clamp(40px, 5vw, 64px)` / `1.06`, 600 serif (landing hero only)
- `h1`: 28px / 34px, 700
- `h2`: 20px / 28px, 600
- `h3`: 16px / 24px, 600
- `body`: 15px / 24px, 400
- `editor`: 18px / 30px, 400 serif (19px / 32px for Kannada & Hindi)
- `body-sm`: 13px / 20px, 400
- `label`: 12px / 16px, 600 (sentence case)
- `figure-xl`: 48px / 52px, 600 serif tabular-nums

## 4. Spacing, Layout, Radius & Depth
- Spacing tokens: 4, 8, 12, 16, 20, 24, 32, 40, 56, 80 px.
- Page padding: 24px desktop (16px phones); 24px header-to-content; 32px between sections; 16px card padding.
- Max width: 1440px, 12-column grid, 24px gutters.
- Editor: two 68-character paper columns with a right score rail (>=1280px) and tabbed view on phones.
- Radii: 6px (inputs/pills), 10px (buttons/cards), 16px (dialogs/browser frames).
- Shadows (from `beautiful-shadows`): `shadow-1` (popovers), `shadow-2` (dialogs, browser frames); editor paper uses a 1px `--line` border and no shadow.
- Proof-mark motif: single pen-stroke serif "S" ending in a caret (`^`); landing section markers use proofreader's caret, pilcrow (`¶`), and delete loop in `--primary`.

## 5. Motion (GSAP) & 3D (React Three Fiber)
- Tokens in `client/src/motion/tokens.ts`: `xs` 0.1s, `sm` 0.18s, `md` 0.3s, `lg` 0.5s, `hero` 1.0s; eases `power3.out` / `power2.in`; stagger 0.03s.
- Signature moments: red-pencil diff reveal (0.4s), ScoreDial settle, VoiceFingerprint morph, trait quote underline on hover.
- Reduced motion respected via `gsap.matchMedia()`.
- 3D "The Press" letterpress scene: lazy-loaded only on `/`, `/login`, `/signup`, and onboarding completion, with WebP/SVG fallback when WebGL is unavailable or reduced motion is enabled.
