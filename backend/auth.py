import os
from typing import Optional

import jwt
from fastapi import HTTPException, Request
from pydantic import BaseModel

FIREBASE_JWKS_URL = (
    "https://www.googleapis.com/service_accounts/v1/jwk/"
    "securetoken@system.gserviceaccount.com"
)

_jwks_client: Optional[jwt.PyJWKClient] = None


def get_jwks_client() -> jwt.PyJWKClient:
    global _jwks_client
    if _jwks_client is None:
        _jwks_client = jwt.PyJWKClient(FIREBASE_JWKS_URL, cache_keys=True)
    return _jwks_client


class AuthenticatedOperator(BaseModel):
    uid: str
    email: Optional[str] = None
    name: Optional[str] = None
    is_demo: bool = False
    raw_token: Optional[str] = None


def is_evaluator_demo_allowed() -> bool:
    is_cloud = (
        os.getenv("RENDER", "").strip().lower() == "true"
        or os.getenv("VERCEL", "").strip() == "1"
    )
    env = os.getenv("AETHER_ENV", "development").strip().lower()
    allow_demo = os.getenv("ALLOW_EVALUATOR_DEMO", "true").strip().lower() == "true"
    return (not is_cloud) and env != "production" and allow_demo


def verify_firebase_id_token(token: str, project_id: str) -> AuthenticatedOperator:
    """
    Verifies a Firebase Authentication ID token (RS256 JWT) against Google's public JWKS.
    Validates signature, audience (project_id), issuer, expiration, and subject.
    """
    if not project_id:
        raise HTTPException(
            status_code=503,
            detail="Firebase authentication is not configured on the server.",
        )
    try:
        signing_key = get_jwks_client().get_signing_key_from_jwt(token)
        payload = jwt.decode(
            token,
            signing_key.key,
            algorithms=["RS256"],
            audience=project_id,
            issuer=f"https://securetoken.google.com/{project_id}",
            options={"require": ["exp", "iat", "sub"]},
        )
        sub = str(payload.get("sub", "")).strip()
        if not sub:
            raise HTTPException(status_code=401, detail="Invalid token subject.")

        return AuthenticatedOperator(
            uid=sub,
            email=payload.get("email"),
            name=payload.get("name") or payload.get("email") or "AETHER Operator",
            is_demo=False,
            raw_token=token,
        )
    except jwt.ExpiredSignatureError:
        raise HTTPException(status_code=401, detail="Session expired. Please sign in again.")
    except jwt.InvalidTokenError:
        raise HTTPException(status_code=401, detail="Invalid authentication token.")
    except HTTPException:
        raise
    except Exception:
        raise HTTPException(
            status_code=401,
            detail="Unable to verify authentication token.",
        )


async def require_operator_auth(request: Request) -> AuthenticatedOperator:
    """
    Enforces operator authentication on sensitive backend endpoints.
    - Accepts valid Firebase ID token in `Authorization: Bearer <token>`.
    - Accepts `X-Aether-Demo: true` ONLY in local dev (VERCEL != 1 and AETHER_ENV != production).
    """
    auth_header = request.headers.get("Authorization", "").strip()
    if auth_header:
        if not auth_header.startswith("Bearer "):
            raise HTTPException(status_code=401, detail="Malformed Authorization header.")
        token = auth_header[7:].strip()
        if not token:
            raise HTTPException(status_code=401, detail="Empty bearer token.")
        project_id = os.getenv("FIREBASE_PROJECT_ID", "").strip()
        return verify_firebase_id_token(token, project_id)

    demo_header = request.headers.get("X-Aether-Demo", "").strip().lower()
    if demo_header == "true" and is_evaluator_demo_allowed():
        return AuthenticatedOperator(
            uid="evaluator-demo",
            email="evaluator@aether.local",
            name="Evaluator Demo",
            is_demo=True,
            raw_token=None,
        )

    raise HTTPException(
        status_code=401,
        detail="Authentication required. Continue with Google to access AETHER operations.",
    )
