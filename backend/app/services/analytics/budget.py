"""Budget progress + warning labels."""
from __future__ import annotations

from collections.abc import Iterable
from decimal import Decimal
from typing import Any

from app.services.analytics.core import _field


def budget_status(
    spent_by_cat: dict[str, Decimal],
    budgets: Iterable[Any],
    warning_pct: float = 0.8,
) -> list[dict[str, Any]]:
    """Return list of {category, budget, spent, remaining, pct, status} where
    `status` is one of `ok | warning | over`."""
    out: list[dict[str, Any]] = []
    for b in budgets:
        cat = _field(b, "category")
        limit = _field(b, "monthly_limit", Decimal(0)) or Decimal(0)
        spent = spent_by_cat.get(cat, Decimal(0))
        pct = float(spent / limit) if limit else None
        if pct is None:
            status = "ok"
        elif pct >= 1.0:
            status = "over"
        elif pct >= warning_pct:
            status = "warning"
        else:
            status = "ok"
        out.append(
            {
                "category": cat,
                "budget": limit,
                "spent": spent,
                "remaining": limit - spent,
                "pct": pct,
                "status": status,
            }
        )
    return out
