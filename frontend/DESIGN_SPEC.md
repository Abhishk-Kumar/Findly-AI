# DESIGN SPEC: Findly.AI — Inspiration from HTML files

## Overview
This spec captures all design tokens and layout structure from the inspiration HTML files
(`frontend/inspiration_design/01-04.html`). The current UI must be completely replaced
to match these designs. The inspiration files are the single source of truth.

---

## Color Tokens
| Token | Hex |
|-------|-----|
| surface | #F7F5F0 |
| surface-container | #FFFFFF |
| surface-container-low | #F0EDE7 |
| surface-container-high | #EAE5DC |
| surface-container-highest | #E2DDD2 |
| on-surface | #1B1A17 |
| on-surface-variant | #6E6A61 |
| outline | #D3CDC2 |
| outline-variant | #E6E1D8 |
| primary | #0F766E |
| on-primary | #FFFFFF |
| primary-container | #E6F4F1 |
| on-primary-container | #0F766E |
| teal-accent | #0F766E |
| success | #15803D |
| on-success | #FFFFFF |
| success-container | #DCFCE7 |
| on-success-container | #14532D |
| warning | #B45309 |
| on-warning | #FFFFFF |
| warning-container | #FEF3C7 |
| on-warning-container | #78350F |
| error | #B91C1C |
| on-error | #FFFFFF |
| error-container | #FEE2E2 |
| on-error-container | #7F1D1D |

## Border Radius
| Token | Value |
|-------|-------|
| sm | 4px |
| DEFAULT | 8px |
| md | 12px |
| lg | 16px |
| xl | 24px |
| full | 9999px |

## Spacing Scale
| Token | Value |
|-------|-------|
| gutter-xs | 4px |
| gutter-sm | 8px |
| gutter-md | 16px |
| gutter-lg | 24px |
| gutter-xl | 32px |
| section | 48px |
| page-margin | 24px |
| rail-left | 240px |
| rail-right | 320px |
| document-measure | 42rem |

## Font Family
| Token | Font Family |
|-------|-------------|
| display | `"Fraunces", sans-serif` |
| headline | `"Fraunces", sans-serif` |
| title | `"Inter", sans-serif` |
| body | `"Inter", sans-serif` |
| label | `"Inter", sans-serif` |
| mono | `"JetBrains Mono", monospace` |

## Font Size Scale
| Token | Size | Line Height | Letter Spacing | Weight |
|-------|------|-------------|----------------|--------|
| display-lg | 48px | 56px | -1px | 600 |
| display-lg-mobile | 32px | 38px | -0.5px | 600 |
| headline-lg | 28px | 36px | -0.5px | 600 |
| headline-lg-mobile | 22px | 28px | -0.25px | 600 |
| headline-md | 20px | 28px | -0.2px | 600 |
| title-lg | 18px | 26px | -0.1px | 600 |
| title-md | 15px | 22px | 0px | 600 |
| body-lg | 16px | 28px | 0px | 400 |
| body-md | 14px | 22px | 0px | 400 |
| body-sm | 12px | 18px | 0px | 400 |
| label-lg | 14px | 20px | 0px | 500 |
| label-md | 12px | 16px | 0.2px | 500 |
| label-sm | 12px | 16px | 0.2px | 500 |
| mono-sm | 12px | 18px | 0.2px | 400 |

## Transition Durations
| Token | Duration |
|-------|----------|
| state-change | 120ms |
| surface-enter | 220ms |
| surface-exit | 150ms |
| verification-cascade | 180ms |
| pipeline-draw | 420ms |
| citation-slide-in | 180ms |
| count-up | 600ms |
| reveal-once | 240ms |
| reduced-motion | 0ms |

## Transition Delays
| Token | Delay |
|-------|-------|
| state-change | 0ms |
| surface-enter | 0ms |
| surface-exit | 0ms |
| verification-cascade | 80ms |
| pipeline-draw | 0ms |
| citation-slide-in | 0ms |
| count-up | 0ms |
| reveal-once | 0ms |
| reduced-motion | 0ms |

## Transition Timing Functions
| Token | Easing |
|-------|--------|
| state-change | ease-out |
| surface-enter | cubic-bezier(0.2, 0, 0, 1) |
| surface-exit | cubic-bezier(0.3, 0, 1, 1) |
| verification-cascade | ease-out |
| pipeline-draw | ease-out |
| citation-slide-in | cubic-bezier(0.2, 0, 0, 1) |
| count-up | ease-out |
| reveal-once | cubic-bezier(0.2, 0, 0, 1) |
| reduced-motion | linear |

## Additional Assets
- **Material Symbols Outlined** font: `https://fonts.googleapis.com/css2?family=Material+Symbols+Outlined:wght,FILL@100..700,0..1&display=block`
- **Fraunces font**: `https://fonts.googleapis.com/css2?family=Fraunces:opsz,wght@9..144,500;9..144,600;9..144,700&family=Inter:wght@400;500;600;700&family=JetBrains+Mono:wght@400;500;700&display=swap`
- Viewport: `min-h-[1024px]`

---

## Layout Structure

The inspiration files establish two primary layout patterns:

### Pattern A: Three-Column Layout (02.html, 03.html)
- **Left Rail** (`w-rail-left`): 240px fixed width, `shrink-0`, `border-r border-outline-variant`, `bg-surface-container-low` (left side pages), `min-h-[1024px]`
- **Centre Column**: `flex-1`, typeset document area with `max-w-document-measure` (42rem), `bg-surface-container`, `border border-outline-variant`, rounded md padding
- **Right Rail** (`w-rail-right`): 320px fixed width, `shrink-0`, `border-l border-outline-variant`, `bg-surface-container` (right side pages), `min-h-[1024px]`

### Pattern B: No Sidebars (01.html)
- Full-width design with hero, evidence trail, compare strip, typeset report
- Header and main section span full width

### Current App Layout
The app uses Pattern A (three-column) for DashboardPage and LiveRunPage, matching 02.html and 03.html structures.

---

## Header (from 02/03/04.html)

The header is minimal — no tab-nav across the top. It contains:
- Findly.AI logo (single, not duplicated)
- Domain display (e.g., `findly-ai-rosy.vercel.app`)
- "Open Evidence Desk" / "Evidence Desk" button

**NOTES:**
- No navigation tabs (New Research, Explore Sources, etc.) in the header
- Navigation is via the left sidebar
- No overlapping logos

---

## Left Sidebar (Research Threads) — from 02.html

Structure:
- Brand + command trigger row (`⌘K New thread`)
- Section header: "RESEARCH THREADS" (uppercase, mono-sm, text-on-surface-variant)
- Thread list items (`a` elements) with:
  - Thread title (font-label text-label-md text-on-surface)
  - Verified percentage and status badge (tabular-nums, text-on-surface-variant)
  - Hover state: `hover:bg-surface-container border border-transparent hover:border-outline-variant`
  - Active state: `bg-surface-container border teal-accent`

**Thread Badge Structure:**
- Two badges side by side: verified % (teal-accent or success or warning) and status text (Complete/Needs review)
- `whitespace-nowrap` to prevent word-wrap
- `min-w-0` to allow truncation

---

## Centre Column — Typeset Document

Structure:
- Top meta bar: verified % and demo data label, quality score
- Section headers with headline-lg text
- Selected claim highlight: `p-3 rounded bg-primary-container border border-teal-accent flex items-start gap-2.5`
- Disagreements section: grid of comparison boxes
- References section with uppercase label and ordered list
- Document measure: `max-w-document-measure` (42rem)

**Stats Grid** (from 03.html top status):
- 2-column grid (`grid grid-cols-2 gap-3`)
- Each card: `rounded-xl p-5 hairline` with gradient accent bar
- Cards: teal, emerald, amber, green variants

---

## Right Sidebar — Evidence Panel (from 02/03.html)

Structure:
- Header: "EVIDENCE PANEL" (uppercase, mono-sm text-on-surface-variant) + Claim # label
- Credibility & Freshness: grid grid-cols-2 gap-2, each with bg-surface-container-low border rounded p-2.5
- Supporting Passage: blockquote p-3 rounded bg-primary-container border border-teal-accent
- Grounded Metadata: mt-auto pt-gutter-md border-t gap-1.5, contains "Citation slide-in: 180ms" and "Stack: ..." — **THESE TEXT ELEMENTS MUST NOT BE RENDERED IN THE UI** (they are design annotations)
- Quality score and verification stats

---

## Buttons (from all inspiration files)

**Primary button:**
- `inline-flex items-center justify-center gap-1.5 px-gutter-lg py-2.5 rounded bg-primary text-on-primary font-label text-label-lg hover:bg-teal-accent transition-colors duration-state-change`

**Secondary/ghost:**
- `inline-flex items-center justify-between px-3 py-2 rounded bg-primary text-on-primary font-label text-label-md hover:bg-teal-accent transition-colors duration-state-change`

**Button sizes:**
- sm: `px-2.5 py-1.5 text-xs gap-1.5`
- md: `px-3.5 py-2 text-sm gap-2`
- lg: `px-5 py-2.5 text-base gap-2.5`

---

## Badge Styles (from 02.html)

- `inline-flex items-center gap-1.5 font-medium rounded-full border capitalize`
- Size classes: `px-2 py-0.5 text-xs` (sm) or `px-2.5 py-1 text-xs` (md)
- Two badges side by side in thread list:
  - Verified %: `px-2 py-0.5 rounded-full bg-... text-mono text-mono-sm`
  - Status: `text-on-surface-variant`

---

## Key Interactions

| Interaction | Reference |
|------------|-----------|
| Thread hover | `hover:bg-surface-container border border-transparent hover:border-outline-variant transition-colors duration-state-change` |
| Active tab/selected | `bg-surface-container border teal-accent` |
| Button hover | `hover:bg-teal-accent transition-colors duration-state-change` |
| Reduced motion | `prefers-reduced-motion: reduce` strips animations (`.pulse-check { animation: none; }`) |
| Citation slide-in | 180ms duration, cubic-bezier(0.2, 0, 0, 1) easing — **NOT RENDERED IN UI** |
| Pipeline draw-on line | Count-up animation 420ms ease-out |
| Surface enter/exit | 220ms/150ms with cubic-bezier easing |

---

## Developer Annotation Text (MUST BE REMOVED)
- "Citation slide-in: 180ms"
- "Stack: React + FastAPI + LangGraph + Tavily + Groq"
- These appear in 02.html and 04.html as comments/annotations — they must NOT appear on the rendered screen.

---

## Typography Enforcement

- **Headings**: `font-display` / `font-headline` → `"Fraunces", sans-serif`
- **Body text**: `font-body` / `font-title` → `"Inter", sans-serif`
- **Monospaced**: `font-mono` → `"JetBrains Mono", monospace`
- **Never mix serif with sans** in the same element
- All text uses `text-on-surface` (`#1B1A17`) as the primary color
- All backgrounds use `surface` (`#F7F5F0`) or `surface-container` (`#FFFFFF`)

---