"""Statement repository — create, update status, fetch, delete.

Used by both routers (user-scoped client) and the pipeline (service-role client).
"""
from __future__ import annotations

from datetime import date
from typing import Any
from uuid import UUID

from loguru import logger
from postgrest.exceptions import APIError
from supabase import AsyncClient

from app.schemas.statements import StatementOut


class StatementRepository:
    def __init__(self, client: AsyncClient, user_id: str | None = None) -> None:
        self.client = client
        self.user_id = str(user_id) if user_id else None

    async def create(
        self,
        *,
        user_id: str,
        original_filename: str,
        storage_path: str,
        file_size_bytes: int | None,
        mime_type: str = "application/pdf",
    ) -> StatementOut:
        row = {
            "user_id": str(user_id),
            "original_filename": original_filename,
            "storage_path": storage_path,
            "file_size_bytes": file_size_bytes,
            "mime_type": mime_type,
            "status": "uploaded",
        }
        try:
            resp = await self.client.table("bank_statements").insert(row).execute()
        except APIError as e:
            logger.error("bank_statements insert failed: {}", e.message)
            raise
        return StatementOut.model_validate(resp.data[0])

    async def get(self, statement_id: UUID) -> StatementOut | None:
        q = self.client.table("bank_statements").select("*").eq("id", str(statement_id))
        if self.user_id:
            q = q.eq("user_id", self.user_id)
        resp = await q.limit(1).execute()
        if not resp.data:
            return None
        return StatementOut.model_validate(resp.data[0])

    async def list(
        self, *, page: int = 1, page_size: int = 20
    ) -> tuple[list[StatementOut], int]:
        offset = (page - 1) * page_size
        q = (
            self.client.table("bank_statements")
            .select("*", count="exact")
            .order("uploaded_at", desc=True)
            .range(offset, offset + page_size - 1)
        )
        if self.user_id:
            q = q.eq("user_id", self.user_id)
        resp = await q.execute()
        items = [StatementOut.model_validate(r) for r in (resp.data or [])]
        return items, (resp.count or len(items))

    async def update(
        self, statement_id: UUID, payload: dict[str, Any]
    ) -> StatementOut | None:
        q = (
            self.client.table("bank_statements")
            .update(payload)
            .eq("id", str(statement_id))
        )
        if self.user_id:
            q = q.eq("user_id", self.user_id)
        resp = await q.execute()
        if not resp.data:
            return None
        return StatementOut.model_validate(resp.data[0])

    async def update_status(
        self,
        statement_id: UUID,
        status: str,
        *,
        phase: str | None = None,
        error: str | None = None,
        processed_at: bool = False,
        processing_started: bool = False,
        bank_name: str | None = None,
        period_start: date | None = None,
        period_end: date | None = None,
        page_count: int | None = None,
        extracted_text: str | None = None,
    ) -> None:
        payload: dict[str, Any] = {"status": status}
        if phase is not None:
            payload["processing_phase"] = phase
        if error is not None:
            payload["error_message"] = error
        if processed_at:
            from datetime import datetime, timezone
            payload["processed_at"] = datetime.now(timezone.utc).isoformat()
        if processing_started:
            from datetime import datetime, timezone
            payload["processing_started_at"] = datetime.now(timezone.utc).isoformat()
        if bank_name is not None:
            payload["bank_name"] = bank_name
        if period_start is not None:
            payload["period_start"] = period_start.isoformat()
        if period_end is not None:
            payload["period_end"] = period_end.isoformat()
        if page_count is not None:
            payload["page_count"] = page_count
        if extracted_text is not None:
            payload["extracted_text"] = extracted_text

        q = (
            self.client.table("bank_statements")
            .update(payload)
            .eq("id", str(statement_id))
        )
        if self.user_id:
            q = q.eq("user_id", self.user_id)
        await q.execute()

    async def delete(self, statement_id: UUID) -> bool:
        q = self.client.table("bank_statements").delete().eq("id", str(statement_id))
        if self.user_id:
            q = q.eq("user_id", self.user_id)
        resp = await q.execute()
        return bool(resp.data)
