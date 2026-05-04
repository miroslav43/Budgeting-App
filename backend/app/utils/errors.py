"""Domain errors raised by services."""
from __future__ import annotations


class AppError(Exception):
    """Base class for application-layer errors."""

    def __init__(self, message: str, *, code: str = "app_error"):
        super().__init__(message)
        self.code = code


class StatementNotFoundError(AppError):
    def __init__(self, statement_id: str):
        super().__init__(f"Statement {statement_id} not found", code="statement_not_found")


class StatementProcessingError(AppError):
    def __init__(self, message: str):
        super().__init__(message, code="statement_processing_error")


class AIExtractionError(AppError):
    def __init__(self, message: str):
        super().__init__(message, code="ai_extraction_error")


class AIProviderConfigError(AppError):
    def __init__(self, message: str):
        super().__init__(message, code="ai_provider_config_error")


class OCRRequiredError(AppError):
    """Raised when a PDF has no extractable text and OCR is needed."""

    def __init__(self, message: str = "OCR not yet available"):
        super().__init__(message, code="ocr_required")


class UnsupportedFileError(AppError):
    def __init__(self, message: str):
        super().__init__(message, code="unsupported_file")
