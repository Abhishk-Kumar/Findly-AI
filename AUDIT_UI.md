# Findly.AI — UI Re-audit (Phase 0)

Source of truth: actual frontend source files (not the earlier PROJECT_REPORT.md verdict, which overstated polish). Screenshots exist at `frontend/audit/current/*.png` (9 pages × 3 viewports). This audit lists concrete problems per page, compares against the inspiration HTML in `frontend/inspiration_design/`, and flags generic AI-madem tells per the AGENTS.md avoidance list.

## Method
Read every page component, layout component, `index.css`, and `tailwind.config.js`. Compared the built UI to the inspiration design files. No image viewing; problems are derived from code (class names, hardcoded copy, duplicate cards, numbered sequences, developer annotation text, fake demo data).

---

## Cross-cutting problems (affect many pages)

### C1. Identical rounded cards everywhere (generic AI tell)
Every content block uses `surface-card` / `surface-panel` / `surface-card-elevated`: `bg-surface-container border border-outline-variant rounded-md`. The evidence trail articles on Landing, stat cards on Dashboard, run rows, source chips, Q&A items — all the same border-radius (8px default), same outline color, same padding. Result: no visual hierarchy, everything weighs equally.

- `src/index.css:59-69` — `.surface-card`, `.surface-card-elevated`, `.surface-panel`
- `src/pages/LandingPage.tsx:110-134` — five identical evidence-trail cards
- `src/pages/DashboardPage.tsx:141` — six identical stat cards
- `src/components/layout/RightPanel.tsx:94-101` — credibility/freshness cards

### C2. ALL-CAPS eyebrow labels above headings (generic AI tell)
`uppercase` mono labels sit above nearly every section heading.

- `src/components/layout/LeftSidebar.tsx:80,124,154` — "RESEARCH THREADS", "EVIDENCE", "SYSTEM"
- `src/pages/LandingPage.tsx:103,141,196` — "EVIDENCE TRAIL", "SIDE-BY-SIDE COMPARISON", "SAMPLE TYPESET REPORT"
- `src/pages/NewResearchPage.tsx:92,119,142,165,184,223,249` — "COMMAND BAR · NEW THREAD", "DEPTH", "TONE", "QUALITY THRESHOLD", "MAX REVISIONS", "CLARIFY BEFORE RESEARCH", "SUB-QUESTIONS", "SOURCE TYPES"
- `src/pages/LiveRunPage.tsx:132,179,286,355` — "PIPELINE SEQUENCE · 8 NODES", "EXECUTION TRACE", "REPORT", "GROUNDED Q&A"
- `src/pages/ReportsPage.tsx:58,85` — "REPORTS", "ALL REPORTS · N"

### C3. Numbered non-sequences "01 · … / 02 · …" (generic AI tell)
Landing evidence trail uses "01 · SEARCH" … "05 · REVISE".

- `src/pages/LandingPage.tsx:111,116,121,126,131`

### C4. Developer annotation text left in UI (violates project rule)
"Stack: React + FastAPI + LangGraph + Tavily + Groq" appears in the LeftSidebar footer, RightPanel footer, and Landing footer. This is implementation metadata, not user-facing information.

- `src/components/layout/LeftSidebar.tsx:189` — "Gate ≥ 7/10 · 3 rev" (hardcoded, not real user config)
- `src/components/layout/RightPanel.tsx:136` — stack string
- `src/pages/LandingPage.tsx:227` — stack string

### C5. Fake/demo data presented as real (violates "no mock data" rule)
Landing "Live Miniature Report" shows hardcoded "14/16 Verified (88%)", "Score 8.4/10", fabricated citations [1] PMC11702416, [2] Topol 2019, [3] Esteva 2017, [4] CheXNet, [5] WHO 2021, [6] FDA — none produced by this app. The comparison strip invents "Standard AI Chat" vs "Findly.AI Evidence Desk" with made-up numbers ("6 verified sources · 92–95/100"). This is marketing fiction, not evidence.

- `src/pages/LandingPage.tsx:62-94,153-181,200-220`

### C6. Narrow center column on desktop
`LayoutShell` reserves a 240px left rail + 320px right rail, and pages cap at `max-w-5xl`. On a 1280px viewport the readable center is cramped between two wide rails, and the RightPanel only shows when a claim is selected (empty otherwise), wasting 320px.

- `src/components/layout/LayoutShell.tsx:102-109`
- `tailwind.config.js:62-63` — `rail-left: 240px`, `rail-right: 320px`

### C7. Duplicated Dashboard + History
`DashboardPage` serves `/dashboard` and `/threads`; `HistoryPage` mirrors its run-list logic (debounced search + delete). Two pages doing the same thing with different headings ("Evidence Desk" / "Recent runs" vs "Finished dossiers").

- `src/App.tsx:24-27,45-47`
- `src/pages/DashboardPage.tsx`, `src/pages/HistoryPage.tsx`

---

## Per-page problems

### Landing (`/`) — `src/pages/LandingPage.tsx`
- **Hero uses fake data**: "14/16 Verified (88%)" and fabricated citations [1]–[6] with real-looking references (Esteva 2017, CheXNet, WHO 2021, FDA) that this app never produced.
- **Comparison strip is stock "normal AI vs us" copy**: "Trust me vs. Check me", invented "0 primary sources linked" / "No verification gate".
- **Evidence trail grid**: five identical cards with "01 · SEARCH" … "05 · REVISE" numbering — a templated feature walkthrough, not product UI.
- **Hero headline "AI research you can check."** is decent but the body copy ("Every claim sits beside the exact source passage…") is generic benefit copy.
- No real running state shown — the "live miniature report" pretends to be live but is static.

### Dashboard (`/dashboard`, `/threads`) — `src/pages/DashboardPage.tsx`
- **Misleading status chip**: completed runs show "100% Verified" regardless of actual `final_score` (a 6/10 run shows 100%).
- **Stat cards show `0` when value is null/0** instead of a meaningful empty placeholder (`card.value != null && card.value !== 0 … : '0'`).
- **"Avg quality score" and "Avg duration" are aggregate metrics with no trend or context** — just isolated numbers in identical cards.
- Empty state ("No research runs yet") is fine but identical in style to every other empty card.
- No "retry run" action for failed rows (failed runs just show a delete button).

### New Research (`/new`) — `src/pages/NewResearchPage.tsx`
- **Quality threshold slider (5–10) has no concrete meaning**: user can't tell what "7" vs "9" changes about output quality or cost/time.
- **Max revisions stepper** with no explanation of what a revision pass costs.
- **Sub-questions default to three empty inputs** (`['', '', '']`) — clutter before the user has anything to say.
- **Source types shown as toggle chips** but the domain map behind them (`SOURCE_TYPE_DOMAINS` in backend `nodes.py`) is never explained; selecting "news" vs "peer-reviewed" has no preview of effect.
- **Primary action "Start research" is visually equal to "Cancel"** (both prominent), no clear hierarchy.
- Form uses `noValidate` and relies on JS validation; no native form validation UX.

### Live Run (`/runs/:id`) — `src/pages/LiveRunPage.tsx`
- **Execution trace layout is inconsistent**: first 4 nodes render as full-width rows, last 4 collapse into a 4-column grid — breaks the vertical timeline mental model.
- **Q&A "Ask" button is disabled with no hint** (B3): user must discover that typing enables it; no placeholder guidance ("Ask about this report…" is the input hint but the button stays silent).
- **Failed-run notice** tells the user to "Fix the backend and start a new run" — dead-end, no retry action.
- **Pipeline progress bar** shows `—` for queued nodes and `…` for active; no per-node artifact preview (what sources were found, what score the draft got).
- **Verification meter** shows `summary.checked/summary.total` claims but doesn't explain *which* claims are unresolved or why.

### Sources (`/sources`) — `src/pages/ExploreSourcesPage.tsx`
- Aggregates sources across runs via `Promise.allSettled` but shows domain/title filter only; no status breakdown (scraped vs failed vs used-in-report).
- No per-run grouping — sources from different topics are flattened into one list, hard to make sense of.

### Bookmarks (`/bookmarks`) — `src/pages/BookmarksPage.tsx`
- List with quote/section/source; empty state not visible in code reviewed but presumably a dashed card like the rest.
- No way to create a bookmark from this page (only from LiveRunPage), so the page can be permanently empty with no path to add.

### Reports (`/reports`) — `src/pages/ReportsPage.tsx`
- **Picker + document side-by-side** is reasonable, but the picker shows only topic + score/words — no date, no source count context beyond one line.
- **"Select a report to read it."** placeholder is passive; no "start a run" prominence matching New Research.
- ReportView renders markdown but I haven't confirmed inline citations render as hover cards (spec requirement) — need to verify ReportView.

### Notifications (`/notifications`) — `src/pages/NotificationsPage.tsx`
- Derived from run state (completed/failed only); no unread state, no mark-as-read, no pagination beyond `limit=25`.
- Empty state not evident in reviewed code.

---

## Comparison to inspiration HTML (`frontend/inspiration_design/`)
The inspiration files (`01` landing, `02` workspace/evidence desk, `03` live run, `04` new research + clarify) were the design source of truth. Built UI vs inspiration:

| Inspiration intent | Built reality | Gap |
|---|---|---|
| Report as hero (long-form reading, generous measure, inline citations with hover cards, sticky outline, sources panel with real status) | ReportView renders flat markdown in a bordered box; citations are `[n]` chips with click-to-evidence-panel; no sticky outline; no hover card; sources panel is a separate RightPanel, not attached to the report | Big — report isn't the hero |
| Live run as vertical timeline with real artifact per stage (sources found, pages scraped, draft score, revision notes) | Execution trace split into rows + grid; shows labels and seconds but no per-node artifact; no draft score or revision notes visible | Partial — timeline exists but artifacts missing |
| Rail-left / rail-right shell | 240px + 320px rails implemented, but right rail empty most of the time; center cramped at 1280px | Partial |
| New research with clarify (sub-questions + source types) | Form has sub-questions + source types but defaults to 3 empty inputs and no guidance | Partial |

---

## Slop check — generic defaults rejected vs chosen

Rejected (per AGENTS.md): identical grey-shadow rounded cards, ALL-CAPS eyebrow labels, "01/02/03" numbering, one-word-in-color headlines, fade-and-slide-up on every section, stock copy like "Supercharge your workflow", default system fonts.

Still present in build: C1 cards, C2 eyebrow labels, C3 numbered sequence, C4 stack annotation, C5 fake data. Chosen well: self-hosted Fraunces/Inter/JetBrains Mono (not system defaults), focus-visible rings, prefers-reduced-motion, real empty/error/loading states, no demo-data badge.

---

## What already works well (keep)
- Token layer in `index.css` + `tailwind.config.js` (colors, spacing, radius, type scale) — foundation to build on.
- Self-hosted fonts; Material Symbols icons load locally (200 on network audit).
- Responsive rail/drawer shell, mobile bottom bar, Escape-to-close, ⌘K shortcut.
- Real loading/error/empty states on every page; SSE live pipeline; honest failure states (no fake runs).
- Per-route `document.title`; focus rings; reduced-motion respected.
