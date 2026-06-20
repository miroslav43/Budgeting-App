"""Deterministic parser for ING România transaction CSV exports.

The export is a paginated statement where each transaction is a *multi-row block*:
a main row carrying the date, kind and amount, followed by detail rows
(``Tranzactie la:``, ``Beneficiar:``/``Ordonator:``, ``Din contul:``/``In contul:``,
``Detalii:``, ``Referinta:``, dates). Page headers (``Titular cont``, ``CNP``,
address, the ``Data … Detalii tranzactie`` column header) and footer signatures
repeat between pages and are skipped.

Layout of a main row (0-indexed columns):
    0 = Data (e.g. "20 iunie 2026")   3 = Detalii tranzactie (kind)
    4 = Debit                          6 = Credit                7 = Balanta
Amount in the Debit column ⇒ expense; in the Credit column ⇒ income.
Amounts are Romanian-formatted ("1.758,10"); the running balance (col 7) is ignored.
"""
from __future__ import annotations

import csv
import io
import re
from datetime import date
from decimal import Decimal, InvalidOperation

from app.services.csv.base import (
    ParsedStatement,
    ParsedTransaction,
    TransactionType,
    decode_csv_bytes,
)

BANK_NAME = "ING"

# Header markers used both for matching and for skipping page headers.
HEADER_MARKERS = ("Titular cont", "CNP:", "Detalii tranzactie")

_RO_MONTHS = {
    "ianuarie": 1,
    "februarie": 2,
    "martie": 3,
    "aprilie": 4,
    "mai": 5,
    "iunie": 6,
    "iulie": 7,
    "august": 8,
    "septembrie": 9,
    "octombrie": 10,
    "noiembrie": 11,
    "decembrie": 12,
}

_DATE_RE = re.compile(
    r"^\s*(\d{1,2})\s+(" + "|".join(_RO_MONTHS) + r")\s+(\d{4})\s*$",
    re.IGNORECASE,
)

# Column indices in a main row.
_COL_DATE = 0
_COL_KIND = 3
_COL_DEBIT = 4
_COL_CREDIT = 6


def parse_ro_date(value: str) -> date | None:
    """Parse a Romanian long date like '20 iunie 2026' → date(2026, 6, 20)."""
    m = _DATE_RE.match(value or "")
    if not m:
        return None
    day, month_name, year = m.group(1), m.group(2).lower(), m.group(3)
    month = _RO_MONTHS.get(month_name)
    if month is None:
        return None
    try:
        return date(int(year), month, int(day))
    except ValueError:
        return None


def parse_ro_amount(value: str | None) -> Decimal | None:
    """Parse a Romanian amount like '1.758,10' → Decimal('1758.10').

    Returns None for empty/blank input. Thousands separator is '.', decimal is ','.
    """
    if value is None:
        return None
    raw = value.strip().replace("\xa0", "").replace(" ", "")
    if not raw:
        return None
    normalized = raw.replace(".", "").replace(",", ".")
    try:
        amount = Decimal(normalized)
    except InvalidOperation:
        return None
    return amount if amount >= 0 else -amount


def _cell(row: list[str], idx: int) -> str:
    return row[idx].strip() if idx < len(row) else ""


def _is_main_row(row: list[str]) -> bool:
    """A transaction starts where col0 is a RO date and a Debit or Credit is present."""
    if parse_ro_date(_cell(row, _COL_DATE)) is None:
        return False
    return bool(_cell(row, _COL_DEBIT) or _cell(row, _COL_CREDIT))


def _is_detail_row(row: list[str]) -> bool:
    """Detail rows carry their text in col3 with an empty date column.

    This naturally excludes footer signature rows (text in col1/col5, col3 empty)
    and page headers (col0 non-empty), so block collection stops at them.
    """
    return _cell(row, _COL_DATE) == "" and _cell(row, _COL_KIND) != ""


def _extract_field(detail_rows: list[list[str]], prefix: str) -> str | None:
    """Return the text after `prefix` in the first matching detail row."""
    for row in detail_rows:
        text = _cell(row, _COL_KIND)
        if text.startswith(prefix):
            value = text[len(prefix):].strip()
            if value:
                return value
    return None


def _build(
    main: list[str], details: list[list[str]]
) -> ParsedTransaction | None:
    tx_date = parse_ro_date(_cell(main, _COL_DATE))
    if tx_date is None:
        return None

    debit = parse_ro_amount(_cell(main, _COL_DEBIT))
    credit = parse_ro_amount(_cell(main, _COL_CREDIT))
    if debit is not None and credit is not None:
        # Both columns populated (rare ING fee-reversal rows). Use the larger side
        # so the net direction is preserved instead of blindly assuming a debit.
        if credit > debit:
            tx_type: TransactionType = "income"
            amount = credit
        else:
            tx_type = "expense"
            amount = debit
    elif debit is not None:
        tx_type = "expense"
        amount = debit
    elif credit is not None:
        tx_type = "income"
        amount = credit
    else:
        return None

    kind = _cell(main, _COL_KIND)
    merchant_loc = _extract_field(details, "Tranzactie la:")
    beneficiary = _extract_field(details, "Beneficiar:")
    payer = _extract_field(details, "Ordonator:")
    counterparty = beneficiary or payer
    account_ref = _extract_field(details, "In contul:") or _extract_field(
        details, "Din contul:"
    )
    detalii = _extract_field(details, "Detalii:")

    merchant_name = merchant_loc or counterparty
    description = detalii or (f"{kind} — {counterparty}" if counterparty else kind)

    detail_texts = [_cell(r, _COL_KIND) for r in details if _cell(r, _COL_KIND)]
    raw_text = " | ".join([kind, *detail_texts])[:500]

    return ParsedTransaction(
        date=tx_date,
        amount=amount,
        type=tx_type,
        txn_kind=kind,
        merchant_name=merchant_name,
        description=description,
        counterparty=counterparty,
        account_ref=account_ref,
        raw_text=raw_text,
    )


class IngCsvParser:
    """Parser for ING România CSV transaction exports."""

    bank_name = BANK_NAME

    def matches(self, text: str) -> bool:
        head = text[:4000]
        return "Titular cont" in head and "Detalii tranzactie" in head

    def parse(self, csv_bytes: bytes) -> ParsedStatement:
        text = decode_csv_bytes(csv_bytes)
        rows = list(csv.reader(io.StringIO(text)))

        transactions: list[ParsedTransaction] = []
        i = 0
        n = len(rows)
        while i < n:
            row = rows[i]
            if not _is_main_row(row):
                i += 1
                continue
            details: list[list[str]] = []
            j = i + 1
            while j < n and _is_detail_row(rows[j]):
                details.append(rows[j])
                j += 1
            tx = _build(row, details)
            if tx is not None:
                transactions.append(tx)
            i = j

        dates = [t.date for t in transactions]
        return ParsedStatement(
            transactions=transactions,
            bank_detected=BANK_NAME if transactions else None,
            period_start=min(dates) if dates else None,
            period_end=max(dates) if dates else None,
        )
