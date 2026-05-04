"""Bank-statement schemas — mirror `public.bank_statements`."""
from __future__ import annotations

from datetime import date, datetime
from typing import Literal
from uuid import UUID

from app.schemas.common import APIBaseModel

StatementStatus = Literal[
    "uploaded", "processing", "processed", "failed", "requires_ocr"
]


class StatementOut(APIBaseModel):
    """Read payload — matches the SQL row."""

    id: UUID
    user_id: UUID
    original_filename: str
    storage_path: str
    file_size_bytes: int | None = None
    mime_type: str = "application/pdf"
    status: StatementStatus = "uploaded"
    processing_phase: str | None = None
    processing_started_at: datetime | None = None
    extracted_text: str | None = None
    page_count: int | None = None
    bank_name: str | None = None
    period_start: date | None = None
    period_end: date | None = None
    error_message: str | None = None
    uploaded_at: datetime
    processed_at: datetime | None = None
    created_at: datetime
    updated_at: datetime


class StatementUploadResponse(APIBaseModel):
    """Returned by POST /statements/upload."""

    id: UUID
    status: StatementStatus = "uploaded"
    original_filename: str


class StatementListResponse(APIBaseModel):
    items: list[StatementOut]
    total: int
    page: int
    page_size: int
