"""Hierarchical category → subcategory taxonomy.

Single source of truth for the *subcategory* dimension. The top-level categories
remain those in ``app.schemas.common.CANONICAL_CATEGORIES``; this module maps each
of them to a fixed list of canonical English subcategories.

The AI classifier and the deterministic merchant rules both constrain their output
to this taxonomy via ``normalize_subcategory``. Keep this list in sync with the
frontend ``src/lib/categories.ts``.
"""
from __future__ import annotations

from app.schemas.common import CANONICAL_CATEGORIES

# Canonical category -> ordered list of canonical subcategories.
CATEGORY_TAXONOMY: dict[str, list[str]] = {
    "Food & Groceries": [
        "Supermarket",
        "Convenience Store",
        "Local Market",
        "Specialty Food",
        "Bakery",
    ],
    "Restaurants & Cafes": [
        "Restaurant",
        "Fast Food",
        "Cafe",
        "Food Delivery",
        "Bar & Pub",
    ],
    "Transport": [
        "Ride-hailing",
        "Public Transit",
        "Taxi",
        "Parking",
        "Car Service",
        "Tolls & Vignette",
    ],
    "Fuel": [
        "Gas Station",
    ],
    "Shopping": [
        "Electronics",
        "Clothing & Footwear",
        "Home & DIY",
        "Online Marketplace",
        "Beauty & Cosmetics",
        "Books & Stationery",
        "Sports & Outdoors",
        "Other Retail",
    ],
    "Entertainment": [
        "Streaming",
        "Gaming",
        "Cinema & Events",
        "Hobbies",
        "Sports & Fitness",
    ],
    "Subscriptions": [
        "Streaming",
        "Software & Apps",
        "Memberships",
        "Cloud & Hosting",
    ],
    "Utilities": [
        "Electricity",
        "Gas",
        "Water",
        "Internet & TV",
        "Mobile",
        "Waste & Other",
    ],
    "Rent / Mortgage": [
        "Rent",
        "Mortgage",
        "Maintenance & HOA",
    ],
    "Healthcare": [
        "Pharmacy",
        "Doctor & Clinic",
        "Dental",
        "Optical",
        "Health Insurance",
    ],
    "Education": [
        "Tuition",
        "Courses & Training",
        "Books & Materials",
        "Tutoring",
    ],
    "Travel": [
        "Flights",
        "Accommodation",
        "Car Rental",
        "Tours & Activities",
    ],
    "Income": [
        "Salary",
        "Transfer In",
        "Refund",
        "Cash Deposit",
        "Interest",
        "Other Income",
    ],
    "Transfers": [
        "Own Accounts",
        "Sent",
        "Received",
        "Revolut",
        "Card Payment",
    ],
    "Cash Withdrawal": [
        "ATM",
        "Branch",
        "E-Wallet",
    ],
    "Other": [
        "Fees & Charges",
        "Taxes",
        "Uncategorized",
    ],
}

# Fast case-insensitive lookup: category -> {lower_subcat: canonical_subcat}.
_SUBCATEGORY_INDEX: dict[str, dict[str, str]] = {
    cat: {sub.lower(): sub for sub in subs} for cat, subs in CATEGORY_TAXONOMY.items()
}


def subcategories_for(category: str) -> list[str]:
    """Return the canonical subcategories for a category (empty if unknown)."""
    return list(CATEGORY_TAXONOMY.get(category, []))


def normalize_subcategory(category: str | None, value: str | None) -> str | None:
    """Snap an arbitrary subcategory string to the canonical one for `category`.

    Returns ``None`` when the category is unknown, the value is empty, or the value
    does not match any subcategory of that category. Falling back to ``None`` (rather
    than a default) keeps the column honest — an unrecognised subcategory is simply
    absent.
    """
    if not category or not value:
        return None
    index = _SUBCATEGORY_INDEX.get(category)
    if not index:
        return None
    return index.get(value.strip().lower())


# Defensive consistency check at import time — every taxonomy key must be a
# canonical category so we never store a subcategory under an unknown parent.
_unknown = set(CATEGORY_TAXONOMY) - set(CANONICAL_CATEGORIES)
if _unknown:  # pragma: no cover - guards a developer mistake
    raise RuntimeError(f"CATEGORY_TAXONOMY has non-canonical categories: {_unknown}")
