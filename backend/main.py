import os
import time
from collections import defaultdict
from typing import Dict, List

from dotenv import load_dotenv
from fastapi import Depends, FastAPI, HTTPException, Query, Request
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse

from .ai_service import analyze_incident_with_gemini
from .auth import AuthenticatedOperator, is_evaluator_demo_allowed, require_operator_auth
from .db import get_database_adapter
from .models import IncidentInput, OrchestrateRequest, RouteRequest
from .orchestrator import run_orchestration
from .routing import find_safe_route
from .weather import fetch_weather_for_coordinates

load_dotenv()


def create_app() -> FastAPI:
    app = FastAPI(
        title="AETHER Autonomous Relief Swarm API",
        description="₹0 Open-Source FastAPI + Asyncio Multi-Agent Backend (Vercel Ready)",
        version="1.0.0",
    )

    allowed_origins = [
        o.strip()
        for o in os.getenv(
            "ALLOWED_ORIGIN", "http://localhost:5173,http://localhost:5174"
        ).split(",")
        if o.strip()
    ]

    app.add_middleware(
        CORSMiddleware,
        allow_origins=allowed_origins,
        allow_methods=["GET", "POST", "OPTIONS"],
        allow_headers=["Content-Type", "Authorization", "X-Aether-Demo"],
    )

    # Lightweight per-isolate sliding-window rate limiter (60 req/min/IP)
    rate_buckets: Dict[str, List[float]] = defaultdict(list)

    @app.middleware("http")
    async def security_and_rate_limit(request: Request, call_next):
        client_ip = request.client.host if request.client else "unknown"
        now = time.time()
        window = [ts for ts in rate_buckets[client_ip] if now - ts < 60.0]
        if len(window) >= 60:
            return JSONResponse(
                status_code=429,
                content={"error": "Too many requests. Please try again shortly."},
            )
        window.append(now)
        rate_buckets[client_ip] = window

        response = await call_next(request)
        response.headers["X-Content-Type-Options"] = "nosniff"
        response.headers["X-Frame-Options"] = "DENY"
        response.headers["Referrer-Policy"] = "strict-origin-when-cross-origin"
        return response

    db = get_database_adapter()

    @app.get("/api/health")
    async def health():
        gemini_configured = bool(os.getenv("GEMINI_API_KEY", "").strip())
        firebase_configured = bool(os.getenv("FIREBASE_PROJECT_ID", "").strip())
        return {
            "status": "ok",
            "service": "aether-fastapi",
            "runtime": "render-web-service" if os.getenv("RENDER") == "true" else "local-uvicorn",
            "geminiConfigured": gemini_configured,
            "firebaseAuthConfigured": firebase_configured,
            "evaluatorDemoAllowed": is_evaluator_demo_allowed(),
            "mode": "gemini" if gemini_configured else "deterministic-fallback",
            "database": db.backend_name,
            "routing": os.getenv("ROUTING_PROVIDER", "astar"),
            "weather": "open-meteo",
        }

    @app.post("/api/ai/analyze-incident")
    async def ai_analyze_incident(
        incident: IncidentInput,
        _operator: AuthenticatedOperator = Depends(require_operator_auth),
    ):
        return await analyze_incident_with_gemini(incident)

    @app.post("/api/orchestrate")
    async def orchestrate(
        req: OrchestrateRequest,
        operator: AuthenticatedOperator = Depends(require_operator_auth),
    ):
        return await run_orchestration(req, db, id_token=operator.raw_token)

    @app.post("/api/route")
    async def calculate_route(
        req: RouteRequest,
        _operator: AuthenticatedOperator = Depends(require_operator_auth),
    ):
        return find_safe_route(
            req.origin,
            req.destination,
            req.blockedCorridors,
            provider=req.provider,
        )

    @app.get("/api/weather")
    async def weather(
        lat: float = Query(37.785, ge=-90, le=90),
        lng: float = Query(-122.255, ge=-180, le=180),
    ):
        return await fetch_weather_for_coordinates(lat, lng)

    @app.get("/api/state")
    async def persisted_state(
        operator: AuthenticatedOperator = Depends(require_operator_auth),
    ):
        return await db.get_state(id_token=operator.raw_token)

    @app.post("/api/state/reset")
    async def reset_persisted_state(
        operator: AuthenticatedOperator = Depends(require_operator_auth),
    ):
        await db.reset_state(id_token=operator.raw_token)
        return {"status": "reset", "database": db.backend_name}

    @app.exception_handler(Exception)
    async def safe_exception_handler(_request: Request, exc: Exception):
        if isinstance(exc, HTTPException):
            return JSONResponse(status_code=exc.status_code, content={"error": exc.detail})
        return JSONResponse(
            status_code=500,
            content={"error": "Internal server error"},
        )

    return app


app = create_app()
