"""AI insight generator — wraps deterministic analytics with AI prose."""
from app.services.insights.generator import (
    generate_forecast_insight,
    generate_recommendation_insights,
)

__all__ = ["generate_forecast_insight", "generate_recommendation_insights"]
