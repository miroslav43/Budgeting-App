"""AI-insight schemas — mirror `public.ai_insights`."""
from __future__ import annotations

from datetime import datetime
from typing import Literal
from uuid import UUID

from pydantic import ConfigDict, Field

from app.schemas.common import APIBaseModel

InsightType = Literal[
    "forecast",
    "alert",
    "recommendation",
    "report",
    "spending_pattern",
    "anomaly",
    "goal_progress",
]
Severity = Literal["info", "warning", "critical"]


class InsightOut(APIBaseModel):
    id: UUID
    user_id: UUID
    type: InsightType
    title: str
    content: str
    metadata_json: dict = Field(default_factory=dict)
    severity: Severity = "info"
    dismissed_at: datetime | None = None
    created_at: datetime


class InsightListResponse(APIBaseModel):
    items: list[InsightOut]
    total: int
    page: int
    page_size: int


class GenerateInsightsRequest(APIBaseModel):
    """Optional payload to scope insight generation."""

    model_config = ConfigDict(**APIBaseModel.model_config, extra="forbid")

    months_back: int = Field(default=3, ge=1, le=24)


class ForecastRequest(APIBaseModel):
    model_config = ConfigDict(**APIBaseModel.model_config, extra="forbid")

    period: str | None = Field(
        default=None,
        pattern=r"^\d{4}-(0[1-9]|1[0-2])$",
        description="YYYY-MM (defaults to current month)",
    )
