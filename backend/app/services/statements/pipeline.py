"""End-to-end PDF → transactions pipeline.

Runs in FastAPI BackgroundTasks. Updates `bank_statements.status` per phase:
  uploaded → downloading → extracting_text → ai_extracting →
  persisting → categorizing → processed

On scanned PDFs sets `requires_ocr`. On any failure sets `failed` with
error_message. Deletes prior partial transactions before insert so retries
are safe (idempotent).

Concurrency-capped via a module-level Semaphore (settings.bg_concurrency_limit).
"""
from __future__ import annotations

import asyncio
from decimal import Decimal
from typing import Any
from uuid import UUID

from loguru import logger

from app.config import get_settings
from app.schemas.ai import AIInputTransaction
from app.schemas.common import normalize_category
from app.schemas.transactions import TransactionIn
from app.services.ai.factory import get_ai_provider
from app.services.categorization.ai_batch import apply_mapping, categorize_deduped
from app.services.categorization.rules import classify_merchant
from app.services.csv.detector import detect_parser
from app.services.pdf.extractor import PypdfExtractor
from app.services.pdf.ocr import StubOCRProvider
from app.services.statements.persistence import StatementRepository
from app.services.transactions.repository import TransactionRepository
from app.supabase_client import get_service_client
from app.utils.errors import OCRRequiredError

# Phase labels — exposed via the bank_statements.processing_phase column.
PHASE_DOWNLOAD = "downloading"
PHASE_EXTRACT = "extracting_text"
PHASE_PARSE = "parsing_csv"
PHASE_AI = "ai_extracting"
PHASE_PERSIST = "persisting"
PHASE_CATEGORY = "categorizing"
PHASE_DONE = "processed"


def _is_csv(storage_path: str) -> bool:
    return storage_path.lower().endswith(".csv")


_settings = get_settings()
_semaphore = asyncio.Semaphore(_settings.bg_concurrency_limit)


async def process_statement(
    statement_id: UUID, user_id: UUID, storage_path: str
) -> None:
    """Background task — orchestrates extraction, AI parse, persistence, categorization.

    Always swallows exceptions (logs them) so BackgroundTasks doesn't surface them.
    """
    async with _semaphore:
        try:
            if _is_csv(storage_path):
                await _run_csv_pipeline(statement_id, user_id, storage_path)
            else:
                await _run_pipeline(statement_id, user_id, storage_path)
        except Exception as e:  # noqa: BLE001 — top-level safety net
            logger.exception(
                "process_statement crashed: statement_id={} err={}", statement_id, e
            )


async def _run_pipeline(
    statement_id: UUID, user_id: UUID, storage_path: str
) -> None:
    s = get_settings()
    client = await get_service_client()
    statements = StatementRepository(client)  # service-role, no user filter
    transactions = TransactionRepository(client, str(user_id))
    extractor = PypdfExtractor()
    ocr = StubOCRProvider()
    ai = get_ai_provider()

    # Idempotent retry: clean any prior partial inserts for this statement.
    deleted = await transactions.delete_for_statement(statement_id)
    if deleted:
        logger.info(
            "Pipeline retry — wiped {} prior transactions for statement {}",
            deleted,
            statement_id,
        )

    # ----- Phase 1: download ----------------------------------------------------
    await statements.update_status(
        statement_id, "processing", phase=PHASE_DOWNLOAD, processing_started=True
    )
    try:
        pdf_bytes = await client.storage.from_(s.supabase_storage_bucket).download(
            storage_path
        )
    except Exception as e:  # noqa: BLE001
        logger.exception("Storage download failed for {}: {}", storage_path, e)
        await statements.update_status(
            statement_id, "failed", phase=PHASE_DOWNLOAD, error=f"download failed: {e}"
        )
        return

    # Guard: this is the PDF branch — refuse non-PDF bytes rather than feeding
    # garbage text to the AI extractor (e.g. a misrouted CSV).
    if not pdf_bytes.startswith(b"%PDF"):
        await statements.update_status(
            statement_id, "failed", phase=PHASE_DOWNLOAD, error="File is not a valid PDF"
        )
        return

    # ----- Phase 2: extract text -----------------------------------------------
    await statements.update_status(statement_id, "processing", phase=PHASE_EXTRACT)
    try:
        page_count = extractor.page_count(pdf_bytes)
    except Exception:  # noqa: BLE001
        page_count = None

    if extractor.is_scanned(pdf_bytes):
        try:
            text = ocr.extract_text(pdf_bytes)
        except OCRRequiredError as e:
            await statements.update_status(
                statement_id,
                "requires_ocr",
                phase=PHASE_EXTRACT,
                error=str(e),
                page_count=page_count,
            )
            return
    else:
        text = extractor.extract_text(pdf_bytes)

    await statements.update_status(
        statement_id,
        "processing",
        phase=PHASE_EXTRACT,
        extracted_text=text,
        page_count=page_count,
    )

    # ----- Phase 3: AI extraction ----------------------------------------------
    await statements.update_status(statement_id, "processing", phase=PHASE_AI)
    try:
        result = await ai.extract_transactions(text, hint={"user_id": str(user_id)})
    except Exception as e:  # noqa: BLE001
        logger.exception("AI extraction failed: {}", e)
        await statements.update_status(
            statement_id, "failed", phase=PHASE_AI, error=f"AI extraction failed: {e}"[:1000]
        )
        return

    # ----- Phase 4: persist transactions ---------------------------------------
    await statements.update_status(
        statement_id,
        "processing",
        phase=PHASE_PERSIST,
        bank_name=result.bank_detected,
        period_start=result.period_start,
        period_end=result.period_end,
    )
    rows: list[TransactionIn] = []
    for t in result.transactions:
        rows.append(
            TransactionIn(
                statement_id=statement_id,
                date=t.date,
                amount=Decimal(str(t.amount)),
                currency=t.currency.upper()[:3],
                type=t.type,
                category=normalize_category(t.category),
                merchant_name=t.merchant_name,
                description=t.description,
                raw_text=t.raw_text,
                confidence_score=t.confidence_score,
            )
        )
    inserted = await transactions.insert_many(statement_id, rows)
    logger.info("Inserted {} transactions for statement {}", len(inserted), statement_id)

    # ----- Phase 5: categorize via AI (only low-confidence rows) ---------------
    await statements.update_status(statement_id, "processing", phase=PHASE_CATEGORY)
    try:
        low_conf = [
            tx for tx in inserted
            if (tx.confidence_score is None) or (tx.confidence_score < 0.7)
        ]
        if low_conf:
            ai_inputs = [
                AIInputTransaction(
                    id=str(tx.id),
                    date=tx.date,
                    description=tx.description,
                    merchant_name=tx.merchant_name,
                    amount=tx.amount,
                    currency=tx.currency,
                    type=tx.type,
                    category=tx.category,
                )
                for tx in low_conf
            ]
            categorized = await ai.categorize_transactions(ai_inputs, [])
            updates: list[dict[str, Any]] = [
                {
                    "id": c.id,
                    "category": c.category,
                    "confidence_score": c.confidence_score,
                }
                for c in categorized
            ]
            await transactions.update_categories_bulk(updates)
    except Exception as e:  # noqa: BLE001
        logger.warning("AI categorization step failed (non-fatal): {}", e)

    # ----- Done ----------------------------------------------------------------
    await statements.update_status(
        statement_id,
        "processed",
        phase=PHASE_DONE,
        processed_at=True,
        error=None,
    )
    logger.info("Statement {} processed", statement_id)


async def _run_csv_pipeline(
    statement_id: UUID, user_id: UUID, storage_path: str
) -> None:
    """CSV branch: deterministic parse → rule-based categorize → persist →
    merchant-deduplicated AI categorization. No PDF text extraction needed."""
    s = get_settings()
    client = await get_service_client()
    statements = StatementRepository(client)
    transactions = TransactionRepository(client, str(user_id))
    ai = get_ai_provider()

    # Idempotent retry: clean any prior partial inserts for this statement.
    await transactions.delete_for_statement(statement_id)

    # ----- Phase 1: download ----------------------------------------------------
    await statements.update_status(
        statement_id, "processing", phase=PHASE_DOWNLOAD, processing_started=True
    )
    try:
        csv_bytes = await client.storage.from_(s.supabase_storage_bucket).download(
            storage_path
        )
    except Exception as e:  # noqa: BLE001
        logger.exception("Storage download failed for {}: {}", storage_path, e)
        await statements.update_status(
            statement_id, "failed", phase=PHASE_DOWNLOAD, error=f"download failed: {e}"[:1000]
        )
        return

    # ----- Phase 2: parse -------------------------------------------------------
    await statements.update_status(statement_id, "processing", phase=PHASE_PARSE)
    parser = detect_parser(csv_bytes)
    if parser is None:
        await statements.update_status(
            statement_id,
            "failed",
            phase=PHASE_PARSE,
            error="Unsupported CSV format — no matching bank parser",
        )
        return
    try:
        parsed = parser.parse(csv_bytes)
    except Exception as e:  # noqa: BLE001
        logger.exception("CSV parse failed: {}", e)
        await statements.update_status(
            statement_id, "failed", phase=PHASE_PARSE, error=f"CSV parse failed: {e}"[:1000]
        )
        return
    if not parsed.transactions:
        await statements.update_status(
            statement_id, "failed", phase=PHASE_PARSE, error="No transactions found in CSV"
        )
        return

    # ----- Phase 3: persist with rule-based categories --------------------------
    await statements.update_status(
        statement_id,
        "processing",
        phase=PHASE_PERSIST,
        bank_name=parsed.bank_detected,
        period_start=parsed.period_start,
        period_end=parsed.period_end,
    )
    rows: list[TransactionIn] = []
    for p in parsed.transactions:
        category, subcategory, confidence = classify_merchant(
            p.merchant_name, p.txn_kind, p.type
        )
        rows.append(
            TransactionIn(
                statement_id=statement_id,
                date=p.date,
                amount=p.amount,
                currency=p.currency.upper()[:3],
                type=p.type,
                category=category or "Other",
                subcategory=subcategory,
                merchant_name=p.merchant_name,
                description=p.description,
                raw_text=p.raw_text,
                # None confidence flags the row for the AI pass below.
                confidence_score=confidence if category else None,
            )
        )
    inserted = await transactions.insert_many(statement_id, rows)
    logger.info(
        "CSV: inserted {} transactions for statement {}", len(inserted), statement_id
    )

    # ----- Phase 4: AI categorize the rule-deferred rows (deduped by merchant) --
    await statements.update_status(statement_id, "processing", phase=PHASE_CATEGORY)
    try:
        deferred = [
            tx for tx in inserted
            if tx.confidence_score is None or tx.category == "Other"
        ]
        if deferred:
            ai_inputs = [
                AIInputTransaction(
                    id=str(tx.id),
                    date=tx.date,
                    description=tx.description,
                    merchant_name=tx.merchant_name,
                    amount=tx.amount,
                    currency=tx.currency,
                    type=tx.type,
                    category=tx.category,
                )
                for tx in deferred
            ]
            mapping = await categorize_deduped(ai, ai_inputs, language="en")
            await apply_mapping(transactions, mapping)
    except Exception as e:  # noqa: BLE001
        logger.warning("CSV AI categorization step failed (non-fatal): {}", e)

    # ----- Done ----------------------------------------------------------------
    await statements.update_status(
        statement_id,
        "processed",
        phase=PHASE_DONE,
        processed_at=True,
        error=None,
    )
    logger.info("CSV statement {} processed", statement_id)
