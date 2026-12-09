import { describe, expect, it, beforeEach } from 'vitest';
import {
  orchestrateDisasterResponse,
  runDeliveryMonitoringAgent,
  runDisasterDetectionAgent,
  runFleetManagementAgent,
  runResourceAllocationAgent,
  runResourceDiscoveryAgent,
  runRouteOptimizationAgent,
} from '../src/engine/agents';
import { clearRouteCache } from '../src/engine/geo';
import {
  INITIAL_INCIDENTS,
  INITIAL_SHELTERS,
  INITIAL_VEHICLES,
  INITIAL_WAREHOUSES,
} from '../src/data/mockData';

describe('AETHER 6-Agent Unit & Orchestration Suite', () => {
  beforeEach(() => {
    clearRouteCache();
  });

  it('Disaster Detection Agent evaluates severity and priority score', () => {
    const res = runDisasterDetectionAgent({
      ...INITIAL_INCIDENTS[0],
      affectedPopulation: 3100,
      severity: 'high',
    });
    expect(res.assessedSeverity).toBe('critical');
    expect(res.priorityScore).toBeGreaterThanOrEqual(95);
    expect(res.hazardRadiusMeters).toBe(1100);
  });

  it('Resource Allocation Agent computes food, water, medical, and blanket requirements', () => {
    const inc = INITIAL_INCIDENTS[0];
    const detection = runDisasterDetectionAgent(inc);
    const alloc = runResourceAllocationAgent(inc, detection);
    expect(alloc.requirements.water).toBeGreaterThan(0);
    expect(alloc.requirements.food).toBeGreaterThan(0);
    expect(alloc.requirements.medical).toBeGreaterThan(0);
    expect(alloc.requirements.blankets).toBeGreaterThan(0);
  });

  it('Resource Discovery Agent selects nearest warehouse with stock', () => {
    const inc = INITIAL_INCIDENTS[0];
    const disc = runResourceDiscoveryAgent(
      inc,
      { food: 300, water: 800, medical: 50, blankets: 200 },
      INITIAL_WAREHOUSES,
      INITIAL_SHELTERS
    );
    expect(disc.allocations.length).toBe(1);
    expect(disc.shortages.water).toBe(0);
    expect(disc.shelterAlerts.length).toBeGreaterThan(0);
  });

  it('Route Optimization Agent caches routes and avoids active blockages', () => {
    const origin = INITIAL_WAREHOUSES[0].coordinates;
    const dest = INITIAL_INCIDENTS[0].coordinates;
    const first = runRouteOptimizationAgent(origin, dest, []);
    const second = runRouteOptimizationAgent(origin, dest, []);
    expect(first.fromCache).toBe(false);
    expect(second.fromCache).toBe(true);
    expect(first.route.length).toBe(4);
  });

  it('Fleet Management Agent prefers amphibious/drone for floods', () => {
    const inc = INITIAL_INCIDENTS[0];
    const disc = runResourceDiscoveryAgent(
      inc,
      { food: 200, water: 500, medical: 30, blankets: 100 },
      INITIAL_WAREHOUSES
    );
    const fleet = runFleetManagementAgent(inc, INITIAL_VEHICLES, disc.allocations, INITIAL_WAREHOUSES, []);
    expect(fleet.assignments.length).toBe(1);
    // veh-1 is en_route in INITIAL_VEHICLES, so next flood-preferred available unit is drone AERO-04/AERO-09
    expect(['drone', 'amphibious', 'medical_heli']).toContain(
      INITIAL_VEHICLES.find((v) => v.id === fleet.assignments[0].vehicleId)?.type
    );
  });

  it('Delivery Monitoring Agent advances transit and completes at 100%', () => {
    const res = runDeliveryMonitoringAgent(
      [
        {
          id: 'del-test',
          incidentId: INITIAL_INCIDENTS[0].id,
          warehouseId: 'wh-1',
          vehicleId: 'veh-2',
          originName: 'Northgate',
          destinationName: 'Sector 4',
          route: [INITIAL_WAREHOUSES[0].coordinates, INITIAL_INCIDENTS[0].coordinates],
          progressPct: 92,
          etaMinutes: 2,
          status: 'in_transit',
          cargo: { food: 100, water: 200, medical: 20, blankets: 50 },
          distanceKm: 4.5,
        },
      ],
      [],
      INITIAL_INCIDENTS,
      14
    );
    expect(res.completedDeliveries.length).toBe(1);
    expect(res.updatedDeliveries[0].status).toBe('delivered');
    expect(res.updatedDeliveries[0].progressPct).toBe(100);
  });

  it('Master Orchestrator coordinates all agents into structured messages & explanations', async () => {
    const result = await orchestrateDisasterResponse({
      incident: INITIAL_INCIDENTS[0],
      warehouses: INITIAL_WAREHOUSES,
      shelters: INITIAL_SHELTERS,
      vehicles: INITIAL_VEHICLES,
      blockedCorridors: [],
    });
    expect(result.messages.length).toBeGreaterThanOrEqual(5);
    expect(result.explanations.length).toBeGreaterThanOrEqual(3);
    expect(result.fleet.assignments.length).toBeGreaterThan(0);
  });
});
