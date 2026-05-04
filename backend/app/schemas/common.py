"""Shared schemas: pagination envelopes, error responses, canonical category list."""
from __future__ import annotations

from typing import Generic, TypeVar

from pydantic import AliasGenerator, BaseModel, ConfigDict, Field
from pydantic.alias_generators import to_camel


class APIBaseModel(BaseModel):
    """Base for every wire-facing schema.

    Emits camelCase JSON (so the TypeScript frontend gets the field names it
    expects) while keeping internal Python attributes snake_case. Accepts both
    snake_case and camelCase on input via ``populate_by_name`` so existing
    Python call sites keep working.
    """

    model_config = ConfigDict(
        alias_generator=AliasGenerator(
            validation_alias=to_camel,
            serialization_alias=to_camel,
        ),
        populate_by_name=True,
        from_attributes=True,
    )

# Canonical English categories. Single source of truth — referenced everywhere
# the AI extraction / categorization / analytics needs to constrain output.
CANONICAL_CATEGORIES: list[str] = [
    "Food & Groceries",
    "Restaurants & Cafes",
    "Transport",
    "Fuel",
    "Shopping",
    "Entertainment",
    "Subscriptions",
    "Utilities",
    "Rent / Mortgage",
    "Healthcare",
    "Education",
    "Travel",
    "Income",
    "Transfers",
    "Cash Withdrawal",
    "Other",
]
CANONICAL_CATEGORY_SET: set[str] = set(CANONICAL_CATEGORIES)
DEFAULT_CATEGORY = "Other"


T = TypeVar("T")


class Pagination(APIBaseModel):
    """Pagination request envelope."""

    page: int = Field(default=1, ge=1)
    page_size: int = Field(default=50, ge=1, le=200)


class PaginatedResponse(APIBaseModel, Generic[T]):
    """Generic envelope returned by list endpoints."""

    model_config = ConfigDict(**APIBaseModel.model_config, arbitrary_types_allowed=True)

    items: list[T]
    total: int
    page: int
    page_size: int


class ErrorResponse(APIBaseModel):
    """Wire-format error returned by routers when an AppError is raised."""

    error: str
    code: str = "app_error"
    detail: dict | None = None


def normalize_category(value: str | None) -> str:
    """Snap an arbitrary string to a canonical category. Falls back to 'Other'."""
    if not value:
        return DEFAULT_CATEGORY
    if value in CANONICAL_CATEGORY_SET:
        return value
    # case-insensitive match
    lower = value.strip().lower()
    for c in CANONICAL_CATEGORIES:
        if c.lower() == lower:
            return c
    return DEFAULT_CATEGORY
