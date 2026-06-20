"""Period-aware statistics endpoint — GET /analytics/overview.

Accepts either a preset window (`period=3m|6m|12m`) or an explicit custom range
(`start`/`end`, ISO dates). Aggregates income vs expenses, category and
subcategory breakdowns, monthly trend, top merchants and monthly averages.
"""
from __future__ import annotations

from datetime import date
from decimal import Decimal

from fastapi import APIRouter, Depends, HTTPException, Query, status

from app.auth.jwt import CurrentUser, get_current_user
from app.schemas.analytics import (
    AnalyticsOverview,
    AnalyticsPeriod,
    CategoryAggregate,
    MerchantAggregate,
    MonthlyTrendPoint,
    SubcategoryAggregate,
)
from app.services.analytics.core import (
    by_category,
    by_subcategory,
    income_by_category,
    monthly_trend,
    top_merchants,
    totals,
)
from app.services.transactions.repository import TransactionRepository
from app.supabase_client import get_user_client

router = APIRouter(prefix="/analytics", tags=["analytics"])

_PRESET_MONTHS = {"3m": 3, "6m": 6, "12m": 12}


def _months_back(anchor: date, months: int) -> date:
    """First day of the month `months - 1` before the anchor's month."""
    year = anchor.year
    month = anchor.month - (months - 1)
    while month <= 0:
        month += 12
        year -= 1
    return date(year, month, 1)


def _count_months(start: date, end: date) -> int:
    return (end.year - start.year) * 12 + (end.month - start.month) + 1


def _resolve_range(
    period: str | None, start: date | None, end: date | None
) -> AnalyticsPeriod:
    today = date.today()
    if start is not None or end is not None:
        rng_start = start or _months_back(today, 6)
        rng_end = end or today
        if rng_start > rng_end:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="start must be on or before end",
            )
        return AnalyticsPeriod(
            start=rng_start,
            end=rng_end,
            label="custom",
            months=_count_months(rng_start, rng_end),
        )

    months = _PRESET_MONTHS.get(period or "6m")
    if months is None:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="period must be one of 3m, 6m, 12m (or provide start/end)",
        )
    rng_start = _months_back(today, months)
    return AnalyticsPeriod(start=rng_start, end=today, label=period or "6m", months=months)


def _to_category_aggregates(spent: dict[str, Decimal]) -> list[CategoryAggregate]:
    total = sum(spent.values(), Decimal(0))
    return [
        CategoryAggregate(
            category=cat,
            amount=amt,
            percentage=float(amt / total) if total else 0.0,
        )
        for cat, amt in sorted(spent.items(), key=lambda kv: kv[1], reverse=True)
    ]


@router.get("/overview", response_model=AnalyticsOverview)
async def analytics_overview(
    period: str | None = Query(default=None, description="3m | 6m | 12m"),
    start: date | None = Query(default=None, description="Custom range start (ISO)"),
    end: date | None = Query(default=None, description="Custom range end (ISO)"),
    top: int = Query(default=10, ge=1, le=50),
    current_user: CurrentUser = Depends(get_current_user),
) -> AnalyticsOverview:
    rng = _resolve_range(period, start, end)

    client = await get_user_client(current_user.jwt)
    repo = TransactionRepository(client, current_user.id)
    txs = await repo.list_for_period(rng.start, rng.end)

    t = totals(txs)
    months = max(rng.months, 1)

    expense_subs = by_subcategory(txs, "expense")
    expense_sub_total = sum((r["amount"] for r in expense_subs), Decimal(0))

    return AnalyticsOverview(
        period=rng,
        total_income=t["income"],  # type: ignore[arg-type]
        total_expenses=t["expenses"],  # type: ignore[arg-type]
        net=t["net"],  # type: ignore[arg-type]
        savings_rate=float(t["savings_rate"]),  # type: ignore[arg-type]
        transaction_count=int(t["count"]),
        avg_monthly_income=Decimal(t["income"]) / months,  # type: ignore[arg-type]
        avg_monthly_expenses=Decimal(t["expenses"]) / months,  # type: ignore[arg-type]
        monthly_trend=[
            MonthlyTrendPoint(month=row["month"], income=row["income"], expenses=row["expenses"])
            for row in monthly_trend(txs)
        ],
        expense_by_category=_to_category_aggregates(by_category(txs)),
        income_by_category=_to_category_aggregates(income_by_category(txs)),
        expense_by_subcategory=[
            SubcategoryAggregate(
                category=r["category"],
                subcategory=r["subcategory"],
                amount=r["amount"],
                percentage=float(r["amount"] / expense_sub_total) if expense_sub_total else 0.0,
            )
            for r in expense_subs
        ],
        top_merchants=[
            MerchantAggregate(merchant_name=r["merchant_name"], amount=r["amount"], count=r["count"])
            for r in top_merchants(txs, n=top, tx_type="expense")
        ],
    )
