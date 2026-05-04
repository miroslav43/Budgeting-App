"""Budget schemas — mirror `public.budgets`."""
from __future__ import annotations

from datetime import datetime
from decimal import Decimal
from uuid import UUID

from pydantic import ConfigDict, Field

from app.schemas.common import APIBaseModel


class BudgetIn(APIBaseModel):
    """Insert payload."""

    model_config = ConfigDict(**APIBaseModel.model_config, extra="forbid")

    category: str = Field(min_length=1)
    monthly_limit: Decimal = Field(ge=0, max_digits=14, decimal_places=2)
    currency: str = Field(default="RON", min_length=3, max_length=3)


class BudgetPatch(APIBaseModel):
    """Partial update — used for PATCH."""

    model_config = ConfigDict(**APIBaseModel.model_config, extra="forbid")

    category: str | None = Field(default=None, min_length=1)
    monthly_limit: Decimal | None = Field(default=None, ge=0, max_digits=14, decimal_places=2)
    currency: str | None = Field(default=None, min_length=3, max_length=3)


class BudgetOut(APIBaseModel):
    id: UUID
    user_id: UUID
    category: str
    monthly_limit: Decimal
    currency: str
    created_at: datetime
    updated_at: datetime
