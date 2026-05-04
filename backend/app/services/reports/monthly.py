"""Monthly + yearly report builders.

Deterministic aggregation; AI is asked for narrative on top.
"""
from __future__ import annotations

from datetime import date, timedelta
from decimal import Decimal
from uuid import UUID

from loguru import logger

from app.schemas.analytics import (
    CategoryAggregate,
    MonthlyTrendPoint,
    TopExpenseItem,
)
from app.schemas.reports import MonthlyReportResponse, YearlyReportResponse
from app.services.ai.factory import get_ai_provider
from app.services.analytics.core import (
    by_category,
    mom,
    monthly_trend,
    top_expenses,
    totals,
)
from app.services.transactions.repository import TransactionRepository
from app.supabase_client import get_service_client


def _last_day_of_month(year: int, month: int) -> date:
    if month == 12:
        return date(year, 12, 31)
    return date(year, month + 1, 1) - timedelta(days=1)


def _category_aggregates(spent: dict[str, Decimal]) -> list[CategoryAggregate]:
    total = sum(spent.values(), Decimal(0))
    items = []
    for cat, amt in sorted(spent.items(), key=lambda kv: kv[1], reverse=True):
        pct = float(amt / total) if total else 0.0
        items.append(CategoryAggregate(category=cat, amount=amt, percentage=pct))
    return items


def _to_top_expense(t) -> TopExpenseItem:
    return TopExpenseItem(
        id=str(t.id),
        date=t.date,
        amount=t.amount,
        category=t.category,
        merchant_name=t.merchant_name,
        description=t.description,
    )


async def _user_language(client, user_id: str) -> str:
    resp = (
        await client.table("profiles")
        .select("preferred_language")
        .eq("id", str(user_id))
        .limit(1)
        .execute()
    )
    if resp.data:
        return resp.data[0].get("preferred_language") or "en"
    return "en"


async def build_monthly_report(
    user_id: UUID,
    month: str,
    *,
    with_narrative: bool = True,
) -> MonthlyReportResponse:
    """Aggregate one month's data + ask AI for narrative."""
    year, m = (int(x) for x in month.split("-"))
    start = date(year, m, 1)
    end = _last_day_of_month(year, m)

    # Prior month for MoM deltas.
    prev_month_end = start - timedelta(days=1)
    prev_start = prev_month_end.replace(day=1)

    client = await get_service_client()
    repo = TransactionRepository(client, str(user_id))
    txs = await repo.list_for_period(start, end)
    prev_txs = await repo.list_for_period(prev_start, prev_month_end)

    t = totals(txs)
    pt = totals(prev_txs)
    delta = mom(pt, t)
    spent = by_category(txs)
    cats = _category_aggregates(spent)
    top = [_to_top_expense(x) for x in top_expenses(txs, n=10)]

    narrative = ""
    highlights: list[str] = []
    recommendations: list[str] = []
    if with_narrative:
        try:
            ai = get_ai_provider()
            language = await _user_language(client, str(user_id))
            month_data = {
                "month": month,
                "totals": {
                    "income": str(t["income"]),
                    "expenses": str(t["expenses"]),
                    "net": str(t["net"]),
                    "savings_rate": t["savings_rate"],
                },
                "delta_vs_prev": delta,
                "by_category": [c.model_dump(mode="json") for c in cats[:8]],
                "top_expenses": [item.model_dump(mode="json") for item in top],
            }
            report = await ai.generate_monthly_report(month_data, language=language)
            narrative = report.summary
            highlights = list(report.highlights)
            recommendations = list(report.recommendations)
        except Exception as e:  # noqa: BLE001
            logger.warning("AI monthly narrative failed: {}", e)

    return MonthlyReportResponse(
        month=month,
        total_income=t["income"],  # type: ignore[arg-type]
        total_expenses=t["expenses"],  # type: ignore[arg-type]
        net=t["net"],  # type: ignore[arg-type]
        savings_rate=float(t["savings_rate"]),  # type: ignore[arg-type]
        transaction_count=int(t["count"]),
        by_category=cats,
        top_expenses=top,
        delta_income_pct=delta["delta_income"],
        delta_expenses_pct=delta["delta_expenses"],
        narrative=narrative,
        highlights=highlights,
        recommendations=recommendations,
    )


async def build_yearly_report(user_id: UUID, year: int) -> YearlyReportResponse:
    start = date(year, 1, 1)
    end = date(year, 12, 31)
    client = await get_service_client()
    repo = TransactionRepository(client, str(user_id))
    txs = await repo.list_for_period(start, end)

    t = totals(txs)
    spent = by_category(txs)
    cats = _category_aggregates(spent)
    trend = [
        MonthlyTrendPoint(
            month=m["month"],
            income=m["income"],
            expenses=m["expenses"],
        )
        for m in monthly_trend(txs)
    ]
    top = [_to_top_expense(x) for x in top_expenses(txs, n=20)]

    return YearlyReportResponse(
        year=year,
        total_income=t["income"],  # type: ignore[arg-type]
        total_expenses=t["expenses"],  # type: ignore[arg-type]
        net=t["net"],  # type: ignore[arg-type]
        savings_rate=float(t["savings_rate"]),  # type: ignore[arg-type]
        by_category=cats,
        monthly_trend=trend,
        top_expenses=top,
    )
