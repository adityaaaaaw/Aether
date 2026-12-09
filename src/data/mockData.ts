import type {
  ActivityEvent,
  AgentMessage,
  AgentState,
  Delivery,
  Incident,
  Shelter,
  Vehicle,
  Warehouse,
} from '../types/resqnet';

export const MAP_DEFAULT_CENTER = { lat: 37.784, lng: -122.36 };

export const INITIAL_WAREHOUSES: Warehouse[] = [
  {
    id: 'wh-1',
    name: 'Northgate Central Depot',
    district: 'Harbor Logistics Park (Sim)',
    coordinates: { lat: 37.8044, lng: -122.2712 },
    inventory: { food: 4800, water: 12000, medical: 650, blankets: 2400 },
    capacity: { food: 6000, water: 15000, medical: 800, blankets: 3000 },
    status: 'operational',
  },
  {
    id: 'wh-2',
    name: 'Peninsula Relief Hub',
    district: 'South Basin Industrial (Sim)',
    coordinates: { lat: 37.734, lng: -122.392 },
    inventory: { food: 3200, water: 8400, medical: 480, blankets: 1900 },
    capacity: { food: 5000, water: 12000, medical: 700, blankets: 2500 },
    status: 'operational',
  },
  {
    id: 'wh-3',
    name: 'Marin Air & Drone Staging',
    district: 'North Ridge Field (Sim)',
    coordinates: { lat: 37.859, lng: -122.485 },
    inventory: { food: 1850, water: 4200, medical: 520, blankets: 1100 },
    capacity: { food: 3000, water: 7000, medical: 600, blankets: 1800 },
    status: 'operational',
  },
];

export const INITIAL_SHELTERS: Shelter[] = [
  {
    id: 'sh-1',
    name: 'Civic Pavilion Emergency Shelter',
    district: 'Central District (Sim)',
    coordinates: { lat: 37.7793, lng: -122.4193 },
    occupancy: 340,
    capacity: 500,
    needsWater: false,
    needsMedical: false,
  },
  {
    id: 'sh-2',
    name: 'Eastbay Community Commons',
    district: 'Eastshore (Sim)',
    coordinates: { lat: 37.7955, lng: -122.248 },
    occupancy: 410,
    capacity: 450,
    needsWater: true,
    needsMedical: false,
  },
  {
    id: 'sh-3',
    name: 'Sunset High School Sanctuary',
    district: 'West Coastline (Sim)',
    coordinates: { lat: 37.756, lng: -122.486 },
    occupancy: 220,
    capacity: 400,
    needsWater: false,
    needsMedical: true,
  },
  {
    id: 'sh-4',
    name: 'Bayview Gymnasium Relief Center',
    district: 'South Harbor (Sim)',
    coordinates: { lat: 37.728, lng: -122.382 },
    occupancy: 195,
    capacity: 350,
    needsWater: false,
    needsMedical: false,
  },
];

export const INITIAL_INCIDENTS: Incident[] = [
  {
    id: 'inc-101',
    title: 'Estuary Tidal Surge — Sector 4',
    locationName: 'Embarcadero Lowlands (Sim)',
    coordinates: { lat: 37.7985, lng: -122.398 },
    type: 'flood',
    severity: 'high',
    affectedPopulation: 1420,
    status: 'responding',
    reportedAt: '10:14 AM',
    requirements: { food: 900, water: 2800, medical: 140, blankets: 600 },
    fulfilled: { food: 450, water: 1400, medical: 80, blankets: 300 },
    isSimulated: true,
    description:
      'Simulated coastal levee overtopping causing localized street flooding and utility disruption across 6 residential blocks.',
  },
  {
    id: 'inc-102',
    title: 'Minor Bridge Approach Subsidence',
    locationName: 'Westward Causeway (Sim)',
    coordinates: { lat: 37.819, lng: -122.478 },
    type: 'earthquake',
    severity: 'moderate',
    affectedPopulation: 540,
    status: 'contained',
    reportedAt: '09:02 AM',
    requirements: { food: 350, water: 1000, medical: 65, blankets: 220 },
    fulfilled: { food: 350, water: 1000, medical: 65, blankets: 220 },
    isSimulated: true,
    description:
      'Simulated 4.6M tremor aftershock inspection; medical triage and potable water reserves staged at nearby shelter.',
  },
];

export const INITIAL_VEHICLES: Vehicle[] = [
  {
    id: 'veh-1',
    callsign: 'AQUA-01',
    type: 'amphibious',
    status: 'en_route',
    coordinates: { lat: 37.768, lng: -122.395 },
    capacityKg: 2400,
    assignedDeliveryId: 'del-201',
    speedKmh: 42,
    batteryOrFuelPct: 88,
  },
  {
    id: 'veh-2',
    callsign: 'AERO-04',
    type: 'drone',
    status: 'available',
    coordinates: { lat: 37.859, lng: -122.485 },
    capacityKg: 180,
    speedKmh: 95,
    batteryOrFuelPct: 97,
  },
  {
    id: 'veh-3',
    callsign: 'CARGO-07',
    type: 'cargo_truck',
    status: 'available',
    coordinates: { lat: 37.8044, lng: -122.2712 },
    capacityKg: 5200,
    speedKmh: 64,
    batteryOrFuelPct: 92,
  },
  {
    id: 'veh-4',
    callsign: 'HELI-02',
    type: 'medical_heli',
    status: 'available',
    coordinates: { lat: 37.734, lng: -122.392 },
    capacityKg: 1100,
    speedKmh: 185,
    batteryOrFuelPct: 94,
  },
  {
    id: 'veh-5',
    callsign: 'CARGO-11',
    type: 'cargo_truck',
    status: 'available',
    coordinates: { lat: 37.734, lng: -122.392 },
    capacityKg: 4800,
    speedKmh: 60,
    batteryOrFuelPct: 86,
  },
  {
    id: 'veh-6',
    callsign: 'AERO-09',
    type: 'drone',
    status: 'available',
    coordinates: { lat: 37.8044, lng: -122.2712 },
    capacityKg: 200,
    speedKmh: 98,
    batteryOrFuelPct: 100,
  },
];

export const INITIAL_DELIVERIES: Delivery[] = [
  {
    id: 'del-201',
    incidentId: 'inc-101',
    warehouseId: 'wh-2',
    vehicleId: 'veh-1',
    originName: 'Peninsula Relief Hub',
    destinationName: 'Embarcadero Lowlands (Sim)',
    route: [
      { lat: 37.734, lng: -122.392 },
      { lat: 37.752, lng: -122.394 },
      { lat: 37.774, lng: -122.396 },
      { lat: 37.7985, lng: -122.398 },
    ],
    progressPct: 54,
    etaMinutes: 9,
    status: 'in_transit',
    cargo: { food: 450, water: 1400, medical: 60, blankets: 300 },
    distanceKm: 7.4,
  },
];

export const INITIAL_AGENTS: AgentState[] = [
  {
    id: 'detection',
    name: 'Disaster Detection Agent',
    shortName: 'Detection',
    role: 'Telemetry & Hazard Recognition',
    accentColor: '#FF5A1F',
    softBg: '#FFF2EC',
    status: 'analyzing',
    assignedTask: 'Monitoring coastal tide gauges and seismic micro-arrays (Simulated)',
    recentDecisions: [
      'Flagged 1.4m tidal anomaly in Sector 4 (Embarcadero Lowlands)',
      'Verified seismic calm following Westward Causeway aftershock',
    ],
    efficiencyScore: 98.4,
    tasksCompleted: 42,
  },
  {
    id: 'allocation',
    name: 'Resource Allocation Agent',
    shortName: 'Allocation',
    role: 'Demand Modeling & Triage',
    accentColor: '#1B4DFF',
    softBg: '#EEF2FF',
    status: 'coordinating',
    assignedTask: 'Balancing water and medical kit quotas for 1,420 affected residents',
    recentDecisions: [
      'Prioritized 2,800L potable water dispatch for Estuary Tidal Surge',
      'Reserved 20% medical kit buffer at Northgate Central Depot',
    ],
    efficiencyScore: 96.8,
    tasksCompleted: 38,
  },
  {
    id: 'discovery',
    name: 'Resource Discovery Agent',
    shortName: 'Discovery',
    role: 'Inventory & Shelter Matching',
    accentColor: '#0EA5E9',
    softBg: '#F0F9FF',
    status: 'verified',
    assignedTask: 'Indexing regional warehouse stock and shelter capacity',
    recentDecisions: [
      'Matched Peninsula Relief Hub surplus to Sector 4 requirements',
      'Identified water replenishment need at Eastbay Community Commons',
    ],
    efficiencyScore: 97.2,
    tasksCompleted: 51,
  },
  {
    id: 'routing',
    name: 'Route Optimization Agent',
    shortName: 'Routing',
    role: 'Dynamic Corridor Pathfinding',
    accentColor: '#6366F1',
    softBg: '#EEF2FF',
    status: 'executing',
    assignedTask: 'Computing flood-safe corridors avoiding submerged waterfront arteries',
    recentDecisions: [
      'Rerouted AQUA-01 along 3rd St elevated corridor (-6 min ETA)',
      'Cleared aerial corridor A-12 for medical drone sorties',
    ],
    efficiencyScore: 99.1,
    tasksCompleted: 64,
  },
  {
    id: 'fleet',
    name: 'Fleet Management Agent',
    shortName: 'Fleet',
    role: 'Vehicle Dispatch & Readiness',
    accentColor: '#F59E0B',
    softBg: '#FFFBEB',
    status: 'executing',
    assignedTask: 'Managing 6 autonomous & crewed vehicles across 3 staging hubs',
    recentDecisions: [
      'Assigned AQUA-01 amphibious carrier to Sector 4 surge zone',
      'Holding HELI-02 on hot standby for critical trauma extraction',
    ],
    efficiencyScore: 95.9,
    tasksCompleted: 33,
  },
  {
    id: 'monitoring',
    name: 'Delivery Monitoring Agent',
    shortName: 'Monitoring',
    role: 'Live Telemetry & Confirmation',
    accentColor: '#10B981',
    softBg: '#ECFDF5',
    status: 'executing',
    assignedTask: 'Tracking active convoy AQUA-01 (54% complete, 9 min ETA)',
    recentDecisions: [
      'Confirmed unbroken cold-chain telemetry on medical kits',
      'Verified arrival & handoff for Westward Causeway batch #102',
    ],
    efficiencyScore: 99.4,
    tasksCompleted: 47,
  },
];

export const INITIAL_AGENT_MESSAGES: AgentMessage[] = [
  {
    id: 'msg-1',
    from: 'detection',
    to: 'orchestrator',
    summary: 'Sector 4 tidal surge confirmed; 1,420 residents within impact perimeter.',
    timestamp: '10:14:08',
  },
  {
    id: 'msg-2',
    from: 'orchestrator',
    to: 'allocation',
    summary: 'Compute immediate 24h food, water, and medical kit allocation for Sector 4.',
    timestamp: '10:14:11',
  },
  {
    id: 'msg-3',
    from: 'discovery',
    to: 'routing',
    summary: 'Peninsula Relief Hub cleared for 50% initial wave; coordinates locked.',
    timestamp: '10:14:19',
  },
  {
    id: 'msg-4',
    from: 'routing',
    to: 'fleet',
    summary: 'Elevated corridor #3 verified clear; amphibious unit recommended.',
    timestamp: '10:14:25',
  },
  {
    id: 'msg-5',
    from: 'fleet',
    to: 'monitoring',
    summary: 'AQUA-01 dispatched from Peninsula Hub. Telemetry stream handed over.',
    timestamp: '10:15:02',
  },
];

export const INITIAL_ACTIVITIES: ActivityEvent[] = [
  {
    id: 'act-1',
    timestamp: '10:15 AM',
    actor: 'Fleet Management Agent',
    category: 'dispatch',
    message: 'Dispatched AQUA-01 from Peninsula Relief Hub toward Embarcadero Lowlands (Sim).',
    isSimulated: true,
  },
  {
    id: 'act-2',
    timestamp: '10:14 AM',
    actor: 'Disaster Detection Agent',
    category: 'alert',
    message: 'Detected simulated Estuary Tidal Surge in Sector 4 affecting 1,420 residents.',
    isSimulated: true,
  },
  {
    id: 'act-3',
    timestamp: '09:38 AM',
    actor: 'Delivery Monitoring Agent',
    category: 'delivery',
    message: 'Completed relief handoff for Westward Causeway Subsidence (100% fulfilled).',
    isSimulated: true,
  },
  {
    id: 'act-4',
    timestamp: '09:05 AM',
    actor: 'Master Orchestrator',
    category: 'system',
    message: 'Swarm synchronized across 3 regional warehouses and 4 emergency shelters.',
    isSimulated: true,
  },
];

export const SCENARIO_PRESETS = {
  flood: {
    title: 'Delta Monsoon Flash Flood',
    locationName: 'Eastshore River Basin (Sim)',
    coordinates: { lat: 37.785, lng: -122.255 },
    severity: 'critical' as const,
    affectedPopulation: 3200,
    description:
      'Simulated rapid riverine overflow submerging arterial roads and isolating two coastal neighborhoods.',
    requirements: { food: 2200, water: 6400, medical: 320, blankets: 1400 },
  },
  earthquake: {
    title: '6.4M Bay Fault Rupture',
    locationName: 'Central Civic & Mission Corridor (Sim)',
    coordinates: { lat: 37.764, lng: -122.425 },
    severity: 'critical' as const,
    affectedPopulation: 4800,
    description:
      'Simulated shallow urban fault rupture causing structural damage, utility outages, and urgent trauma kit demand.',
    requirements: { food: 3000, water: 8500, medical: 540, blankets: 2200 },
  },
  cyclone: {
    title: 'Category 3 Coastal Cyclone',
    locationName: 'Outer Sunset & Ocean Beach (Sim)',
    coordinates: { lat: 37.752, lng: -122.498 },
    severity: 'high' as const,
    affectedPopulation: 2650,
    description:
      'Simulated cyclonic windfield and storm surge requiring rapid shelter resupply and aerial drone drops.',
    requirements: { food: 1800, water: 5200, medical: 280, blankets: 1600 },
  },
};

export const MULTI_FLOOD_ZONES: Array<{
  title: string;
  locationName: string;
  coordinates: { lat: number; lng: number };
  severity: 'critical' | 'high' | 'moderate';
  affectedPopulation: number;
  description: string;
}> = [
  {
    title: 'Eastshore Levee Breach — Zone A',
    locationName: 'Eastshore River Basin (Sim)',
    coordinates: { lat: 37.785, lng: -122.255 },
    severity: 'critical',
    affectedPopulation: 3200,
    description: 'Primary levee breach submerging arterial roads across Eastshore.',
  },
  {
    title: 'Embarcadero Tidal Overflow — Zone B',
    locationName: 'Embarcadero Lowlands (Sim)',
    coordinates: { lat: 37.7985, lng: -122.398 },
    severity: 'high',
    affectedPopulation: 1650,
    description: 'Storm surge flooding waterfront transit corridors and utilities.',
  },
  {
    title: 'Bayview Creek Backflow — Zone C',
    locationName: 'Bayview Lowlands (Sim)',
    coordinates: { lat: 37.728, lng: -122.382 },
    severity: 'moderate',
    affectedPopulation: 820,
    description: 'Localized drainage backflow isolating shelter access roads.',
  },
];
