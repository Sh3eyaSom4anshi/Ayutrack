"""Internal service-to-service Bearer token verification and Request ID propagation."""

import hmac
import logging
from fastapi import Depends, HTTPException, Request, status
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer

from ai_service.app.core.config import Settings, get_settings

logger = logging.getLogger("ai_service.auth")
bearer_scheme = HTTPBearer(auto_error=False)


def verify_internal_service_token(
    request: Request,
    credentials: HTTPAuthorizationCredentials = Depends(bearer_scheme),
    settings: Settings = Depends(get_settings),
) -> str:
    request_id = getattr(request.state, "request_id", "")
    path = request.url.path

    if credentials is None:
        logger.warning(
            "Internal AI auth rejected (missing Authorization header) [request_id=%s, path=%s]",
            request_id,
            path,
        )
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Missing internal service Authorization Bearer header",
        )

    if credentials.scheme.lower() != "bearer":
        logger.warning(
            "Internal AI auth rejected (unsupported auth scheme '%s') [request_id=%s, path=%s]",
            credentials.scheme,
            request_id,
            path,
        )
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid internal service Authorization scheme; expected Bearer",
        )

    expected = (settings.internal_service_token or "").strip()
    provided = (credentials.credentials or "").strip()

    if not expected:
        logger.error(
            "Internal AI auth misconfigured: AI_INTERNAL_SERVICE_TOKEN is empty [request_id=%s, path=%s]",
            request_id,
            path,
        )
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Internal service token is not configured on AI service",
        )

    if not provided:
        logger.warning(
            "Internal AI auth rejected (empty Bearer token) [request_id=%s, path=%s]",
            request_id,
            path,
        )
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Empty internal service Bearer token",
        )

    if not hmac.compare_digest(provided, expected):
        logger.warning(
            "Internal AI auth rejected (token mismatch: provided_len=%d, expected_len=%d) [request_id=%s, path=%s]",
            len(provided),
            len(expected),
            request_id,
            path,
        )
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Invalid internal service token",
        )

    return request_id
