"""Deterministic analytics — pure functions over transaction lists."""
from app.services.analytics.budget import budget_status
from app.services.analytics.core import (
    avg_monthly_spend,
    by_category,
    mom,
    monthly_trend,
    savings_rate,
    top_expenses,
    totals,
)
from app.services.analytics.forecast import forecast_month_end
from app.services.analytics.outliers import category_outliers
from app.services.analytics.recurring import detect_recurring, normalize_merchant

__all__ = [
    "totals",
    "by_category",
    "monthly_trend",
    "top_expenses",
    "mom",
    "avg_monthly_spend",
    "savings_rate",
    "budget_status",
    "detect_recurring",
    "normalize_merchant",
    "category_outliers",
    "forecast_month_end",
]
