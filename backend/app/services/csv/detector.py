"""Detect which CSV parser (if any) recognises an uploaded file.

A small registry keeps the door open for additional banks (BCR, BT, Revolut, …)
without touching the upload/pipeline code.
"""
from __future__ import annotations

from app.services.csv.base import CsvStatementParser, decode_csv_bytes
from app.services.csv.ing_parser import IngCsvParser

# Registered parsers, tried in order.
_PARSERS: tuple[CsvStatementParser, ...] = (IngCsvParser(),)


def detect_parser(csv_bytes: bytes) -> CsvStatementParser | None:
    """Return the first registered parser that recognises the bytes, else None."""
    text = decode_csv_bytes(csv_bytes)
    for parser in _PARSERS:
        if parser.matches(text):
            return parser
    return None


def is_supported_csv(csv_bytes: bytes) -> bool:
    """True when some registered parser recognises the upload."""
    return detect_parser(csv_bytes) is not None
