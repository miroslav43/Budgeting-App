"""Tests for merchant-deduplicated AI categorization."""
from __future__ import annotations

from collections.abc import Sequence
from datetime import date
from decimal import Decimal

import pytest

from app.schemas.ai import AIInputTransaction, CategorizedTransaction
from app.services.categorization.ai_batch import categorize_deduped


class FakeAI:
    """Records how many transactions it was asked to classify, echoes a category."""

    def __init__(self) -> None:
        self.calls = 0
        self.last_batch_size = 0

    async def categorize_transactions(
        self,
        transactions: Sequence[AIInputTransaction],
        categories: Sequence[str],
        language: str = "en",
    ) -> list[CategorizedTransaction]:
        self.calls += 1
        self.last_batch_size = len(transactions)
        out: list[CategorizedTransaction] = []
        for t in transactions:
            merchant = (t.merchant_name or "").upper()
            if "LIDL" in merchant:
                out.append(
                    CategorizedTransaction(
                        id=t.id, category="Food & Groceries",
                        subcategory="Supermarket", confidence_score=0.9,
                    )
                )
            else:
                out.append(
                    CategorizedTransaction(
                        id=t.id, category="Other", subcategory=None, confidence_score=0.4
                    )
                )
        return out


def _tx(tx_id: str, merchant: str, tx_type: str = "expense") -> AIInputTransaction:
    return AIInputTransaction(
        id=tx_id,
        date=date(2026, 6, 1),
        merchant_name=merchant,
        amount=Decimal("10.00"),
        currency="RON",
        type=tx_type,
        category="Other",
    )


@pytest.mark.unit
async def test_dedupes_by_merchant() -> None:
    ai = FakeAI()
    txs = [
        _tx("1", "LIDL Timisoara"),
        _tx("2", "LIDL Timisoara"),
        _tx("3", "LIDL Timisoara"),
        _tx("4", "Random Shop"),
    ]
    result = await categorize_deduped(ai, txs)
    # Only two distinct (merchant, type) groups → one AI call with two reps.
    assert ai.calls == 1
    assert ai.last_batch_size == 2
    # Every input id is mapped, sharing the group classification.
    assert result["1"] == result["2"] == result["3"] == ("Food & Groceries", "Supermarket", 0.9)
    assert result["4"][0] == "Other"


@pytest.mark.unit
async def test_same_merchant_different_type_are_separate_groups() -> None:
    ai = FakeAI()
    txs = [_tx("1", "ACME", "expense"), _tx("2", "ACME", "income")]
    await categorize_deduped(ai, txs)
    assert ai.last_batch_size == 2


@pytest.mark.unit
async def test_empty_input_makes_no_calls() -> None:
    ai = FakeAI()
    assert await categorize_deduped(ai, []) == {}
    assert ai.calls == 0


@pytest.mark.unit
async def test_rows_without_merchant_label_are_skipped() -> None:
    ai = FakeAI()
    blank = AIInputTransaction(
        id="1", date=date(2026, 6, 1), merchant_name=None, description=None,
        amount=Decimal("1"), currency="RON", type="expense", category="Other",
    )
    result = await categorize_deduped(ai, [blank])
    assert result == {}
    assert ai.calls == 0
