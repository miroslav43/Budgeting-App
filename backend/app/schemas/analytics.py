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
