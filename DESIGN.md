# Findly.AI — DESIGN.md

Product design direction for the Findly.AI redesign. Authority for Phase 3 (design system) and Phase 4 (page-by-page build). No UI code is written from this file alone; implement only after approval.

---

## Design read

**Reading this as:** a trust-first research workspace for analysts and technical writers, editorial/scholarly calm language, report-as-hero.

**Dial settings:** `DESIGN_VARIANCE: 5` / `MOTION_INTENSITY: 3` / `VISUAL_DENSITY: 3`
- Calm, predictable, trust-first. Motion is purposeful only — the live pipeline timeline is the single animated moment.
- Airy report; medium-density lists; no generic page-entrance fade/translate.

---

## The product in 3 lines

Findly.AI turns a research question into a sourced, cited report. It is used by analysts and technical writers who need to prove — not just assert — what they write. The main job: search, verify, draft, critique, revise, and read a report whose every claim points at its source.

---

## Palette (named hex values)

One accent only. Teal is kept; neutrals are a single warm paper family — no fluctuating warm/cool grays.

| Token | Hex | Role |
|-------|-----|------|
| `--ink` | `#1B1A17` | Primary text, headings, weight-bearing borders |
| `--paper` | `#F7F5F0` | Page background |
| `--surface` | `#FFFFFF` | Cards, panels, report body |
| `--accent` | `#0F766E` | Primary actions, active state, citation chips, links |
| `--accent-soft` | `#E6F4F1` | Active/selected chip backgrounds |
| `--outline` | `#D3CDC2` | Hairline borders, dividers |
| `--muted` | `#6E6A61` | Secondary text, captions |
| `--score-ok` | `#15803D` | Passed quality gate |
| `--score-low` | `#B45309` | Below gate / warning |
| `--score-bad` | `#B91C1C` | Failed run, error |

Rule: one accent (`--accent`) on the whole page.

---

## Type system

**Families:** Inter for UI, headings, labels; **Source Serif 4** (reading serif, not Fraunces) for the report body; JetBrains Mono for data (scores, counts, citation numbers).

| Role | Family | Size / weight | Use |
|------|--------|---------------|-----|
| `--type-display` | Inter | 40–48px / 600, tracking tight | Page headlines, report titles |
| `--type-heading` | Inter | 20–28px / 600 | Section headings |
| `--type-body` | Source Serif 4 | 16–18px / 450, leading 1.7 | Report body, long-form reading |
| `--type-label` | Inter | 12px / 500, tracking 0.2 | Chips, status, metadata |
| `--type-data` | JetBrains Mono | 12–14px / 400 tabular | Scores, counts, dates, citation numbers |

**Measure:** report body ≤ 75 characters per line; leading 1.7. No justified text. **Eyebrow restraint:** maximum ONE ALL-CAPS eyebrow per three sections; hero uses zero.

---

## Spacing, radius, elevation

**Spacing scale:** `4 / 8 / 16 / 24 / 32 / 48` — used everywhere, no arbitrary padding. Section vertical padding: 48px desktop / 32px mobile. Component padding 24px; dense panels 16px.

**Radius:** one scale only — `8px` default cards/panels, `16px` largest container, `full` pill for chips and primary buttons.

**Elevation:** no drop shadows. Separation via 1px `--outline` hairline plus surface tint (`--surface` vs `--paper`).

---

## Motion rules

`MOTION_INTENSITY: 3` — purposeful only.
- Animate **only `transform` and `opacity`**.
- No generic page-entrance fade/translate on any page.
- The **live pipeline run** is the single orchestrated moment: vertical timeline draws node-by-node as SSE events arrive (~400ms per node).
- Respect `prefers-reduced-motion`: collapse all animation to static.
- No infinite loops, no pulse badges, no shimmer, no marquee, no floating cards.

---

## Brand

**Findly.AI** — not "Evidence Desk". Header shows "Findly.AI" only. No developer annotation text ("Stack: …", "Gate ≥ 7/10") anywhere in UI.

---

## Page-by-page layout concepts (ASCII wireframes)

Viewports: 375 / 768 / 1280. Max three columns at 1280. Desktop: left rail (240px) + center; mobile: drawer + bottom bar.

### Landing (`/`)
Real completed report from a real run, labelled "Example report" with real citations. No invented data, no comparison strip, no "01·SEARCH" numbered cards, no eyebrow on hero.

```
┌─────────────────────────────────────────────────────────────┐
│ Findly.AI                     [ Start research → ]          │
├─────────────────────────────────────────────────────────────┤
│  AI research you can check.                                 │
│  Every claim sits beside the exact source passage that      │
│  backs it.                                                  │
│                                                             │
│  [ Start your first research run ]                          │
│                                                             │
│  Example report (from a real completed run):                │
│  [ real report typeset with real [n] citations ]            │
└─────────────────────────────────────────────────────────────┘
```

### Runs (`/runs`) — merged Dashboard + History
Status filter (All / Running / Completed / Failed). Running runs pinned on top. No Active/Archive tabs. Failed runs show Retry + Delete.

```
┌─────────────────────────────────────────────────────────────┐
│ Findly.AI                     [ New research → ]            │
├─────────────────────────────────────────────────────────────┤
│  [ All ● Running Completed Failed ]   🔍 Search             │
├─────────────────────────────────────────────────────────────┤
│  remote work & dev productivity   Running  ·  55%   [retry] │
│  impact of LLMs on dev productivity  Completed  ·  8/10    │
│  [empty: "No runs yet. Start your first run." + CTA]       │
└─────────────────────────────────────────────────────────────┘
```

### New Research (`/new`)
Source-type chips match real `SOURCE_TYPE_DOMAINS` keys only: `peer-reviewed`, `preprints`, `guidance`, `news`, `academic`. Quality slider with plain-language explainer. One optional sub-question input + "add another".

```
┌─────────────────────────────────────────────────────────────┐
│ Findly.AI                                              ⌘K   │
├─────────────────────────────────────────────────────────────┤
│  What should Findly research?  ─────────────────────────    │
│  Depth: [Quick] [Standard●] [Deep]  Tone: [Formal●]…        │
│  Quality gate: 7/10 ───┬─  "Higher = stricter, more passes" │
│  Max revisions: [−] 2 [+]                                     │
│                                                             │
│  Sub-question (optional): ─────────────────────────  [+]    │
│                                                             │
│  Source types: [peer-reviewed●] [guidance●] [preprints]     │
│  [news] [academic]                                          │
│                                                             │
│  [ Cancel ]   [ Start research → ]                          │
└─────────────────────────────────────────────────────────────┘
```

### Live Run + Report (`/runs/:id`) — signature page
**While running:** pipeline timeline is the hero (left), report drafting area center, max 3 columns at 1280. **After completion:** pipeline collapses into an expandable strip; nav rail collapses to icons; report takes full width.

```
While running:                                          After completion:
┌──────────┬────────────────┐                      ┌─────────────────────────┐
│ ● search │  # Exec Summ   │  ← report grows      │  ◐ Findly.AI   ▼ pipeline│
│ ● sources│   … [1] …      │                      │  [ show pipeline ]       │
│ ● scrape │  ## Analysis   │                      │  # Report title          │
│ ● write  │   … [2] …      │                      │                          │
│ ● critique│                │                      │   [real report body]     │
│ ✓ finalize│                │                      │                          │
└──────────┴────────────────┘                      └─────────────────────────┘
```
- Q&A: input always focusable; "Ask" enabled only when text present, with helper text "Type a question about this report." No silent disabled button.

### Sources (`/sources`)
Real status only: `scraped` / `failed` / `discovered` + char count. No "used in report" unless backend tracks real citation usage.

```
┌─────────────────────────────────────────────────────────────┐
│ Findly.AI                 [ Explore sources ]               │
├─────────────────────────────────────────────────────────────┤
│  🔍 Filter by domain or title  ─────────────────────────    │
│  LinkedIn article   ·  scraped · 2,924 chars                │
│  ICSE 2026 paper    ·  scraped · 5,000 chars                │
│  Medium post        ·  failed · 0 chars                     │
└─────────────────────────────────────────────────────────────┘
```

### Bookmarks (`/bookmarks`)
No "+" control (bookmarks are created only from a report). Empty state tells user to save a quote from a report.

### Notifications (`/notifications`)
Derived from real run state (completed/failed). No "mark all read" (no read state tracked). Empty state: "No notifications."

---

## Slop check — generic defaults rejected vs chosen

| Rejected default | Chosen instead |
|---|---|
| ALL-CAPS eyebrow on every section | Max 1 eyebrow / 3 sections; hero has none |
| Identical grey-shadow cards everywhere | Hairline border + surface tint; no box-shadow |
| "01·SEARCH / 02·VERIFY" numbered cards | No numbered walkthrough |
| Fake "live miniature report" with invented citations | Real completed report, labelled "Example report" |
| "Trust me vs Check me" comparison strip | Removed |
| "Stack: React + FastAPI…" annotation text | Removed; brand is "Findly.AI" only |
| Fraunces display serif | Source Serif 4 for report body only |
| AI-purple gradients / glows | Single teal accent, no gradients |
| 3-column equal feature cards | Asymmetric layouts, max 3 columns at 1280 |
| Staggered fade-in on every card | Motion only on live pipeline |
| Notifications "mark all read", Bookmarks "+" | Removed (no real backing) |
| "used in report" on Sources | Only if backend tracks real citation usage |

---

## What stays vs what changes

**Keep:** color token names, self-hosted Inter + JetBrains Mono, responsive rail/drawer shell, SSE pipeline, real loading/error/empty states, focus rings, reduced-motion.

**Change:** add Source Serif 4 reading serif; brand "Findly.AI"; remove "Evidence Desk"; merge Dashboard+History → Runs with status filter; add Retry button; add source-type chips matching real keys; report hero with citation hover cards + sticky outline; pipeline timeline as single animated moment (expandable when complete); remove generic entrance motion; remove unsupported controls.

Next step (gated): approve DESIGN.md → Phase 3 design system → Phase 4 page-by-page build with screenshots at 375/768/1280 after each page.
