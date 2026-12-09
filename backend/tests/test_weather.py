import pytest

from backend.weather import clear_weather_cache, fetch_weather_for_coordinates


@pytest.mark.asyncio
async def test_weather_cache_and_fallback(monkeypatch):
    clear_weather_cache()

    async def fail_get(*_args, **_kwargs):
        raise RuntimeError("Simulated offline network")

    monkeypatch.setattr("httpx.AsyncClient.get", fail_get)

    first = await fetch_weather_for_coordinates(37.785, -122.255)
    assert first.source == "deterministic-fallback"
    assert first.cached is False
    assert "Open-Meteo" in first.attribution

    second = await fetch_weather_for_coordinates(37.785, -122.255)
    assert second.cached is True
