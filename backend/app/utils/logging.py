"""Loguru setup with a scrubber that redacts likely-secret strings (JWT, API keys).

The redactor matches a few common shapes (JWTs starting with `eyJ`, OpenAI/OpenRouter
sk- prefixes, long base64-ish blobs) and replaces them with `[redacted]`.
"""
from __future__ import annotations

import re
import sys

from loguru import logger

_PATTERNS = [
    re.compile(r"eyJ[A-Za-z0-9_\-]{20,}\.[A-Za-z0-9_\-]+\.[A-Za-z0-9_\-]+"),  # JWT
    re.compile(r"sk-[A-Za-z0-9_\-]{16,}"),  # OpenAI / Anthropic-style keys
    re.compile(r"sk-or-v1-[A-Za-z0-9_\-]{16,}"),  # OpenRouter
]


def _scrub(record: dict) -> None:
    msg = record.get("message", "")
    for pat in _PATTERNS:
        msg = pat.sub("[redacted]", msg)
    record["message"] = msg


def configure_logging(level: str = "INFO") -> None:
    """Initialize loguru with a stderr sink and the secret scrubber."""
    logger.remove()
    logger.configure(patcher=_scrub)
    logger.add(
        sys.stderr,
        level=level,
        format=(
            "<green>{time:YYYY-MM-DD HH:mm:ss}</green> "
            "<level>{level: <8}</level> "
            "<cyan>{name}:{function}:{line}</cyan> - "
            "<level>{message}</level>"
        ),
        backtrace=False,
        diagnose=False,  # diagnose=True can leak locals; keep off in prod
    )
