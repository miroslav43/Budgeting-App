"""Tests for the reclassify-all backfill (rules + deduped AI) with fakes."""
from __future__ import annotations

from collections.abc import Sequence
from dataclasses import dataclass
from datetime import date
from decimal import Decimal

import pytest

from app.schemas.ai import AIInputTransaction, CategorizedTransaction
from app.services.categorization.backfill import recategorize_user


@dataclass
class FakeTx:
    id: str
    merchant_name: str | None
    type: str = "expense"
    subcategory: str | None = None
    category: str = "Other"
    date: date = date(2026, 6, 1)
    description: str | None = None
    amount: Decimal = Decimal("10")
    currency: str = "RON"


class FakeRepo:
    def __init__(self, txs: list[FakeTx]) -> None:
        self._txs = txs
        self.updates: dict[str, tuple[str, str | None, float | None]] = {}

    async def list_all(self, include_ignored: bool = True) -> list[FakeTx]:
        return self._txs

    async def update_classification_for_ids(
        self, ids: Sequence[str], category: str, subcategory: str | None,
        confidence: float | None = None,
    ) -> None:
        for i in ids:
            self.updates[str(i)] = (category, subcategory, confidence)


class FakeAI:
    def __init__(self) -> None:
        self.seen = 0

    async def categorize_transactions(
        self, transactions: Sequence[AIInputTransaction], categories: Sequence[str],
        language: str = "en",
    ) -> list[CategorizedTransaction]:
        self.seen += len(transactions)
        return [
            CategorizedTransaction(
                id=t.id, category="Shopping", subcategory="Other Retail",
                confidence_score=0.6,
            )
            for t in transactions
        ]


@pytest.mark.integration
async def test_backfill_rules_then_ai() -> None:
    txs = [
        FakeTx(id="1", merchant_name="LIDL Timisoara"),      # rule → Supermarket
        FakeTx(id="2", merchant_name="OMV"),                  # rule → Fuel/Gas Station
        FakeTx(id="3", merchant_name="UNKNOWN SHOP A"),       # deferred → AI
        FakeTx(id="4", merchant_name="UNKNOWN SHOP A"),       # same merchant → dedup
    ]
    repo = FakeRepo(txs)
    ai = FakeAI()

    counts = await recategorize_user(repo, ai, only_missing=True)

    assert counts["total"] == 4
    assert counts["rule_classified"] == 2
    assert counts["ai_classified"] == 2  # ids 3 and 4 both mapped
    # AI only saw ONE representative (dedup by merchant).
    assert ai.seen == 1

    assert repo.updates["1"][:2] == ("Food & Groceries", "Supermarket")
    assert repo.updates["2"][:2] == ("Fuel", "Gas Station")
    assert repo.updates["3"][:2] == ("Shopping", "Other Retail")
    assert repo.updates["4"][:2] == ("Shopping", "Other Retail")


@pytest.mark.integration
async def test_backfill_only_missing_skips_classified() -> None:
    txs = [
        FakeTx(id="1", merchant_name="LIDL", subcategory="Supermarket"),  # already set
        FakeTx(id="2", merchant_name="OMV", subcategory=None),
    ]
    repo = FakeRepo(txs)
    counts = await recategorize_user(repo, FakeAI(), only_missing=True)
    assert counts["total"] == 1  # only id 2 considered
    assert "1" not in repo.updates
    assert "2" in repo.updates


@pytest.mark.integration
async def test_backfill_empty() -> None:
    repo = FakeRepo([])
    counts = await recategorize_user(repo, FakeAI(), only_missing=True)
    assert counts == {"total": 0, "rule_classified": 0, "ai_classified": 0}
