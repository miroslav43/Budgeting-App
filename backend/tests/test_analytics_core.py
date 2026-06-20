"""Unit tests for the analytics aggregation helpers."""
from __future__ import annotations

from decimal import Decimal

import pytest

from app.services.analytics.core import (
    by_subcategory,
    income_by_category,
    top_merchants,
)


def _tx(**kw):
    base = {
        "date": "2026-06-01",
        "amount": Decimal("10"),
        "type": "expense",
        "category": "Other",
        "subcategory": None,
        "merchant_name": None,
        "ignored": False,
    }
    base.update(kw)
    return base


@pytest.mark.unit
def test_income_by_category_excludes_expenses() -> None:
    txs = [
        _tx(type="income", category="Income", amount=Decimal("100")),
        _tx(type="income", category="Income", amount=Decimal("50")),
        _tx(type="expense", category="Food & Groceries", amount=Decimal("30")),
    ]
    assert income_by_category(txs) == {"Income": Decimal("150")}


@pytest.mark.unit
def test_by_subcategory_groups_and_sorts() -> None:
    txs = [
        _tx(category="Food & Groceries", subcategory="Supermarket", amount=Decimal("40")),
        _tx(category="Food & Groceries", subcategory="Supermarket", amount=Decimal("10")),
        _tx(category="Transport", subcategory="Ride-hailing", amount=Decimal("25")),
        _tx(category="Other", subcategory=None, amount=Decimal("5")),
    ]
    rows = by_subcategory(txs, "expense")
    assert rows[0] == {"category": "Food & Groceries", "subcategory": "Supermarket", "amount": Decimal("50")}
    # Missing subcategory is bucketed under "—".
    assert any(r["subcategory"] == "—" for r in rows)


@pytest.mark.unit
def test_by_subcategory_respects_type() -> None:
    txs = [
        _tx(type="income", category="Income", subcategory="Salary", amount=Decimal("100")),
        _tx(type="expense", category="Food & Groceries", subcategory="Supermarket", amount=Decimal("20")),
    ]
    assert by_subcategory(txs, "income") == [
        {"category": "Income", "subcategory": "Salary", "amount": Decimal("100")}
    ]


@pytest.mark.unit
def test_top_merchants_ranks_by_amount() -> None:
    txs = [
        _tx(merchant_name="LIDL", amount=Decimal("30")),
        _tx(merchant_name="LIDL", amount=Decimal("20")),
        _tx(merchant_name="ALTEX", amount=Decimal("100")),
        _tx(merchant_name=None, amount=Decimal("999")),  # ignored: no merchant
    ]
    rows = top_merchants(txs, n=2, tx_type="expense")
    assert rows[0] == {"merchant_name": "ALTEX", "amount": Decimal("100"), "count": 1}
    assert rows[1] == {"merchant_name": "LIDL", "amount": Decimal("50"), "count": 2}


@pytest.mark.unit
def test_ignored_rows_excluded() -> None:
    txs = [
        _tx(category="Food & Groceries", subcategory="Supermarket", amount=Decimal("10"), ignored=True),
    ]
    assert by_subcategory(txs, "expense") == []
    assert top_merchants(txs) == []
