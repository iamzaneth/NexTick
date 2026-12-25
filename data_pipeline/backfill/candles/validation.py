from datetime import datetime, timedelta, timezone
from decimal import Decimal

from data_pipeline.backfill.candles.models import INTERVAL, CandleRow


def is_valid_candle_row(row: CandleRow) -> bool:
    """Return whether a candle row has sane OHLCV values."""

    return (
        all(value.is_finite() for value in (row.open, row.high, row.low, row.close, row.volume))
        and row.open > 0
        and row.high > 0
        and row.low > 0
        and row.close > 0
        and row.volume >= 0
        and row.high >= max(row.open, row.close)
        and row.low <= min(row.open, row.close)
        and row.high >= row.low
    )


def validate_rows(rows: list[CandleRow], symbol: str, start: datetime, end: datetime) -> None:
    """Validate that Binance returned a complete, continuous, sane candle set."""

    expected_count = int((end - start).total_seconds() // 60)
    if len(rows) != expected_count:
        raise ValueError(f"{symbol}: expected {expected_count} Binance candles, got {len(rows)}")

    seen = set()
    expected_timestamp = start
    for row in rows:
        if row.symbol != symbol or row.interval != INTERVAL:
            raise ValueError(f"{symbol}: invalid row identity: {row}")

        if row.timestamp in seen:
            raise ValueError(f"{symbol}: duplicate Binance candle at {row.timestamp.isoformat()}")
        seen.add(row.timestamp)

        if row.timestamp != expected_timestamp:
            raise ValueError(
                f"{symbol}: expected candle at {expected_timestamp.isoformat()}, "
                f"got {row.timestamp.isoformat()}"
            )

        if not is_valid_candle_row(row):
            raise ValueError(f"{symbol}: invalid OHLCV at {row.timestamp.isoformat()}")

        expected_timestamp += timedelta(minutes=1)


def is_minute_timestamp(timestamp: datetime) -> bool:
    """Return whether a timestamp can identify a canonical UTC 1m candle."""

    timestamp = timestamp.astimezone(timezone.utc)
    return timestamp.second == 0 and timestamp.microsecond == 0


def rows_match(actual_row: CandleRow, expected_row: CandleRow, tolerance: Decimal) -> bool:
    """Return whether one DB row matches one Binance canonical row."""

    if actual_row.timestamp != expected_row.timestamp:
        return False

    comparisons = (
        (actual_row.open, expected_row.open),
        (actual_row.high, expected_row.high),
        (actual_row.low, expected_row.low),
        (actual_row.close, expected_row.close),
        (actual_row.volume, expected_row.volume),
    )
    return all(
        abs(actual_value - expected_value) <= tolerance
        for actual_value, expected_value in comparisons
    )
