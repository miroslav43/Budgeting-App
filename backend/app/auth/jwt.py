"""Verify Supabase JWTs against the project's JWKS endpoint (asymmetric, current default)
with HS256 fallback for legacy projects."""
from __future__ import annotations

from functools import lru_cache

import jwt as pyjwt
from fastapi import Depends, HTTPException, status
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer
from jwt import PyJWKClient
from pydantic import BaseModel

from app.config import get_settings

_bearer = HTTPBearer(auto_error=True)


class CurrentUser(BaseModel):
    """Resolved from a verified Supabase access token."""

    id: str
    email: str | None = None
    jwt: str
    role: str = "authenticated"


@lru_cache(maxsize=1)
def _jwk_client() -> PyJWKClient:
    s = get_settings()
    return PyJWKClient(
        f"{s.supabase_url}/auth/v1/.well-known/jwks.json",
        cache_keys=True,
        lifespan=3600,
    )


def get_current_user(
    creds: HTTPAuthorizationCredentials = Depends(_bearer),
) -> CurrentUser:
    """Verify the bearer JWT and return the current user.

    Tries asymmetric verification (RS256/ES256) via JWKS first; falls back to
    HS256 with SUPABASE_JWT_SECRET for legacy projects.
    """
    s = get_settings()
    token = creds.credentials
    try:
        payload: dict = {}
        try:
            signing_key = _jwk_client().get_signing_key_from_jwt(token).key
            payload = pyjwt.decode(
                token,
                signing_key,
                algorithms=["RS256", "ES256"],
                audience="authenticated",
                options={"require": ["exp", "sub", "aud"]},
            )
        except Exception:
            if not s.supabase_jwt_secret:
                raise
            payload = pyjwt.decode(
                token,
                s.supabase_jwt_secret,
                algorithms=["HS256"],
                audience="authenticated",
                options={"require": ["exp", "sub"]},
            )
    except pyjwt.ExpiredSignatureError as e:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Token expired",
        ) from e
    except pyjwt.InvalidTokenError as e:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail=f"Invalid token: {e}",
        ) from e

    return CurrentUser(
        id=payload["sub"],
        email=payload.get("email"),
        jwt=token,
        role=payload.get("role", "authenticated"),
    )
