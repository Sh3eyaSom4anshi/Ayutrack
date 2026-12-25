"""Configuration for AyuTrack FastAPI AI Service."""

from functools import lru_cache
import os
from pathlib import Path
from dotenv import load_dotenv

REPO_ROOT = Path(__file__).resolve().parents[3]
load_dotenv(REPO_ROOT / ".env", override=False)


class Settings:
    def __init__(self) -> None:
        self.app_name: str = "AyuTrack FastAPI AI Service"
        self.app_version: str = "1.0.0"
        self.host: str = os.getenv("AI_SERVICE_HOST", "0.0.0.0")
        self.port: int = int(os.getenv("AI_SERVICE_PORT", "8000"))
        self.log_level: str = os.getenv("AI_SERVICE_LOG_LEVEL", "INFO")
        self.internal_service_token: str = os.getenv(
            "AI_INTERNAL_SERVICE_TOKEN",
            "ayutrack-dev-internal-token-override",
        )
        self.repo_root: Path = REPO_ROOT
        self.ai_engine_models_dir: Path = REPO_ROOT / "ai_engine" / "models"


@lru_cache
def get_settings() -> Settings:
    return Settings()
