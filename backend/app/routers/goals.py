"""Financial goals router — full CRUD."""
from __future__ import annotations

from uuid import UUID

from fastapi import APIRouter, Depends, HTTPException, status
from postgrest.exceptions import APIError

from app.auth.jwt import CurrentUser, get_current_user
from app.schemas.goals import GoalIn, GoalOut, GoalPatch
from app.supabase_client import get_user_client

router = APIRouter(prefix="/goals", tags=["goals"])


@router.get("", response_model=list[GoalOut])
async def list_goals(
    current_user: CurrentUser = Depends(get_current_user),
) -> list[GoalOut]:
    client = await get_user_client(current_user.jwt)
    resp = (
        await client.table("financial_goals")
        .select("*")
        .eq("user_id", current_user.id)
        .order("created_at", desc=True)
        .execute()
    )
    return [GoalOut.model_validate(r) for r in (resp.data or [])]


@router.post("", response_model=GoalOut, status_code=status.HTTP_201_CREATED)
async def create_goal(
    payload: GoalIn,
    current_user: CurrentUser = Depends(get_current_user),
) -> GoalOut:
    client = await get_user_client(current_user.jwt)
    row = payload.model_dump(mode="json")
    row["user_id"] = current_user.id
    try:
        resp = await client.table("financial_goals").insert(row).execute()
    except APIError as e:
        raise HTTPException(status.HTTP_400_BAD_REQUEST, detail=e.message) from e
    return GoalOut.model_validate(resp.data[0])


@router.get("/{goal_id}", response_model=GoalOut)
async def get_goal(
    goal_id: UUID,
    current_user: CurrentUser = Depends(get_current_user),
) -> GoalOut:
    client = await get_user_client(current_user.jwt)
    resp = (
        await client.table("financial_goals")
        .select("*")
        .eq("id", str(goal_id))
        .eq("user_id", current_user.id)
        .limit(1)
        .execute()
    )
    if not resp.data:
        raise HTTPException(status.HTTP_404_NOT_FOUND, detail="Goal not found")
    return GoalOut.model_validate(resp.data[0])


@router.patch("/{goal_id}", response_model=GoalOut)
async def update_goal(
    goal_id: UUID,
    patch: GoalPatch,
    current_user: CurrentUser = Depends(get_current_user),
) -> GoalOut:
    client = await get_user_client(current_user.jwt)
    payload = patch.model_dump(mode="json", exclude_none=True)
    if not payload:
        return await get_goal(goal_id, current_user)
    try:
        resp = (
            await client.table("financial_goals")
            .update(payload)
            .eq("id", str(goal_id))
            .eq("user_id", current_user.id)
            .execute()
        )
    except APIError as e:
        raise HTTPException(status.HTTP_400_BAD_REQUEST, detail=e.message) from e
    if not resp.data:
        raise HTTPException(status.HTTP_404_NOT_FOUND, detail="Goal not found")
    return GoalOut.model_validate(resp.data[0])


@router.delete("/{goal_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_goal(
    goal_id: UUID,
    current_user: CurrentUser = Depends(get_current_user),
) -> None:
    client = await get_user_client(current_user.jwt)
    resp = (
        await client.table("financial_goals")
        .delete()
        .eq("id", str(goal_id))
        .eq("user_id", current_user.id)
        .execute()
    )
    if not resp.data:
        raise HTTPException(status.HTTP_404_NOT_FOUND, detail="Goal not found")
