"""Transaction schemas — mirror `public.transactions` row 1:1 for write payloads."""
from __future__ import annotations

from datetime import date as DateT
from datetime import datetime as DateTimeT
from decimal import Decimal
from typing import Literal
from uuid import UUID

from pydantic import ConfigDict, Field

from app.schemas.common import APIBaseModel

TransactionType = Literal["income", "expense"]


class TransactionIn(APIBaseModel):
    """Insert payload — DB has `amount >= 0`, sign carried by `type`."""

    model_config = ConfigDict(**APIBaseModel.model_config, extra="forbid")

    statement_id: UUID
    date: DateT
    amount: Decimal = Field(ge=0, max_digits=14, decimal_places=2)
    currency: str = Field(default="RON", min_length=3, max_length=3)
    type: TransactionType
    category: str = "Other"
    subcategory: str | None = None
    merchant_name: str | None = None
    description: str | None = None
    raw_text: str | None = None
    confidence_score: float | None = Field(default=None, ge=0, le=1)


class TransactionOut(APIBaseModel):
    """Read payload — what we return from GET /transactions etc."""

    id: UUID
    user_id: UUID
    statement_id: UUID
    date: DateT
    amount: Decimal
    currency: str
    type: TransactionType
    category: str
    subcategory: str | None = None
    merchant_name: str | None = None
    description: str | None = None
    raw_text: str | None = None
    confidence_score: float | None = None
    ignored: bool = False
    created_at: DateTimeT
    updated_at: DateTimeT


class TransactionPatch(APIBaseModel):
    """Partial update — every field optional. Strict (`extra='forbid'`)."""

    model_config = ConfigDict(**APIBaseModel.model_config, extra="forbid")

    date: DateT | None = None
    amount: Decimal | None = Field(default=None, ge=0, max_digits=14, decimal_places=2)
    currency: str | None = Field(default=None, min_length=3, max_length=3)
    type: TransactionType | None = None
    category: str | None = None
    subcategory: str | None = None
    merchant_name: str | None = None
    description: str | None = None
    ignored: bool | None = None


class TransactionFilters(APIBaseModel):
    """Query string filters for `GET /transactions`."""

    model_config = ConfigDict(**APIBaseModel.model_config, extra="forbid")

    month: str | None = Field(
        default=None,
        pattern=r"^\d{4}-(0[1-9]|1[0-2])$",
        description="YYYY-MM",
    )
    category: str | None = None
    subcategory: str | None = None
    type: TransactionType | None = None
    q: str | None = Field(default=None, description="Search in description / merchant")
    sort: str = Field(default="date_desc")  # date_desc | date_asc | amount_desc | amount_asc
    page: int = Field(default=1, ge=1)
    page_size: int = Field(default=50, ge=1, le=1000)


class TransactionListResponse(APIBaseModel):
    """List response with total count for client-side pagination."""

    items: list[TransactionOut]
    total: int
    page: int
    page_size: int
