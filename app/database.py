import os
from pathlib import Path
from typing import Any

try:
    from dotenv import load_dotenv
except Exception:
    def load_dotenv(*_args: object, **_kwargs: object) -> bool:
        return False


PROJECT_ROOT = Path(__file__).resolve().parents[1]
ENV_FILE = PROJECT_ROOT / ".env"
ENV_EXAMPLE_FILE = PROJECT_ROOT / ".env.example"
ENV_SOURCE = ENV_EXAMPLE_FILE

if ENV_FILE.is_file():
    load_dotenv(ENV_FILE)
    ENV_SOURCE = ENV_FILE
else:
    load_dotenv(ENV_EXAMPLE_FILE)

SUPABASE_URL = os.getenv("SUPABASE_URL", "").rstrip("/")
SUPABASE_KEY = os.getenv("SUPABASE_KEY", "")
TABLE = os.getenv("SUPABASE_TABLE", "predictions")


def _ensure_configured() -> None:
    if not SUPABASE_URL or not SUPABASE_KEY:
        raise ValueError(
            f"Missing SUPABASE_URL or SUPABASE_KEY in {ENV_SOURCE.name}."
        )


def _headers() -> dict[str, str]:
    return {
        "apikey": SUPABASE_KEY,
        "Authorization": f"Bearer {SUPABASE_KEY}",
    }


def fetch_predictions() -> list[dict[str, Any]]:
    _ensure_configured()
    import requests

    url = f"{SUPABASE_URL}/rest/v1/{TABLE}?select=*"
    response = requests.get(url, headers=_headers(), timeout=30)
    response.raise_for_status()

    data = response.json()
    if not isinstance(data, list):
        raise ValueError("Supabase predictions response must be a list.")

    return data


def insert_prediction(data: dict[str, Any]) -> bool:
    _ensure_configured()
    import requests

    url = f"{SUPABASE_URL}/rest/v1/{TABLE}"
    headers = {
        **_headers(),
        "Content-Type": "application/json",
        "Prefer": "return=minimal",
    }

    response = requests.post(url, json=data, headers=headers, timeout=30)
    response.raise_for_status()
    return True
