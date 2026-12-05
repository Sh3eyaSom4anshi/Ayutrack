"""FastAPI route dependencies."""

from fastapi import Depends
from ai_service.app.core.security import verify_internal_service_token

require_internal_auth = Depends(verify_internal_service_token)
