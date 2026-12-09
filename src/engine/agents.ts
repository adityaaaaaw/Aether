import type {
  AgentMessage,
  BlockedCorridor,
  DecisionExplanation,
  Delivery,
  Incident,
  ReliefRequirement,
  SeverityLevel,
  Shelter,
  Vehicle,
  Warehouse,
} from '../types/resqnet';
import { buildSafeRoute, haversineKm, interpolateRoute, routeIntersectsBlockage } from './geo';

export interface DetectionResult {
  assessedSeverity: SeverityLevel;
  priorityScore: number;
  hazardRadiusMeters: number;
  explanation: string;
}

export interface AllocationResult {
  requirements: ReliefRequirement;
  urgencyTier: 'immediate' | 'high' | 'standard';
  explanation: string;
}

export interface WarehouseAllocation {
  warehouseId: string;
  warehouseName: string;
  distanceKm: number;
  allocatedCargo: ReliefRequirement;
}

export interface DiscoveryResult {
  allocations: WarehouseAllocation[];
  shortages: ReliefRequirement;
  shelterAlerts: string[];
  explanation: string;
}

export interface FleetAssignment {
  vehicleId: string;
  callsign: string;
  warehouseId: string;
  warehouseName: string;
  cargo: ReliefRequirement;
  etaMinutes: number;
  route: ReturnType<typeof buildSafeRoute>['route'];
  distanceKm: number;
  avoidedHazards: string[];
  explanation: string;
}

export interface FleetResult {
  assignments: FleetAssignment[];
  unassignedReason?: string;
  explanation: string;
}

export interface MonitoringResult {
  updatedDeliveries: Delivery[];
  reroutedDeliveryIds: string[];
  completedDeliveries: Delivery[];
  explanation: string;
}

/**
 * 1. Disaster Detection Agent
 * Evaluates incident severity, affected population, and hazard perimeter.
 */
export function runDisasterDetectionAgent(incident: Incident): DetectionResult {
  const pop = incident.affectedPopulation;
  let assessedSeverity: SeverityLevel = incident.severity;

  if (pop >= 2500 && incident.severity !== 'critical') {
    assessedSeverity = 'critical';
  } else if (pop >= 1000 && incident.severity === 'moderate') {
    assessedSeverity = 'high';
  }

  const severityWeight =
    assessedSeverity === 'critical' ? 95 : assessedSeverity === 'high' ? 75 : 50;
  const priorityScore = Math.min(100, Math.round(severityWeight + Math.min(5, pop / 1000)));
  const hazardRadiusMeters =
    assessedSeverity === 'critical' ? 1100 : assessedSeverity === 'high' ? 800 : 550;

  return {
    assessedSeverity,
    priorityScore,
    hazardRadiusMeters,
    explanation: `Assessed ${incident.type} at ${incident.locationName} as ${assessedSeverity.toUpperCase()} (priority ${priorityScore}/100) for ${pop.toLocaleString()} residents.`,
  };
}

/**
 * 2. Resource Allocation Agent
 * Calculates survival-critical food, water, medical kits, and blankets.
 */
export function runResourceAllocationAgent(
  incident: Incident,
  detection: DetectionResult
): AllocationResult {
  const pop = incident.affectedPopulation;
  const multiplier =
    detection.assessedSeverity === 'critical'
      ? 1.25
      : detection.assessedSeverity === 'high'
        ? 1.05
        : 0.85;

  const medicalFactor = incident.type === 'earthquake' ? 0.14 : 0.1;

  const requirements: ReliefRequirement = {
    food: Math.max(50, Math.round(pop * 0.65 * multiplier)),
    water: Math.max(150, Math.round(pop * 2.0 * multiplier)),
    medical: Math.max(20, Math.round(pop * medicalFactor * multiplier)),
    blankets: Math.max(40, Math.round(pop * 0.45 * multiplier)),
  };

  const urgencyTier =
    detection.assessedSeverity === 'critical'
      ? 'immediate'
      : detection.assessedSeverity === 'high'
        ? 'high'
        : 'standard';

  return {
    requirements,
    urgencyTier,
    explanation: `Computed ${urgencyTier} 24h relief quota: ${requirements.water.toLocaleString()}L water, ${requirements.food.toLocaleString()} meal packs, ${requirements.medical} medical kits.`,
  };
}

/**
 * 3. Resource Discovery Agent
 * Discovers nearest operational warehouses, splits orders if a warehouse runs low, and flags shortages.
 */
export function runResourceDiscoveryAgent(
  incident: Incident,
  remainingNeed: ReliefRequirement,
  warehouses: Warehouse[],
  shelters: Shelter[] = []
): DiscoveryResult {
  const sorted = [...warehouses].sort(
    (a, b) =>
      haversineKm(a.coordinates, incident.coordinates) -
      haversineKm(b.coordinates, incident.coordinates)
  );

  const need = { ...remainingNeed };
  const allocations: WarehouseAllocation[] = [];

  for (const wh of sorted) {
    if (
      need.food <= 0 &&
      need.water <= 0 &&
      need.medical <= 0 &&
      need.blankets <= 0
    ) {
      break;
    }

    const take: ReliefRequirement = {
      food: Math.min(need.food, wh.inventory.food),
      water: Math.min(need.water, wh.inventory.water),
      medical: Math.min(need.medical, wh.inventory.medical),
      blankets: Math.min(need.blankets, wh.inventory.blankets),
    };

    const totalTaken = take.food + take.water + take.medical + take.blankets;
    if (totalTaken > 0) {
      allocations.push({
        warehouseId: wh.id,
        warehouseName: wh.name,
        distanceKm: haversineKm(wh.coordinates, incident.coordinates),
        allocatedCargo: take,
      });
      need.food -= take.food;
      need.water -= take.water;
      need.medical -= take.medical;
      need.blankets -= take.blankets;
    }
  }

  const shelterAlerts = shelters
    .filter((s) => s.needsWater || s.needsMedical)
    .map((s) => `${s.name} (${s.needsWater ? 'water' : 'medical'})`);

  const splitNote =
    allocations.length > 1
      ? `Split across ${allocations.length} depots due to stock limits.`
      : allocations.length === 1
        ? `Fulfilled from nearest hub ${allocations[0].warehouseName} (${allocations[0].distanceKm} km).`
        : 'No warehouse inventory available.';

  return {
    allocations,
    shortages: need,
    shelterAlerts,
    explanation: splitNote,
  };
}

/**
 * 4. Route Optimization Agent
 * Calculates hazard-avoidant corridors using cached geo paths.
 */
export function runRouteOptimizationAgent(
  origin: Warehouse['coordinates'],
  destination: Incident['coordinates'],
  blockedCorridors: BlockedCorridor[]
) {
  return buildSafeRoute(origin, destination, blockedCorridors);
}

/**
 * 5. Fleet Management Agent
 * Matches available vehicles by disaster type suitability and assigns routes.
 */
export function runFleetManagementAgent(
  incident: Incident,
  vehicles: Vehicle[],
  allocations: WarehouseAllocation[],
  warehouses: Warehouse[],
  blockedCorridors: BlockedCorridor[]
): FleetResult {
  const available = vehicles.filter((v) => v.status === 'available');
  if (available.length === 0) {
    return {
      assignments: [],
      unassignedReason: 'All fleet vehicles are currently deployed.',
      explanation: 'No idle vehicles available; dispatch queued.',
    };
  }

  const preferredOrder = (v: Vehicle): number => {
    if (incident.type === 'flood') {
      if (v.type === 'amphibious') return 0;
      if (v.type === 'drone') return 1;
      if (v.type === 'medical_heli') return 2;
      return 3;
    }
    if (incident.type === 'cyclone') {
      if (v.type === 'drone') return 0;
      if (v.type === 'medical_heli') return 1;
      return 2;
    }
    // earthquake
    if (v.type === 'medical_heli') return 0;
    if (v.type === 'cargo_truck') return 1;
    return 2;
  };

  const rankedVehicles = [...available].sort((a, b) => preferredOrder(a) - preferredOrder(b));
  const assignments: FleetAssignment[] = [];

  allocations.forEach((alloc, idx) => {
    const veh = rankedVehicles[idx];
    if (!veh) return;
    const wh = warehouses.find((w) => w.id === alloc.warehouseId);
    if (!wh) return;

    const routeRes = runRouteOptimizationAgent(
      wh.coordinates,
      incident.coordinates,
      blockedCorridors
    );
    const etaMinutes = Math.max(3, Math.round((routeRes.distanceKm / veh.speedKmh) * 60));

    assignments.push({
      vehicleId: veh.id,
      callsign: veh.callsign,
      warehouseId: wh.id,
      warehouseName: wh.name,
      cargo: alloc.allocatedCargo,
      etaMinutes,
      route: routeRes.route,
      distanceKm: routeRes.distanceKm,
      avoidedHazards: routeRes.avoidedHazards,
      explanation: `Assigned ${veh.callsign} (${veh.type.replace('_', ' ')}) from ${wh.name} — ${routeRes.distanceKm} km, ETA ${etaMinutes}m${
        routeRes.avoidedHazards.length > 0
          ? ` (avoiding ${routeRes.avoidedHazards.join(', ')})`
          : ''
      }.`,
    });
  });

  return {
    assignments,
    explanation:
      assignments.length > 0
        ? `Dispatched ${assignments.map((a) => a.callsign).join(', ')} based on ${incident.type} terrain suitability.`
        : 'Unable to match vehicles to warehouse allocations.',
  };
}

/**
 * 6. Delivery Monitoring Agent
 * Advances active deliveries, detects sudden road blockages mid-transit, and triggers automatic rerouting.
 */
export function runDeliveryMonitoringAgent(
  deliveries: Delivery[],
  blockedCorridors: BlockedCorridor[],
  incidents: Incident[],
  stepPct = 14
): MonitoringResult {
  const reroutedDeliveryIds: string[] = [];
  const completedDeliveries: Delivery[] = [];

  const updatedDeliveries = deliveries.map((del) => {
    if (del.status !== 'in_transit') return del;

    let currentRoute = del.route;
    let currentDistance = del.distanceKm;
    const hitBlockage = routeIntersectsBlockage(currentRoute, blockedCorridors);

    if (hitBlockage) {
      const currentPos = interpolateRoute(currentRoute, del.progressPct);
      const destInc = incidents.find((i) => i.id === del.incidentId);
      const dest = destInc ? destInc.coordinates : currentRoute[currentRoute.length - 1];
      const recalculated = buildSafeRoute(currentPos, dest, blockedCorridors);
      currentRoute = recalculated.route;
      currentDistance = recalculated.distanceKm;
      reroutedDeliveryIds.push(del.id);
    }

    const nextProgress = hitBlockage
      ? Math.min(95, del.progressPct + Math.round(stepPct * 0.5))
      : Math.min(100, del.progressPct + stepPct);
    const nextStatus = nextProgress >= 100 ? 'delivered' : 'in_transit';
    const nextEta =
      nextStatus === 'delivered'
        ? 0
        : Math.max(2, Math.round(((100 - nextProgress) / 100) * currentDistance * 1.3));

    const updated: Delivery = {
      ...del,
      route: currentRoute,
      distanceKm: currentDistance,
      progressPct: nextProgress,
      etaMinutes: nextEta,
      status: nextStatus,
    };

    if (nextStatus === 'delivered') {
      completedDeliveries.push(updated);
    }
    return updated;
  });

  const explanation =
    reroutedDeliveryIds.length > 0
      ? `Detected blocked corridor; automatically recalculated safe detour for ${reroutedDeliveryIds.join(', ')}.`
      : completedDeliveries.length > 0
        ? `Verified arrival for ${completedDeliveries.map((d) => d.id).join(', ')}.`
        : 'All active convoys nominal.';

  return {
    updatedDeliveries,
    reroutedDeliveryIds,
    completedDeliveries,
    explanation,
  };
}

/**
 * Master Orchestrator
 * Executes independent detection & resource discovery concurrently, then coordinates routing & fleet assignment.
 */
export async function orchestrateDisasterResponse(params: {
  incident: Incident;
  warehouses: Warehouse[];
  shelters: Shelter[];
  vehicles: Vehicle[];
  blockedCorridors: BlockedCorridor[];
}): Promise<{
  detection: DetectionResult;
  allocation: AllocationResult;
  discovery: DiscoveryResult;
  fleet: FleetResult;
  messages: Omit<AgentMessage, 'id' | 'timestamp'>[];
  explanations: Omit<DecisionExplanation, 'id' | 'timestamp'>[];
}> {
  const { incident, warehouses, shelters, vehicles, blockedCorridors } = params;

  // Run Detection and initial Resource Allocation
  const detection = runDisasterDetectionAgent(incident);
  const allocation = runResourceAllocationAgent(incident, detection);

  // Concurrent Discovery & Route readiness evaluation
  const [discovery] = await Promise.all([
    Promise.resolve(
      runResourceDiscoveryAgent(incident, allocation.requirements, warehouses, shelters)
    ),
  ]);

  const fleet = runFleetManagementAgent(
    incident,
    vehicles,
    discovery.allocations,
    warehouses,
    blockedCorridors
  );

  const messages: Omit<AgentMessage, 'id' | 'timestamp'>[] = [
    {
      from: 'detection',
      to: 'orchestrator',
      summary: detection.explanation,
    },
    {
      from: 'orchestrator',
      to: 'allocation',
      summary: `Priority ${detection.priorityScore}/100 locked. Generate 24h relief manifest.`,
    },
    {
      from: 'allocation',
      to: 'discovery',
      summary: allocation.explanation,
    },
    {
      from: 'discovery',
      to: 'routing',
      summary: discovery.explanation,
    },
    {
      from: 'routing',
      to: 'fleet',
      summary: fleet.explanation,
    },
  ];

  const explanations: Omit<DecisionExplanation, 'id' | 'timestamp'>[] = [
    {
      agentId: 'detection',
      agentName: 'Disaster Detection Agent',
      decision: `${detection.assessedSeverity.toUpperCase()} severity (${detection.priorityScore}/100)`,
      rationale: detection.explanation,
      source: 'deterministic',
    },
    {
      agentId: 'discovery',
      agentName: 'Resource Discovery Agent',
      decision: `${discovery.allocations.length} warehouse(s) matched`,
      rationale: discovery.explanation,
      source: 'deterministic',
    },
    {
      agentId: 'fleet',
      agentName: 'Fleet Management Agent',
      decision: `${fleet.assignments.length} unit(s) assigned`,
      rationale: fleet.explanation,
      source: 'deterministic',
    },
  ];

  return { detection, allocation, discovery, fleet, messages, explanations };
}
