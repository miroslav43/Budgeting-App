"""CSV bank-statement parsing (deterministic, no AI).

`detect_parser` sniffs the uploaded bytes and returns a concrete parser, or None
when no registered parser recognises the file.
"""
from app.services.csv.base import ParsedStatement, ParsedTransaction
from app.services.csv.detector import detect_parser

__all__ = ["ParsedStatement", "ParsedTransaction", "detect_parser"]
