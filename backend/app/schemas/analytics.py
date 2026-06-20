"""Schemas returned by /dashboard/* and analytics endpoints."""
from __future__ import annotations

from datetime import date
from decimal import Decimal

from app.schemas.common import APIBaseModel


class CategoryAggregate(APIBaseModel):
    category: str
    amount: Decimal
    percentage: float


class MonthlyTrendPoint(APIBaseModel):
    month: str  # YYYY-MM
    income: Decimal
    expenses: Decimal


class TopExpenseItem(APIBaseModel):
    id: str | None = None
    date: date
    amount: Decimal
    category: str
    merchant_name: str | None = None
    description: str | None = None


class DashboardSummary(APIBaseModel):
    """Returned by GET /dashboard/summary."""

    month: str
    total_income: Decimal
    total_expenses: Decimal
    net: Decimal
    savings_rate: float
    transaction_count: int
    delta_income_pct: float | None = None
    delta_expenses_pct: float | None = None


class DashboardCharts(APIBaseModel):
    """Returned by GET /dashboard/charts."""

    month: str
    by_category: list[CategoryAggregate]
    monthly_trend: list[MonthlyTrendPoint]


class TopExpensesResponse(APIBaseModel):
    items: list[TopExpenseItem]


class BudgetUsage(APIBaseModel):
    category: str
    budget: Decimal
    spent: Decimal
    remaining: Decimal
    pct: float | None = None
    status: str  # ok | warning | over


# ----- Period-aware statistics (GET /analytics/overview) -------------------------

class SubcategoryAggregate(APIBaseModel):
    category: str
    subcategory: str
    amount: Decimal
    percentage: float


class MerchantAggregate(APIBaseModel):
    merchant_name: str
    amount: Decimal
    count: int


class AnalyticsPeriod(APIBaseModel):
    start: date
    end: date
    label: str  # e.g. "3m", "6m", "12m", "custom"
    months: int


class AnalyticsOverview(APIBaseModel):
    """Rich, period-aware statistics returned by GET /analytics/overview."""

    period: AnalyticsPeriod
    total_income: Decimal
    total_expenses: Decimal
    net: Decimal
    savings_rate: float
    transaction_count: int
    avg_monthly_income: Decimal
    avg_monthly_expenses: Decimal
    monthly_trend: list[MonthlyTrendPoint]
    expense_by_category: list[CategoryAggregate]
    income_by_category: list[CategoryAggregate]
    expense_by_subcategory: list[SubcategoryAggregate]
    top_merchants: list[MerchantAggregate]
