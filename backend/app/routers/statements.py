"""Statements router — upload, list, get, process, delete."""
from __future__ import annotations

from uuid import UUID, uuid4

from fastapi import (
    APIRouter,
    BackgroundTasks,
    Depends,
    File,
    HTTPException,
    Query,
    Request,
    UploadFile,
    status,
)
from loguru import logger

from app.auth.jwt import CurrentUser, get_current_user
from app.config import get_settings
from app.schemas.statements import (
    StatementListResponse,
    StatementOut,
    StatementUploadResponse,
)
from app.services.csv.detector import is_supported_csv
from app.services.statements.persistence import StatementRepository
from app.services.statements.pipeline import process_statement
from app.services.transactions.repository import TransactionRepository
from app.supabase_client import get_service_client, get_user_client

router = APIRouter(prefix="/statements", tags=["statements"])

# Accepted upload content types. CSV may arrive under several MIME spellings.
_PDF_CONTENT_TYPES = {"application/pdf"}
_CSV_CONTENT_TYPES = {"text/csv", "application/csv", "application/vnd.ms-excel"}


def _is_csv_upload(file: UploadFile) -> bool:
    ctype = (file.content_type or "").lower()
    if ctype in _CSV_CONTENT_TYPES:
        return True
    name = (file.filename or "").lower()
    return name.endswith(".csv") and ctype not in _PDF_CONTENT_TYPES


@router.post(
    "/upload",
    response_model=StatementUploadResponse,
    status_code=status.HTTP_202_ACCEPTED,
)
async def upload_statement(
    request: Request,
    background_tasks: BackgroundTasks,
    file: UploadFile = File(...),
    current_user: CurrentUser = Depends(get_current_user),
) -> StatementUploadResponse:
    """Upload a PDF or CSV bank statement, store it, create a row, kick off
    processing in the background."""
    s = get_settings()

    is_csv = _is_csv_upload(file)
    ctype = (file.content_type or "").lower()
    if not is_csv and ctype and ctype not in _PDF_CONTENT_TYPES:
        raise HTTPException(
            status_code=status.HTTP_415_UNSUPPORTED_MEDIA_TYPE,
            detail="Only PDF or CSV bank-statement uploads are accepted",
        )

    # Reject oversized uploads up-front via Content-Length, before reading the body.
    cl = request.headers.get("content-length")
    max_bytes = s.max_upload_size_mb * 1024 * 1024
    if cl is not None:
        try:
            if int(cl) > max_bytes:
                raise HTTPException(
                    status_code=status.HTTP_413_REQUEST_ENTITY_TOO_LARGE,
                    detail=f"File exceeds {s.max_upload_size_mb} MB",
                )
        except ValueError:
            pass

    content = await file.read()
    if len(content) > max_bytes:
        raise HTTPException(
            status_code=status.HTTP_413_REQUEST_ENTITY_TOO_LARGE,
            detail=f"File exceeds {s.max_upload_size_mb} MB",
        )

    if is_csv:
        if not is_supported_csv(content):
            raise HTTPException(
                status_code=status.HTTP_415_UNSUPPORTED_MEDIA_TYPE,
                detail="Unsupported CSV format — could not recognise this bank export",
            )
        extension, mime_type = "csv", "text/csv"
    else:
        if not content.startswith(b"%PDF"):
            raise HTTPException(
                status_code=status.HTTP_415_UNSUPPORTED_MEDIA_TYPE,
                detail="File does not appear to be a valid PDF",
            )
        extension, mime_type = "pdf", "application/pdf"

    statement_id = uuid4()
    storage_path = f"{current_user.id}/{statement_id}.{extension}"

    # Storage upload uses the service-role client so we bypass per-user policies
    # consistently. The path is namespaced by user_id.
    service = await get_service_client()
    try:
        await service.storage.from_(s.supabase_storage_bucket).upload(
            path=storage_path,
            file=content,
            file_options={"content-type": mime_type, "upsert": "false"},
        )
    except Exception as e:  # noqa: BLE001
        logger.exception("Storage upload failed: {}", e)
        raise HTTPException(
            status_code=status.HTTP_502_BAD_GATEWAY,
            detail="Storage upload failed",
        ) from e

    # Persist the bank_statements row (RLS-checked write through user client).
    user_client = await get_user_client(current_user.jwt)
    repo = StatementRepository(user_client, current_user.id)
    statement = await repo.create(
        user_id=current_user.id,
        original_filename=file.filename or f"{statement_id}.{extension}",
        storage_path=storage_path,
        file_size_bytes=len(content),
        mime_type=mime_type,
    )

    # Kick processing in background. Pipeline uses service-role internally.
    background_tasks.add_task(
        process_statement, UUID(str(statement.id)), UUID(current_user.id), storage_path
    )

    return StatementUploadResponse(
        id=statement.id,
        status="uploaded",
        original_filename=statement.original_filename,
    )


@router.get("", response_model=StatementListResponse)
async def list_statements(
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    current_user: CurrentUser = Depends(get_current_user),
) -> StatementListResponse:
    client = await get_user_client(current_user.jwt)
    repo = StatementRepository(client, current_user.id)
    items, total = await repo.list(page=page, page_size=page_size)
    return StatementListResponse(
        items=items, total=total, page=page, page_size=page_size
    )


@router.get("/{statement_id}", response_model=StatementOut)
async def get_statement(
    statement_id: UUID,
    current_user: CurrentUser = Depends(get_current_user),
) -> StatementOut:
    client = await get_user_client(current_user.jwt)
    repo = StatementRepository(client, current_user.id)
    st = await repo.get(statement_id)
    if st is None:
        raise HTTPException(status.HTTP_404_NOT_FOUND, detail="Statement not found")
    return st


@router.post("/{statement_id}/process", status_code=status.HTTP_202_ACCEPTED)
async def trigger_processing(
    statement_id: UUID,
    background_tasks: BackgroundTasks,
    current_user: CurrentUser = Depends(get_current_user),
) -> dict[str, str]:
    """Manually re-trigger pipeline (e.g. after a failure)."""
    client = await get_user_client(current_user.jwt)
    repo = StatementRepository(client, current_user.id)
    st = await repo.get(statement_id)
    if st is None:
        raise HTTPException(status.HTTP_404_NOT_FOUND, detail="Statement not found")

    background_tasks.add_task(
        process_statement, statement_id, UUID(current_user.id), st.storage_path
    )
    return {"status": "queued", "statement_id": str(statement_id)}


@router.delete("/{statement_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_statement(
    statement_id: UUID,
    current_user: CurrentUser = Depends(get_current_user),
) -> None:
    """Delete the statement row (cascades to transactions) and the storage object."""
    s = get_settings()
    client = await get_user_client(current_user.jwt)
    repo = StatementRepository(client, current_user.id)
    st = await repo.get(statement_id)
    if st is None:
        raise HTTPException(status.HTTP_404_NOT_FOUND, detail="Statement not found")

    # Best-effort: also explicitly delete the user's transactions for that statement
    # (FK on_delete=cascade does this too, but be explicit so the user_client has a
    # last say under RLS even if the cascade fires under a different role).
    tx_repo = TransactionRepository(client, current_user.id)
    await tx_repo.delete_for_statement(statement_id)

    ok = await repo.delete(statement_id)
    if not ok:
        raise HTTPException(status.HTTP_404_NOT_FOUND, detail="Statement not found")

    # Clean storage with the service-role client.
    try:
        service = await get_service_client()
        await service.storage.from_(s.supabase_storage_bucket).remove([st.storage_path])
    except Exception as e:  # noqa: BLE001
        # Don't fail the response if storage cleanup fails; log only.
        logger.warning("Storage delete failed for {}: {}", st.storage_path, e)
