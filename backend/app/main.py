from contextlib import asynccontextmanager
from fastapi import FastAPI, Request, status, BackgroundTasks
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse

from backend.app.config import get_settings
from backend.app.database.session import init_db, AsyncSessionLocal
from backend.app.database.repository import ResearchRepository
from backend.app.api.router import api_router
from backend.app.services.research_runner import execute_research_run_async

NON_TERMINAL_STATUSES = (
    "queued",
    "searching",
    "selecting_sources",
    "scraping",
    "analyzing",
    "writing",
    "critiquing",
    "revising",
)


settings = get_settings()


async def _recover_stuck_runs():
    """Mark any run left in a non-terminal state after a server restart as failed."""
    async with AsyncSessionLocal() as session:
        repo = ResearchRepository(session)
        from sqlalchemy import select
        from backend.app.database.models import ResearchRun

        stmt = select(ResearchRun).where(ResearchRun.status.in_(NON_TERMINAL_STATUSES))
        result = await session.execute(stmt)
        stuck = result.scalars().all()
        for run in stuck:
            await repo.update_run_progress(
                run_id=run.id,
                status="failed",
                current_step="Interrupted by server restart",
                progress_pct=100,
                error_message="Run was left in a non-terminal state when the server restarted. Retry to resume.",
            )


@asynccontextmanager
async def lifespan(app: FastAPI):
    # Initialize SQLite tables
    await init_db()
    # Recover runs interrupted by a previous restart
    await _recover_stuck_runs()
    yield


app = FastAPI(
    title="Findly AI Research Workspace API",
    description="Production-grade Autonomous AI Research Engine with LangGraph, Groq, and Multi-Source Intelligence",
    version="2.0.0",
    lifespan=lifespan,
    docs_url="/docs",
    redoc_url="/redoc",
)

# CORS configuration
cors_origins = [o.strip() for o in settings.CORS_ORIGINS.split(",") if o.strip()]
app.add_middleware(
    CORSMiddleware,
    allow_origins=cors_origins,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


# Global Exception Handler for clean structured errors
@app.exception_handler(Exception)
async def global_exception_handler(request: Request, exc: Exception):
    error_msg = str(exc)
    # Sanitize any accidental sensitive substrings
    for key in ("gsk_", "tvly-", "Bearer "):
        if key in error_msg:
            error_msg = "A service provider authentication error occurred."

    return JSONResponse(
        status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
        content={
            "error": True,
            "message": error_msg or "An unexpected internal server error occurred.",
            "type": exc.__class__.__name__,
        },
    )


# Health Check
@app.get("/health", tags=["Health"])
async def health_check():
    return {
        "status": "healthy",
        "app": settings.APP_NAME,
        "environment": settings.ENVIRONMENT,
        "version": "2.0.0",
    }


# Include API routes
app.include_router(api_router)


if __name__ == "__main__":
    import uvicorn
    uvicorn.run("backend.app.main:app", host=settings.HOST, port=settings.PORT, reload=True)
