import type {
  BlockedCorridor,
  DisasterType,
  Incident,
  LatLng,
  ReliefRequirement,
  SeverityLevel,
  Vehicle,
  Warehouse,
} from '../types/resqnet';

const API_BASE = (import.meta.env.VITE_API_BASE_URL || '').replace(/\/$/, '');

export interface AiAnalysisResponse {
  source: 'gemini' | 'deterministic-fallback' | 'client-fallback';
  model: string;
  notice?: string;
  analysis: {
    recommendedSeverity: SeverityLevel;
    priorityScore: number;
    preferredVehicleType: 'amphibious' | 'drone' | 'cargo_truck' | 'medical_heli';
    rationale: string;
    tacticalNotes: string[];
  };
}

export interface BackendWeatherSnapshot {
  temperatureC: number;
  windSpeedKmh: number;
  precipitationMm: number;
  condition: string;
  source: 'open-meteo' | 'deterministic-fallback';
  cached: boolean;
  attribution: string;
}

export interface BackendRouteResult {
  route: LatLng[];
  distanceKm: number;
  nodePath: string[];
  avoidedHazards: string[];
  corridorMode: 'road_graph' | 'aerial_fallback';
  provider: 'astar' | 'dijkstra';
}

export interface BackendOrchestrateResponse {
  assessedSeverity: SeverityLevel;
  priorityScore: number;
  requirements: ReliefRequirement;
  shortages: ReliefRequirement;
  assignments: Array<{
    vehicleId: string;
    callsign: string;
    warehouseId: string;
    warehouseName: string;
    cargo: ReliefRequirement;
    cargoWeightKg: number;
    capacityUtilPct: number;
    routeResult: BackendRouteResult;
    etaMinutes: number;
    explanation: string;
  }>;
  weather: BackendWeatherSnapshot | null;
  aiAdvisory: AiAnalysisResponse | null;
  messages: Array<{ from_agent: string; to_agent: string; summary: string }>;
  decisions: Array<{
    id: string;
    agentId: string;
    agentName: string;
    decision: string;
    rationale: string;
    source: 'gemini' | 'deterministic';
    timestamp: string;
  }>;
  persistedTo: 'firestore' | 'local-json';
}

export interface PersistedStateResponse {
  incidents: Incident[];
  warehouses: Warehouse[];
  vehicles: Vehicle[];
  decisions: BackendOrchestrateResponse['decisions'];
  deliveries: Array<Record<string, unknown>>;
}

export async function requestIncidentAiAnalysis(payload: {
  title: string;
  locationName: string;
  type: DisasterType;
  severity: SeverityLevel;
  affectedPopulation: number;
  description?: string;
}): Promise<AiAnalysisResponse> {
  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 5000);

    const res = await fetch(`${API_BASE}/api/ai/analyze-incident`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
      signal: controller.signal,
    });
    clearTimeout(timer);

    if (!res.ok) {
      throw new Error(`HTTP ${res.status}`);
    }
    return (await res.json()) as AiAnalysisResponse;
  } catch {
    return {
      source: 'client-fallback',
      model: 'aether-local-engine',
      notice: 'Backend AI proxy unreachable; using local deterministic swarm engine.',
      analysis: {
        recommendedSeverity: payload.severity,
        priorityScore: payload.severity === 'critical' ? 95 : 76,
        preferredVehicleType:
          payload.type === 'flood'
            ? 'amphibious'
            : payload.type === 'cyclone'
              ? 'drone'
              : 'medical_heli',
        rationale: `Local swarm engine assessed ${payload.type} at ${payload.locationName} for ${payload.affectedPopulation.toLocaleString()} residents.`,
        tacticalNotes: ['Dispatch nearest operational depot and monitor corridor telemetry.'],
      },
    };
  }
}

export async function requestBackendOrchestration(params: {
  incident: Incident;
  warehouses: Warehouse[];
  vehicles: Vehicle[];
  blockedCorridors: BlockedCorridor[];
}): Promise<{ ok: true; data: BackendOrchestrateResponse } | { ok: false; reason: string }> {
  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 6500);

    const res = await fetch(`${API_BASE}/api/orchestrate`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        incident: {
          id: params.incident.id,
          title: params.incident.title,
          locationName: params.incident.locationName,
          type: params.incident.type,
          severity: params.incident.severity,
          affectedPopulation: params.incident.affectedPopulation,
          coordinates: params.incident.coordinates,
          description: params.incident.description,
        },
        warehouses: params.warehouses.map((w) => ({
          id: w.id,
          name: w.name,
          coordinates: w.coordinates,
          inventory: w.inventory,
        })),
        vehicles: params.vehicles.map((v) => ({
          id: v.id,
          callsign: v.callsign,
          type: v.type,
          status: v.status,
          coordinates: v.coordinates,
          capacityKg: v.capacityKg,
          speedKmh: v.speedKmh,
        })),
        blockedCorridors: params.blockedCorridors.map((b) => ({
          id: b.id,
          name: b.name,
          coordinates: b.coordinates,
          radiusMeters: b.radiusMeters,
          active: b.active,
        })),
        routingProvider: 'astar',
        includeWeather: true,
      }),
      signal: controller.signal,
    });
    clearTimeout(timer);

    if (!res.ok) {
      return { ok: false, reason: `FastAPI returned HTTP ${res.status}` };
    }
    const data = (await res.json()) as BackendOrchestrateResponse;
    return { ok: true, data };
  } catch {
    return { ok: false, reason: 'FastAPI backend unreachable' };
  }
}

export interface JointIncidentPlan {
  incidentId: string;
  title: string;
  assessedSeverity: SeverityLevel;
  priorityScore: number;
  priorityRank: number;
  priorityRationale: string;
  requirements: ReliefRequirement;
  allocated: ReliefRequirement;
  unmetDemand: ReliefRequirement;
  assignments: BackendOrchestrateResponse['assignments'];
  constraintsApplied: string[];
}

export interface JointOrchestrateResponse {
  plans: JointIncidentPlan[];
  updatedWarehouses: Array<{
    id: string;
    name: string;
    coordinates: LatLng;
    inventory: ReliefRequirement;
  }>;
  updatedVehicles: Array<{
    id: string;
    callsign: string;
    type: 'amphibious' | 'drone' | 'cargo_truck' | 'medical_heli';
    status: 'available' | 'en_route' | 'delivering' | 'returning';
    coordinates: LatLng;
    capacityKg: number;
    speedKmh: number;
  }>;
  totalUnmetDemand: ReliefRequirement;
  reoptimized: boolean;
  reoptimizationReason: string | null;
  preservedDeliveryIds: string[];
  messages: BackendOrchestrateResponse['messages'];
  decisions: BackendOrchestrateResponse['decisions'];
  persistedTo: 'firestore' | 'local-json';
}

export async function requestJointOrchestration(params: {
  incidents: Incident[];
  warehouses: Warehouse[];
  vehicles: Vehicle[];
  blockedCorridors: BlockedCorridor[];
  reoptimizationTrigger?: string;
}): Promise<{ ok: true; data: JointOrchestrateResponse } | { ok: false; reason: string }> {
  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 7500);

    const res = await fetch(`${API_BASE}/api/orchestrate/joint`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        incidents: params.incidents.map((inc) => ({
          id: inc.id,
          title: inc.title,
          locationName: inc.locationName,
          type: inc.type,
          severity: inc.severity,
          affectedPopulation: inc.affectedPopulation,
          coordinates: inc.coordinates,
          description: inc.description,
        })),
        warehouses: params.warehouses.map((w) => ({
          id: w.id,
          name: w.name,
          coordinates: w.coordinates,
          inventory: w.inventory,
        })),
        vehicles: params.vehicles.map((v) => ({
          id: v.id,
          callsign: v.callsign,
          type: v.type,
          status: v.status,
          coordinates: v.coordinates,
          capacityKg: v.capacityKg,
          speedKmh: v.speedKmh,
        })),
        blockedCorridors: params.blockedCorridors.map((b) => ({
          id: b.id,
          name: b.name,
          coordinates: b.coordinates,
          radiusMeters: b.radiusMeters,
          active: b.active,
        })),
        routingProvider: 'astar',
        reoptimizationTrigger: params.reoptimizationTrigger,
        includeWeather: false,
      }),
      signal: controller.signal,
    });
    clearTimeout(timer);

    if (!res.ok) {
      return { ok: false, reason: `FastAPI returned HTTP ${res.status}` };
    }
    const data = (await res.json()) as JointOrchestrateResponse;
    return { ok: true, data };
  } catch {
    return { ok: false, reason: 'FastAPI backend unreachable' };
  }
}

export async function requestBackendRoute(params: {
  origin: LatLng;
  destination: LatLng;
  blockedCorridors: BlockedCorridor[];
}): Promise<BackendRouteResult | null> {
  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 4000);
    const res = await fetch(`${API_BASE}/api/route`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        origin: params.origin,
        destination: params.destination,
        blockedCorridors: params.blockedCorridors.map((b) => ({
          id: b.id,
          name: b.name,
          coordinates: b.coordinates,
          radiusMeters: b.radiusMeters,
          active: b.active,
        })),
        provider: 'astar',
      }),
      signal: controller.signal,
    });
    clearTimeout(timer);
    if (!res.ok) return null;
    return (await res.json()) as BackendRouteResult;
  } catch {
    return null;
  }
}

export async function fetchPersistedState(): Promise<PersistedStateResponse | null> {
  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 3000);
    const res = await fetch(`${API_BASE}/api/state`, { signal: controller.signal });
    clearTimeout(timer);
    if (!res.ok) return null;
    return (await res.json()) as PersistedStateResponse;
  } catch {
    return null;
  }
}

export async function resetPersistedState(): Promise<void> {
  try {
    await fetch(`${API_BASE}/api/state/reset`, { method: 'POST' });
  } catch {
    // Ignore when backend is offline
  }
}

export async function fetchBackendWeather(
  lat: number,
  lng: number
): Promise<BackendWeatherSnapshot | null> {
  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 3500);
    const res = await fetch(`${API_BASE}/api/weather?lat=${lat}&lng=${lng}`, {
      signal: controller.signal,
    });
    clearTimeout(timer);
    if (!res.ok) return null;
    return (await res.json()) as BackendWeatherSnapshot;
  } catch {
    return null;
  }
}
