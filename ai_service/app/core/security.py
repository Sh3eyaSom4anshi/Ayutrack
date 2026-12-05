"""Internal service-to-service Bearer token verification and Request ID propagation."""

import hmac
from fastapi import Depends, HTTPException, Request, status
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer

from ai_service.app.core.config import Settings, get_settings

bearer_scheme = HTTPBearer(auto_error=False)


def verify_internal_service_token(
    request: Request,
    credentials: HTTPAuthorizationCredentials = Depends(bearer_scheme),
    settings: Settings = Depends(get_settings),
) -> str:
    if credentials is None or credentials.scheme.lower() != "bearer":
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Missing or invalid internal service Authorization Bearer header",
        )
    expected = settings.internal_service_token
    if not expected or not hmac.compare_digest(credentials.credentials.strip(), expected.strip()):
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Invalid internal service token",
        )
    return getattr(request.state, "request_id", "")
