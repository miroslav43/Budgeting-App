"""Shared types for CSV statement parsers."""
from __future__ import annotations

from dataclasses import dataclass, field
from datetime import date
from decimal import Decimal
from typing import Literal, Protocol, runtime_checkable

TransactionType = Literal["income", "expense"]


@dataclass(frozen=True)
class ParsedTransaction:
    """One transaction extracted deterministically from a CSV statement.

    Amount is always non-negative; direction is carried by ``type`` — matching the
    DB convention (``amount >= 0`` + ``transaction_type`` enum).
    """

    date: date
    amount: Decimal
    type: TransactionType
    txn_kind: str
    currency: str = "RON"
    merchant_name: str | None = None
    description: str | None = None
    counterparty: str | None = None
    account_ref: str | None = None
    raw_text: str | None = None


@dataclass(frozen=True)
class ParsedStatement:
    """Result of parsing a CSV statement."""

    transactions: list[ParsedTransaction] = field(default_factory=list)
    bank_detected: str | None = None
    period_start: date | None = None
    period_end: date | None = None


@runtime_checkable
class CsvStatementParser(Protocol):
    """Strategy implemented by each bank-specific parser."""

    bank_name: str

    def matches(self, text: str) -> bool:
        """True when this parser recognises the decoded CSV text."""
        ...

    def parse(self, csv_bytes: bytes) -> ParsedStatement:
        """Parse raw CSV bytes into a ParsedStatement."""
        ...


def decode_csv_bytes(csv_bytes: bytes) -> str:
    """Decode CSV bytes, tolerating BOM and common Romanian encodings."""
    for encoding in ("utf-8-sig", "utf-8", "cp1250", "latin-1"):
        try:
            return csv_bytes.decode(encoding)
        except UnicodeDecodeError:
            continue
    # Last resort — never raise on decoding; replace undecodable bytes.
    return csv_bytes.decode("utf-8", errors="replace")
