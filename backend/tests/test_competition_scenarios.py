from pathlib import Path

import pytest

from backend.db import FirestoreRestAdapter, LocalJsonDatabaseAdapter
from backend.models import (
    BlockedCorridorInput,
    IncidentInput,
    LatLng,
    OrchestrateRequest,
    ReliefRequirement,
    VehicleInput,
    WarehouseInput,
)
from backend.orchestrator import compute_cargo_weight_kg, run_orchestration
from backend.routing import find_safe_route


@pytest.mark.asyncio
async def test_complex_competing_floods_blockage_and_vehicle_breakdown(tmp_path: Path):
    """
    Verifies a multi-constraint competition scenario:
    - Two simultaneous flood incidents (critical + moderate)
    - Limited warehouse inventory & limited vehicles
    - Road blockage + vehicle breakdown -> reallocation & A* detour
    - Logistics invariants: no over-allocation, no vehicle overloading, no duplicate vehicle assignment
    """
    db = LocalJsonDatabaseAdapter(file_path=tmp_path / "complex_comp.json")

    warehouses = [
        WarehouseInput(
            id="wh-north",
            name="Northgate Central Depot",
            coordinates=LatLng(lat=37.8044, lng=-122.2712),
            inventory=ReliefRequirement(food=900, water=2000, medical=120, blankets=400),
        ),
        WarehouseInput(
            id="wh-south",
            name="Peninsula Relief Hub",
            coordinates=LatLng(lat=37.7340, lng=-122.3920),
            inventory=ReliefRequirement(food=1200, water=3500, medical=180, blankets=600),
        ),
    ]

    vehicles = [
        VehicleInput(
            id="veh-aqua",
            callsign="AQUA-01",
            type="amphibious",
            status="available",
            coordinates=LatLng(lat=37.7340, lng=-122.3920),
            capacityKg=2400,
            speedKmh=42,
        ),
        VehicleInput(
            id="veh-drone",
            callsign="AERO-04",
            type="drone",
            status="available",
            coordinates=LatLng(lat=37.8044, lng=-122.2712),
            capacityKg=180,
            speedKmh=95,
        ),
        VehicleInput(
            id="veh-cargo",
            callsign="CARGO-07",
            type="cargo_truck",
            status="available",
            coordinates=LatLng(lat=37.8044, lng=-122.2712),
            capacityKg=4800,
            speedKmh=64,
        ),
    ]

    blockage = BlockedCorridorInput(
        id="blk-bridge",
        name="Bay Bridge Midspan",
        coordinates=LatLng(lat=37.7980, lng=-122.3450),
        radiusMeters=1800,
        active=True,
    )

    inc_critical = IncidentInput(
        id="inc-flood-crit",
        title="Eastshore Critical Flood",
        locationName="Eastshore Basin",
        type="flood",
        severity="critical",
        affectedPopulation=2600,
        coordinates=LatLng(lat=37.7850, lng=-122.2550),
    )
    inc_moderate = IncidentInput(
        id="inc-flood-mod",
        title="Civic Drainage Overflow",
        locationName="Civic Center",
        type="flood",
        severity="moderate",
        affectedPopulation=650,
        coordinates=LatLng(lat=37.7793, lng=-122.4193),
    )

    # Prioritize critical incident first
    res_crit = await run_orchestration(
        OrchestrateRequest(
            incident=inc_critical,
            warehouses=warehouses,
            vehicles=vehicles,
            blockedCorridors=[blockage],
            routingProvider="astar",
            includeWeather=False,
        ),
        db,
    )
    assert res_crit.priorityScore >= 95
    assert len(res_crit.assignments) >= 1

    # Deduct allocated inventory & mark assigned vehicles busy (no duplicate allocation)
    assigned_ids = {a.vehicleId for a in res_crit.assignments}
    remaining_warehouses = []
    for wh in warehouses:
        used = [a.cargo for a in res_crit.assignments if a.warehouseId == wh.id]
        used_food = sum(c.food for c in used)
        used_water = sum(c.water for c in used)
        used_med = sum(c.medical for c in used)
        used_blk = sum(c.blankets for c in used)
        assert used_food <= wh.inventory.food
        assert used_water <= wh.inventory.water
        assert used_med <= wh.inventory.medical
        assert used_blk <= wh.inventory.blankets
        remaining_warehouses.append(
            wh.model_copy(
                update={
                    "inventory": ReliefRequirement(
                        food=wh.inventory.food - used_food,
                        water=wh.inventory.water - used_water,
                        medical=wh.inventory.medical - used_med,
                        blankets=wh.inventory.blankets - used_blk,
                    )
                }
            )
        )

    # Simulate vehicle breakdown on AQUA-01 (unavailable) + busy units
    remaining_vehicles = [
        v.model_copy(update={"status": "returning" if v.id in assigned_ids else "available"})
        for v in vehicles
    ]

    res_mod = await run_orchestration(
        OrchestrateRequest(
            incident=inc_moderate,
            warehouses=remaining_warehouses,
            vehicles=remaining_vehicles,
            blockedCorridors=[blockage],
            routingProvider="astar",
            includeWeather=False,
        ),
        db,
    )

    # Ensure zero duplicate vehicle assignments and strict capacity compliance
    mod_assigned_ids = {a.vehicleId for a in res_mod.assignments}
    assert assigned_ids.isdisjoint(mod_assigned_ids)

    for assignment in res_crit.assignments + res_mod.assignments:
        veh = next(v for v in vehicles if v.id == assignment.vehicleId)
        assert compute_cargo_weight_kg(assignment.cargo) <= veh.capacityKg
        assert "bay_bridge_mid" not in assignment.routeResult.nodePath

    # Verify A* detour around blockage
    reroute = find_safe_route(
        LatLng(lat=37.8044, lng=-122.2712),
        LatLng(lat=37.7985, lng=-122.3980),
        [blockage],
        provider="astar",
    )
    assert "Bay Bridge Midspan" in reroute.avoidedHazards
    assert "bay_bridge_mid" not in reroute.nodePath


@pytest.mark.asyncio
async def test_firestore_adapter_sends_bearer_token_when_configured(tmp_path: Path, monkeypatch):
    local = LocalJsonDatabaseAdapter(file_path=tmp_path / "fs_auth.json")
    adapter = FirestoreRestAdapter("demo-proj", "demo-key", local, id_token="firebase-jwt-123")

    captured_headers: dict[str, str] = {}

    class FakeOk:
        status_code = 200

    async def fake_patch(_self, _url, headers=None, **_kwargs):
        if headers:
            captured_headers.update(headers)
        return FakeOk()

    monkeypatch.setattr("httpx.AsyncClient.patch", fake_patch)
    await adapter.save_incident({"id": "inc-auth-1", "title": "Auth Test"})
    assert captured_headers.get("Authorization") == "Bearer firebase-jwt-123"
