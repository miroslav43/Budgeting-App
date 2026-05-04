"""Deterministic month-end spend forecast: running daily mean × days remaining."""
from __future__ import annotations

from collections.abc import Iterable
from datetime import date, timedelta
from decimal import Decimal
from typing import Any

from app.services.analytics.core import _amount, _date, _field, _is_expense


def _next_month_first(d: date) -> date:
    """First day of the month following `d`."""
    # Add 4 days to "the 28th" so we always cross into the next month.
    return (d.replace(day=28) + timedelta(days=4)).replace(day=1)


def forecast_month_end(txs: Iterable[Any], today: date) -> dict[str, Any]:
    """Project month-end spend by extrapolating average daily spend so far.

    Returns:
      projected_spend: Decimal — naive linear projection
      spent_so_far: Decimal — sum of expense amounts MTD
      days_in: int — days elapsed including today
      days_remaining: int — days left in the month after today
    """
    start = today.replace(day=1)
    next_first = _next_month_first(start)
    days_total = (next_first - start).days
    days_in = (today - start).days + 1
    days_remaining = max(days_total - days_in, 0)

    spent = Decimal(0)
    for t in txs:
        if _field(t, "ignored", False) or not _is_expense(t):
            continue
        d = _date(t)
        if d is None or d < start or d > today:
            continue
        spent += _amount(t)

    daily = spent / days_in if days_in else Decimal(0)
    projected = (daily * days_total).quantize(Decimal("0.01"))
    return {
        "projected_spend": projected,
        "spent_so_far": spent,
        "days_in": days_in,
        "days_remaining": days_remaining,
        "daily_avg": daily.quantize(Decimal("0.01")),
        "month": start.strftime("%Y-%m"),
    }
