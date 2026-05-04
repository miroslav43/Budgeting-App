"""AI provider abstraction. Implementations: OpenRouter (default), OpenAI direct, Gemini."""
from app.services.ai.base import AIProvider
from app.services.ai.factory import get_ai_provider

__all__ = ["AIProvider", "get_ai_provider"]
