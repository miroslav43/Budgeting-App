"""Choose the AI provider implementation based on the AI_PROVIDER env var."""
from __future__ import annotations

from functools import lru_cache

from app.config import get_settings
from app.services.ai.base import AIProvider
from app.utils.errors import AIProviderConfigError


@lru_cache(maxsize=1)
def get_ai_provider() -> AIProvider:
    """Resolve the configured AI provider singleton."""
    s = get_settings()
    match s.ai_provider.lower():
        case "openrouter":
            from app.services.ai.openrouter_provider import OpenRouterProvider

            if not s.openrouter_api_key:
                raise AIProviderConfigError("OPENROUTER_API_KEY missing")
            return OpenRouterProvider()
        case "openai":
            from app.services.ai.openai_provider import OpenAIProvider

            if not s.openai_api_key:
                raise AIProviderConfigError("OPENAI_API_KEY missing")
            return OpenAIProvider()
        case "gemini":
            from app.services.ai.gemini_provider import GeminiProvider

            if not s.gemini_api_key:
                raise AIProviderConfigError("GEMINI_API_KEY missing")
            return GeminiProvider()
        case other:
            raise AIProviderConfigError(f"Unknown AI_PROVIDER: {other}")
