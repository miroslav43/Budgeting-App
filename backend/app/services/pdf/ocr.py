"""OCR provider stub. Real Tesseract impl is post-MVP."""
from __future__ import annotations

from typing import Protocol

from app.utils.errors import OCRRequiredError


class OCRProvider(Protocol):
    """OCR strategy. Default implementation raises so the orchestrator marks
    the statement as `requires_ocr` and surfaces a friendly UI message."""

    def extract_text(self, pdf_bytes: bytes) -> str: ...


class StubOCRProvider:
    """MVP placeholder — always raises OCRRequiredError so the pipeline can
    flag the statement and surface 'OCR coming soon' to the user."""

    def extract_text(self, pdf_bytes: bytes) -> str:
        raise OCRRequiredError("OCR not yet available — please upload a text-PDF statement")


# Post-MVP placeholder — uncomment + install poppler/tesseract + tesseract-ocr-ron
# class TesseractOCRProvider:
#     def __init__(self, lang: str = "ron+eng"):
#         self.lang = lang
#
#     def extract_text(self, pdf_bytes: bytes) -> str:
#         from pdf2image import convert_from_bytes  # poppler required
#         import pytesseract
#         imgs = convert_from_bytes(pdf_bytes, dpi=300)
#         return "\n".join(pytesseract.image_to_string(im, lang=self.lang) for im in imgs)
