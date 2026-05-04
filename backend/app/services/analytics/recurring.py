"""Recurring-charge detection.

Group expense transactions by (normalized merchant, amount band ±5%); a group with
≥3 hits whose median interval falls in [25, 35] days is flagged as recurring.
"""
from __future__ import annotations

import re
from collections import defaultdict
from collections.abc import Iterable
from typing import Any

from app.services.analytics.core import _amount, _date, _field, _is_expense

_NOISE_TOKENS = re.compile(
    r"\b(SRL|SA|SC|SAS|LTD|LLC|GMBH|RO|BUCURESTI|BUCHAREST|CLUJ|TIMISOARA|IASI|INC|CORP)\b",
    re.IGNORECASE,
)


def normalize_merchant(s: str | None) -> str:
    """Uppercase, strip punctuation + common legal/place suffixes, collapse whitespace."""
    if not s:
        return ""
    cleaned = re.sub(r"[^A-Za-z0-9 ]+", " ", s).upper()
    cleaned = _NOISE_TOKENS.sub(" ", cleaned)
    cleaned = re.sub(r"\s+", " ", cleaned).strip()
    return cleaned


def _amount_band(amount: float, tolerance: float = 0.05) -> tuple[float, float]:
    return (amount * (1 - tolerance), amount * (1 + tolerance))


def detect_recurring(
    txs: Iterable[Any],
    tolerance: float = 0.05,
    min_hits: int = 3,
    interval_lo: int = 25,
    interval_hi: int = 35,
) -> list[dict[str, Any]]:
    """Detect recurring charges. Returns:
    [{merchant, amount, count, median_interval_days, samples[3 most recent]}, …]
    """
    by_merchant: dict[str, list[Any]] = defaultdict(list)
    for t in txs:
        if _field(t, "ignored", False) or not _is_expense(t):
            continue
        m = normalize_merchant(_field(t, "merchant_name") or _field(t, "description") or "")
        if not m:
            continue
        by_merchant[m].append(t)

    recurring: list[dict[str, Any]] = []
    for merchant, items in by_merchant.items():
        if len(items) < min_hits:
            continue

        # Sub-group by amount band (±tolerance).
        items_sorted = sorted(items, key=lambda x: float(_amount(x)))
        bands: list[list[Any]] = []
        for it in items_sorted:
            amt = float(_amount(it))
            placed = False
            for b in bands:
                lo, hi = _amount_band(float(_amount(b[0])), tolerance)
                if lo <= amt <= hi:
                    b.append(it)
                    placed = True
                    break
            if not placed:
                bands.append([it])

        for band in bands:
            if len(band) < min_hits:
                continue
            band.sort(key=lambda x: _date(x) or "")
            dates = [_date(x) for x in band if _date(x) is not None]
            if len(dates) < min_hits:
                continue
            intervals = [
                (dates[i + 1] - dates[i]).days
                for i in range(len(dates) - 1)
                if dates[i + 1] and dates[i]
            ]
            if not intervals:
                continue
            sorted_intervals = sorted(intervals)
            median = sorted_intervals[len(sorted_intervals) // 2]
            if interval_lo <= median <= interval_hi:
                avg_amt = sum(float(_amount(x)) for x in band) / len(band)
                recurring.append(
                    {
                        "merchant": merchant,
                        "amount": round(avg_amt, 2),
                        "count": len(band),
                        "median_interval_days": median,
                        "samples": band[-3:],
                    }
                )
    return recurring
