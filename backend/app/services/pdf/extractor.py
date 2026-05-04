"""PDF text extraction. Default impl uses pypdf (BSD-3, license-clean)."""
from __future__ import annotations

from io import BytesIO
from typing import Protocol

from loguru import logger
from pypdf import PdfReader


class PDFExtractor(Protocol):
    """Strategy interface so we can swap in PyMuPDF post-MVP if Artifex license bought."""

    def extract_text(self, pdf_bytes: bytes) -> str: ...
    def is_scanned(self, pdf_bytes: bytes) -> bool: ...
    def page_count(self, pdf_bytes: bytes) -> int: ...


class PypdfExtractor:
    """Default extractor — pure-Python, BSD-3. ~3.5 s/doc on Romanian bank PDFs.

    Romanian banks (BCR, BT, ING, Raiffeisen) and Revolut all export real text PDFs;
    pypdf handles them well enough for AI parsing downstream.
    """

    def extract_text(self, pdf_bytes: bytes) -> str:
        reader = PdfReader(BytesIO(pdf_bytes))
        chunks: list[str] = []
        for page in reader.pages:
            try:
                txt = page.extract_text() or ""
            except Exception as e:  # noqa: BLE001 — pypdf occasionally throws on edge cases
                logger.warning("pypdf extract_text raised on page: {}", e)
                txt = ""
            chunks.append(txt)
        return "\n".join(chunks)

    def is_scanned(self, pdf_bytes: bytes) -> bool:
        """Heuristic: fewer than 40 alphanumeric chars per page = likely scanned image-PDF."""
        reader = PdfReader(BytesIO(pdf_bytes))
        n_pages = max(len(reader.pages), 1)
        text = self.extract_text(pdf_bytes)
        alnum = sum(1 for c in text if c.isalnum())
        return (alnum / n_pages) < 40

    def page_count(self, pdf_bytes: bytes) -> int:
        reader = PdfReader(BytesIO(pdf_bytes))
        return len(reader.pages)
