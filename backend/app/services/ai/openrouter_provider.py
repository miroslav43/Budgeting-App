"""OpenRouter provider — uses the openai Python SDK against OpenRouter base URL.

OpenRouter is OpenAI-API-compatible. We use the async client and
`chat.completions.parse(response_format=PydanticModel)` for structured output.
On parse failure we retry once with a stricter system message (per plan §10.6).
"""
from __future__ import annotations

import json
from collections.abc import Sequence
from typing import Any

from loguru import logger
from openai import AsyncOpenAI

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


class _OpenAICompatibleProvider(AIProvider):
    """Shared logic between OpenRouter and OpenAI-direct: `chat.completions.parse`
    with single-retry on parse failure."""

    client: AsyncOpenAI
    model: str

    async def _parse(self, messages: list[dict], schema: type[Any]) -> Any:
        try:
            r = await self.client.chat.completions.parse(
                model=self.model,
                messages=messages,
                response_format=schema,
                temperature=0,
            )
            parsed = r.choices[0].message.parsed
            if parsed is None:
                refusal = r.choices[0].message.refusal or "no parsed output"
                raise ValueError(refusal)
            return parsed
        except Exception as first_err:  # noqa: BLE001
            logger.warning("AI parse failed once, retrying strict: {}", first_err)
            messages2 = messages + [
                {
                    "role": "system",
                    "content": (
                        "Your previous output failed schema validation. "
                        "Return ONLY valid JSON matching the schema exactly. No prose."
                    ),
                }
            ]
            r = await self.client.chat.completions.parse(
                model=self.model,
                messages=messages2,
                response_format=schema,
                temperature=0,
            )
            parsed = r.choices[0].message.parsed
            if parsed is None:
                raise AIExtractionError("AI extraction failed after retry") from first_err
            return parsed

    # ------------ AIProvider methods --------------------------------------------

    async def extract_transactions(self, pdf_text: str, hint: dict) -> ExtractionResult:
        messages = [
            {"role": "system", "content": EXTRACTION_SYSTEM},
            {
                "role": "user",
                "content": (
                    f"Hint: {json.dumps(hint, default=str)}\n\n"
                    f"Statement text follows between <<< and >>>.\n<<<\n{pdf_text}\n>>>"
                ),
            },
        ]
        return await self._parse(messages, ExtractionResult)

    async def categorize_transactions(
        self,
        transactions: Sequence[AIInputTransaction],
        categories: Sequence[str],
        language: str = "en",
    ) -> list[CategorizedTransaction]:
        if not transactions:
            return []
        cat_list = list(categories) if categories else CANONICAL_CATEGORIES
        payload = [t.model_dump(mode="json") for t in transactions]
        messages = [
            {"role": "system", "content": CATEGORIZATION_SYSTEM},
            {
                "role": "user",
                "content": (
                    f"{language_directive(language)}\n"
                    f"Categories: {json.dumps(cat_list)}\n"
                    f"Transactions: {json.dumps(payload, default=str)}"
                ),
            },
        ]
        result: CategorizationResult = await self._parse(messages, CategorizationResult)
        return result.items

    async def generate_spending_forecast(
        self,
        transactions: Sequence[AIInputTransaction],
        period: str,
        language: str = "en",
    ) -> ForecastResult:
        payload = [t.model_dump(mode="json") for t in transactions]
        messages = [
            {"role": "system", "content": FORECAST_SYSTEM},
            {
                "role": "user",
                "content": (
                    f"{language_directive(language)}\n"
                    f"Period: {period}\n"
                    f"Transactions: {json.dumps(payload, default=str)}"
                ),
            },
        ]
        return await self._parse(messages, ForecastResult)

    async def generate_saving_recommendations(
        self,
        transactions: Sequence[AIInputTransaction],
        budgets: Sequence[BudgetSnapshot],
        goals: Sequence[GoalSnapshot],
        language: str = "en",
    ) -> list[Recommendation]:
        messages = [
            {"role": "system", "content": RECOMMENDATIONS_SYSTEM},
            {
                "role": "user",
                "content": (
                    f"{language_directive(language)}\n"
                    f"Transactions: {json.dumps([t.model_dump(mode='json') for t in transactions], default=str)}\n"
                    f"Budgets: {json.dumps([b.model_dump(mode='json') for b in budgets], default=str)}\n"
                    f"Goals: {json.dumps([g.model_dump(mode='json') for g in goals], default=str)}"
                ),
            },
        ]
        result: RecommendationList = await self._parse(messages, RecommendationList)
        return result.items

    async def generate_monthly_report(
        self,
        month_data: dict,
        language: str = "en",
    ) -> MonthlyReport:
        messages = [
            {"role": "system", "content": MONTHLY_REPORT_SYSTEM},
            {
                "role": "user",
                "content": (
                    f"{language_directive(language)}\n"
                    f"Month data (authoritative): {json.dumps(month_data, default=str)}"
                ),
            },
        ]
        return await self._parse(messages, MonthlyReport)


class OpenRouterProvider(_OpenAICompatibleProvider):
    """Default provider — points the OpenAI SDK at OpenRouter."""

    def __init__(self) -> None:
        s = get_settings()
        self.client = AsyncOpenAI(
            base_url="https://openrouter.ai/api/v1",
            api_key=s.openrouter_api_key,
            default_headers={
                # Recommended for OpenRouter analytics + better rate-limit treatment.
                "HTTP-Referer": s.frontend_url,
                "X-Title": s.app_name,
            },
        )
        self.model = s.ai_model
