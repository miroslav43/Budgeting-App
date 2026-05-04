"""Gemini provider — uses the unified `google-genai` SDK (NOT `google-generativeai`)."""
from __future__ import annotations

import asyncio
import json
from collections.abc import Sequence

from google import genai
from google.genai import types as genai_types
from loguru import logger

from app.config import get_settings
from app.schemas.ai import (
    AIInputTransaction,
    BudgetSnapshot,
    CategorizationResult,
    CategorizedTransaction,
    ExtractionResult,
    ForecastResult,
    GoalSnapshot,
    MonthlyReport,
    Recommendation,
    RecommendationList,
)
from app.schemas.common import CANONICAL_CATEGORIES
from app.services.ai.base import AIProvider
from app.services.ai.prompts import (
    CATEGORIZATION_SYSTEM,
    EXTRACTION_SYSTEM,
    FORECAST_SYSTEM,
    MONTHLY_REPORT_SYSTEM,
    RECOMMENDATIONS_SYSTEM,
    language_directive,
)
from app.utils.errors import AIExtractionError


class GeminiProvider(AIProvider):
    """Uses google-genai with response_schema=PydanticModel for structured output."""

    def __init__(self) -> None:
        s = get_settings()
        self.client = genai.Client(api_key=s.gemini_api_key)
        self.model = s.ai_model_gemini

    async def _generate(self, prompt_parts: list[str], schema: type) -> object:
        config = genai_types.GenerateContentConfig(
            response_mime_type="application/json",
            response_schema=schema,
            temperature=0,
        )

        def _call() -> object:
            return self.client.models.generate_content(
                model=self.model,
                contents=prompt_parts,
                config=config,
            )

        # genai client is sync; offload to a thread so we don't block the loop.
        try:
            resp = await asyncio.to_thread(_call)
            parsed = getattr(resp, "parsed", None)
            if parsed is None:
                # Best-effort fallback: parse the raw .text JSON.
                raw = getattr(resp, "text", None) or ""
                if not raw:
                    raise AIExtractionError("Gemini returned empty response")
                parsed = schema.model_validate_json(raw)
            return parsed
        except AIExtractionError:
            raise
        except Exception as e:  # noqa: BLE001
            logger.warning("Gemini parse failed, retrying strict: {}", e)
            strict = list(prompt_parts) + [
                "Return ONLY valid JSON matching the schema exactly. No prose."
            ]

            def _call_strict() -> object:
                return self.client.models.generate_content(
                    model=self.model,
                    contents=strict,
                    config=config,
                )

            resp = await asyncio.to_thread(_call_strict)
            parsed = getattr(resp, "parsed", None)
            if parsed is None:
                raise AIExtractionError("Gemini extraction failed after retry") from e
            return parsed

    async def extract_transactions(self, pdf_text: str, hint: dict) -> ExtractionResult:
        prompt = [
            EXTRACTION_SYSTEM,
            f"Hint: {json.dumps(hint, default=str)}",
            f"Statement text follows between <<< and >>>.\n<<<\n{pdf_text}\n>>>",
        ]
        result = await self._generate(prompt, ExtractionResult)
        return result  # type: ignore[return-value]

    async def categorize_transactions(
        self,
        transactions: Sequence[AIInputTransaction],
        categories: Sequence[str],
        language: str = "en",
    ) -> list[CategorizedTransaction]:
        if not transactions:
            return []
        cat_list = list(categories) if categories else CANONICAL_CATEGORIES
        prompt = [
            CATEGORIZATION_SYSTEM,
            language_directive(language),
            f"Categories: {json.dumps(cat_list)}",
            f"Transactions: {json.dumps([t.model_dump(mode='json') for t in transactions], default=str)}",
        ]
        result: CategorizationResult = await self._generate(prompt, CategorizationResult)  # type: ignore[assignment]
        return result.items

    async def generate_spending_forecast(
        self,
        transactions: Sequence[AIInputTransaction],
        period: str,
        language: str = "en",
    ) -> ForecastResult:
        prompt = [
            FORECAST_SYSTEM,
            language_directive(language),
            f"Period: {period}",
            f"Transactions: {json.dumps([t.model_dump(mode='json') for t in transactions], default=str)}",
        ]
        result = await self._generate(prompt, ForecastResult)
        return result  # type: ignore[return-value]

    async def generate_saving_recommendations(
        self,
        transactions: Sequence[AIInputTransaction],
        budgets: Sequence[BudgetSnapshot],
        goals: Sequence[GoalSnapshot],
        language: str = "en",
    ) -> list[Recommendation]:
        prompt = [
            RECOMMENDATIONS_SYSTEM,
            language_directive(language),
            f"Transactions: {json.dumps([t.model_dump(mode='json') for t in transactions], default=str)}",
            f"Budgets: {json.dumps([b.model_dump(mode='json') for b in budgets], default=str)}",
            f"Goals: {json.dumps([g.model_dump(mode='json') for g in goals], default=str)}",
        ]
        result: RecommendationList = await self._generate(prompt, RecommendationList)  # type: ignore[assignment]
        return result.items

    async def generate_monthly_report(
        self,
        month_data: dict,
        language: str = "en",
    ) -> MonthlyReport:
        prompt = [
            MONTHLY_REPORT_SYSTEM,
            language_directive(language),
            f"Month data (authoritative): {json.dumps(month_data, default=str)}",
        ]
        result = await self._generate(prompt, MonthlyReport)
        return result  # type: ignore[return-value]
