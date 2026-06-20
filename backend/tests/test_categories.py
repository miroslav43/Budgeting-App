"""Unit tests for the category/subcategory taxonomy."""
from __future__ import annotations

import pytest

from app.schemas.categories import (
    CATEGORY_TAXONOMY,
    normalize_subcategory,
    subcategories_for,
)
from app.schemas.common import CANONICAL_CATEGORIES


@pytest.mark.unit
def test_every_taxonomy_key_is_canonical() -> None:
    for category in CATEGORY_TAXONOMY:
        assert category in CANONICAL_CATEGORIES


@pytest.mark.unit
def test_every_canonical_category_has_subcategories() -> None:
    for category in CANONICAL_CATEGORIES:
        assert subcategories_for(category), f"{category} has no subcategories"


@pytest.mark.unit
def test_normalize_exact_match() -> None:
    assert normalize_subcategory("Food & Groceries", "Supermarket") == "Supermarket"


@pytest.mark.unit
def test_normalize_case_insensitive() -> None:
    assert normalize_subcategory("Transport", "ride-hailing") == "Ride-hailing"
    assert normalize_subcategory("Transport", "  RIDE-HAILING  ") == "Ride-hailing"


@pytest.mark.unit
def test_normalize_rejects_subcategory_from_other_category() -> None:
    # "Flights" belongs to Travel, not Food & Groceries.
    assert normalize_subcategory("Food & Groceries", "Flights") is None


@pytest.mark.unit
def test_normalize_unknown_category_returns_none() -> None:
    assert normalize_subcategory("Nonexistent", "ATM") is None


@pytest.mark.unit
def test_normalize_empty_inputs_return_none() -> None:
    assert normalize_subcategory(None, "Supermarket") is None
    assert normalize_subcategory("Food & Groceries", None) is None
    assert normalize_subcategory("Food & Groceries", "") is None
