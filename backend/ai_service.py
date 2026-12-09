import json
import os
from typing import Optional

import httpx

from .models import AiAnalysisOutput, AiAnalyzeResponse, IncidentInput


def build_deterministic_fallback(
    incident: IncidentInput, notice: Optional[str] = None
) -> AiAnalyzeResponse:
    pop = incident.affectedPopulation
    if pop >= 2500:
        rec_sev = "critical"
    elif pop >= 1000 and incident.severity == "moderate":
        rec_sev = "high"
    else:
        rec_sev = incident.severity

    preferred = (
        "amphibious"
        if incident.type == "flood"
        else "drone"
        if incident.type == "cyclone"
        else "medical_heli"
    )
    base_score = 94 if rec_sev == "critical" else 78 if rec_sev == "high" else 55

    return AiAnalyzeResponse(
        source="deterministic-fallback",
        model="aether-deterministic-v1",
        notice=notice,
        analysis=AiAnalysisOutput(
            recommendedSeverity=rec_sev,
            priorityScore=min(100, base_score + min(5, pop // 1000)),
            preferredVehicleType=preferred,
            rationale=(
                f"Deterministic triage for {incident.type} at {incident.locationName}: "
                f"{pop:,} affected residents require {preferred.replace('_', ' ')} deployment."
            ),
            tacticalNotes=[
                f"Prioritize potable water ({pop * 2:,}L) and medical kits.",
                "Use A* hazard-avoidant corridors and validate vehicle payload limits.",
            ],
        ),
    )


async def analyze_incident_with_gemini(incident: IncidentInput) -> AiAnalyzeResponse:
    """
    Optional Google Gemini API free-tier reasoning service.
    Validates AI JSON output strictly via Pydantic before returning.
    Falls back cleanly to deterministic logic if key is missing, rate-limited, or invalid.
    """
    api_key = os.getenv("GEMINI_API_KEY", "").strip()
    if not api_key:
        return build_deterministic_fallback(
            incident, "GEMINI_API_KEY not configured; using verified deterministic fallback."
        )

    url = (
        "https://generativelanguage.googleapis.com/v1beta/models/"
        f"gemini-2.5-flash:generateContent?key={api_key}"
    )
    prompt = (
        "You are the AETHER Master Orchestrator for simulated disaster logistics. "
        "Return ONLY valid JSON matching: "
        '{"recommendedSeverity":"critical|high|moderate","priorityScore":1-100,'
        '"preferredVehicleType":"amphibious|drone|cargo_truck|medical_heli",'
        '"rationale":"concise 1-2 sentence explanation","tacticalNotes":["note 1","note 2"]}\n'
        f"Incident: {incident.model_dump_json()}"
    )

    payload = {
        "contents": [{"parts": [{"text": prompt}]}],
        "generationConfig": {"responseMimeType": "application/json", "temperature": 0.2},
    }

    try:
        async with httpx.AsyncClient(timeout=8.0) as client:
            resp = await client.post(url, json=payload)
            if resp.status_code == 429:
                return build_deterministic_fallback(
                    incident, "Gemini free-tier rate limit reached; using deterministic fallback."
                )
            resp.raise_for_status()
            data = resp.json()
            raw_text = (
                data.get("candidates", [{}])[0]
                .get("content", {})
                .get("parts", [{}])[0]
                .get("text", "")
            )
            parsed = json.loads(raw_text)
            validated = AiAnalysisOutput.model_validate(parsed)
            return AiAnalyzeResponse(
                source="gemini",
                model="gemini-2.5-flash",
                analysis=validated,
            )
    except Exception:
        return build_deterministic_fallback(
            incident, "Gemini API unavailable or output invalid; using deterministic fallback."
        )
