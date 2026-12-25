from pathlib import Path

from dotenv import load_dotenv


def load_environment() -> None:
    """Keep injected variables first, then shared and pipeline settings."""
    pipeline = Path(__file__).resolve().parents[1]
    load_dotenv(pipeline.parent / ".env")
    load_dotenv(pipeline / ".env")
