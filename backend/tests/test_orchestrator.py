from pathlib import Path

import pytest

from backend.db import LocalJsonDatabaseAdapter
from backend.models import (
    IncidentInput,
    LatLng,
    OrchestrateRequest,
    ReliefRequirement,
    VehicleInput,
    WarehouseInput,
)
from backend.orchestrator import clamp_cargo_to_capacity, run_orchestration


def test_vehicle_capacity_validation_clamps_overweight_cargo():
    heavy = ReliefRequirement(food=1000, water=2000, medical=100, blankets=500)
    clamped, weight_kg = clamp_cargo_to_capacity(heavy, capacity_kg=180)
    assert weight_kg <= 180.0
    assert clamped.water < heavy.water


@pytest.mark.asyncio
async def test_asyncio_orchestrator_runs_end_to_end_and_persists(tmp_path: Path):
    db = LocalJsonDatabaseAdapter(file_path=tmp_path / "test_state.json")
    req = OrchestrateRequest(
        incident=IncidentInput(
            id="inc-py-1",
            title="Eastshore Flood Surge",
            locationName="Eastshore River Basin",
            type="flood",
            severity="critical",
            affectedPopulation=2800,
            coordinates=LatLng(lat=37.785, lng=-122.255),
        ),
        warehouses=[
            WarehouseInput(
                id="wh-1",
                name="Northgate Central Depot",
                coordinates=LatLng(lat=37.8044, lng=-122.2712),
                inventory=ReliefRequirement(food=500, water=1000, medical=50, blankets=200),
            ),
            WarehouseInput(
                id="wh-2",
                name="Peninsula Relief Hub",
                coordinates=LatLng(lat=37.7340, lng=-122.3920),
                inventory=ReliefRequirement(food=3000, water=8000, medical=400, blankets=1500),
            ),
        ],
        vehicles=[
            VehicleInput(
                id="veh-1",
                callsign="AQUA-01",
                type="amphibious",
                status="available",
                coordinates=LatLng(lat=37.7340, lng=-122.3920),
                capacityKg=2400,
                speedKmh=42,
            ),
            VehicleInput(
                id="veh-2",
                callsign="AERO-04",
                type="drone",
                status="available",
                coordinates=LatLng(lat=37.8044, lng=-122.2712),
                capacityKg=180,
                speedKmh=95,
            ),
        ],
        includeWeather=False,
    )

    res = await run_orchestration(req, db)
    assert res.assessedSeverity == "critical"
    assert res.priorityScore >= 95
    assert len(res.assignments) == 2
    assert all(a.cargoWeightKg <= 2400 for a in res.assignments)
    assert res.persistedTo == "local-json"

    state = await db.get_state()
    assert len(state["incidents"]) == 1
    assert len(state["warehouses"]) == 2
    assert len(state["vehicles"]) == 2
    assert len(state["decisions"]) >= 2

    # Simulate application restart by creating a new adapter instance on the same file
    restarted_db = LocalJsonDatabaseAdapter(file_path=tmp_path / "test_state.json")
    recovered = await restarted_db.get_state()
    assert recovered["incidents"][0]["id"] == "inc-py-1"
    assert len(recovered["warehouses"]) == 2
    assert len(recovered["vehicles"]) == 2


@pytest.mark.asyncio
async def test_competing_incidents_and_zero_vehicles(tmp_path: Path):
    db = LocalJsonDatabaseAdapter(file_path=tmp_path / "comp_state.json")
    scarce_wh = [
        WarehouseInput(
            id="wh-scarce",
            name="Scarce Depot",
            coordinates=LatLng(lat=37.8044, lng=-122.2712),
            inventory=ReliefRequirement(food=200, water=500, medical=20, blankets=100),
        )
    ]
    busy_vehicles = [
        VehicleInput(
            id="veh-busy",
            callsign="CARGO-99",
            type="cargo_truck",
            status="en_route",
            coordinates=LatLng(lat=37.8044, lng=-122.2712),
            capacityKg=4000,
            speedKmh=60,
        )
    ]

    req = OrchestrateRequest(
        incident=IncidentInput(
            id="inc-scarce",
            title="High Demand Flood",
            locationName="Eastshore",
            type="flood",
            severity="critical",
            affectedPopulation=2000,
        ),
        warehouses=scarce_wh,
        vehicles=busy_vehicles,
        includeWeather=False,
    )

    res = await run_orchestration(req, db)
    assert res.shortages.water > 0
    assert len(res.assignments) == 0


@pytest.mark.asyncio
async def test_firestore_adapter_persists_remotely_and_falls_back_on_error(tmp_path: Path, monkeypatch):
    from backend.db import FirestoreRestAdapter

    local = LocalJsonDatabaseAdapter(file_path=tmp_path / "fs_fallback.json")
    adapter = FirestoreRestAdapter("demo-proj", "demo-key", local)

    called_urls: list[str] = []

    async def fake_patch(_self, url, **_kwargs):
        called_urls.append(url)
        raise RuntimeError("Simulated Firestore quota/network error")

    monkeypatch.setattr("httpx.AsyncClient.patch", fake_patch)

    await adapter.save_incident({"id": "inc-fs-1", "title": "Firestore Fallback Test"})
    assert len(called_urls) == 1
    assert "demo-proj" in called_urls[0]

    # Must still persist locally despite remote Firestore error
    state = await adapter.get_state()
    assert state["incidents"][0]["id"] == "inc-fs-1"
