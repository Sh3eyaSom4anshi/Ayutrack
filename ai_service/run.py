"""Standalone entrypoint for running the AyuTrack FastAPI AI service."""

import sys
from pathlib import Path
import uvicorn

# Ensure repository root is on sys.path so `ai_engine` and `ai_service` resolve cleanly
REPO_ROOT = Path(__file__).resolve().parent.parent
if str(REPO_ROOT) not in sys.path:
    sys.path.insert(0, str(REPO_ROOT))

from ai_service.app.core.config import get_settings  # noqa: E402


if __name__ == "__main__":
    settings = get_settings()
    uvicorn.run(
        "ai_service.app.main:app",
        host=settings.host,
        port=settings.port,
        reload=False,
        log_level=settings.log_level.lower(),
    )
