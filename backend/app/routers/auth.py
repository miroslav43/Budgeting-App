"""Auth helper endpoints. Backend never refreshes tokens — verify only."""
from __future__ import annotations

from fastapi import APIRouter, Depends

from app.auth.jwt import CurrentUser, get_current_user

router = APIRouter(prefix="/auth", tags=["auth"])


@router.get("/me", response_model=CurrentUser)
async def me(current_user: CurrentUser = Depends(get_current_user)) -> CurrentUser:
    """Return the verified current user. Useful for the SPA to confirm auth."""
    return current_user
