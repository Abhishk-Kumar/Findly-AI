# Findly.AI — AI Research Workspace

Autonomous research platform: LangGraph orchestration, multi-source intelligence, quality-gated revision loops, and a premium React UI. Every screen renders real backend data — no mocks, no demo badges.

## Architecture

- **Backend**: FastAPI + LangGraph 8-node StateGraph + Groq (openai/gpt-oss-120b default, overridable via `GROQ_MODEL`) + Tavily search
- **Frontend**: React 19 + Vite + TypeScript + Tailwind CSS + Framer Motion + TanStack Query
- **Data**: SQLite (async SQLAlchemy) — runs, bookmarks, Q&A, notifications
- **Real-time**: Server-Sent Events for pipeline progress

## Project structure

```
Findly-AI/
├── backend/
│   ├── app/
│   │   ├── config.py          # Settings, CORS, API keys
│   │   ├── database/          # SQLAlchemy async models/session
│   │   ├── graph/             # LangGraph StateGraph + 8 nodes
│   │   ├── services/          # Tavily, scraper, LLM, research runner
│   │   ├── api/endpoints/     # REST + SSE endpoints
│   │   └── main.py            # FastAPI app
│   └── tests/                 # 12 pytest tests
├── frontend/
│   ├── public/
│   │   ├── fonts/             # Self-hosted Fraunces, Inter, JetBrains Mono, Material Symbols
│   │   └── fonts.css
│   ├── src/
│   │   ├── components/layout/ # Responsive shell (rail/drawer), header, sidebars
│   │   ├── components/report/ # Report renderer
│   │   ├── hooks/             # Query, debounce, media-query, document title
│   │   ├── lib/               # API client, claims, pipeline, markdown, utils
│   │   ├── pages/             # All screens: Landing, Dashboard, New Research, Live Run, History, Bookmarks, Sources, Reports, Notifications
│   │   ├── providers/         # QueryClient provider
│   │   ├── App.tsx            # Routes
│   │   └── main.tsx
│   ├── index.html
│   ├── tailwind.config.js
│   ├── vite.config.ts
│   └── .env.example           # VITE_API_BASE_URL
├── backend/.env.example       # GROQ_API_KEY, TAVILY_API_KEY
├── pyproject.toml
├── uv.lock
├── findly_research.db
└── audit/                     # Reference + e2e screenshots (verified)
```

## Quick start

### 1. Backend

```bash
cd Findly-AI
cp backend/.env.example backend/.env   # then add GROQ_API_KEY + TAVILY_API_KEY
uv run uvicorn backend.app.main:app --port 8000
```

### 2. Frontend

```bash
cd frontend
cp .env.example .env.local  # set VITE_API_BASE_URL if not http://localhost:8000
npm install
npm run dev                 # http://localhost:5173
```

### 3. Verify

```bash
npm run lint            # oxlint — clean
npm run build           # tsc + vite build
uv run pytest backend/tests -q   # 12 passing
```

## API reference

| Endpoint | Method | Description |
|---|---|---|
| `/health` | GET | Health check |
| `/api/research` | POST | Create research run |
| `/api/research` | GET | List runs (supports `?q=`, `?status=`) |
| `/api/research/{id}` | GET / DELETE | Run detail / delete |
| `/api/research/{id}/stream` | GET | SSE pipeline progress |
| `/api/research/{id}/qa` | POST / GET | Grounded Q&A |
| `/api/bookmarks` | POST / GET | Bookmark findings / list |
| `/api/bookmarks/{id}` | DELETE | Remove bookmark |
| `/api/research/{id}/export/pdf\|md` | GET | Download report |
| `/api/notifications` | GET | Run notifications |
| `/api/stats` | GET | Dashboard metrics |

## Verification

Keys are configured in `backend/.env` and a real research run completed (`openai/gpt-oss-120b`,
final_score 7/10). All screenshots captured at 1440×900, 1024×768 and 390×844 viewports covering
landing, dashboard, new-research, history, sources, bookmarks, notifications and the failure-state
uv run pytest backend/tests -q   # 12 passing
```

## 🎯 Quality Gate & Revision Loop

The system's core intelligence:

```python
if score < quality_bar and revision_count < max_revisions:
    # Trigger revision → critique → rewrite
    state["revision_count"] += 1
    return "revise"
else:
    # Finalize report
    return "finalize"
```

**Default settings**: `quality_bar = 7`, `max_revisions = 3`

## 🛡️ Security

- **SSRF Protection**: Blocks `localhost`, `127.*`, `192.168.*`, `10.*`, `172.16.*`
- **URL Scheme Validation**: Only `http://` and `https://` allowed
- **API Key Sanitization**: Errors strip `gsk_`, `tvly-`, `Bearer ` prefixes
- **CORS**: Configured for `localhost:5173` and `localhost:3000`

## 📈 Dashboard Metrics

- Total runs / completed / failed
- Average critic score (1‑10)
- Average duration (seconds)
- Total sources scraped
- Total bookmarks saved

## 🚀 Deployment Notes

**Backend**:
- Use `uvicorn` with `--workers` for production
- Set `ENVIRONMENT=production` in `.env`
- Consider PostgreSQL for `DATABASE_URL`

**Frontend**:
- Build with `npm run build` (output in `dist/`)
- Serve via Nginx, Vercel, Netlify, or similar
- Set `VITE_API_BASE_URL` environment variable

## 📄 License

MIT