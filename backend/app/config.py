"""Application configuration loaded from .env via pydantic-settings."""
from functools import lru_cache
from pathlib import Path

from pydantic_settings import BaseSettings, SettingsConfigDict


# Load the single .env at the repository root (one level above backend/).
_ENV_FILE = Path(__file__).resolve().parents[2] / ".env"


class Settings(BaseSettings):
    model_config = SettingsConfigDict(
        env_file=str(_ENV_FILE),
        env_file_encoding="utf-8",
        extra="ignore",
        case_sensitive=False,
    )

    env: str = "dev"
    app_name: str = "AI Personal Finance Dashboard"
    backend_url: str = "http://localhost:8000"
    frontend_url: str = "http://localhost:3000"

    # Supabase
    supabase_url: str
    supabase_anon_key: str
    supabase_service_role_key: str
    supabase_jwt_secret: str | None = None
    supabase_storage_bucket: str = "bank-statements"

    # AI
    ai_provider: str = "openrouter"  # openrouter | openai | gemini
    ai_model: str = "openai/gpt-4o-mini"
    ai_model_openai: str = "gpt-4o-mini"
    ai_model_gemini: str = "gemini-2.5-flash"
    openrouter_api_key: str | None = None
    openai_api_key: str | None = None
    gemini_api_key: str | None = None

    # Upload + processing
    max_upload_size_mb: int = 10
    upload_tmp_dir: str = "./tmp_uploads"
    statement_processing_timeout_min: int = 10
    bg_concurrency_limit: int = 3


@lru_cache(maxsize=1)
def get_settings() -> Settings:
    return Settings()  # type: ignore[call-arg]
