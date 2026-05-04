"""Deterministic core analytics: totals, by_category, monthly_trend, top_expenses,
mom, avg_monthly_spend, savings_rate. Money is Decimal everywhere.

Inputs are iterables of objects/dicts that expose the standard transaction fields
(`date`, `amount`, `currency`, `type`, `category`, …). Both pydantic models and
plain dicts are accepted via `_field`.
"""
from __future__ import annotations

from collections import defaultdict
from collections.abc import Iterable
from datetime import date
from decimal import Decimal
from typing import Any


def _field(t: Any, name: str, default: Any = None) -> Any:
    """Return attribute or item, whichever exists. Lets us accept dicts or models."""
    if isinstance(t, dict):
        return t.get(name, default)
    return getattr(t, name, default)


def _amount(t: Any) -> Decimal:
    a = _field(t, "amount", Decimal(0))
    if not isinstance(a, Decimal):
        try:
            a = Decimal(str(a))
        except Exception:  # noqa: BLE001
            a = Decimal(0)
    return a


def _is_income(t: Any) -> bool:
    return _field(t, "type") == "income"


def _is_expense(t: Any) -> bool:
    return _field(t, "type") == "expense"


def _date(t: Any) -> date | None:
    d = _field(t, "date")
    if isinstance(d, date):
        return d
    if isinstance(d, str):
        try:
            return date.fromisoformat(d[:10])
        except Exception:  # noqa: BLE001
            return None
    return None


# ----- Aggregations --------------------------------------------------------------

def totals(txs: Iterable[Any]) -> dict[str, Decimal | float | int]:
    """Sum income + expenses + count + savings_rate. Amounts are absolute (>=0 in DB)."""
    income = Decimal(0)
    expenses = Decimal(0)
    count = 0
    for t in txs:
        if _field(t, "ignored", False):
            continue
        amt = _amount(t)
        if _is_income(t):
            income += amt
        elif _is_expense(t):
            expenses += amt
        count += 1
    return {
        "income": income,
        "expenses": expenses,
        "net": income - expenses,
        "savings_rate": float((income - expenses) / income) if income else 0.0,
        "count": count,
    }


def savings_rate(income: Decimal, expenses: Decimal) -> float:
    """Pure helper: (income - expenses) / income."""
    return float((income - expenses) / income) if income else 0.0


def by_category(txs: Iterable[Any]) -> dict[str, Decimal]:
    """Sum expenses by category (income excluded — the dashboard charts spend)."""
    out: dict[str, Decimal] = defaultdict(lambda: Decimal(0))
    for t in txs:
        if _field(t, "ignored", False):
            continue
        if not _is_expense(t):
            continue
        out[_field(t, "category", "Other") or "Other"] += _amount(t)
    return dict(out)


def monthly_trend(txs: Iterable[Any]) -> list[dict[str, Any]]:
    """Group income + expenses by YYYY-MM. Returns list ordered ascending."""
    bucket: dict[str, dict[str, Decimal]] = defaultdict(
        lambda: {"income": Decimal(0), "expenses": Decimal(0)}
    )
    for t in txs:
        if _field(t, "ignored", False):
            continue
        d = _date(t)
        if d is None:
            continue
        k = d.strftime("%Y-%m")
        if _is_income(t):
            bucket[k]["income"] += _amount(t)
        elif _is_expense(t):
            bucket[k]["expenses"] += _amount(t)
    return [{"month": k, **v} for k, v in sorted(bucket.items())]


def top_expenses(txs: Iterable[Any], n: int = 10) -> list[Any]:
    """Top-N expense rows by amount descending. Returns the original objects."""
    expenses = [t for t in txs if _is_expense(t) and not _field(t, "ignored", False)]
    expenses.sort(key=lambda t: _amount(t), reverse=True)
    return expenses[:n]


def mom(prev: dict[str, Any], curr: dict[str, Any]) -> dict[str, float | None]:
    """Month-over-month percentage delta. None when prev value is zero."""

    def pct(a: Decimal, b: Decimal) -> float | None:
        a = Decimal(a) if not isinstance(a, Decimal) else a
        b = Decimal(b) if not isinstance(b, Decimal) else b
        if a == 0:
            return None
        return float((b - a) / a)

    return {
        "delta_income": pct(prev.get("income", Decimal(0)), curr.get("income", Decimal(0))),
        "delta_expenses": pct(prev.get("expenses", Decimal(0)), curr.get("expenses", Decimal(0))),
    }


def avg_monthly_spend(txs: Iterable[Any], months: int = 6) -> Decimal:
    """Average monthly expense over the last `months` months for which data exists."""
    trend = monthly_trend(txs)[-months:]
    if not trend:
        return Decimal(0)
    total = sum((m["expenses"] for m in trend), Decimal(0))
    return total / len(trend)


def budget_usage(
    spent_by_cat: dict[str, Decimal], budgets: Iterable[Any]
) -> list[dict[str, Any]]:
    """Combine spent-by-category with active budgets into a [{category, budget, spent, pct}…]."""
    out: list[dict[str, Any]] = []
    for b in budgets:
        cat = _field(b, "category")
        limit = _field(b, "monthly_limit", Decimal(0)) or Decimal(0)
        spent = spent_by_cat.get(cat, Decimal(0))
        pct = float(spent / limit) if limit else None
        out.append(
            {
                "category": cat,
                "budget": limit,
                "spent": spent,
                "remaining": limit - spent,
                "pct": pct,
            }
        )
    return out
