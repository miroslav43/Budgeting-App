"""Merchant-deduplicated AI categorization.

A statement can contain thousands of rows but only a few hundred *distinct*
merchants. We ask the AI to classify each distinct (merchant, type) once, then fan
the result back out to every matching transaction — turning thousands of would-be
AI calls into one batched request.
"""
from __future__ import annotations

from collections.abc import Sequence

from app.schemas.ai import AIInputTransaction
from app.schemas.categories import normalize_subcategory
from app.schemas.common import normalize_category
from app.services.ai.base import AIProvider

# Result keyed back to each input transaction id.
Classification = tuple[str, str | None, float]

# Max distinct merchants per AI request — keeps prompts within token limits.
_REP_BATCH = 80


def _group_key(tx: AIInputTransaction) -> tuple[str, str]:
    label = (tx.merchant_name or tx.description or "").strip().lower()
    return label, tx.type


async def categorize_deduped(
    ai: AIProvider,
    transactions: Sequence[AIInputTransaction],
    language: str = "en",
) -> dict[str, Classification]:
    """Return ``{tx.id: (category, subcategory, confidence)}`` for inputs with an id.

    Transactions sharing a (merchant_name, type) key are classified once. Inputs
    without an id, or with an empty merchant/description label, are skipped.
    """
    groups: dict[tuple[str, str], list[str]] = {}
    reps: dict[tuple[str, str], AIInputTransaction] = {}
    for tx in transactions:
        if tx.id is None:
            continue
        key = _group_key(tx)
        if not key[0]:
            continue
        groups.setdefault(key, []).append(tx.id)
        if key not in reps:
            # Synthesize a stable representative id we can map back to the group.
            rep_id = f"g{len(reps)}"
            reps[key] = AIInputTransaction(
                id=rep_id,
                date=tx.date,
                description=tx.description,
                merchant_name=tx.merchant_name,
                amount=tx.amount,
                currency=tx.currency,
                type=tx.type,
                category=tx.category,
            )

    if not reps:
        return {}

    rep_id_to_key = {rep.id: key for key, rep in reps.items()}
    rep_list = list(reps.values())

    key_result: dict[tuple[str, str], Classification] = {}
    for start in range(0, len(rep_list), _REP_BATCH):
        batch = rep_list[start : start + _REP_BATCH]
        results = await ai.categorize_transactions(batch, [], language)
        for c in results:
            key = rep_id_to_key.get(c.id)
            if key is None:
                continue
            category = normalize_category(c.category)
            subcategory = normalize_subcategory(category, c.subcategory)
            key_result[key] = (category, subcategory, c.confidence_score)

    out: dict[str, Classification] = {}
    for key, ids in groups.items():
        classification = key_result.get(key)
        if classification is None:
            continue
        for tx_id in ids:
            out[tx_id] = classification
    return out


def to_ai_input(tx: object) -> AIInputTransaction:
    """Build a lightweight AIInputTransaction from a persisted transaction row."""
    return AIInputTransaction(
        id=str(tx.id),  # type: ignore[attr-defined]
        date=tx.date,  # type: ignore[attr-defined]
        description=tx.description,  # type: ignore[attr-defined]
        merchant_name=tx.merchant_name,  # type: ignore[attr-defined]
        amount=tx.amount,  # type: ignore[attr-defined]
        currency=tx.currency,  # type: ignore[attr-defined]
        type=tx.type,  # type: ignore[attr-defined]
        category=tx.category,  # type: ignore[attr-defined]
    )


async def apply_mapping(repo: object, mapping: dict[str, Classification]) -> None:
    """Fan a ``{tx_id: (category, subcategory, confidence)}`` mapping out to the DB,
    grouped by (category, subcategory) so we issue few bulk updates.

    `repo` must expose ``update_classification_for_ids(ids, category, subcategory,
    confidence)`` (the TransactionRepository).

    Rows are grouped by the full ``(category, subcategory, confidence)`` triple so a
    single bulk update never downgrades a high-confidence row to match a lower one.
    """
    grouped: dict[tuple[str, str | None, float], list[str]] = {}
    for tx_id, (category, subcategory, confidence) in mapping.items():
        grouped.setdefault((category, subcategory, confidence), []).append(tx_id)
    for (category, subcategory, confidence), ids in grouped.items():
        await repo.update_classification_for_ids(  # type: ignore[attr-defined]
            ids, category, subcategory, confidence
        )
