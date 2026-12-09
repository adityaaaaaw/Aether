export type DisasterType = 'flood' | 'earthquake' | 'cyclone';

export type SeverityLevel = 'critical' | 'high' | 'moderate';

export type IncidentStatus = 'detected' | 'assessing' | 'responding' | 'contained' | 'resolved';

export type AgentId =
  | 'detection'
  | 'allocation'
  | 'discovery'
  | 'routing'
  | 'fleet'
  | 'monitoring';

export type AgentStatus = 'standby' | 'analyzing' | 'coordinating' | 'executing' | 'verified';

export type VehicleType = 'amphibious' | 'drone' | 'cargo_truck' | 'medical_heli';

export type VehicleStatus = 'available' | 'en_route' | 'delivering' | 'returning';

export type DeliveryStatus = 'queued' | 'dispatched' | 'in_transit' | 'delivered';

export type ResourceCategory = 'food' | 'water' | 'medical' | 'blankets';

export interface LatLng {
  lat: number;
  lng: number;
}

export interface ReliefRequirement {
  food: number; // meal packs
  water: number; // liters
  medical: number; // kits
  blankets: number; // units
}

export interface Incident {
  id: string;
  title: string;
  locationName: string;
  coordinates: LatLng;
  type: DisasterType;
  severity: SeverityLevel;
  affectedPopulation: number;
  status: IncidentStatus;
  reportedAt: string;
  requirements: ReliefRequirement;
  fulfilled: ReliefRequirement;
  isSimulated?: boolean;
  description: string;
}

export interface Warehouse {
  id: string;
  name: string;
  district: string;
  coordinates: LatLng;
  inventory: ReliefRequirement;
  capacity: ReliefRequirement;
  status: 'operational' | 'low_stock';
}

export interface Shelter {
  id: string;
  name: string;
  district: string;
  coordinates: LatLng;
  occupancy: number;
  capacity: number;
  needsWater: boolean;
  needsMedical: boolean;
}

export interface Vehicle {
  id: string;
  callsign: string;
  type: VehicleType;
  status: VehicleStatus;
  coordinates: LatLng;
  capacityKg: number;
  assignedDeliveryId?: string;
  speedKmh: number;
  batteryOrFuelPct: number;
}

export interface Delivery {
  id: string;
  incidentId: string;
  warehouseId: string;
  vehicleId: string;
  originName: string;
  destinationName: string;
  route: LatLng[];
  progressPct: number;
  etaMinutes: number;
  status: DeliveryStatus;
  cargo: ReliefRequirement;
  distanceKm: number;
}

export interface AgentMessage {
  id: string;
  from: AgentId | 'orchestrator';
  to: AgentId | 'orchestrator';
  summary: string;
  timestamp: string;
}

export interface AgentState {
  id: AgentId;
  name: string;
  shortName: string;
  role: string;
  accentColor: string;
  softBg: string;
  status: AgentStatus;
  assignedTask: string;
  recentDecisions: string[];
  efficiencyScore: number;
  tasksCompleted: number;
}

export interface ActivityEvent {
  id: string;
  timestamp: string;
  actor: string;
  category: 'alert' | 'dispatch' | 'agent' | 'delivery' | 'system';
  message: string;
  isSimulated?: boolean;
}

export type SimulationPhase =
  | 'idle'
  | 'detecting'
  | 'assessing_resources'
  | 'optimizing_routes'
  | 'dispatching_fleet'
  | 'active_delivery'
  | 'rerouting'
  | 'completed';

export interface BlockedCorridor {
  id: string;
  name: string;
  coordinates: LatLng;
  radiusMeters: number;
  reason: string;
  active: boolean;
}

export interface DecisionExplanation {
  id: string;
  agentId: AgentId | 'orchestrator';
  agentName: string;
  decision: string;
  rationale: string;
  timestamp: string;
  source: 'gemini' | 'deterministic';
}

export interface PendingApproval {
  id: string;
  title: string;
  description: string;
  recommendedAction: string;
  targetIncidentId: string;
  warehouseId?: string;
  status: 'pending' | 'approved' | 'overridden';
}

export interface SimulationState {
  isRunning: boolean;
  isPaused: boolean;
  scenario: DisasterType | 'multi_flood' | null;
  phase: SimulationPhase;
  tickCount: number;
  speedMultiplier: 1 | 2;
  activeSimIncidentId: string | null;
  activeSimIncidentIds: string[];
  startedAt: string | null;
  roadBlockedTriggered: boolean;
}
