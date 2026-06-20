"""Integration test for the CSV statement pipeline with Supabase/AI faked out."""
from __future__ import annotations

from collections.abc import Sequence
from pathlib import Path
from types import SimpleNamespace
from uuid import uuid4

import pytest

from app.schemas.ai import AIInputTransaction, CategorizedTransaction
from app.services.statements import pipeline as pipeline_mod

FIXTURE = Path(__file__).parent / "fixtures" / "ing_sample.csv"


class FakeStorageBucket:
    def __init__(self, data: bytes) -> None:
        self._data = data

    async def download(self, path: str) -> bytes:
        return self._data


class FakeStorage:
    def __init__(self, data: bytes) -> None:
        self._bucket = FakeStorageBucket(data)

    def from_(self, bucket: str) -> FakeStorageBucket:
        return self._bucket


class FakeServiceClient:
    def __init__(self, data: bytes) -> None:
        self.storage = FakeStorage(data)


class FakeStatementRepo:
    def __init__(self, client: object) -> None:
        self.statuses: list[tuple[str, str | None]] = []

    async def update_status(self, statement_id, status, *, phase=None, **kw) -> None:
        self.statuses.append((status, phase))


class FakeTransactionRepo:
    def __init__(self, client: object, user_id: str) -> None:
        self.user_id = user_id
        self.inserted: list[SimpleNamespace] = []
        self.classified: dict[str, tuple[str, str | None, float | None]] = {}
        self.deleted = 0

    async def delete_for_statement(self, statement_id) -> int:
        self.deleted += 1
        return 0

    async def insert_many(self, statement_id, transactions) -> list[SimpleNamespace]:
        for t in transactions:
            row = SimpleNamespace(
                id=str(uuid4()),
                date=t.date,
                amount=t.amount,
                currency=t.currency,
                type=t.type,
                category=t.category,
                subcategory=t.subcategory,
                merchant_name=t.merchant_name,
                description=t.description,
                confidence_score=t.confidence_score,
            )
            self.inserted.append(row)
        return self.inserted

    async def update_classification_for_ids(
        self, ids: Sequence[str], category, subcategory, confidence=None
    ) -> None:
        for i in ids:
            self.classified[str(i)] = (category, subcategory, confidence)


class FakeAI:
    async def categorize_transactions(
        self, transactions: Sequence[AIInputTransaction], categories, language="en"
    ) -> list[CategorizedTransaction]:
        # Assign a plausible category for whatever the rules deferred.
        return [
            CategorizedTransaction(
                id=t.id, category="Shopping", subcategory="Other Retail",
                confidence_score=0.55,
            )
            for t in transactions
        ]


def _setup(monkeypatch, data: bytes):
    statement_repos: list[FakeStatementRepo] = []
    tx_repos: list[FakeTransactionRepo] = []

    async def fake_service_client():
        return FakeServiceClient(data)

    def make_statement_repo(client):
        r = FakeStatementRepo(client)
        statement_repos.append(r)
        return r

    def make_tx_repo(client, user_id):
        r = FakeTransactionRepo(client, user_id)
        tx_repos.append(r)
        return r

    monkeypatch.setattr(pipeline_mod, "get_service_client", fake_service_client)
    monkeypatch.setattr(pipeline_mod, "StatementRepository", make_statement_repo)
    monkeypatch.setattr(pipeline_mod, "TransactionRepository", make_tx_repo)
    monkeypatch.setattr(pipeline_mod, "get_ai_provider", lambda: FakeAI())
    return statement_repos, tx_repos


# A minimal ING-format CSV with one known merchant (LIDL → rules) and one unknown
# POS merchant (→ deferred to AI).
_CSV_WITH_UNKNOWN = (
    "Titular cont: X,,,,,,,\n"
    "Data,,,Detalii tranzactie,Debit,,Credit,Balanta\n"
    '15 iunie 2026,,,Cumparare POS,"55,40",,,"100,00"\n'
    ",,,Tranzactie la:LIDL RO 0104  RO  Timisoara,,,,\n"
    '14 iunie 2026,,,Cumparare POS,"12,00",,,"88,00"\n'
    ",,,Tranzactie la:ZZZ MYSTERY STORE  RO  TIMISOARA,,,,\n"
).encode()


@pytest.mark.integration
async def test_csv_pipeline_end_to_end(monkeypatch) -> None:
    statement_repos, tx_repos = _setup(monkeypatch, FIXTURE.read_bytes())
    statement_id = uuid4()
    user_id = uuid4()

    await pipeline_mod._run_csv_pipeline(statement_id, user_id, f"{user_id}/{statement_id}.csv")

    tx_repo = tx_repos[0]
    statement_repo = statement_repos[0]

    # All 10 fixture transactions were inserted.
    assert len(tx_repo.inserted) == 10
    # Final status is processed.
    assert statement_repo.statuses[-1][0] == "processed"
    # Income/expense split preserved.
    assert sum(1 for t in tx_repo.inserted if t.type == "income") == 3
    assert sum(1 for t in tx_repo.inserted if t.type == "expense") == 7
    # Rule-classified rows carry a category + subcategory (e.g. LIDL → Supermarket).
    lidl = next(t for t in tx_repo.inserted if "LIDL" in (t.merchant_name or ""))
    assert lidl.category == "Food & Groceries"
    assert lidl.subcategory == "Supermarket"
    # Every fixture row is covered by deterministic rules → none left as "Other".
    assert all(t.category != "Other" for t in tx_repo.inserted)


@pytest.mark.integration
async def test_csv_pipeline_defers_unknown_to_ai(monkeypatch) -> None:
    statement_repos, tx_repos = _setup(monkeypatch, _CSV_WITH_UNKNOWN)
    statement_id = uuid4()
    user_id = uuid4()

    await pipeline_mod._run_csv_pipeline(statement_id, user_id, f"{user_id}/{statement_id}.csv")

    tx_repo = tx_repos[0]
    assert len(tx_repo.inserted) == 2
    # The unknown merchant was deferred and then AI-classified → written back.
    assert any(v[:2] == ("Shopping", "Other Retail") for v in tx_repo.classified.values())
    # The LIDL row was NOT sent to AI (already rule-classified).
    assert len(tx_repo.classified) == 1


@pytest.mark.integration
async def test_csv_pipeline_routes_csv_paths() -> None:
    assert pipeline_mod._is_csv("user/abc.csv") is True
    assert pipeline_mod._is_csv("user/abc.pdf") is False
