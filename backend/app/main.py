"""FastAPI application entry point."""
from __future__ import annotations

from contextlib import asynccontextmanager

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from starlette.formparsers import MultiPartParser

from app.config import get_settings
from app.routers import (
    analytics,
    auth,
    budgets,
    dashboard,
    goals,
    insights,
    reports,
    statements,
    transactions,
)
from app.utils.logging import configure_logging


@asynccontextmanager
async def lifespan(app: FastAPI):
    configure_logging()
    yield


def create_app() -> FastAPI:
    s = get_settings()

    # Allow PDF uploads up to MAX_UPLOAD_SIZE_MB. Starlette's defaults are too small.
    bytes_limit = s.max_upload_size_mb * 1024 * 1024
    MultiPartParser.max_file_size = bytes_limit
    MultiPartParser.max_part_size = bytes_limit

    app = FastAPI(
        title=s.app_name,
        version="0.1.0",
        lifespan=lifespan,
        docs_url="/docs" if s.env != "prod" else None,
        redoc_url=None,
    )

    app.add_middleware(
        CORSMiddleware,
        allow_origins=[s.frontend_url],
        allow_credentials=False,
        allow_methods=["*"],
        allow_headers=["authorization", "content-type"],
    )

    for r in (
        auth,
        statements,
        transactions,
        dashboard,
        analytics,
        budgets,
        goals,
        insights,
        reports,
    ):
        app.include_router(r.router, prefix="/api")

    return app


app = create_app()


@app.get("/healthz", tags=["health"])
def healthz() -> dict[str, str]:
    """Lightweight health check used by start.sh and external monitors."""
    return {"status": "ok"}
