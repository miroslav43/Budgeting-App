"""OpenAI direct provider — same SDK, no base_url override."""
from __future__ import annotations

from openai import AsyncOpenAI

from app.config import get_settings
from app.services.ai.openrouter_provider import _OpenAICompatibleProvider


class OpenAIProvider(_OpenAICompatibleProvider):
    """OpenAI direct — uses platform.openai.com."""

    def __init__(self) -> None:
        s = get_settings()
        self.client = AsyncOpenAI(api_key=s.openai_api_key)
        self.model = s.ai_model_openai
