"""Transactions router — list/filter/paginate, patch, delete."""
from __future__ import annotations

from typing import Literal
from uuid import UUID

from fastapi import (
    APIRouter,
    BackgroundTasks,
    Depends,
    HTTPException,
    Query,
    status,
)
from loguru import logger

from app.auth.jwt import CurrentUser, get_current_user
from app.schemas.transactions import (
    TransactionFilters,
    TransactionListResponse,
    TransactionOut,
    TransactionPatch,
)
from app.services.ai.factory import get_ai_provider
from app.services.categorization.backfill import recategorize_user
from app.services.transactions.repository import TransactionRepository
from app.supabase_client import get_user_client

router = APIRouter(prefix="/transactions", tags=["transactions"])


@router.get("", response_model=TransactionListResponse)
async def list_transactions(
    month: str | None = Query(default=None, pattern=r"^\d{4}-(0[1-9]|1[0-2])$"),
    category: str | None = Query(default=None),
    subcategory: str | None = Query(default=None),
    type: Literal["income", "expense"] | None = Query(default=None),
    q: str | None = Query(default=None, max_length=120),
    sort: str = Query(default="date_desc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=50, ge=1, le=1000),
    current_user: CurrentUser = Depends(get_current_user),
) -> TransactionListResponse:
    """List the user's transactions, with month/category/subcategory/type/q filters and pagination."""
    filters = TransactionFilters(
        month=month,
        category=category,
        subcategory=subcategory,
        type=type,
        q=q,
        sort=sort,
        page=page,
        page_size=page_size,
    )
    client = await get_user_client(current_user.jwt)
    repo = TransactionRepository(client, current_user.id)
    return await repo.list(filters)


async def _run_recategorize(jwt: str, user_id: str, only_missing: bool) -> None:
    """Background worker — reclassify a user's transactions. Swallows + logs errors
    so BackgroundTasks never surfaces them."""
    try:
        client = await get_user_client(jwt)
        repo = TransactionRepository(client, user_id)
        ai = get_ai_provider()
        counts = await recategorize_user(repo, ai, only_missing=only_missing)
        logger.info("Recategorize done for user {}: {}", user_id, counts)
    except Exception as e:  # noqa: BLE001
        logger.exception("Recategorize failed for user {}: {}", user_id, e)


@router.post("/recategorize", status_code=status.HTTP_202_ACCEPTED)
async def recategorize_transactions(
    background_tasks: BackgroundTasks,
    only_missing: bool = Query(
        default=True,
        description="Only reclassify rows without a subcategory (default). "
        "Set false to reconsider every transaction.",
    ),
    current_user: CurrentUser = Depends(get_current_user),
) -> dict[str, str]:
    """Kick off reclassification of the user's transactions into the
    category/subcategory taxonomy (rules first, then merchant-deduplicated AI).

    Runs in the background — for accounts with thousands of rows this can take a
    while and involves several AI calls, so we return immediately.
    """
    background_tasks.add_task(
        _run_recategorize, current_user.jwt, current_user.id, only_missing
    )
    return {"status": "queued"}


@router.get("/{transaction_id}", response_model=TransactionOut)
async def get_transaction(
    transaction_id: UUID,
    current_user: CurrentUser = Depends(get_current_user),
) -> TransactionOut:
    client = await get_user_client(current_user.jwt)
    repo = TransactionRepository(client, current_user.id)
    tx = await repo.get(transaction_id)
    if tx is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Transaction not found")
    return tx


@router.patch("/{transaction_id}", response_model=TransactionOut)
async def patch_transaction(
    transaction_id: UUID,
    patch: TransactionPatch,
    current_user: CurrentUser = Depends(get_current_user),
) -> TransactionOut:
    client = await get_user_client(current_user.jwt)
    repo = TransactionRepository(client, current_user.id)
    updated = await repo.update(transaction_id, patch)
    if updated is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Transaction not found")
    return updated


@router.delete("/{transaction_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_transaction(
    transaction_id: UUID,
    current_user: CurrentUser = Depends(get_current_user),
) -> None:
    client = await get_user_client(current_user.jwt)
    repo = TransactionRepository(client, current_user.id)
    ok = await repo.delete(transaction_id)
    if not ok:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Transaction not found")
