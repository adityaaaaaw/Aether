import asyncio
from datetime import datetime, timezone
from typing import Dict, List, Optional, Set, Tuple

from .db import DatabaseAdapter
from .models import (
    AgentMessage,
    BlockedCorridorInput,
    DecisionLog,
    FleetAssignment,
    IncidentInput,
    IncidentOptimizationPlan,
    JointOrchestrateRequest,
    JointOrchestrateResponse,
    ReliefRequirement,
    RoutingProvider,
    SeverityLevel,
    VehicleInput,
    WarehouseInput,
)
from .orchestrator import (
    clamp_cargo_to_capacity,
    disaster_detection_agent,
    resource_allocation_agent,
)
from .routing import find_safe_route, haversine_km

# Prevents concurrent joint optimization calls from double-reserving inventory or vehicles
_JOINT_OPTIMIZER_LOCK = asyncio.Lock()


def _sum_requirements(items: List[ReliefRequirement]) -> ReliefRequirement:
    return ReliefRequirement(
        food=sum(i.food for i in items),
        water=sum(i.water for i in items),
        medical=sum(i.medical for i in items),
        blankets=sum(i.blankets for i in items),
    )


def _subtract_non_negative(
    target: ReliefRequirement, taken: ReliefRequirement
) -> ReliefRequirement:
    return ReliefRequirement(
        food=max(0, target.food - taken.food),
        water=max(0, target.water - taken.water),
        medical=max(0, target.medical - taken.medical),
        blankets=max(0, target.blankets - taken.blankets),
    )


def _select_best_vehicle(
    incident: IncidentInput,
    available_vehicles: List[VehicleInput],
    corridor_mode: str,
) -> Optional[VehicleInput]:
    if not available_vehicles:
        return None

    def rank(v: VehicleInput) -> Tuple[int, float]:
        # If ground corridors are severed, strongly prefer aerial units
        if corridor_mode == "aerial_fallback":
            aerial_pref = {"drone": 0, "medical_heli": 1, "amphibious": 2, "cargo_truck": 3}
            return (aerial_pref[v.type], -v.capacityKg)

        if incident.type == "flood":
            pref = {"amphibious": 0, "drone": 1, "medical_heli": 2, "cargo_truck": 3}
        elif incident.type == "cyclone":
            pref = {"drone": 0, "medical_heli": 1, "amphibious": 2, "cargo_truck": 3}
        else:
            pref = {"medical_heli": 0, "cargo_truck": 1, "drone": 2, "amphibious": 3}
        return (pref[v.type], -v.capacityKg)

    return sorted(available_vehicles, key=rank)[0]


async def run_joint_orchestration(
    req: JointOrchestrateRequest,
    db: DatabaseAdapter,
    id_token: Optional[str] = None,
) -> JointOrchestrateResponse:
    """
    Deterministic Joint Multi-Incident Resource & Fleet Optimizer.
    Considers all active incidents simultaneously under shared warehouse inventory,
    shared vehicle availability, payload limits, and A*/Dijkstra road-graph constraints.
    """
    async with _JOINT_OPTIMIZER_LOCK:
        now_str = datetime.now(timezone.utc).strftime("%H:%M:%S")

        # 1. Concurrent Detection & Demand Estimation across all active incidents
        detections = await asyncio.gather(
            *(disaster_detection_agent(inc) for inc in req.incidents)
        )
        alloc_results = await asyncio.gather(
            *(
                resource_allocation_agent(inc, detections[idx][0])
                for idx, inc in enumerate(req.incidents)
            )
        )

        # Build prioritized incident list (deterministic global ranking)
        ranked_entries: List[Tuple[int, IncidentInput, SeverityLevel, int, ReliefRequirement]] = []
        for idx, inc in enumerate(req.incidents):
            assessed_sev, priority, _ = detections[idx]
            reqs, _ = alloc_results[idx]
            ranked_entries.append((idx, inc, assessed_sev, priority, reqs))

        ranked_entries.sort(
            key=lambda item: (-item[3], -item[1].affectedPopulation, item[1].id or item[1].title)
        )

        # 2. Initialize mutable shared pools (never mutate caller objects directly)
        warehouse_pool: List[WarehouseInput] = [
            w.model_copy(deep=True) for w in req.warehouses
        ]
        vehicle_pool: List[VehicleInput] = [v.model_copy(deep=True) for v in req.vehicles]

        # Preserve valid active/completed deliveries so re-optimization does not disrupt them
        preserved_ids: List[str] = []
        busy_vehicle_ids: Set[str] = set()
        healthy_vehicle_ids = {
            v.id for v in vehicle_pool if v.status != "returning"
        }

        for deliv in req.existingDeliveries:
            if deliv.status == "delivered":
                preserved_ids.append(deliv.id)
            elif deliv.status == "in_transit" and deliv.vehicleId in healthy_vehicle_ids:
                preserved_ids.append(deliv.id)
                busy_vehicle_ids.add(deliv.vehicleId)

        # Check if total demand across all incidents exceeds total available water/food
        total_demand = _sum_requirements([e[4] for e in ranked_entries])
        total_supply = _sum_requirements([w.inventory for w in warehouse_pool])
        scarce_supply = (
            total_demand.water > total_supply.water or total_demand.food > total_supply.food
        )

        plans: List[IncidentOptimizationPlan] = []
        all_assignments: List[FleetAssignment] = []
        messages: List[AgentMessage] = []
        decisions: List[DecisionLog] = []

        # 3. Joint Resource Reservation + Vehicle + Route Assignment
        for rank_idx, (_, inc, assessed_sev, priority, desired_req) in enumerate(
            ranked_entries, start=1
        ):
            inc_id = inc.id or f"inc-{rank_idx}"
            constraints_applied: List[str] = []

            # Fair-share cap on Pass 1 if supply is scarce and multiple incidents compete
            # Prevents critical incidents from starving moderate incidents completely
            if scarce_supply and len(ranked_entries) > 1 and rank_idx == 1:
                wave_target = ReliefRequirement(
                    food=max(1, int(desired_req.food * 0.75)),
                    water=max(1, int(desired_req.water * 0.75)),
                    medical=max(1, int(desired_req.medical * 0.80)),
                    blankets=max(1, int(desired_req.blankets * 0.75)),
                )
                constraints_applied.append("scarce_supply_fair_share_cap_75pct")
            else:
                wave_target = desired_req.model_copy()

            # Sort warehouses by distance to this incident
            sorted_wh = sorted(
                warehouse_pool, key=lambda w: haversine_km(w.coordinates, inc.coordinates)
            )

            inc_assignments: List[FleetAssignment] = []
            inc_allocated = ReliefRequirement()
            need = wave_target.model_copy()

            for wh in sorted_wh:
                if need.food <= 0 and need.water <= 0 and need.medical <= 0 and need.blankets <= 0:
                    break

                available_cargo = ReliefRequirement(
                    food=min(need.food, wh.inventory.food),
                    water=min(need.water, wh.inventory.water),
                    medical=min(need.medical, wh.inventory.medical),
                    blankets=min(need.blankets, wh.inventory.blankets),
                )
                if (
                    available_cargo.food
                    + available_cargo.water
                    + available_cargo.medical
                    + available_cargo.blankets
                ) <= 0:
                    continue

                # Check route feasibility before committing vehicle/inventory
                route_res = find_safe_route(
                    wh.coordinates,
                    inc.coordinates,
                    req.blockedCorridors,
                    provider=req.routingProvider,
                )
                if route_res.avoidedHazards:
                    constraints_applied.append(
                        f"avoided_blockage:{','.join(route_res.avoidedHazards)}"
                    )
                if route_res.corridorMode == "aerial_fallback":
                    constraints_applied.append("aerial_fallback_corridor")

                idle_vehicles = [
                    v
                    for v in vehicle_pool
                    if v.status == "available" and v.id not in busy_vehicle_ids
                ]
                chosen_veh = _select_best_vehicle(inc, idle_vehicles, route_res.corridorMode)
                if not chosen_veh:
                    constraints_applied.append("no_available_vehicle")
                    break

                # Enforce vehicle payload capacity; return untransportable stock to warehouse
                transportable_cargo, weight_kg = clamp_cargo_to_capacity(
                    available_cargo, chosen_veh.capacityKg
                )
                if weight_kg <= 0:
                    continue
                if transportable_cargo != available_cargo:
                    constraints_applied.append(
                        f"vehicle_capacity_clamped:{chosen_veh.callsign}({chosen_veh.capacityKg}kg)"
                    )

                # Commit inventory deduction & vehicle reservation atomically
                wh.inventory = _subtract_non_negative(wh.inventory, transportable_cargo)
                busy_vehicle_ids.add(chosen_veh.id)
                chosen_veh.status = "en_route"

                eta = max(3, int(round((route_res.distanceKm / chosen_veh.speedKmh) * 60)))
                util = round(min(100.0, (weight_kg / chosen_veh.capacityKg) * 100), 1)

                assignment = FleetAssignment(
                    vehicleId=chosen_veh.id,
                    callsign=chosen_veh.callsign,
                    warehouseId=wh.id,
                    warehouseName=wh.name,
                    cargo=transportable_cargo,
                    cargoWeightKg=weight_kg,
                    capacityUtilPct=util,
                    routeResult=route_res,
                    etaMinutes=eta,
                    explanation=(
                        f"Rank #{rank_idx} ({assessed_sev.upper()}, {priority}/100): "
                        f"Assigned {chosen_veh.callsign} ({util}% payload {weight_kg}kg/{chosen_veh.capacityKg}kg) "
                        f"from {wh.name} via {route_res.provider.upper()} ({route_res.distanceKm} km, ETA {eta}m)."
                    ),
                )
                inc_assignments.append(assignment)
                all_assignments.append(assignment)

                inc_allocated = _sum_requirements([inc_allocated, transportable_cargo])
                need = _subtract_non_negative(need, transportable_cargo)

            unmet = _subtract_non_negative(desired_req, inc_allocated)
            if unmet.water > 0 or unmet.food > 0 or unmet.medical > 0:
                constraints_applied.append("partial_fulfillment_unmet_demand")

            priority_rationale = (
                f"Ranked #{rank_idx} of {len(ranked_entries)}: {assessed_sev.upper()} severity, "
                f"{inc.affectedPopulation:,} affected (score {priority}/100)."
            )

            plans.append(
                IncidentOptimizationPlan(
                    incidentId=inc_id,
                    title=inc.title,
                    assessedSeverity=assessed_sev,
                    priorityScore=priority,
                    priorityRank=rank_idx,
                    priorityRationale=priority_rationale,
                    requirements=desired_req,
                    allocated=inc_allocated,
                    unmetDemand=unmet,
                    assignments=inc_assignments,
                    constraintsApplied=sorted(set(constraints_applied)),
                )
            )

        total_unmet = _sum_requirements([p.unmetDemand for p in plans])
        reoptimized = bool(req.reoptimizationTrigger or req.blockedCorridors or preserved_ids)
        reopt_reason = req.reoptimizationTrigger or (
            "blocked_corridor_avoidance" if req.blockedCorridors else None
        )

        # 4. Structured Multi-Agent Messages & Explainable DecisionLogs
        considered_titles = ", ".join(p.title for p in plans)
        assigned_summary = ", ".join(
            f"{a.callsign}->{a.warehouseName}" for a in all_assignments
        ) or "none"

        messages.extend(
            [
                AgentMessage(
                    from_agent="detection",
                    to_agent="orchestrator",
                    summary=f"Ranked {len(plans)} simultaneous incidents: {considered_titles}.",
                ),
                AgentMessage(
                    from_agent="orchestrator",
                    to_agent="discovery",
                    summary=(
                        f"Joint allocation pass across {len(warehouse_pool)} warehouses "
                        f"(scarce={scarce_supply})."
                    ),
                ),
                AgentMessage(
                    from_agent="discovery",
                    to_agent="routing",
                    summary=f"Reserved non-negative warehouse stock; remaining unmet water={total_unmet.water}L.",
                ),
                AgentMessage(
                    from_agent="routing",
                    to_agent="fleet",
                    summary=f"Joint fleet assignments ({len(all_assignments)}): {assigned_summary}.",
                ),
            ]
        )

        decisions.append(
            DecisionLog(
                id=f"dec-joint-{now_str}",
                agentId="orchestrator",
                agentName="Master Orchestrator (Joint Optimizer)",
                decision=(
                    f"Coordinated {len(plans)} incidents · {len(all_assignments)} vehicle(s) assigned"
                ),
                rationale=(
                    f"Prioritized [{considered_titles}]. Assigned [{assigned_summary}]. "
                    f"Unmet demand: {total_unmet.water}L water, {total_unmet.food} food, {total_unmet.medical} medical. "
                    f"Re-optimized={reoptimized} ({reopt_reason or 'initial_joint_pass'})."
                ),
                source="deterministic",
                timestamp=now_str,
            )
        )

        # 5. Persist updated state atomically
        await asyncio.gather(
            *(db.save_incident(inc.model_dump(), id_token=id_token) for inc in req.incidents),
            db.save_warehouses([w.model_dump() for w in warehouse_pool], id_token=id_token),
            db.save_vehicles([v.model_dump() for v in vehicle_pool], id_token=id_token),
            db.save_decision_logs([d.model_dump() for d in decisions], id_token=id_token),
            db.save_deliveries([a.model_dump() for a in all_assignments], id_token=id_token),
        )

        return JointOrchestrateResponse(
            plans=plans,
            updatedWarehouses=warehouse_pool,
            updatedVehicles=vehicle_pool,
            totalUnmetDemand=total_unmet,
            reoptimized=reoptimized,
            reoptimizationReason=reopt_reason,
            preservedDeliveryIds=preserved_ids,
            messages=messages,
            decisions=decisions,
            persistedTo=db.backend_name,
        )
