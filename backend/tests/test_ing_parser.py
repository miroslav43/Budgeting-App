"""Unit tests for the ING CSV parser against a real-format fixture."""
from __future__ import annotations

from datetime import date
from decimal import Decimal
from pathlib import Path

import pytest

from app.services.csv.base import decode_csv_bytes
from app.services.csv.detector import detect_parser, is_supported_csv
from app.services.csv.ing_parser import IngCsvParser, parse_ro_amount, parse_ro_date

FIXTURE = Path(__file__).parent / "fixtures" / "ing_sample.csv"


@pytest.fixture(scope="module")
def csv_bytes() -> bytes:
    return FIXTURE.read_bytes()


@pytest.fixture(scope="module")
def statement(csv_bytes: bytes):
    return IngCsvParser().parse(csv_bytes)


# ---------- helpers --------------------------------------------------------------

@pytest.mark.unit
@pytest.mark.parametrize(
    ("text", "expected"),
    [
        ("20 iunie 2026", date(2026, 6, 20)),
        ("04 martie 2025", date(2025, 3, 4)),
        ("31 mai 2026", date(2026, 5, 31)),
        ("1 Decembrie 2024", date(2024, 12, 1)),
    ],
)
def test_parse_ro_date(text: str, expected: date) -> None:
    assert parse_ro_date(text) == expected


@pytest.mark.unit
@pytest.mark.parametrize(
    ("text",),
    [("Data",), ("Titular cont: X",), ("",), ("32 iunie 2026",), ("20 foo 2026",)],
)
def test_parse_ro_date_rejects_non_dates(text: str) -> None:
    assert parse_ro_date(text) is None


@pytest.mark.unit
@pytest.mark.parametrize(
    ("text", "expected"),
    [
        ("1.758,10", Decimal("1758.10")),
        ("499,99", Decimal("499.99")),
        ("5.000,00", Decimal("5000.00")),
        ("20,00", Decimal("20.00")),
        ("4.445,00", Decimal("4445.00")),
    ],
)
def test_parse_ro_amount(text: str, expected: Decimal) -> None:
    assert parse_ro_amount(text) == expected


@pytest.mark.unit
def test_parse_ro_amount_blank_is_none() -> None:
    assert parse_ro_amount("") is None
    assert parse_ro_amount("   ") is None
    assert parse_ro_amount(None) is None


# ---------- detection ------------------------------------------------------------

@pytest.mark.unit
def test_detector_recognises_ing(csv_bytes: bytes) -> None:
    parser = detect_parser(csv_bytes)
    assert isinstance(parser, IngCsvParser)
    assert is_supported_csv(csv_bytes)


@pytest.mark.unit
def test_detector_rejects_unknown_csv() -> None:
    assert detect_parser(b"foo,bar,baz\n1,2,3\n") is None


# ---------- full parse -----------------------------------------------------------

@pytest.mark.unit
def test_parses_all_transactions(statement) -> None:
    # 10 transaction blocks in the fixture; headers/footers skipped.
    assert len(statement.transactions) == 10
    assert statement.bank_detected == "ING"


@pytest.mark.unit
def test_income_expense_split(statement) -> None:
    income = [t for t in statement.transactions if t.type == "income"]
    expense = [t for t in statement.transactions if t.type == "expense"]
    assert len(income) == 3  # Incasare, Incasare via card, Depunere numerar
    assert len(expense) == 7


@pytest.mark.unit
def test_period_bounds(statement) -> None:
    assert statement.period_start == date(2025, 3, 4)
    assert statement.period_end == date(2026, 6, 20)


@pytest.mark.unit
def test_pos_transaction_fields(statement) -> None:
    pos = next(t for t in statement.transactions if "ALTEX" in (t.merchant_name or ""))
    assert pos.type == "expense"
    assert pos.amount == Decimal("499.99")
    assert pos.txn_kind == "Cumparare POS"
    assert pos.date == date(2026, 6, 20)
    assert "ALTEX TM GREENFIELD SUD" in pos.merchant_name


@pytest.mark.unit
def test_incoming_transfer_uses_payer_as_counterparty(statement) -> None:
    incasare = next(
        t for t in statement.transactions if t.txn_kind == "Incasare"
    )
    assert incasare.type == "income"
    assert incasare.amount == Decimal("200.00")
    assert incasare.counterparty == "Miroslav Zvonco Maletici"
    assert incasare.account_ref == "RO28INGB0000999913239743"


@pytest.mark.unit
def test_outgoing_transfer_uses_beneficiary(statement) -> None:
    transfer = next(
        t for t in statement.transactions if t.txn_kind == "Transfer Home'Bank"
    )
    assert transfer.type == "expense"
    assert transfer.amount == Decimal("50.00")
    assert transfer.counterparty == "Miro Revo"
    assert transfer.account_ref == "RO10REVO0000139658377497"


@pytest.mark.unit
def test_debit_direct_detalii_used_as_description(statement) -> None:
    dd = next(t for t in statement.transactions if t.txn_kind == "Plata debit direct")
    assert dd.counterparty == "DIGI ROMANIA SA"
    assert dd.description == "28004255"


@pytest.mark.unit
def test_footer_and_header_rows_skipped(statement) -> None:
    # No transaction should carry signature/header noise as a merchant.
    for t in statement.transactions:
        merchant = t.merchant_name or ""
        assert "Roxana Petria" not in merchant
        assert "Titular cont" not in merchant
        assert "ING Bank N.V." not in merchant


@pytest.mark.unit
def test_handles_block_with_no_settlement_date(statement) -> None:
    # The final LIDL block omits the settlement/authorisation date rows.
    lidl = next(t for t in statement.transactions if "LIDL" in (t.merchant_name or ""))
    assert lidl.amount == Decimal("55.40")
    assert lidl.date == date(2026, 6, 15)


@pytest.mark.unit
def test_both_debit_and_credit_uses_larger_side() -> None:
    csv = (
        "Titular cont: X,,,,,,,\n"
        "Data,,,Detalii tranzactie,Debit,,Credit,Balanta\n"
        '01 iunie 2026,,,Cumparare POS,"10,00",,"30,00","100,00"\n'
        ",,,Tranzactie la:SOME SHOP,,,,\n"
    ).encode()
    st = IngCsvParser().parse(csv)
    assert len(st.transactions) == 1
    tx = st.transactions[0]
    # Credit (30) > Debit (10) → income of 30.
    assert tx.type == "income"
    assert tx.amount == Decimal("30.00")


@pytest.mark.unit
def test_decode_handles_bom() -> None:
    raw = "﻿Titular cont: X,,,,,,,\n".encode()
    assert decode_csv_bytes(raw).startswith("Titular cont")
