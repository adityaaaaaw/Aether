import type {
  AgentId,
  BlockedCorridor,
  DecisionExplanation,
  Delivery,
  Incident,
  LatLng,
  ReliefRequirement,
  Shelter,
  Vehicle,
  Warehouse,
} from '../types/resqnet';
import { interpolateRoute } from './geo';
import { orchestrateDisasterResponse, type FleetAssignment } from './agents';
import type { BackendOrchestrateResponse, PersistedStateResponse } from '../services/aiClient';

type BackendAssignment = BackendOrchestrateResponse['assignments'][number];

/** Format current local time as HH:MM for activity timeline labels. */
export function nowTimeLabel(): string {
  return new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
}

/** Format current local time as HH:MM:SS for agent telemetry timestamps. */
export function nowSecLabel(): string {
  return new Date().toLocaleTimeString([], {
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
  });
}

/** Deduct delivered or dispatched cargo from a single warehouse without going negative. */
export function subtractCargo(
  inventory: ReliefRequirement,
  cargo: ReliefRequirement
): ReliefRequirement {
  return {
    food: Math.max(0, inventory.food - cargo.food),
    water: Math.max(0, inventory.water - cargo.water),
    medical: Math.max(0, inventory.medical - cargo.medical),
    blankets: Math.max(0, inventory.blankets - cargo.blankets),
  };
}

/** Apply cargo deduction to the matching warehouse in a warehouse list. */
export function deductWarehouseInventory(
  warehouses: Warehouse[],
  warehouseId: string,
  cargo: ReliefRequirement
): Warehouse[] {
  return warehouses.map((w) =>
    w.id === warehouseId ? { ...w, inventory: subtractCargo(w.inventory, cargo) } : w
  );
}

/** Compute remaining unmet relief needs for an incident with sensible minimum dispatch floors. */
export function computeRemainingNeed(incident: Incident): ReliefRequirement {
  return {
    food: Math.max(100, incident.requirements.food - incident.fulfilled.food),
    water: Math.max(300, incident.requirements.water - incident.fulfilled.water),
    medical: Math.max(20, incident.requirements.medical - incident.fulfilled.medical),
    blankets: Math.max(80, incident.requirements.blankets - incident.fulfilled.blankets),
  };
}

/** Synchronize vehicle positions and availability from updated delivery progress. */
export function applyDeliveryUpdatesToVehicles(
  vehicles: Vehicle[],
  updatedDeliveries: Delivery[]
): Vehicle[] {
  return vehicles.map((v) => {
    const del = updatedDeliveries.find((d) => d.id === v.assignedDeliveryId);
    if (!del) return v;
    const pos = interpolateRoute(del.route, del.progressPct);
    if (del.status === 'delivered') {
      return {
        ...v,
        coordinates: pos,
        status: 'available',
        assignedDeliveryId: undefined,
      };
    }
    return {
      ...v,
      coordinates: pos,
      status: del.progressPct > 85 ? 'delivering' : 'en_route',
    };
  });
}

/** Credit completed delivery cargo toward matching incidents and update containment status. */
export function applyCompletedDeliveriesToIncidents(
  incidents: Incident[],
  completedDeliveries: Delivery[]
): Incident[] {
  return incidents.map((inc) => {
    const matching = completedDeliveries.filter((d) => d.incidentId === inc.id);
    if (matching.length === 0) return inc;

    const added = matching.reduce(
      (acc, d) => ({
        food: acc.food + d.cargo.food,
        water: acc.water + d.cargo.water,
        medical: acc.medical + d.cargo.medical,
        blankets: acc.blankets + d.cargo.blankets,
      }),
      { food: 0, water: 0, medical: 0, blankets: 0 }
    );

    const nextFulfilled = {
      food: Math.min(inc.requirements.food, inc.fulfilled.food + added.food),
      water: Math.min(inc.requirements.water, inc.fulfilled.water + added.water),
      medical: Math.min(inc.requirements.medical, inc.fulfilled.medical + added.medical),
      blankets: Math.min(inc.requirements.blankets, inc.fulfilled.blankets + added.blankets),
    };

    const allMet =
      nextFulfilled.food >= inc.requirements.food * 0.7 &&
      nextFulfilled.water >= inc.requirements.water * 0.7;

    return {
      ...inc,
      fulfilled: nextFulfilled,
      status: allMet ? 'contained' : 'responding',
    };
  });
}

/** Convert persisted backend decision records into UI DecisionExplanation items. */
export function mapPersistedDecisions(
  decisions: NonNullable<PersistedStateResponse['decisions']>
): DecisionExplanation[] {
  return decisions.slice(0, 12).map((d) => ({
    id: d.id,
    agentId: (d.agentId as AgentId | 'orchestrator') || 'orchestrator',
    agentName: d.agentName,
    decision: d.decision,
    rationale: d.rationale,
    timestamp: d.timestamp,
    source: d.source,
  }));
}

/** Merge persisted backend incidents into existing state without duplicating IDs. */
export function mapPersistedIncidents(
  persisted: NonNullable<PersistedStateResponse['incidents']>,
  existing: Incident[]
): Incident[] {
  const existingIds = new Set(existing.map((i) => i.id));
  const recovered: Incident[] = persisted
    .filter((p) => p.id && !existingIds.has(p.id))
    .map((p) => ({
      ...p,
      status: p.status || ('responding' as const),
      reportedAt: p.reportedAt || 'Recovered',
      requirements: p.requirements || {
        food: Math.round((p.affectedPopulation || 500) * 0.65),
        water: Math.round((p.affectedPopulation || 500) * 2.0),
        medical: Math.round((p.affectedPopulation || 500) * 0.1),
        blankets: Math.round((p.affectedPopulation || 500) * 0.45),
      },
      fulfilled: p.fulfilled || { food: 0, water: 0, medical: 0, blankets: 0 },
      isSimulated: true,
      description: p.description || 'Recovered from FastAPI operational persistence.',
    }));
  return recovered.length > 0 ? [...recovered, ...existing] : existing;
}

/** Construct a Delivery object from a FastAPI backend assignment. */
export function buildDeliveryFromBackendAssignment(
  id: string,
  incidentId: string,
  destinationName: string,
  assignment: BackendAssignment,
  progressPct = 4
): Delivery {
  return {
    id,
    incidentId,
    warehouseId: assignment.warehouseId,
    vehicleId: assignment.vehicleId,
    originName: assignment.warehouseName,
    destinationName,
    route: assignment.routeResult.route,
    progressPct,
    etaMinutes: assignment.etaMinutes,
    status: 'in_transit',
    cargo: assignment.cargo,
    distanceKm: assignment.routeResult.distanceKm,
  };
}

/** Construct a Delivery object from a local deterministic FleetAssignment. */
export function buildDeliveryFromLocalAssignment(
  id: string,
  incident: Incident,
  assignment: FleetAssignment,
  progressPct = 4
): Delivery {
  return {
    id,
    incidentId: incident.id,
    warehouseId: assignment.warehouseId,
    vehicleId: assignment.vehicleId,
    originName: assignment.warehouseName,
    destinationName: incident.locationName,
    route: assignment.route,
    progressPct,
    etaMinutes: assignment.etaMinutes,
    status: 'in_transit',
    cargo: assignment.cargo,
    distanceKm: assignment.distanceKm,
  };
}

export interface OfflineWaveDispatchResult {
  newDeliveries: Delivery[];
  assignedVehMap: Record<string, { delId: string; pos: LatLng }>;
  explanations: Array<Omit<DecisionExplanation, 'id' | 'timestamp'>>;
}

/** Run local deterministic orchestration across multiple simulated incidents when FastAPI is unavailable. */
export async function executeOfflineWaveDispatch(
  simIncidents: Incident[],
  warehouses: Warehouse[],
  shelters: Shelter[],
  vehicles: Vehicle[],
  blockedCorridors: BlockedCorridor[]
): Promise<OfflineWaveDispatchResult> {
  const availablePool = [...vehicles];
  const warehousePool = warehouses.map((w) => ({
    ...w,
    inventory: { ...w.inventory },
  }));
  const newDeliveries: Delivery[] = [];
  const assignedVehMap: Record<string, { delId: string; pos: LatLng }> = {};
  const explanations: Array<Omit<DecisionExplanation, 'id' | 'timestamp'>> = [];

  for (const simInc of simIncidents) {
    const orch = await orchestrateDisasterResponse({
      incident: simInc,
      warehouses: warehousePool,
      shelters,
      vehicles: availablePool,
      blockedCorridors,
    });

    const firstAssign = orch.fleet.assignments[0];
    if (!firstAssign) continue;

    const delId = `del-sim-${newDeliveries.length + 1}-${Date.now().toString().slice(-3)}`;
    newDeliveries.push(buildDeliveryFromLocalAssignment(delId, simInc, firstAssign, 6));
    assignedVehMap[firstAssign.vehicleId] = {
      delId,
      pos: firstAssign.route[0],
    };

    const vehIdx = availablePool.findIndex((v) => v.id === firstAssign.vehicleId);
    if (vehIdx >= 0) {
      availablePool[vehIdx] = { ...availablePool[vehIdx], status: 'en_route' };
    }

    const whIdx = warehousePool.findIndex((w) => w.id === firstAssign.warehouseId);
    if (whIdx >= 0) {
      warehousePool[whIdx].inventory = subtractCargo(
        warehousePool[whIdx].inventory,
        firstAssign.cargo
      );
    }

    explanations.push({
      agentId: 'fleet',
      agentName: 'Fleet Management Agent (Offline Fallback)',
      decision: `${firstAssign.callsign} → ${simInc.locationName}`,
      rationale: firstAssign.explanation,
      source: 'deterministic',
    });
  }

  return { newDeliveries, assignedVehMap, explanations };
}
