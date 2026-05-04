"""Dashboard endpoints — summary, charts, top expenses."""
from __future__ import annotations

from datetime import date, timedelta
from decimal import Decimal

from fastapi import APIRouter, Depends, Query

from app.auth.jwt import CurrentUser, get_current_user
from app.schemas.analytics import (
    CategoryAggregate,
    DashboardCharts,
    DashboardSummary,
    MonthlyTrendPoint,
    TopExpenseItem,
    TopExpensesResponse,
)
from app.services.analytics.core import (
    by_category,
    mom,
    monthly_trend,
    top_expenses,
    totals,
)
from app.services.transactions.repository import TransactionRepository
from app.supabase_client import get_user_client

router = APIRouter(prefix="/dashboard", tags=["dashboard"])


def _resolve_month(month: str | None) -> tuple[str, date, date]:
    today = date.today()
    if month is None:
        m = today.replace(day=1)
        return today.strftime("%Y-%m"), m, today
    year, mm = (int(x) for x in month.split("-"))
    start = date(year, mm, 1)
    end = (date(year + (1 if mm == 12 else 0), 1 if mm == 12 else mm + 1, 1)) - timedelta(days=1)
    return month, start, end


@router.get("/summary", response_model=DashboardSummary)
async def dashboard_summary(
    month: str | None = Query(default=None, pattern=r"^\d{4}-(0[1-9]|1[0-2])$"),
    current_user: CurrentUser = Depends(get_current_user),
) -> DashboardSummary:
    label, start, end = _resolve_month(month)
    client = await get_user_client(current_user.jwt)
    repo = TransactionRepository(client, current_user.id)

    txs = await repo.list_for_period(start, end)
    prev_end = start - timedelta(days=1)
    prev_start = prev_end.replace(day=1)
    prev_txs = await repo.list_for_period(prev_start, prev_end)

    t = totals(txs)
    pt = totals(prev_txs)
    delta = mom(pt, t)

    return DashboardSummary(
        month=label,
        total_income=t["income"],  # type: ignore[arg-type]
        total_expenses=t["expenses"],  # type: ignore[arg-type]
        net=t["net"],  # type: ignore[arg-type]
        savings_rate=float(t["savings_rate"]),  # type: ignore[arg-type]
        transaction_count=int(t["count"]),
        delta_income_pct=delta["delta_income"],
        delta_expenses_pct=delta["delta_expenses"],
    )


@router.get("/charts", response_model=DashboardCharts)
async def dashboard_charts(
    month: str | None = Query(default=None, pattern=r"^\d{4}-(0[1-9]|1[0-2])$"),
    months_back: int = Query(default=6, ge=1, le=24),
    current_user: CurrentUser = Depends(get_current_user),
) -> DashboardCharts:
    label, start, end = _resolve_month(month)
    client = await get_user_client(current_user.jwt)
    repo = TransactionRepository(client, current_user.id)

    # Trend window: last `months_back` months ending at the requested month.
    trend_start = (start - timedelta(days=31 * (months_back - 1))).replace(day=1)
    trend_txs = await repo.list_for_period(trend_start, end)

    # By category — only the requested month.
    month_txs = [t for t in trend_txs if start <= t.date <= end]
    spent = by_category(month_txs)
    total_spent = sum(spent.values(), Decimal(0))
    by_cat = [
        CategoryAggregate(
            category=cat,
            amount=amt,
            percentage=float(amt / total_spent) if total_spent else 0.0,
        )
        for cat, amt in sorted(spent.items(), key=lambda kv: kv[1], reverse=True)
    ]

    trend = [
        MonthlyTrendPoint(
            month=row["month"],
            income=row["income"],
            expenses=row["expenses"],
        )
        for row in monthly_trend(trend_txs)
    ]

    return DashboardCharts(month=label, by_category=by_cat, monthly_trend=trend)


@router.get("/top-expenses", response_model=TopExpensesResponse)
async def dashboard_top_expenses(
    month: str | None = Query(default=None, pattern=r"^\d{4}-(0[1-9]|1[0-2])$"),
    limit: int = Query(default=10, ge=1, le=50),
    current_user: CurrentUser = Depends(get_current_user),
) -> TopExpensesResponse:
    _, start, end = _resolve_month(month)
    client = await get_user_client(current_user.jwt)
    repo = TransactionRepository(client, current_user.id)
    txs = await repo.list_for_period(start, end)
    items = [
        TopExpenseItem(
            id=str(t.id),
            date=t.date,
            amount=t.amount,
            category=t.category,
            merchant_name=t.merchant_name,
            description=t.description,
        )
        for t in top_expenses(txs, n=limit)
    ]
    return TopExpensesResponse(items=items)
