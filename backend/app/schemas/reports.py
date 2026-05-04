"""Monthly + yearly report response shapes."""
from __future__ import annotations

from decimal import Decimal

from pydantic import Field

from app.schemas.analytics import CategoryAggregate, MonthlyTrendPoint, TopExpenseItem
from app.schemas.common import APIBaseModel


class MonthlyReportResponse(APIBaseModel):
    """Returned by GET /reports/monthly?month=YYYY-MM."""

    month: str
    total_income: Decimal
    total_expenses: Decimal
    net: Decimal
    savings_rate: float
    transaction_count: int
    by_category: list[CategoryAggregate]
    top_expenses: list[TopExpenseItem]
    delta_income_pct: float | None = None
    delta_expenses_pct: float | None = None
    narrative: str = ""
    highlights: list[str] = Field(default_factory=list)
    recommendations: list[str] = Field(default_factory=list)


class YearlyReportResponse(APIBaseModel):
    year: int
    total_income: Decimal
    total_expenses: Decimal
    net: Decimal
    savings_rate: float
    by_category: list[CategoryAggregate]
    monthly_trend: list[MonthlyTrendPoint]
    top_expenses: list[TopExpenseItem]
