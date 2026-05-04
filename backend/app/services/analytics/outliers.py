"""Per-category z-score outlier detection.

For each category with ≥5 expense transactions, compute mean + population stddev
of amounts; flag transactions with z > threshold (default 2.5) as outliers.
"""
from __future__ import annotations

from collections import defaultdict
from collections.abc import Iterable
from statistics import mean, pstdev
from typing import Any

from app.services.analytics.core import _amount, _field, _is_expense


def category_outliers(
    txs: Iterable[Any],
    z_threshold: float = 2.5,
    min_samples: int = 5,
) -> list[dict[str, Any]]:
    """Return [{transaction, z, category}, …] sorted by descending z."""
    txs_list = list(txs)
    by_cat: dict[str, list[float]] = defaultdict(list)
    for t in txs_list:
        if _field(t, "ignored", False) or not _is_expense(t):
            continue
        cat = _field(t, "category", "Other") or "Other"
        by_cat[cat].append(float(_amount(t)))

    out: list[dict[str, Any]] = []
    for cat, amts in by_cat.items():
        if len(amts) < min_samples:
            continue
        mu = mean(amts)
        sd = pstdev(amts)
        if sd == 0:
            continue
        for t in txs_list:
            if _field(t, "ignored", False) or not _is_expense(t):
                continue
            if (_field(t, "category", "Other") or "Other") != cat:
                continue
            z = (float(_amount(t)) - mu) / sd
            if z > z_threshold:
                out.append({"transaction": t, "z": z, "category": cat})

    out.sort(key=lambda x: x["z"], reverse=True)
    return out
