"""Pydantic models for AI structured outputs.

These shapes are passed to OpenAI/OpenRouter `chat.completions.parse()` and to
Gemini `response_schema=` so the model returns JSON matching them exactly.

Gotcha for Gemini: avoid non-None defaults inside schemas you pass as
`response_schema`. Use `Field(default=None)` only on Optional fields.
"""
from __future__ import annotations

from datetime import date
from decimal import Decimal
from typing import Literal

from pydantic import BaseModel, ConfigDict, Field

TransactionType = Literal["income", "expense"]


# ---------- Statement extraction -------------------------------------------------

class TransactionExtraction(BaseModel):
    """One transaction line returned by the extraction prompt."""

    model_config = ConfigDict(extra="ignore")

    date: date
    description: str
    merchant_name: str | None = None
    amount: Decimal = Field(ge=0)
    currency: str = Field(min_length=3, max_length=3)
    type: TransactionType
    category: str  # canonical EN — model is told the list in the prompt
    subcategory: str | None = None  # canonical EN subcategory within `category`
    confidence_score: float = Field(ge=0, le=1)
    raw_text: str | None = None


class ExtractionResult(BaseModel):
    model_config = ConfigDict(extra="ignore")

    transactions: list[TransactionExtraction]
    bank_detected: str | None = None
    period_start: date | None = None
    period_end: date | None = None


# ---------- Categorization -------------------------------------------------------

class AIInputTransaction(BaseModel):
    """Lightweight subset of a transaction we send to the AI for categorization,
    forecasting, recommendations or report narrative."""

    model_config = ConfigDict(extra="ignore")

    id: str | None = None
    date: date
    description: str | None = None
    merchant_name: str | None = None
    amount: Decimal
    currency: str = "RON"
    type: TransactionType
    category: str = "Other"
    subcategory: str | None = None


class CategorizedTransaction(BaseModel):
    """Returned by `categorize_transactions` — keyed back to the input by id."""

    model_config = ConfigDict(extra="ignore")

    id: str
    category: str
    subcategory: str | None = None
    confidence_score: float = Field(ge=0, le=1)


class CategorizationResult(BaseModel):
    items: list[CategorizedTransaction]


# ---------- Forecast -------------------------------------------------------------

class CategoryProjection(BaseModel):
    model_config = ConfigDict(extra="ignore")

    category: str
    projected: Decimal
    actual_so_far: Decimal


class ForecastResult(BaseModel):
    model_config = ConfigDict(extra="ignore")

    period: str  # "YYYY-MM"
    projections: list[CategoryProjection]
    explanation: str


# ---------- Recommendations ------------------------------------------------------

class Recommendation(BaseModel):
    model_config = ConfigDict(extra="ignore")

    title: str
    body: str
    severity: Literal["info", "warning", "critical"] = "info"
    category: str | None = None
    estimated_monthly_savings: Decimal | None = None


class RecommendationList(BaseModel):
    items: list[Recommendation]


# ---------- Monthly report narrative --------------------------------------------

class MonthlyReport(BaseModel):
    model_config = ConfigDict(extra="ignore")

    month: str  # YYYY-MM
    summary: str
    highlights: list[str] = Field(default_factory=list)
    recommendations: list[str] = Field(default_factory=list)


# ---------- Snapshots fed to recommendation/report prompts ----------------------

class BudgetSnapshot(BaseModel):
    model_config = ConfigDict(extra="ignore")

    category: str
    monthly_limit: Decimal
    spent: Decimal
    pct: float | None = None


class GoalSnapshot(BaseModel):
    model_config = ConfigDict(extra="ignore")

    title: str
    target_amount: Decimal
    current_amount: Decimal
    deadline: date | None = None
    pct: float | None = None
