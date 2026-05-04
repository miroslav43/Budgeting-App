"""Reports router — monthly + yearly aggregates."""
from __future__ import annotations

from datetime import date
from uuid import UUID

from fastapi import APIRouter, Depends, Query

from app.auth.jwt import CurrentUser, get_current_user
from app.schemas.reports import MonthlyReportResponse, YearlyReportResponse
from app.services.reports.monthly import build_monthly_report, build_yearly_report

router = APIRouter(prefix="/reports", tags=["reports"])


@router.get("/monthly", response_model=MonthlyReportResponse)
async def monthly_report(
    month: str | None = Query(default=None, pattern=r"^\d{4}-(0[1-9]|1[0-2])$"),
    with_narrative: bool = Query(default=True),
    current_user: CurrentUser = Depends(get_current_user),
) -> MonthlyReportResponse:
    if month is None:
        month = date.today().strftime("%Y-%m")
    return await build_monthly_report(
        UUID(current_user.id), month, with_narrative=with_narrative
    )


@router.get("/yearly", response_model=YearlyReportResponse)
async def yearly_report(
    year: int = Query(default=None, ge=1970, le=2100),
    current_user: CurrentUser = Depends(get_current_user),
) -> YearlyReportResponse:
    if year is None:
        year = date.today().year
    return await build_yearly_report(UUID(current_user.id), year)
