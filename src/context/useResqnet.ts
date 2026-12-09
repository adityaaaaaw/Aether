import { createContext, useContext } from 'react';
import type { JointIncidentPlan } from '../services/aiClient';
import type {
  ActivityEvent,
  AgentMessage,
  AgentState,
  BlockedCorridor,
  DecisionExplanation,
  Delivery,
  DisasterType,
  Incident,
  IncidentStatus,
  LatLng,
  PendingApproval,
  SeverityLevel,
  Shelter,
  SimulationState,
  Vehicle,
  Warehouse,
} from '../types/resqnet';

export interface CreateIncidentInput {
  title: string;
  locationName: string;
  type: DisasterType;
  severity: SeverityLevel;
  affectedPopulation: number;
  coordinates?: LatLng;
  description?: string;
}

export interface ResqnetContextValue {
  incidents: Incident[];
  warehouses: Warehouse[];
  shelters: Shelter[];
  vehicles: Vehicle[];
  deliveries: Delivery[];
  agents: AgentState[];
  agentMessages: AgentMessage[];
  activities: ActivityEvent[];
  blockedCorridors: BlockedCorridor[];
  decisionExplanations: DecisionExplanation[];
  pendingApprovals: PendingApproval[];
  jointPlans: JointIncidentPlan[];
  simulation: SimulationState;
  backendMode: 'fastapi' | 'offline-fallback' | 'checking';
  startSimulation: (scenario: DisasterType | 'multi_flood') => void;
  pauseSimulation: () => void;
  resumeSimulation: () => void;
  resetSimulation: () => void;
  setSimulationSpeed: (speed: 1 | 2) => void;
  triggerRoadBlockage: () => void;
  triggerVehicleBreakdown: () => void;
  resolveApproval: (id: string, decision: 'approved' | 'overridden') => void;
  createIncident: (input: CreateIncidentInput) => Incident;
  updateIncidentStatus: (id: string, status: IncidentStatus) => void;
  restockWarehouse: (warehouseId: string) => void;
  dispatchReliefForIncident: (incidentId: string) => void;
}

export const ResqnetContext = createContext<ResqnetContextValue | null>(null);

export function useResqnet(): ResqnetContextValue {
  const ctx = useContext(ResqnetContext);
  if (!ctx) throw new Error('useResqnet must be used inside ResqnetProvider');
  return ctx;
}
