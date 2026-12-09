import time
from typing import Dict, Tuple

import httpx

from .models import WeatherSnapshot

# In-memory TTL cache (10 minutes) to minimize external Open-Meteo calls
_WEATHER_CACHE: Dict[str, Tuple[float, WeatherSnapshot]] = {}
_CACHE_TTL_SECONDS = 600.0


def clear_weather_cache() -> None:
    _WEATHER_CACHE.clear()


def _describe_wmo_code(code: int) -> str:
    if code in (95, 96, 99):
        return "Severe Thunderstorm"
    if code in (61, 63, 65, 80, 81, 82):
        return "Heavy Rain / Flood Risk"
    if code in (51, 53, 55):
        return "Light Drizzle"
    if code in (1, 2, 3):
        return "Partly Cloudy"
    return "Clear"


async def fetch_weather_for_coordinates(lat: float, lng: float) -> WeatherSnapshot:
    """
    Fetches current weather from the free Open-Meteo API (non-commercial, no API key).
    Uses a 10-minute cache and falls back cleanly if offline or rate-limited.
    """
    cache_key = f"{round(lat, 2)}:{round(lng, 2)}"
    now = time.time()

    if cache_key in _WEATHER_CACHE:
        ts, cached_val = _WEATHER_CACHE[cache_key]
        if now - ts < _CACHE_TTL_SECONDS:
            return cached_val.model_copy(update={"cached": True})

    url = "https://api.open-meteo.com/v1/forecast"
    params = {
        "latitude": lat,
        "longitude": lng,
        "current": "temperature_2m,precipitation,wind_speed_10m,weather_code",
    }

    try:
        async with httpx.AsyncClient(timeout=3.5) as client:
            resp = await client.get(url, params=params)
            resp.raise_for_status()
            data = resp.json().get("current", {})

            snapshot = WeatherSnapshot(
                temperatureC=float(data.get("temperature_2m", 18.0)),
                windSpeedKmh=float(data.get("wind_speed_10m", 14.0)),
                precipitationMm=float(data.get("precipitation", 0.0)),
                condition=_describe_wmo_code(int(data.get("weather_code", 0))),
                source="open-meteo",
                cached=False,
            )
            _WEATHER_CACHE[cache_key] = (now, snapshot)
            return snapshot
    except Exception:
        fallback = WeatherSnapshot(
            temperatureC=17.5,
            windSpeedKmh=22.0,
            precipitationMm=4.2,
            condition="Simulated Storm Front (Fallback)",
            source="deterministic-fallback",
            cached=False,
        )
        _WEATHER_CACHE[cache_key] = (now, fallback)
        return fallback
