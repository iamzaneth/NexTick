from dataclasses import dataclass
from datetime import datetime
from decimal import Decimal

INTERVAL = "1m"


@dataclass(frozen=True)
class CandleRow:
    """Canonical in-memory representation of one closed candle row."""

    symbol: str
    interval: str
    timestamp: datetime
    open: Decimal
    high: Decimal
    low: Decimal
    close: Decimal
    volume: Decimal


@dataclass(frozen=True)
class ReconciliationResult:
    """Summary of one startup reconciliation run fenced at one cutover."""

    symbols: list[str]
    interval: str
    start: datetime
    end: datetime
    expected_count: int
    dry_run: bool
    ranges: list["SymbolReconciliationRange"]


@dataclass(frozen=True)
class SymbolReconciliationRange:
    """One symbol's independently selected startup fetch range."""

    symbol: str
    start: datetime | None
    end: datetime
    watermark: datetime | None
    bootstrap: bool
    expected_count: int
