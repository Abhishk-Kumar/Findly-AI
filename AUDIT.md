# Findly.AI — Build Audit & Verification

Final proof of the Findly.AI rebuild: real-backend UI, verified across viewports, no mocks.

## Status

- `npx tsc -b` — clean (exit 0)
- `npm run lint` (oxlint) — zero warnings
- `npm run build` — passes (~576 kB JS / 172 kB gzip)
- `uv run pytest backend/tests -q` — **12 passed**
- Playwright console/network check at `http://localhost:4173` — 0 console errors; all API calls return 200; self-hosted fonts served with 200

## Phases completed

| Phase | What was done |
|---|---|
| 1 Discovery | `PROJECT_MAP.md` — design sources, gap table, endpoint inventory |
| 2 Foundation | Tailwind tokens, self-hosted fonts, `ApiClient` + `ApiError`, React Query foundation, env files |
| 3 Backend gaps | Tavily domain filters, `sub_questions`/`source_types` on `ResearchCreatePayload`, fake LLM/Wikipedia fallbacks removed, `extract_score → Optional[int]`, notifications endpoint (`GET /api/notifications`), hatch wheel fix |
| 4 UI rebuild | All 9 pages rewritten for real data with loading/error/empty states: Landing, Dashboard, New Research, Live Run, History, Bookmarks, Explore Sources, Reports, Notifications. Responsive rail/drawer shell, mobile bottom bar, focus-visible rings, reduced-motion support |
| 5 Proof | 34 Playwright screenshots (reference + e2e) at 1440×900 / 1024×768 / 390×844; console + network audit clean |
| 6 Polish | README rewritten, legacy root files removed (`app.py`, `pipeline.py`, `agents.py`, `tools.py`, `main.py`), dead components removed (`Button.tsx`, `Badge.tsx`), AUDIT.md written |

## Endpoints verified (running backend on :8000)

`POST/GET /api/research`, `GET/DELETE /api/research/{id}`, `GET /api/research/{id}/stream` (SSE), `POST/GET /api/research/{id}/qa`, `POST/GET /api/bookmarks`, `DELETE /api/bookmarks/{id}`, `GET /api/research/{id}/export/pdf`, `GET /api/research/{id}/export/md`, `GET /api/notifications`, `GET /api/stats`, `GET /health`.

## Verified end-to-end

`GROQ_API_KEY` / `TAVILY_API_KEY` are configured in `backend/.env`. A real research run completed on
`openai/gpt-oss-120b`:

- Run ID: `0a609c75-99d9-449f-a6c8-fa121c8947c6`
- Topic: "Impact of large language models on software engineering productivity"
- Status: `completed`, progress 100%
- final_score: 7 / 10 (meets quality_bar 7), revision_count: 0
- total_words: 1297, sources: 6 (Tavily), report: 10,130 chars
- No errors; LLM model fallback (gpt-oss-120b → gpt-oss-20b) implemented and available if rate-limited.

## Screenshots
3. Commit: `git add -A && git commit`.
