"""Deterministic merchant → (category, subcategory) classification.

A cheap first pass that handles the long tail of well-known Romanian merchants and
bank transaction kinds without spending an AI call. Anything this module cannot
confidently classify returns ``(None, None, 0.0)`` so the caller can defer to the
AI categorizer.

Matching is substring-based on an upper-cased merchant string, evaluated in order
(most specific rules first). Confidence is fixed and high for direct merchant hits
and slightly lower for transaction-kind fallbacks.
"""
from __future__ import annotations

# Confidence assigned to deterministic results.
MERCHANT_CONFIDENCE = 0.95
KIND_CONFIDENCE = 0.85

# Ordered (keywords, category, subcategory). The first rule whose any keyword is a
# substring of the normalized merchant wins. Order matters — put specific brands
# before generic words (e.g. "BOLT FOOD" before "BOLT").
MERCHANT_RULES: tuple[tuple[tuple[str, ...], str, str], ...] = (
    # --- Food delivery (before ride-hailing / restaurants) ---------------------
    (("BOLT FOOD", "BOLT.FOOD", "GLOVO", "TAZZ", "FOODPANDA", "NESSI FOOD", "FOOD DELIVERY"),
     "Restaurants & Cafes", "Food Delivery"),
    # --- Ride-hailing ----------------------------------------------------------
    # "UBR" matches the ING card-POS prefix "UBR*TRIP"; "UBER" covers UBER.COM etc.
    (("UBER", "UBR", "BOLT.EU", "BOLT EU", "BOLT,", "FREENOW", "CLEVER"),
     "Transport", "Ride-hailing"),
    # --- Fuel ------------------------------------------------------------------
    (("OMV", "PETROM", "MOL ", "MOL,", "ROMPETROL", "LUKOIL", "SOCAR", "GAZPROM", "BENZIN"),
     "Fuel", "Gas Station"),
    # --- Pharmacy --------------------------------------------------------------
    (("CATENA", "SENSIBLU", "DR.MAX", "DR MAX", "HELP NET", "HELPNET", "FARMACI", "PHARMA"),
     "Healthcare", "Pharmacy"),
    # --- Supermarkets ----------------------------------------------------------
    (("LIDL", "KAUFLAND", "PROFI", "MEGA IMAGE", "AUCHAN", "CARREFOUR", "PENNY",
      "SELGROS", "METRO", "CORA", "SUPERMARKET"),
     "Food & Groceries", "Supermarket"),
    # --- Convenience -----------------------------------------------------------
    (("INMEDIO", "SHOP&GO", "SHOP & GO", "1 MINUT", "OMV SHOP", "RELAY"),
     "Food & Groceries", "Convenience Store"),
    # --- Electronics -----------------------------------------------------------
    (("ALTEX", "MEDIA GALAXY", "MEDIAGALAXY", "FLANCO", "PC GARAGE", "EVOMAG", "ITGALAXY"),
     "Shopping", "Electronics"),
    # --- Home & DIY ------------------------------------------------------------
    (("DEDEMAN", "LEROY MERLIN", "LEROYMERLIN", "HORNBACH", "BRICO", "IKEA", "JYSK", "MOBEXPERT"),
     "Shopping", "Home & DIY"),
    # --- Clothing & footwear ---------------------------------------------------
    (("H&M", "ZARA", "C&A", "LC WAIKIKI", "LCWAIKIKI", "PEPCO", "SINSAY", "RESERVED",
      "DEICHMANN", "CCC", "ANSWEAR", "FASHION"),
     "Shopping", "Clothing & Footwear"),
    # --- Sports & outdoors -----------------------------------------------------
    # No bare "SPORT" — it substring-matches "TRANSPORT" and similar.
    (("DECATHLON", "HERVIS", "INTERSPORT", "WORLD CLASS", "7CARD"),
     "Shopping", "Sports & Outdoors"),
    # --- Beauty ----------------------------------------------------------------
    (("SEPHORA", "DOUGLAS", "NOTINO", "MAC COSMETICS", "YVES ROCHER"),
     "Shopping", "Beauty & Cosmetics"),
    # --- Online marketplaces ---------------------------------------------------
    (("EMAG", "AMAZON", "ALIEXPRESS", "TEMU", "OLX", "EBAY", "SHEIN"),
     "Shopping", "Online Marketplace"),
    # --- Streaming / entertainment --------------------------------------------
    (("NETFLIX", "HBO", "DISNEY", "AMAZON PRIME", "YOUTUBE PREMIUM"),
     "Entertainment", "Streaming"),
    (("SPOTIFY", "DEEZER", "TIDAL"),
     "Subscriptions", "Streaming"),
    (("STEAM", "PLAYSTATION", "XBOX", "NINTENDO", "EPIC GAMES", "RIOT"),
     "Entertainment", "Gaming"),
    (("CINEMA", "CINEMA CITY", "CINEPLEX", "EVENTIM", "IABILET"),
     "Entertainment", "Cinema & Events"),
    # --- Software & apps -------------------------------------------------------
    (("GOOGLE", "APPLE.COM", "ITUNES", "MICROSOFT", "ADOBE", "OPENAI", "CHATGPT",
      "ANTHROPIC", "GITHUB", "NOTION", "FIGMA", "CANVA", "DROPBOX"),
     "Subscriptions", "Software & Apps"),
    # --- Telecom / internet ----------------------------------------------------
    (("DIGI", "RCS", "RDS", "TELEKOM"),
     "Utilities", "Internet & TV"),
    (("ORANGE", "VODAFONE"),
     "Utilities", "Mobile"),
    # --- Electricity / gas / water --------------------------------------------
    (("ENEL", "ELECTRICA", "E-ON ENERGIE", "EON ENERGIE", "CEZ", "HIDROELECTRICA",
      "ENERGIE ELECTRICA"),
     "Utilities", "Electricity"),
    (("ENGIE", "GDF", "DISTRIGAZ", "E-ON GAZ", "EON GAZ"),
     "Utilities", "Gas"),
    (("AQUATIM", "APA NOVA", "APANOVA", "APA-CANAL", "APACANAL"),
     "Utilities", "Water"),
    # --- Travel ----------------------------------------------------------------
    (("WIZZ", "RYANAIR", "BLUE AIR", "BLUEAIR", "TAROM", "LUFTHANSA", "KLM", "AIR FRANCE"),
     "Travel", "Flights"),
    (("BOOKING.COM", "AIRBNB", "HOTEL", "HOSTEL", "TRIVAGO"),
     "Travel", "Accommodation"),
    # --- Fast food / restaurants / cafe ---------------------------------------
    (("MCDONALD", "KFC", "BURGER KING", "TACO BELL", "SUBWAY", "SPARTAN", "DRISTOR",
      "PIZZA", "SHAORMA", "FAST FOOD"),
     "Restaurants & Cafes", "Fast Food"),
    (("STARBUCKS", "GLORIA JEAN", "5 TO GO", "5TO GO", "TED'S COFFEE", "TEDS COFFEE",
      "COFFEE", "CAFFE", "CAFE "),
     "Restaurants & Cafes", "Cafe"),
    (("RESTAURANT", "TRATTORIA", "BISTRO", "OSTERIA"),
     "Restaurants & Cafes", "Restaurant"),
    (("PUB", "BERARIA", " BAR ", "CLUB "),
     "Restaurants & Cafes", "Bar & Pub"),
    # --- Public transit / parking ---------------------------------------------
    (("METROREX", "STB ", "RATB", "RATT", "CFR", "TPBI", "24PAY", "TPARK"),
     "Transport", "Public Transit"),
    (("PARKING", "PARCARE", "PARK "),
     "Transport", "Parking"),
)

# Transaction-kind fallbacks when no merchant rule matched. Keyed by the ING
# "Detalii tranzactie" value (case-insensitive substring).
_REVOLUT_MARKERS = ("REVOLUT", "REVO", "MIRO REVO")


def _normalize(text: str | None) -> str:
    return (text or "").upper()


def _match_merchant(merchant_norm: str) -> tuple[str, str] | None:
    for keywords, category, subcategory in MERCHANT_RULES:
        if any(k in merchant_norm for k in keywords):
            return category, subcategory
    return None


def _classify_by_kind(
    txn_kind: str | None, tx_type: str, merchant_norm: str
) -> tuple[str | None, str | None]:
    kind = _normalize(txn_kind)
    if not kind:
        return None, None

    if "RETRAGERE" in kind or "ATM" in kind:
        sub = "ATM" if ("ATM" in kind or "ATM" in merchant_norm) else "Branch"
        return "Cash Withdrawal", sub
    if "DEPUNERE" in kind:
        return "Income", "Cash Deposit"
    if "TRANSFER" in kind:
        if any(m in merchant_norm for m in _REVOLUT_MARKERS):
            return "Transfers", "Revolut"
        return ("Transfers", "Received") if tx_type == "income" else ("Transfers", "Sent")
    if "VIA CARD" in kind:
        # Card refund/return credited back to the card.
        return "Income", "Refund"
    if "INCASARE" in kind:
        # Plain "Incasare" is a bank credit (P2P / salary / transfer-in). We can't
        # distinguish salary deterministically, so default to Transfer In; the AI
        # pass and manual edits can refine specific recurring credits.
        return "Income", "Transfer In"
    # "Cumparare POS", "Plata debit direct" without a known merchant → defer to AI.
    return None, None


def _is_purchase_like(kind_norm: str) -> bool:
    """Purchases (card/POS and direct-debit utility payments) are merchant-driven.

    Transfers, withdrawals, deposits and incoming receipts are *not* purchases —
    their "merchant" is a counterparty (payer/beneficiary), so spend-oriented
    merchant rules must not apply to them; they classify by transaction kind. When
    the kind is unknown we treat the row as purchase-like (merchant-driven).
    """
    if not kind_norm:
        return True
    return "CUMPARARE" in kind_norm or "DEBIT DIRECT" in kind_norm


def classify_merchant(
    merchant: str | None,
    txn_kind: str | None,
    tx_type: str,
) -> tuple[str | None, str | None, float]:
    """Return ``(category, subcategory, confidence)`` or ``(None, None, 0.0)``.

    For purchase-like rows, tries a direct merchant-keyword match (high confidence).
    For transfers/withdrawals/deposits/receipts, uses transaction-kind heuristics
    (medium confidence). Returns all-None when the row should be handed to the AI
    categorizer.
    """
    merchant_norm = _normalize(merchant)
    kind_norm = _normalize(txn_kind)

    if _is_purchase_like(kind_norm):
        if merchant_norm:
            hit = _match_merchant(merchant_norm)
            if hit is not None:
                return hit[0], hit[1], MERCHANT_CONFIDENCE
        return None, None, 0.0

    category, subcategory = _classify_by_kind(txn_kind, tx_type, merchant_norm)
    if category is not None:
        return category, subcategory, KIND_CONFIDENCE
    return None, None, 0.0
