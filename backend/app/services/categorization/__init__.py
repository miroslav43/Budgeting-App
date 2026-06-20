"""Deterministic, rule-based transaction categorization (no AI)."""
from app.services.categorization.rules import classify_merchant

__all__ = ["classify_merchant"]
