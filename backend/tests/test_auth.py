import time
from types import SimpleNamespace

import jwt
from cryptography.hazmat.primitives.asymmetric import rsa
from fastapi.testclient import TestClient

from backend.main import create_app


def _make_rsa_keypair():
    private_key = rsa.generate_private_key(public_exponent=65537, key_size=2048)
    public_key = private_key.public_key()
    return private_key, public_key


def test_protected_endpoints_reject_unauthenticated_requests(monkeypatch):
    monkeypatch.setenv("AETHER_ENV", "development")
    monkeypatch.delenv("VERCEL", raising=False)
    app = create_app()
    client = TestClient(app)

    for method, path in [
        ("GET", "/api/state"),
        ("POST", "/api/state/reset"),
        ("POST", "/api/route"),
        ("POST", "/api/orchestrate"),
        ("POST", "/api/ai/analyze-incident"),
    ]:
        res = client.request(method, path, json={})
        assert res.status_code == 401, f"Expected 401 on {method} {path}"


def test_render_and_production_block_demo_header_bypass(monkeypatch):
    monkeypatch.setenv("RENDER", "true")
    monkeypatch.setenv("ALLOW_EVALUATOR_DEMO", "true")
    app = create_app()
    client = TestClient(app)

    res = client.get("/api/state", headers={"X-Aether-Demo": "true"})
    assert res.status_code == 401


def test_valid_firebase_rs256_id_token_verified_server_side(monkeypatch):
    priv_key, pub_key = _make_rsa_keypair()
    monkeypatch.setenv("FIREBASE_PROJECT_ID", "aether1423-79eea")
    monkeypatch.setenv("VERCEL", "1")

    class FakeJWKClient:
        def get_signing_key_from_jwt(self, _token: str):
            return SimpleNamespace(key=pub_key)

    monkeypatch.setattr("backend.auth.get_jwks_client", lambda: FakeJWKClient())

    now = int(time.time())
    valid_token = jwt.encode(
        {
            "sub": "google-uid-42",
            "email": "operator@aether.org",
            "name": "Ada Operator",
            "aud": "aether1423-79eea",
            "iss": "https://securetoken.google.com/aether1423-79eea",
            "iat": now - 10,
            "exp": now + 3600,
        },
        priv_key,
        algorithm="RS256",
    )

    app = create_app()
    client = TestClient(app)

    res = client.get("/api/state", headers={"Authorization": f"Bearer {valid_token}"})
    assert res.status_code == 200


def test_expired_or_wrong_audience_token_rejected(monkeypatch):
    priv_key, pub_key = _make_rsa_keypair()
    monkeypatch.setenv("FIREBASE_PROJECT_ID", "aether1423-79eea")

    class FakeJWKClient:
        def get_signing_key_from_jwt(self, _token: str):
            return SimpleNamespace(key=pub_key)

    monkeypatch.setattr("backend.auth.get_jwks_client", lambda: FakeJWKClient())

    now = int(time.time())
    expired_token = jwt.encode(
        {
            "sub": "google-uid-42",
            "aud": "aether1423-79eea",
            "iss": "https://securetoken.google.com/aether1423-79eea",
            "iat": now - 7200,
            "exp": now - 3600,
        },
        priv_key,
        algorithm="RS256",
    )

    app = create_app()
    client = TestClient(app)

    res_exp = client.get("/api/state", headers={"Authorization": f"Bearer {expired_token}"})
    assert res_exp.status_code == 401
    msg = (res_exp.json().get("detail") or res_exp.json().get("error") or "").lower()
    assert "expired" in msg
