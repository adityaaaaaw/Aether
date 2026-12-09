from pathlib import Path

import pytest
from fastapi.testclient import TestClient

from backend.db import LocalJsonDatabaseAdapter
from backend.joint_optimizer import run_joint_orchestration
from backend.main import create_app
from backend.models import (
    ActiveDeliveryInput,
    BlockedCorridorInput,
    IncidentInput,
    JointOrchestrateRequest,
    LatLng,
    ReliefRequirement,
    VehicleInput,
    WarehouseInput,
)
from backend.orchestrator import compute_cargo_weight_kg


def _build_three_incident_fixture():
    incidents = [
        IncidentInput(
            id="inc-mod-cyclone",
            title="Sunset Coastal Cyclone",
            locationName="Outer Sunset",
            type="cyclone",
            severity="moderate",
            affectedPopulation=700,
            coordinates=LatLng(lat=37.7520, lng=-122.4980),
        ),
        IncidentInput(
            id="inc-crit-flood",
            title="Eastshore Levee Breach",
            locationName="Eastshore Basin",
            type="flood",
            severity="critical",
            affectedPopulation=3100,
            coordinates=LatLng(lat=37.7850, lng=-122.2550),
        ),
        IncidentInput(
            id="inc-high-quake",
            title="Civic Fault Rupture",
            locationName="Civic Center",
            type="earthquake",
            severity="high",
            affectedPopulation=1450,
            coordinates=LatLng(lat=37.7793, lng=-122.4193),
        ),
    ]

    warehouses = [
        WarehouseInput(
            id="wh-1",
            name="Northgate Central Depot",
            coordinates=LatLng(lat=37.8044, lng=-122.2712),
            inventory=ReliefRequirement(food=2400, water=5000, medical=250, blankets=900),
        ),
        WarehouseInput(
            id="wh-2",
            name="Peninsula Relief Hub",
            coordinates=LatLng(lat=37.7340, lng=-122.3920),
            inventory=ReliefRequirement(food=1800, water=4200, medical=200, blankets=700),
        ),
    ]

    # AQUA-01 is broken down ('returning'); 3 healthy units remain for 3 incidents
    vehicles = [
        VehicleInput(
            id="veh-broken",
            callsign="AQUA-01",
            type="amphibious",
            status="returning",
            coordinates=LatLng(lat=37.7680, lng=-122.3950),
            capacityKg=2400,
            speedKmh=42,
        ),
        VehicleInput(
            id="veh-drone",
            callsign="AERO-04",
            type="drone",
            status="available",
            coordinates=LatLng(lat=37.8590, lng=-122.4850),
            capacityKg=220,
            speedKmh=95,
        ),
        VehicleInput(
            id="veh-heli",
            callsign="HELI-02",
            type="medical_heli",
            status="available",
            coordinates=LatLng(lat=37.7340, lng=-122.3920),
            capacityKg=1200,
            speedKmh=185,
        ),
        VehicleInput(
            id="veh-truck",
            callsign="CARGO-07",
            type="cargo_truck",
            status="available",
            coordinates=LatLng(lat=37.8044, lng=-122.2712),
            capacityKg=4800,
            speedKmh=64,
        ),
    ]

    blockages = [
        BlockedCorridorInput(
            id="blk-bridge",
            name="Bay Bridge Midspan",
            coordinates=LatLng(lat=37.7980, lng=-122.3450),
            radiusMeters=1800,
            active=True,
        )
    ]

    return incidents, warehouses, vehicles, blockages


@pytest.mark.asyncio
async def test_three_simultaneous_incidents_joint_optimization_and_invariants(tmp_path: Path):
    incidents, warehouses, vehicles, blockages = _build_three_incident_fixture()
    db = LocalJsonDatabaseAdapter(file_path=tmp_path / "joint_3inc.json")

    initial_water = sum(w.inventory.water for w in warehouses)
    initial_food = sum(w.inventory.food for w in warehouses)

    res = await run_joint_orchestration(
        JointOrchestrateRequest(
            incidents=incidents,
            warehouses=warehouses,
            vehicles=vehicles,
            blockedCorridors=blockages,
            routingProvider="astar",
            reoptimizationTrigger="three_incident_competition_test",
        ),
        db,
    )

    # 1. Global prioritization: Critical Flood -> Rank 1, High Quake -> Rank 2, Moderate Cyclone -> Rank 3
    assert len(res.plans) == 3
    assert res.plans[0].incidentId == "inc-crit-flood"
    assert res.plans[0].priorityRank == 1
    assert res.plans[1].incidentId == "inc-high-quake"
    assert res.plans[2].incidentId == "inc-mod-cyclone"

    # 2. Warehouse conservation: allocated + remaining == initial, and never negative
    total_alloc_water = sum(p.allocated.water for p in res.plans)
    total_alloc_food = sum(p.allocated.food for p in res.plans)
    remaining_water = sum(w.inventory.water for w in res.updatedWarehouses)
    remaining_food = sum(w.inventory.food for w in res.updatedWarehouses)

    assert total_alloc_water + remaining_water == initial_water
    assert total_alloc_food + remaining_food == initial_food
    for wh in res.updatedWarehouses:
        assert wh.inventory.water >= 0
        assert wh.inventory.food >= 0
        assert wh.inventory.medical >= 0
        assert wh.inventory.blankets >= 0

    # 3. Vehicle invariants: broken vehicle skipped, zero duplicate vehicle assignments, capacity respected
    all_assignments = [a for p in res.plans for a in p.assignments]
    assigned_vehicle_ids = [a.vehicleId for a in all_assignments]
    assert "veh-broken" not in assigned_vehicle_ids
    assert len(assigned_vehicle_ids) == len(set(assigned_vehicle_ids))

    for a in all_assignments:
        veh = next(v for v in vehicles if v.id == a.vehicleId)
        assert compute_cargo_weight_kg(a.cargo) <= veh.capacityKg
        assert "bay_bridge_mid" not in a.routeResult.nodePath

    # 4. Shortages honestly reported & audit decision recorded
    assert res.totalUnmetDemand.water > 0
    assert res.reoptimized is True
    assert len(res.decisions) >= 1
    assert len(res.messages) >= 4


@pytest.mark.asyncio
async def test_joint_reoptimization_preserves_healthy_deliveries_and_handles_escalation(
    tmp_path: Path,
):
    incidents, warehouses, vehicles, blockages = _build_three_incident_fixture()
    db = LocalJsonDatabaseAdapter(file_path=tmp_path / "joint_reopt.json")

    # Mark veh-truck as currently in_transit on a healthy preserved delivery
    vehicles[3] = vehicles[3].model_copy(update={"status": "en_route"})
    existing = [
        ActiveDeliveryInput(
            id="del-healthy-1",
            incidentId="inc-crit-flood",
            warehouseId="wh-1",
            vehicleId="veh-truck",
            progressPct=65,
            status="in_transit",
        ),
        ActiveDeliveryInput(
            id="del-completed-1",
            incidentId="inc-high-quake",
            warehouseId="wh-2",
            vehicleId="veh-heli",
            progressPct=100,
            status="delivered",
        ),
    ]

    # Escalate cyclone from moderate (700) to critical (3600)
    incidents[0] = incidents[0].model_copy(
        update={"severity": "critical", "affectedPopulation": 3600}
    )

    res = await run_joint_orchestration(
        JointOrchestrateRequest(
            incidents=incidents,
            warehouses=warehouses,
            vehicles=vehicles,
            blockedCorridors=blockages,
            existingDeliveries=existing,
            reoptimizationTrigger="severity_escalation",
        ),
        db,
    )

    assert "del-healthy-1" in res.preservedDeliveryIds
    assert "del-completed-1" in res.preservedDeliveryIds
    # Escalated cyclone now ranks #1
    assert res.plans[0].incidentId == "inc-mod-cyclone"
    assert res.plans[0].assessedSeverity == "critical"
    # veh-truck is already busy on del-healthy-1, so it is NOT double-booked
    new_assigned_ids = {a.vehicleId for p in res.plans for a in p.assignments}
    assert "veh-truck" not in new_assigned_ids


def test_joint_orchestrate_fastapi_endpoint():
    incidents, warehouses, vehicles, blockages = _build_three_incident_fixture()
    app = create_app()
    client = TestClient(app)

    res = client.post(
        "/api/orchestrate/joint",
        json={
            "incidents": [i.model_dump() for i in incidents],
            "warehouses": [w.model_dump() for w in warehouses],
            "vehicles": [v.model_dump() for v in vehicles],
            "blockedCorridors": [b.model_dump() for b in blockages],
            "routingProvider": "astar",
        },
    )
    assert res.status_code == 200
    body = res.json()
    assert len(body["plans"]) == 3
    assert body["plans"][0]["priorityRank"] == 1
