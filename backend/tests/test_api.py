from fastapi.testclient import TestClient

from backend.main import create_app

DEMO_HEADERS = {"X-Aether-Demo": "true"}


def test_health_and_fallback_mode(monkeypatch):
    monkeypatch.delenv("GEMINI_API_KEY", raising=False)
    app = create_app()
    client = TestClient(app)

    res = client.get("/api/health")
    assert res.status_code == 200
    body = res.json()
    assert body["status"] == "ok"
    assert body["service"] == "aether-fastapi"
    assert body["mode"] == "deterministic-fallback"
    assert res.headers["x-content-type-options"] == "nosniff"


def test_ai_analyze_incident_validation_and_fallback(monkeypatch):
    monkeypatch.delenv("GEMINI_API_KEY", raising=False)
    app = create_app()
    client = TestClient(app)

    bad = client.post(
        "/api/ai/analyze-incident",
        headers=DEMO_HEADERS,
        json={
            "title": "A",
            "locationName": "Bay",
            "type": "meteor",
            "severity": "critical",
            "affectedPopulation": -5,
        },
    )
    assert bad.status_code == 422

    good = client.post(
        "/api/ai/analyze-incident",
        headers=DEMO_HEADERS,
        json={
            "title": "Eastshore Flood Surge",
            "locationName": "Eastshore Basin",
            "type": "flood",
            "severity": "critical",
            "affectedPopulation": 3200,
        },
    )
    assert good.status_code == 200
    data = good.json()
    assert data["source"] == "deterministic-fallback"
    assert data["analysis"]["preferredVehicleType"] == "amphibious"


def test_route_endpoint_astar():
    app = create_app()
    client = TestClient(app)

    res = client.post(
        "/api/route",
        headers=DEMO_HEADERS,
        json={
            "origin": {"lat": 37.8044, "lng": -122.2712},
            "destination": {"lat": 37.7793, "lng": -122.4193},
            "provider": "astar",
        },
    )
    assert res.status_code == 200
    data = res.json()
    assert data["corridorMode"] == "road_graph"
    assert data["distanceKm"] > 0


def test_orchestrate_invalid_payload_returns_422():
    app = create_app()
    client = TestClient(app)
    res = client.post(
        "/api/orchestrate",
        headers=DEMO_HEADERS,
        json={
            "incident": {
                "title": "X",
                "locationName": "Nowhere",
                "type": "flood",
                "severity": "critical",
                "affectedPopulation": -10,
                "coordinates": {"lat": 199.0, "lng": 0.0},
            }
        },
    )
    assert res.status_code == 422


def test_gemini_429_rate_limit_falls_back_gracefully(monkeypatch):
    monkeypatch.setenv("GEMINI_API_KEY", "fake-test-key")

    class FakeResponse:
        status_code = 429

        def raise_for_status(self):
            raise RuntimeError("429")

    async def fake_post(*_args, **_kwargs):
        return FakeResponse()

    monkeypatch.setattr("httpx.AsyncClient.post", fake_post)
    app = create_app()
    client = TestClient(app)

    res = client.post(
        "/api/ai/analyze-incident",
        headers=DEMO_HEADERS,
        json={
            "title": "Harbor Surge",
            "locationName": "Harbor",
            "type": "flood",
            "severity": "high",
            "affectedPopulation": 1200,
        },
    )
    assert res.status_code == 200
    body = res.json()
    assert body["source"] == "deterministic-fallback"
    assert "rate limit" in (body.get("notice") or "").lower()


def test_gemini_valid_structured_response_when_configured(monkeypatch):
    monkeypatch.setenv("GEMINI_API_KEY", "valid-mock-key")

    class FakeOkResponse:
        status_code = 200

        def raise_for_status(self):
            return None

        def json(self):
            return {
                "candidates": [
                    {
                        "content": {
                            "parts": [
                                {
                                    "text": (
                                        '{"recommendedSeverity":"critical","priorityScore":96,'
                                        '"preferredVehicleType":"amphibious",'
                                        '"rationale":"Severe riverine flooding requires amphibious dispatch.",'
                                        '"tacticalNotes":["Prioritize potable water","Avoid low bridges"]}'
                                    )
                                }
                            ]
                        }
                    }
                ]
            }

    async def fake_post(*_args, **_kwargs):
        return FakeOkResponse()

    monkeypatch.setattr("httpx.AsyncClient.post", fake_post)
    app = create_app()
    client = TestClient(app)

    res = client.post(
        "/api/ai/analyze-incident",
        headers=DEMO_HEADERS,
        json={
            "title": "Eastshore Levee Breach",
            "locationName": "Eastshore",
            "type": "flood",
            "severity": "critical",
            "affectedPopulation": 3200,
        },
    )
    assert res.status_code == 200
    body = res.json()
    assert body["source"] == "gemini"
    assert body["analysis"]["priorityScore"] == 96


def test_gemini_invalid_credentials_falls_back_cleanly(monkeypatch):
    monkeypatch.setenv("GEMINI_API_KEY", "invalid-key")

    class FakeUnauthorizedResponse:
        status_code = 401

        def raise_for_status(self):
            raise RuntimeError("401 Unauthorized")

    async def fake_post(*_args, **_kwargs):
        return FakeUnauthorizedResponse()

    monkeypatch.setattr("httpx.AsyncClient.post", fake_post)
    app = create_app()
    client = TestClient(app)

    res = client.post(
        "/api/ai/analyze-incident",
        headers=DEMO_HEADERS,
        json={
            "title": "Quake Triage",
            "locationName": "Civic",
            "type": "earthquake",
            "severity": "high",
            "affectedPopulation": 1500,
        },
    )
    assert res.status_code == 200
    assert res.json()["source"] == "deterministic-fallback"


def test_cors_allows_configured_origin_and_omits_disallowed_origin(monkeypatch):
    monkeypatch.setenv("ALLOWED_ORIGIN", "https://aether-demo.netlify.app")
    app = create_app()
    client = TestClient(app)

    ok_res = client.get("/api/health", headers={"Origin": "https://aether-demo.netlify.app"})
    assert ok_res.headers.get("access-control-allow-origin") == "https://aether-demo.netlify.app"

    bad_res = client.get("/api/health", headers={"Origin": "https://evil.example.com"})
    assert bad_res.headers.get("access-control-allow-origin") is None
