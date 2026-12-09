import asyncio
from datetime import datetime, timezone
from typing import List, Tuple

from .ai_service import analyze_incident_with_gemini
from .db import DatabaseAdapter
from .models import (
    AgentMessage,
    BlockedCorridorInput,
    DecisionLog,
    FleetAssignment,
    IncidentInput,
    OrchestrateRequest,
    OrchestrateResponse,
    ReliefRequirement,
    RoutingProvider,
    SeverityLevel,
    VehicleInput,
    WarehouseInput,
)
from .routing import find_safe_route, haversine_km
from .weather import fetch_weather_for_coordinates

# Weight per unit in kg for strict vehicle capacity validation
UNIT_WEIGHT_KG = {
    "food": 0.5,
    "water": 1.0,
    "medical": 1.5,
    "blankets": 0.8,
}


def compute_cargo_weight_kg(cargo: ReliefRequirement) -> float:
    return round(
        cargo.food * UNIT_WEIGHT_KG["food"]
        + cargo.water * UNIT_WEIGHT_KG["water"]
        + cargo.medical * UNIT_WEIGHT_KG["medical"]
        + cargo.blankets * UNIT_WEIGHT_KG["blankets"],
        2,
    )


def clamp_cargo_to_capacity(
    desired: ReliefRequirement, capacity_kg: int
) -> Tuple[ReliefRequirement, float]:
    """Ensures assigned cargo never exceeds the vehicle's physical payload capacity."""
    total_kg = compute_cargo_weight_kg(desired)
    if total_kg <= capacity_kg or total_kg <= 0:
        return desired, total_kg

    ratio = capacity_kg / total_kg
    clamped = ReliefRequirement(
        food=int(desired.food * ratio),
        water=int(desired.water * ratio),
        medical=int(desired.medical * ratio),
        blankets=int(desired.blankets * ratio),
    )
    return clamped, compute_cargo_weight_kg(clamped)


async def disaster_detection_agent(incident: IncidentInput) -> Tuple[SeverityLevel, int, str]:
    pop = incident.affectedPopulation
    assessed: SeverityLevel = incident.severity
    if pop >= 2500 and incident.severity != "critical":
        assessed = "critical"
    elif pop >= 1000 and incident.severity == "moderate":
        assessed = "high"

    base = 95 if assessed == "critical" else 75 if assessed == "high" else 50
    priority = min(100, base + min(5, pop // 1000))
    return (
        assessed,
        priority,
        f"Assessed {incident.type} at {incident.locationName} as {assessed.upper()} (priority {priority}/100).",
    )


async def resource_allocation_agent(
    incident: IncidentInput, assessed_severity: SeverityLevel
) -> Tuple[ReliefRequirement, str]:
    pop = incident.affectedPopulation
    mult = 1.25 if assessed_severity == "critical" else 1.05 if assessed_severity == "high" else 0.85
    med_factor = 0.14 if incident.type == "earthquake" else 0.10

    req = ReliefRequirement(
        food=max(50, int(round(pop * 0.65 * mult))),
        water=max(150, int(round(pop * 2.0 * mult))),
        medical=max(20, int(round(pop * med_factor * mult))),
        blankets=max(40, int(round(pop * 0.45 * mult))),
    )
    return (
        req,
        f"Allocated 24h survival quota: {req.water:,}L water, {req.food:,} meal packs, {req.medical} medical kits.",
    )


async def resource_discovery_agent(
    incident: IncidentInput,
    requirements: ReliefRequirement,
    warehouses: List[WarehouseInput],
) -> Tuple[List[Tuple[WarehouseInput, ReliefRequirement]], ReliefRequirement, str]:
    sorted_wh = sorted(
        warehouses, key=lambda w: haversine_km(w.coordinates, incident.coordinates)
    )
    need = requirements.model_copy()
    allocations: List[Tuple[WarehouseInput, ReliefRequirement]] = []

    for wh in sorted_wh:
        if need.food <= 0 and need.water <= 0 and need.medical <= 0 and need.blankets <= 0:
            break
        take = ReliefRequirement(
            food=min(need.food, wh.inventory.food),
            water=min(need.water, wh.inventory.water),
            medical=min(need.medical, wh.inventory.medical),
            blankets=min(need.blankets, wh.inventory.blankets),
        )
        if take.food + take.water + take.medical + take.blankets > 0:
            allocations.append((wh, take))
            need.food -= take.food
            need.water -= take.water
            need.medical -= take.medical
            need.blankets -= take.blankets

    summary = (
        f"Split supply across {len(allocations)} warehouses."
        if len(allocations) > 1
        else f"Matched nearest hub {allocations[0][0].name}."
        if len(allocations) == 1
        else "No warehouse inventory available."
    )
    return allocations, need, summary


async def fleet_and_routing_agent(
    incident: IncidentInput,
    allocations: List[Tuple[WarehouseInput, ReliefRequirement]],
    vehicles: List[VehicleInput],
    blocked_corridors: List[BlockedCorridorInput],
    provider: RoutingProvider,
) -> Tuple[List[FleetAssignment], str]:
    available = [v for v in vehicles if v.status == "available"]
    if not available or not allocations:
        return [], "No idle vehicles or warehouse allocations available."

    def terrain_rank(v: VehicleInput) -> int:
        if incident.type == "flood":
            return {"amphibious": 0, "drone": 1, "medical_heli": 2, "cargo_truck": 3}[v.type]
        if incident.type == "cyclone":
            return {"drone": 0, "medical_heli": 1, "amphibious": 2, "cargo_truck": 3}[v.type]
        return {"medical_heli": 0, "cargo_truck": 1, "drone": 2, "amphibious": 3}[v.type]

    ranked = sorted(available, key=terrain_rank)
    assignments: List[FleetAssignment] = []

    for idx, (wh, desired_cargo) in enumerate(allocations):
        if idx >= len(ranked):
            break
        veh = ranked[idx]
        clamped_cargo, weight_kg = clamp_cargo_to_capacity(desired_cargo, veh.capacityKg)
        route_res = find_safe_route(
            wh.coordinates, incident.coordinates, blocked_corridors, provider=provider
        )
        eta = max(3, int(round((route_res.distanceKm / veh.speedKmh) * 60)))
        util = round(min(100.0, (weight_kg / veh.capacityKg) * 100), 1)

        assignments.append(
            FleetAssignment(
                vehicleId=veh.id,
                callsign=veh.callsign,
                warehouseId=wh.id,
                warehouseName=wh.name,
                cargo=clamped_cargo,
                cargoWeightKg=weight_kg,
                capacityUtilPct=util,
                routeResult=route_res,
                etaMinutes=eta,
                explanation=(
                    f"Assigned {veh.callsign} ({util}% payload {weight_kg}kg/{veh.capacityKg}kg) "
                    f"via {route_res.provider.upper()} ({route_res.distanceKm} km, ETA {eta}m)."
                ),
            )
        )

    return (
        assignments,
        f"Dispatched {len(assignments)} validated vehicle(s) via {provider.upper()} road graph.",
    )


async def run_orchestration(
    req: OrchestrateRequest, db: DatabaseAdapter, id_token: str | None = None
) -> OrchestrateResponse:
    now_str = datetime.now(timezone.utc).strftime("%H:%M:%S")

    # Stage 1: Run Detection, Weather (Open-Meteo), and optional Gemini Advisory concurrently
    detection_task = disaster_detection_agent(req.incident)
    weather_task = (
        fetch_weather_for_coordinates(req.incident.coordinates.lat, req.incident.coordinates.lng)
        if req.includeWeather
        else asyncio.sleep(0, result=None)
    )
    ai_task = analyze_incident_with_gemini(req.incident)

    (assessed_sev, priority, det_msg), weather, ai_advisory = await asyncio.gather(
        detection_task, weather_task, ai_task
    )

    # Stage 2: Resource Allocation
    requirements, alloc_msg = await resource_allocation_agent(req.incident, assessed_sev)

    # Stage 3: Resource Discovery
    allocations, shortages, disc_msg = await resource_discovery_agent(
        req.incident, requirements, req.warehouses
    )

    # Stage 4: Fleet Assignment + A*/Dijkstra Route Optimization
    assignments, fleet_msg = await fleet_and_routing_agent(
        req.incident,
        allocations,
        req.vehicles,
        req.blockedCorridors,
        req.routingProvider,
    )

    messages = [
        AgentMessage(from_agent="detection", to_agent="orchestrator", summary=det_msg),
        AgentMessage(from_agent="orchestrator", to_agent="allocation", summary=alloc_msg),
        AgentMessage(from_agent="allocation", to_agent="discovery", summary=disc_msg),
        AgentMessage(from_agent="discovery", to_agent="fleet", summary=fleet_msg),
    ]

    decisions = [
        DecisionLog(
            id=f"dec-det-{now_str}",
            agentId="detection",
            agentName="Disaster Detection Agent",
            decision=f"{assessed_sev.upper()} ({priority}/100)",
            rationale=det_msg,
            source="deterministic",
            timestamp=now_str,
        ),
        DecisionLog(
            id=f"dec-flt-{now_str}",
            agentId="fleet",
            agentName="Fleet & Routing Agents",
            decision=f"{len(assignments)} unit(s) routed via {req.routingProvider.upper()}",
            rationale=fleet_msg,
            source="deterministic",
            timestamp=now_str,
        ),
    ]

    if ai_advisory:
        decisions.append(
            DecisionLog(
                id=f"dec-ai-{now_str}",
                agentId="orchestrator",
                agentName="Master Orchestrator (AI Advisory)",
                decision=f"Priority {ai_advisory.analysis.priorityScore}/100 · {ai_advisory.analysis.preferredVehicleType}",
                rationale=ai_advisory.analysis.rationale,
                source="gemini" if ai_advisory.source == "gemini" else "deterministic",
                timestamp=now_str,
            )
        )

    # Stage 5: Persist full operational state to Database Adapter (Firestore Spark or Local JSON)
    await asyncio.gather(
        db.save_incident(req.incident.model_dump(), id_token=id_token),
        db.save_warehouses([w.model_dump() for w in req.warehouses], id_token=id_token),
        db.save_vehicles([v.model_dump() for v in req.vehicles], id_token=id_token),
        db.save_decision_logs([d.model_dump() for d in decisions], id_token=id_token),
        db.save_deliveries([a.model_dump() for a in assignments], id_token=id_token),
    )

    return OrchestrateResponse(
        assessedSeverity=assessed_sev,
        priorityScore=priority,
        requirements=requirements,
        shortages=shortages,
        assignments=assignments,
        weather=weather,
        aiAdvisory=ai_advisory,
        messages=messages,
        decisions=decisions,
        persistedTo=db.backend_name,
    )
