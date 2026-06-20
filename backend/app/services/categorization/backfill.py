"""Reclassify already-stored transactions into the category/subcategory taxonomy.

Runs the same two-stage strategy as the CSV pipeline (deterministic merchant rules
first, then merchant-deduplicated AI for the rest) over a user's existing rows —
so PDF-imported data and any pre-taxonomy rows gain subcategories.
"""
from __future__ import annotations

from app.services.categorization.ai_batch import (
    Classification,
    apply_mapping,
    categorize_deduped,
    to_ai_input,
)
from app.services.categorization.rules import classify_merchant


async def recategorize_user(
    repo: object,
    ai: object,
    only_missing: bool = True,
    language: str = "en",
) -> dict[str, int]:
    """Reclassify the user's transactions.

    `only_missing=True` touches only rows without a subcategory; otherwise every
    row is reconsidered. Persisted rows carry no original transaction kind, so the
    rule pass relies on the merchant; everything it cannot place goes to the AI.

    Returns counts: ``{total, rule_classified, ai_classified}``.
    """
    txs = await repo.list_all(include_ignored=True)  # type: ignore[attr-defined]
    targets = [t for t in txs if (t.subcategory is None or not only_missing)]
    if not targets:
        return {"total": 0, "rule_classified": 0, "ai_classified": 0}

    rule_mapping: dict[str, Classification] = {}
    deferred = []
    for t in targets:
        category, subcategory, confidence = classify_merchant(
            t.merchant_name, None, t.type
        )
        if category is not None:
            rule_mapping[str(t.id)] = (category, subcategory, confidence)
        else:
            deferred.append(t)

    await apply_mapping(repo, rule_mapping)

    ai_classified = 0
    if deferred:
        ai_inputs = [to_ai_input(t) for t in deferred]
        ai_mapping = await categorize_deduped(ai, ai_inputs, language)  # type: ignore[arg-type]
        await apply_mapping(repo, ai_mapping)
        ai_classified = len(ai_mapping)

    return {
        "total": len(targets),
        "rule_classified": len(rule_mapping),
        "ai_classified": ai_classified,
    }
