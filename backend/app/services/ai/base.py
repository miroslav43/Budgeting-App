"""AIProvider abstract base. All five capabilities the rest of the app depends on."""
from __future__ import annotations

from abc import ABC, abstractmethod
from collections.abc import Sequence

from app.schemas.ai import (
    AIInputTransaction,
    BudgetSnapshot,
    CategorizedTransaction,
    ExtractionResult,
    ForecastResult,
    GoalSnapshot,
    MonthlyReport,
    Recommendation,
)


class AIProvider(ABC):
    """Strategy used by services. Implementations live in this package."""

    @abstractmethod
    async def extract_transactions(
        self,
        pdf_text: str,
        hint: dict,
    ) -> ExtractionResult:
        """Parse statement text → structured transactions + period + bank guess."""

    @abstractmethod
    async def categorize_transactions(
        self,
        transactions: Sequence[AIInputTransaction],
        categories: Sequence[str],
        language: str = "en",
    ) -> list[CategorizedTransaction]:
        """Return a category for each input transaction (id-keyed)."""

    @abstractmethod
    async def generate_spending_forecast(
        self,
        transactions: Sequence[AIInputTransaction],
        period: str,
        language: str = "en",
    ) -> ForecastResult:
        """Narrative explanation of a numerical forecast already computed deterministically."""

    @abstractmethod
    async def generate_saving_recommendations(
        self,
        transactions: Sequence[AIInputTransaction],
        budgets: Sequence[BudgetSnapshot],
        goals: Sequence[GoalSnapshot],
        language: str = "en",
    ) -> list[Recommendation]:
        """Prioritized list of actionable saving suggestions."""

    @abstractmethod
    async def generate_monthly_report(
        self,
        month_data: dict,
        language: str = "en",
    ) -> MonthlyReport:
        """Narrative monthly report from pre-computed numbers."""
