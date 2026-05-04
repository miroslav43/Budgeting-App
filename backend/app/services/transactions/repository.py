"""Transaction repository — CRUD + filtered list with pagination.

All methods take an `AsyncClient` (either user-scoped from `get_user_client(jwt)`
or service-role from `get_service_client()`) and explicitly filter by `user_id`
even when running with the service role (defensive).
"""
from __future__ import annotations

from collections.abc import Sequence
from datetime import date as _date
from typing import Any
from uuid import UUID

from loguru import logger
from postgrest.exceptions import APIError
from supabase import AsyncClient

from app.schemas.common import normalize_category
from app.schemas.transactions import (
    TransactionFilters,
    TransactionIn,
    TransactionListResponse,
    TransactionOut,
    TransactionPatch,
)


def _last_day_of_month(year: int, month: int) -> _date:
    if month == 12:
        return _date(year, 12, 31)
    next_first = _date(year, month + 1, 1)
    from datetime import timedelta
    return next_first - timedelta(days=1)


class TransactionRepository:
    def __init__(self, client: AsyncClient, user_id: str) -> None:
        self.client = client
        self.user_id = str(user_id)

    # ---------- create ------------------------------------------------------------

    async def insert_many(
        self, statement_id: UUID, transactions: Sequence[TransactionIn]
    ) -> list[TransactionOut]:
        if not transactions:
            return []
        rows = []
        for t in transactions:
            data = t.model_dump(mode="json")
            data["user_id"] = self.user_id
            data["statement_id"] = str(statement_id)
            data["category"] = normalize_category(data.get("category"))
            rows.append(data)
        try:
            resp = await self.client.table("transactions").insert(rows).execute()
        except APIError as e:
            logger.error("transactions insert failed: {}", e.message)
            raise
        return [TransactionOut.model_validate(r) for r in (resp.data or [])]

    # ---------- read --------------------------------------------------------------

    async def get(self, transaction_id: UUID) -> TransactionOut | None:
        resp = (
            await self.client.table("transactions")
            .select("*")
            .eq("id", str(transaction_id))
            .eq("user_id", self.user_id)
            .limit(1)
            .execute()
        )
        if not resp.data:
            return None
        return TransactionOut.model_validate(resp.data[0])

    async def list(self, filters: TransactionFilters) -> TransactionListResponse:
        offset = (filters.page - 1) * filters.page_size

        q = (
            self.client.table("transactions")
            .select("*", count="exact")
            .eq("user_id", self.user_id)
        )

        if filters.month:
            year, month = (int(x) for x in filters.month.split("-"))
            start = _date(year, month, 1)
            end = _last_day_of_month(year, month)
            q = q.gte("date", start.isoformat()).lte("date", end.isoformat())
        if filters.category:
            q = q.eq("category", filters.category)
        if filters.type:
            q = q.eq("type", filters.type)
        if filters.q:
            # PostgREST `or` filter — matches description OR merchant_name.
            pat = f"*{filters.q}*"
            q = q.or_(f"description.ilike.{pat},merchant_name.ilike.{pat}")

        order_field, asc = _sort_to_order(filters.sort)
        q = q.order(order_field, desc=not asc).range(offset, offset + filters.page_size - 1)

        resp = await q.execute()
        items = [TransactionOut.model_validate(r) for r in (resp.data or [])]
        total = resp.count if resp.count is not None else len(items)
        return TransactionListResponse(
            items=items,
            total=total,
            page=filters.page,
            page_size=filters.page_size,
        )

    async def list_for_period(
        self,
        start: _date,
        end: _date,
        include_ignored: bool = False,
    ) -> list[TransactionOut]:
        """Used by analytics — fetch all rows in [start, end] for the user."""
        page_size = 1000  # PostgREST hard cap
        out: list[TransactionOut] = []
        offset = 0
        while True:
            q = (
                self.client.table("transactions")
                .select("*")
                .eq("user_id", self.user_id)
                .gte("date", start.isoformat())
                .lte("date", end.isoformat())
                .order("date", desc=False)
                .range(offset, offset + page_size - 1)
            )
            if not include_ignored:
                q = q.eq("ignored", False)
            resp = await q.execute()
            data = resp.data or []
            out.extend(TransactionOut.model_validate(r) for r in data)
            if len(data) < page_size:
                break
            offset += page_size
        return out

    # ---------- update ------------------------------------------------------------

    async def update(
        self, transaction_id: UUID, patch: TransactionPatch
    ) -> TransactionOut | None:
        payload = patch.model_dump(mode="json", exclude_none=True)
        if not payload:
            return await self.get(transaction_id)
        if "category" in payload:
            payload["category"] = normalize_category(payload["category"])
        resp = (
            await self.client.table("transactions")
            .update(payload)
            .eq("id", str(transaction_id))
            .eq("user_id", self.user_id)
            .execute()
        )
        if not resp.data:
            return None
        return TransactionOut.model_validate(resp.data[0])

    # ---------- delete ------------------------------------------------------------

    async def delete(self, transaction_id: UUID) -> bool:
        resp = (
            await self.client.table("transactions")
            .delete()
            .eq("id", str(transaction_id))
            .eq("user_id", self.user_id)
            .execute()
        )
        return bool(resp.data)

    async def delete_for_statement(self, statement_id: UUID) -> int:
        """Idempotency helper for the pipeline — wipe partial inserts before retry."""
        resp = (
            await self.client.table("transactions")
            .delete()
            .eq("user_id", self.user_id)
            .eq("statement_id", str(statement_id))
            .execute()
        )
        return len(resp.data or [])

    async def update_categories_bulk(self, items: list[dict[str, Any]]) -> None:
        """For pipeline categorization step — `items` is [{id, category, confidence_score}…]."""
        for it in items:
            tx_id = it.get("id")
            if not tx_id:
                continue
            payload = {
                "category": normalize_category(it.get("category")),
            }
            if it.get("confidence_score") is not None:
                payload["confidence_score"] = it["confidence_score"]
            await (
                self.client.table("transactions")
                .update(payload)
                .eq("id", str(tx_id))
                .eq("user_id", self.user_id)
                .execute()
            )


def _sort_to_order(sort: str) -> tuple[str, bool]:
    """Map `date_desc` etc. to (column, ascending). Default: date desc."""
    mapping = {
        "date_desc": ("date", False),
        "date_asc": ("date", True),
        "amount_desc": ("amount", False),
        "amount_asc": ("amount", True),
    }
    return mapping.get(sort, ("date", False))
