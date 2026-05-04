"""Budgets router — full CRUD."""
from __future__ import annotations

from uuid import UUID

from fastapi import APIRouter, Depends, HTTPException, status
from postgrest.exceptions import APIError

from app.auth.jwt import CurrentUser, get_current_user
from app.schemas.budgets import BudgetIn, BudgetOut, BudgetPatch
from app.supabase_client import get_user_client

router = APIRouter(prefix="/budgets", tags=["budgets"])


@router.get("", response_model=list[BudgetOut])
async def list_budgets(
    current_user: CurrentUser = Depends(get_current_user),
) -> list[BudgetOut]:
    client = await get_user_client(current_user.jwt)
    resp = (
        await client.table("budgets")
        .select("*")
        .eq("user_id", current_user.id)
        .order("category", desc=False)
        .execute()
    )
    return [BudgetOut.model_validate(r) for r in (resp.data or [])]


@router.post("", response_model=BudgetOut, status_code=status.HTTP_201_CREATED)
async def create_budget(
    payload: BudgetIn,
    current_user: CurrentUser = Depends(get_current_user),
) -> BudgetOut:
    client = await get_user_client(current_user.jwt)
    row = payload.model_dump(mode="json")
    row["user_id"] = current_user.id
    try:
        resp = await client.table("budgets").insert(row).execute()
    except APIError as e:
        # Unique violation on (user_id, category)
        if "23505" in str(e):
            raise HTTPException(
                status_code=status.HTTP_409_CONFLICT,
                detail=f"Budget already exists for category '{payload.category}'",
            ) from e
        raise HTTPException(status.HTTP_400_BAD_REQUEST, detail=e.message) from e
    return BudgetOut.model_validate(resp.data[0])


@router.patch("/{budget_id}", response_model=BudgetOut)
async def update_budget(
    budget_id: UUID,
    patch: BudgetPatch,
    current_user: CurrentUser = Depends(get_current_user),
) -> BudgetOut:
    client = await get_user_client(current_user.jwt)
    payload = patch.model_dump(mode="json", exclude_none=True)
    if not payload:
        # No-op; just fetch and return
        resp = (
            await client.table("budgets")
            .select("*")
            .eq("id", str(budget_id))
            .eq("user_id", current_user.id)
            .limit(1)
            .execute()
        )
    else:
        try:
            resp = (
                await client.table("budgets")
                .update(payload)
                .eq("id", str(budget_id))
                .eq("user_id", current_user.id)
                .execute()
            )
        except APIError as e:
            raise HTTPException(status.HTTP_400_BAD_REQUEST, detail=e.message) from e

    if not resp.data:
        raise HTTPException(status.HTTP_404_NOT_FOUND, detail="Budget not found")
    return BudgetOut.model_validate(resp.data[0])


@router.delete("/{budget_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_budget(
    budget_id: UUID,
    current_user: CurrentUser = Depends(get_current_user),
) -> None:
    client = await get_user_client(current_user.jwt)
    resp = (
        await client.table("budgets")
        .delete()
        .eq("id", str(budget_id))
        .eq("user_id", current_user.id)
        .execute()
    )
    if not resp.data:
        raise HTTPException(status.HTTP_404_NOT_FOUND, detail="Budget not found")
