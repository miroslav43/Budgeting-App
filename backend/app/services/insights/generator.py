"""AI explainer wrapper.

Pulls user data via the service client, runs deterministic analytics, calls the
AI provider for narrative output, and persists results to `ai_insights`.
"""
from __future__ import annotations

from datetime import date, timedelta
from decimal import Decimal
from typing import Any
from uuid import UUID

from loguru import logger

from app.schemas.ai import (
    AIInputTransaction,
    BudgetSnapshot,
    GoalSnapshot,
)
from app.services.ai.factory import get_ai_provider
from app.services.analytics.budget import budget_status
from app.services.analytics.core import by_category
from app.services.analytics.forecast import forecast_month_end
from app.services.transactions.repository import TransactionRepository
from app.supabase_client import get_service_client


async def _fetch_user_language(client, user_id: str) -> str:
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


async def _fetch_budgets(client, user_id: str) -> list[Any]:
    resp = await client.table("budgets").select("*").eq("user_id", str(user_id)).execute()
    return resp.data or []


async def _fetch_goals(client, user_id: str) -> list[Any]:
    resp = (
        await client.table("financial_goals")
        .select("*")
        .eq("user_id", str(user_id))
        .execute()
    )
    return resp.data or []


def _to_ai_inputs(rows: list[Any]) -> list[AIInputTransaction]:
    out: list[AIInputTransaction] = []
    for r in rows:
        out.append(
            AIInputTransaction(
                id=str(getattr(r, "id", None) if not isinstance(r, dict) else r.get("id")),
                date=r.date if not isinstance(r, dict) else date.fromisoformat(str(r["date"])[:10]),
                description=r.description if not isinstance(r, dict) else r.get("description"),
                merchant_name=r.merchant_name if not isinstance(r, dict) else r.get("merchant_name"),
                amount=r.amount if not isinstance(r, dict) else Decimal(str(r["amount"])),
                currency=r.currency if not isinstance(r, dict) else r.get("currency", "RON"),
                type=r.type if not isinstance(r, dict) else r["type"],
                category=r.category if not isinstance(r, dict) else r.get("category", "Other"),
            )
        )
    return out


async def _persist_insights(
    client,
    user_id: str,
    insights: list[dict[str, Any]],
) -> list[dict[str, Any]]:
    if not insights:
        return []
    rows = []
    for i in insights:
        rows.append(
            {
                "user_id": str(user_id),
                "type": i["type"],
                "title": i["title"],
                "content": i["content"],
                "metadata_json": i.get("metadata_json", {}),
                "severity": i.get("severity", "info"),
            }
        )
    resp = await client.table("ai_insights").insert(rows).execute()
    return resp.data or []


async def generate_recommendation_insights(
    user_id: UUID,
    months_back: int = 3,
) -> list[dict[str, Any]]:
    """Compute deterministic snapshots, ask AI for recommendations, persist + return."""
    client = await get_service_client()
    repo = TransactionRepository(client, str(user_id))
    today = date.today()
    start = (today.replace(day=1) - timedelta(days=31 * months_back)).replace(day=1)
    txs = await repo.list_for_period(start, today)

    spent = by_category(txs)
    budgets_raw = await _fetch_budgets(client, str(user_id))
    goals_raw = await _fetch_goals(client, str(user_id))

    budget_snaps = [
        BudgetSnapshot(
            category=b["category"],
            monthly_limit=Decimal(str(b["monthly_limit"])),
            spent=spent.get(b["category"], Decimal(0)),
            pct=(
                float(spent.get(b["category"], Decimal(0)) / Decimal(str(b["monthly_limit"])))
                if Decimal(str(b["monthly_limit"])) > 0
                else None
            ),
        )
        for b in budgets_raw
    ]
    goal_snaps = [
        GoalSnapshot(
            title=g["title"],
            target_amount=Decimal(str(g["target_amount"])),
            current_amount=Decimal(str(g["current_amount"])),
            deadline=date.fromisoformat(g["deadline"]) if g.get("deadline") else None,
            pct=(
                float(Decimal(str(g["current_amount"])) / Decimal(str(g["target_amount"])))
                if Decimal(str(g["target_amount"])) > 0
                else None
            ),
        )
        for g in goals_raw
    ]

    language = await _fetch_user_language(client, str(user_id))
    ai = get_ai_provider()
    try:
        recs = await ai.generate_saving_recommendations(
            _to_ai_inputs(txs), budget_snaps, goal_snaps, language=language
        )
    except Exception as e:  # noqa: BLE001
        logger.warning("AI recommendations failed: {}", e)
        return []

    payload = [
        {
            "type": "recommendation",
            "title": r.title,
            "content": r.body,
            "severity": r.severity,
            "metadata_json": {
                "category": r.category,
                "estimated_monthly_savings": (
                    str(r.estimated_monthly_savings)
                    if r.estimated_monthly_savings is not None
                    else None
                ),
            },
        }
        for r in recs
    ]
    return await _persist_insights(client, str(user_id), payload)


async def generate_forecast_insight(
    user_id: UUID,
    period: str | None = None,
) -> dict[str, Any] | None:
    """Run deterministic forecast, ask AI for the explanation, persist."""
    client = await get_service_client()
    repo = TransactionRepository(client, str(user_id))
    today = date.today()
    if period:
        year, month = (int(x) for x in period.split("-"))
        anchor = date(year, month, 1)
    else:
        anchor = today.replace(day=1)

    # 6 months window for context.
    start = (anchor - timedelta(days=31 * 5)).replace(day=1)
    txs = await repo.list_for_period(start, today)
    fc = forecast_month_end(txs, today)

    language = await _fetch_user_language(client, str(user_id))
    ai = get_ai_provider()
    try:
        narr = await ai.generate_spending_forecast(
            _to_ai_inputs(txs), period=fc["month"], language=language
        )
    except Exception as e:  # noqa: BLE001
        logger.warning("AI forecast failed: {}", e)
        return None

    payload = [
        {
            "type": "forecast",
            "title": f"Forecast for {fc['month']}",
            "content": narr.explanation,
            "severity": "info",
            "metadata_json": {
                "period": fc["month"],
                "projected_spend": str(fc["projected_spend"]),
                "spent_so_far": str(fc["spent_so_far"]),
                "days_in": fc["days_in"],
                "days_remaining": fc["days_remaining"],
                "projections": [
                    {
                        "category": p.category,
                        "projected": str(p.projected),
                        "actual_so_far": str(p.actual_so_far),
                    }
                    for p in narr.projections
                ],
            },
        }
    ]
    rows = await _persist_insights(client, str(user_id), payload)
    return rows[0] if rows else None


async def list_active_insights(
    client,
    user_id: str,
    *,
    page: int = 1,
    page_size: int = 50,
) -> tuple[list[dict[str, Any]], int]:
    offset = (page - 1) * page_size
    resp = (
        await client.table("ai_insights")
        .select("*", count="exact")
        .eq("user_id", str(user_id))
        .is_("dismissed_at", "null")
        .order("created_at", desc=True)
        .range(offset, offset + page_size - 1)
        .execute()
    )
    return (resp.data or []), (resp.count or 0)


async def dismiss_insight(client, user_id: str, insight_id: UUID) -> bool:
    from datetime import datetime, timezone
    resp = (
        await client.table("ai_insights")
        .update({"dismissed_at": datetime.now(timezone.utc).isoformat()})
        .eq("id", str(insight_id))
        .eq("user_id", str(user_id))
        .execute()
    )
    return bool(resp.data)


def _budget_warnings(spent: dict[str, Decimal], budgets_raw: list[Any]) -> list[dict[str, Any]]:
    """Helper exposed for ad-hoc deterministic alerts (not used here directly)."""
    statuses = budget_status(spent, budgets_raw)
    return [s for s in statuses if s["status"] in {"warning", "over"}]
