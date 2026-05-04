"""Financial goal schemas — mirror `public.financial_goals`."""
from __future__ import annotations

from datetime import date, datetime
from decimal import Decimal
from uuid import UUID

from pydantic import ConfigDict, Field

from app.schemas.common import APIBaseModel


class GoalIn(APIBaseModel):
    """Insert payload."""

    model_config = ConfigDict(**APIBaseModel.model_config, extra="forbid")

    title: str = Field(min_length=1)
    description: str | None = None
    target_amount: Decimal = Field(gt=0, max_digits=14, decimal_places=2)
    current_amount: Decimal = Field(default=Decimal(0), ge=0, max_digits=14, decimal_places=2)
    currency: str = Field(default="RON", min_length=3, max_length=3)
    deadline: date | None = None


class GoalPatch(APIBaseModel):
    model_config = ConfigDict(**APIBaseModel.model_config, extra="forbid")

    title: str | None = Field(default=None, min_length=1)
    description: str | None = None
    target_amount: Decimal | None = Field(default=None, gt=0, max_digits=14, decimal_places=2)
    current_amount: Decimal | None = Field(default=None, ge=0, max_digits=14, decimal_places=2)
    currency: str | None = Field(default=None, min_length=3, max_length=3)
    deadline: date | None = None
    achieved_at: datetime | None = None


class GoalOut(APIBaseModel):
    id: UUID
    user_id: UUID
    title: str
    description: str | None = None
    target_amount: Decimal
    current_amount: Decimal
    currency: str
    deadline: date | None = None
    achieved_at: datetime | None = None
    created_at: datetime
    updated_at: datetime
