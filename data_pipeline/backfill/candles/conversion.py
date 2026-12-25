from datetime import datetime, timezone
from decimal import Decimal, InvalidOperation


def to_questdb_timestamp(value: datetime) -> str:
    """Format a UTC timestamp for QuestDB's PostgreSQL wire protocol."""

    return value.astimezone(timezone.utc).strftime("%Y-%m-%d %H:%M:%S")


def normalize_db_timestamp(value) -> datetime:
    """Normalize a QuestDB timestamp value into a timezone-aware UTC datetime."""

    if isinstance(value, datetime):
        timestamp = value
    else:
        timestamp = datetime.fromisoformat(str(value).replace("Z", "+00:00"))

    if timestamp.tzinfo is None:
        return timestamp.replace(tzinfo=timezone.utc)
    return timestamp.astimezone(timezone.utc)


def decimal_from_api(value, field_name: str) -> Decimal:
    """Convert a Binance numeric string into Decimal for validation."""

    try:
        return Decimal(str(value))
    except (InvalidOperation, ValueError) as exc:
        raise ValueError(f"Invalid Binance {field_name}: {value}") from exc


def decimal_from_db(value) -> Decimal:
    """Convert a QuestDB numeric value into Decimal for comparison."""

    return Decimal(str(value))
