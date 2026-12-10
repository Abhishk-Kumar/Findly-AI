from typing import List, Optional
from fastapi import APIRouter, Depends, Query
from pydantic import BaseModel
from sqlalchemy.ext.asyncio import AsyncSession

from backend.app.database.session import get_db
from backend.app.database.repository import ResearchRepository

router = APIRouter(prefix="/notifications", tags=["Notifications"])


class NotificationItem(BaseModel):
    id: str
    run_id: str
    kind: str
    title: str
    body: str
    created_at: str


def _notify_from_run(run) -> Optional[NotificationItem]:
    """Derive a notification from a real run state transition. No synthetic events."""
    if run.status == "completed":
        score = run.final_score if run.final_score is not None else run.initial_score
        score_txt = f" with quality score {score}/10" if score is not None else ""
        return NotificationItem(
            id=f"{run.id}:completed",
            run_id=run.id,
            kind="completed",
            title="Research completed",
            body=f'"{run.topic}" finished{score_txt} after {run.revision_count} revision pass(es).',
            created_at=run.updated_at.isoformat() if hasattr(run.updated_at, "isoformat") else str(run.updated_at),
        )
    if run.status == "failed":
        reason = (run.error_message or "unknown error").strip()
        return NotificationItem(
            id=f"{run.id}:failed",
            run_id=run.id,
            kind="failed",
            title="Research failed",
            body=f'"{run.topic}" stopped: {reason[:200]}',
            created_at=run.updated_at.isoformat() if hasattr(run.updated_at, "isoformat") else str(run.updated_at),
        )
    return None


@router.get("", response_model=List[NotificationItem])
async def list_notifications(
    kind: Optional[str] = Query(None, description="Filter by kind: completed or failed"),
    limit: int = Query(25, ge=1, le=100),
    db: AsyncSession = Depends(get_db),
):
    repo = ResearchRepository(db)
    runs = await repo.list_runs(limit=100, offset=0)
    items: List[NotificationItem] = []
    for run in runs:
        item = _notify_from_run(run)
        if item is None:
            continue
        if kind and item.kind != kind:
            continue
        items.append(item)
    items.sort(key=lambda n: n.created_at, reverse=True)
    return items[:limit]
