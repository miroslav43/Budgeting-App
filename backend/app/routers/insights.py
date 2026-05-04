"""Insights router — list/dismiss + AI generation triggers."""
from __future__ import annotations

from uuid import UUID

from fastapi import APIRouter, Depends, HTTPException, Query, status

from app.auth.jwt import CurrentUser, get_current_user
from app.schemas.insights import (
    ForecastRequest,
    GenerateInsightsRequest,
    InsightListResponse,
    InsightOut,
)
from app.services.insights.generator import (
    dismiss_insight as _dismiss,
)
from app.services.insights.generator import (
    generate_forecast_insight,
    generate_recommendation_insights,
    list_active_insights,
)
from app.supabase_client import get_user_client

router = APIRouter(tags=["insights"])


@router.get("/insights", response_model=InsightListResponse)
async def list_insights(
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=50, ge=1, le=200),
    current_user: CurrentUser = Depends(get_current_user),
) -> InsightListResponse:
    client = await get_user_client(current_user.jwt)
    items, total = await list_active_insights(
        client, current_user.id, page=page, page_size=page_size
    )
    return InsightListResponse(
        items=[InsightOut.model_validate(i) for i in items],
        total=total,
        page=page,
        page_size=page_size,
    )


@router.patch("/insights/{insight_id}/dismiss", status_code=status.HTTP_204_NO_CONTENT)
async def dismiss_insight(
    insight_id: UUID,
    current_user: CurrentUser = Depends(get_current_user),
) -> None:
    client = await get_user_client(current_user.jwt)
    ok = await _dismiss(client, current_user.id, insight_id)
    if not ok:
        raise HTTPException(status.HTTP_404_NOT_FOUND, detail="Insight not found")


@router.post("/ai/generate-insights", response_model=list[InsightOut])
async def generate_insights(
    payload: GenerateInsightsRequest | None = None,
    current_user: CurrentUser = Depends(get_current_user),
) -> list[InsightOut]:
    """Generate fresh saving recommendations from the last N months of data."""
    months_back = (payload.months_back if payload else 3)
    rows = await generate_recommendation_insights(
        UUID(current_user.id), months_back=months_back
    )
    return [InsightOut.model_validate(r) for r in rows]


@router.post("/ai/forecast", response_model=InsightOut)
async def ai_forecast(
    payload: ForecastRequest | None = None,
    current_user: CurrentUser = Depends(get_current_user),
) -> InsightOut:
    """Generate a fresh month-end forecast and persist it as an insight."""
    period = payload.period if payload else None
    row = await generate_forecast_insight(UUID(current_user.id), period=period)
    if row is None:
        raise HTTPException(
            status.HTTP_502_BAD_GATEWAY, detail="AI forecast generation failed"
        )
    return InsightOut.model_validate(row)
