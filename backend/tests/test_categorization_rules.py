"""Unit tests for deterministic merchant/kind classification."""
from __future__ import annotations

import pytest

from app.schemas.categories import normalize_subcategory
from app.schemas.common import normalize_category
from app.services.categorization.rules import classify_merchant


@pytest.mark.unit
@pytest.mark.parametrize(
    ("merchant", "kind", "tx_type", "category", "subcategory"),
    [
        ("LIDL RO 0104  RO  Timisoara", "Cumparare POS", "expense", "Food & Groceries", "Supermarket"),
        ("Kaufland 8670 Timisoara", "Cumparare POS", "expense", "Food & Groceries", "Supermarket"),
        ("ALTEX TM GREENFIELD SUD  RO  TIMISOARA", "Cumparare POS", "expense", "Shopping", "Electronics"),
        ("EMAG.RO  RO  BUCURESTI", "Cumparare POS", "expense", "Shopping", "Online Marketplace"),
        ("UBR* PENDING.UBER.COM  NL  AMSTERDAM", "Cumparare POS", "expense", "Transport", "Ride-hailing"),
        ("BOLT.EU/S/2503021054  EE  Tallinn", "Cumparare POS corectie", "expense", "Transport", "Ride-hailing"),
        ("NETFLIX.COM", "Cumparare POS", "expense", "Entertainment", "Streaming"),
        ("SPOTIFY P12345", "Cumparare POS", "expense", "Subscriptions", "Streaming"),
        ("OMV TIMISOARA", "Cumparare POS", "expense", "Fuel", "Gas Station"),
        ("CATENA FARMACIA", "Cumparare POS", "expense", "Healthcare", "Pharmacy"),
        ("DIGI ROMANIA SA", "Plata debit direct", "expense", "Utilities", "Internet & TV"),
    ],
)
def test_known_merchants(merchant, kind, tx_type, category, subcategory) -> None:
    cat, sub, conf = classify_merchant(merchant, kind, tx_type)
    assert cat == category
    assert sub == subcategory
    assert conf > 0.5
    # Results must be valid taxonomy members.
    assert normalize_category(cat) == cat
    assert normalize_subcategory(cat, sub) == sub


@pytest.mark.unit
def test_food_delivery_beats_ride_hailing() -> None:
    cat, sub, _ = classify_merchant("BOLT FOOD DELIVERY", "Cumparare POS", "expense")
    assert (cat, sub) == ("Restaurants & Cafes", "Food Delivery")


@pytest.mark.unit
def test_cash_withdrawal_atm() -> None:
    cat, sub, conf = classify_merchant(
        "5544/ING OFFICE TM ARIES", "Retragere RON portofel electr. ATM ING", "expense"
    )
    assert cat == "Cash Withdrawal"
    assert sub == "ATM"
    assert conf > 0.5


@pytest.mark.unit
def test_transfer_revolut() -> None:
    cat, sub, _ = classify_merchant("Miro Revo", "Transfer Home'Bank", "expense")
    assert (cat, sub) == ("Transfers", "Revolut")


@pytest.mark.unit
def test_transfer_sent_vs_received() -> None:
    assert classify_merchant("Some Person", "Transfer Home'Bank", "expense")[:2] == (
        "Transfers",
        "Sent",
    )
    assert classify_merchant("Some Person", "Transfer Home'Bank", "income")[:2] == (
        "Transfers",
        "Received",
    )


@pytest.mark.unit
def test_incasare_transfer_in_vs_refund() -> None:
    # No merchant → bank transfer in.
    assert classify_merchant(None, "Incasare", "income")[:2] == ("Income", "Transfer In")
    # Card refund carries a merchant.
    assert classify_merchant("EMAG FAST REFUND", "Incasare via card", "income")[:2] == (
        "Income",
        "Refund",
    )


@pytest.mark.unit
def test_depunere_numerar_is_income() -> None:
    assert classify_merchant("ING OFFICE", "Depunere numerar", "income")[:2] == (
        "Income",
        "Cash Deposit",
    )


@pytest.mark.unit
def test_unknown_pos_defers_to_ai() -> None:
    cat, sub, conf = classify_merchant("RANDOM LOCAL SHOP XYZ", "Cumparare POS", "expense")
    assert cat is None
    assert sub is None
    assert conf == 0.0


@pytest.mark.unit
def test_uber_card_prefix_matches_ride_hailing() -> None:
    # ING card-POS prefix without the .COM domain (review finding #4).
    assert classify_merchant("UBR*TRIP HELP.UBER.COM", "Cumparare POS", "expense")[:2] == (
        "Transport",
        "Ride-hailing",
    )


@pytest.mark.unit
def test_transport_company_not_misclassified_as_sports() -> None:
    # "TRANSPORT" contains the substring "SPORT" — must NOT become Sports (finding #5).
    cat, sub, _ = classify_merchant("FIRMA DE TRANSPORT SRL", "Cumparare POS", "expense")
    assert (cat, sub) != ("Shopping", "Sports & Outdoors")


@pytest.mark.unit
def test_booking_substring_not_travel() -> None:
    # Only "BOOKING.COM" should map to Travel, not any name containing "BOOKING".
    cat, sub, _ = classify_merchant("OPEN BOOKING SYSTEMS SRL", "Cumparare POS", "expense")
    assert (cat, sub) != ("Travel", "Accommodation")
