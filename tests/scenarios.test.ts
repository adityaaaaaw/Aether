import { describe, expect, it, beforeEach } from 'vitest';
import {
  orchestrateDisasterResponse,
  runDeliveryMonitoringAgent,
  runDisasterDetectionAgent,
  runFleetManagementAgent,
  runResourceAllocationAgent,
  runResourceDiscoveryAgent,
} from '../src/engine/agents';
import { clearRouteCache } from '../src/engine/geo';
import { INITIAL_SHELTERS, INITIAL_VEHICLES, INITIAL_WAREHOUSES } from '../src/data/mockData';
import type { BlockedCorridor, Incident, Warehouse } from '../src/types/resqnet';

describe('Realistic Disaster Adaptation Scenarios', () => {
  beforeEach(() => {
    clearRouteCache();
  });

  it('1. Flood affects multiple locations and orchestrates multi-zone dispatches', async () => {
    const zoneA: Incident = {
      id: 'z-a',
      title: 'Zone A Flood',
      locationName: 'Eastshore',
      coordinates: { lat: 37.785, lng: -122.255 },
      type: 'flood',
      severity: 'critical',
      affectedPopulation: 3000,
      status: 'detected',
      reportedAt: '11:00 AM',
      requirements: { food: 1950, water: 6000, medical: 300, blankets: 1350 },
      fulfilled: { food: 0, water: 0, medical: 0, blankets: 0 },
      description: 'Multi-zone test A',
    };
    const zoneB: Incident = {
      ...zoneA,
      id: 'z-b',
      title: 'Zone B Flood',
      locationName: 'Embarcadero',
      coordinates: { lat: 37.7985, lng: -122.398 },
      severity: 'high',
      affectedPopulation: 1400,
    };

    const resA = await orchestrateDisasterResponse({
      incident: zoneA,
      warehouses: INITIAL_WAREHOUSES,
      shelters: INITIAL_SHELTERS,
      vehicles: INITIAL_VEHICLES,
      blockedCorridors: [],
    });
    const resB = await orchestrateDisasterResponse({
      incident: zoneB,
      warehouses: INITIAL_WAREHOUSES,
      shelters: INITIAL_SHELTERS,
      vehicles: INITIAL_VEHICLES,
      blockedCorridors: [],
    });

    expect(resA.fleet.assignments.length).toBeGreaterThan(0);
    expect(resB.fleet.assignments.length).toBeGreaterThan(0);
  });

  it('2. Warehouse runs out of essential supplies and splits across secondary depots', () => {
    const depletedWarehouses: Warehouse[] = [
      {
        ...INITIAL_WAREHOUSES[0],
        inventory: { food: 100, water: 200, medical: 10, blankets: 50 },
      },
      {
        ...INITIAL_WAREHOUSES[1],
        inventory: { food: 2000, water: 5000, medical: 300, blankets: 1000 },
      },
    ];

    const disc = runResourceDiscoveryAgent(
      {
        id: 'inc-depleted',
        title: 'Supply Crunch',
        locationName: 'Harbor',
        coordinates: { lat: 37.804, lng: -122.275 },
        type: 'flood',
        severity: 'high',
        affectedPopulation: 1000,
        status: 'detected',
        reportedAt: '11:05 AM',
        requirements: { food: 800, water: 2000, medical: 100, blankets: 400 },
        fulfilled: { food: 0, water: 0, medical: 0, blankets: 0 },
        description: 'Warehouse depletion test',
      },
      { food: 800, water: 2000, medical: 100, blankets: 400 },
      depletedWarehouses
    );

    expect(disc.allocations.length).toBe(2);
    expect(disc.shortages.water).toBe(0);
  });

  it('3. Road becomes blocked mid-transit and triggers automatic detour recalculation', () => {
    const blocked: BlockedCorridor = {
      id: 'blk-1',
      name: '3rd St Causeway',
      coordinates: { lat: 37.768, lng: -122.395 },
      radiusMeters: 2200,
      reason: 'Flooded arterial',
      active: true,
    };

    const monitor = runDeliveryMonitoringAgent(
      [
        {
          id: 'del-reroute',
          incidentId: 'inc-1',
          warehouseId: 'wh-2',
          vehicleId: 'veh-1',
          originName: 'Peninsula',
          destinationName: 'Embarcadero',
          route: [
            { lat: 37.734, lng: -122.392 },
            { lat: 37.768, lng: -122.395 },
            { lat: 37.7985, lng: -122.398 },
          ],
          progressPct: 35,
          etaMinutes: 10,
          status: 'in_transit',
          cargo: { food: 200, water: 500, medical: 30, blankets: 100 },
          distanceKm: 7.2,
        },
      ],
      [blocked],
      []
    );

    expect(monitor.reroutedDeliveryIds).toContain('del-reroute');
  });

  it('4. Delivery vehicle becomes unavailable; system assigns fallback or queues gracefully', () => {
    const allBusy = INITIAL_VEHICLES.map((v) => ({ ...v, status: 'en_route' as const }));
    const fleetEmpty = runFleetManagementAgent(
      {
        id: 'inc-v',
        title: 'Test',
        locationName: 'Test',
        coordinates: { lat: 37.78, lng: -122.4 },
        type: 'flood',
        severity: 'high',
        affectedPopulation: 500,
        status: 'detected',
        reportedAt: '11:10 AM',
        requirements: { food: 300, water: 1000, medical: 50, blankets: 200 },
        fulfilled: { food: 0, water: 0, medical: 0, blankets: 0 },
        description: 'Test',
      },
      allBusy,
      [
        {
          warehouseId: 'wh-1',
          warehouseName: 'Northgate',
          distanceKm: 5,
          allocatedCargo: { food: 300, water: 1000, medical: 50, blankets: 200 },
        },
      ],
      INITIAL_WAREHOUSES,
      []
    );

    expect(fleetEmpty.assignments.length).toBe(0);
    expect(fleetEmpty.unassignedReason).toContain('deployed');
  });

  it('5. Incident suddenly escalates in severity and increases relief requirements', () => {
    const baseInc: Incident = {
      id: 'inc-esc',
      title: 'Escalating Surge',
      locationName: 'Marina',
      coordinates: { lat: 37.8, lng: -122.43 },
      type: 'flood',
      severity: 'moderate',
      affectedPopulation: 600,
      status: 'responding',
      reportedAt: '11:15 AM',
      requirements: { food: 0, water: 0, medical: 0, blankets: 0 },
      fulfilled: { food: 0, water: 0, medical: 0, blankets: 0 },
      description: 'Escalation test',
    };

    const beforeAlloc = runResourceAllocationAgent(
      baseInc,
      runDisasterDetectionAgent(baseInc)
    );
    const escalated = { ...baseInc, severity: 'critical' as const, affectedPopulation: 2800 };
    const afterAlloc = runResourceAllocationAgent(
      escalated,
      runDisasterDetectionAgent(escalated)
    );

    expect(afterAlloc.requirements.water).toBeGreaterThan(beforeAlloc.requirements.water * 4);
    expect(afterAlloc.urgencyTier).toBe('immediate');
  });

  it('6. Multiple incidents compete for limited resources and surface shortages', () => {
    const scarceWarehouses: Warehouse[] = [
      {
        ...INITIAL_WAREHOUSES[0],
        inventory: { food: 400, water: 1000, medical: 40, blankets: 200 },
      },
    ];

    const disc = runResourceDiscoveryAgent(
      {
        id: 'inc-comp',
        title: 'High Demand Zone',
        locationName: 'Central',
        coordinates: { lat: 37.78, lng: -122.41 },
        type: 'earthquake',
        severity: 'critical',
        affectedPopulation: 2000,
        status: 'detected',
        reportedAt: '11:20 AM',
        requirements: { food: 1500, water: 4000, medical: 200, blankets: 1000 },
        fulfilled: { food: 0, water: 0, medical: 0, blankets: 0 },
        description: 'Competition test',
      },
      { food: 1500, water: 4000, medical: 200, blankets: 1000 },
      scarceWarehouses
    );

    expect(disc.shortages.water).toBe(3000);
    expect(disc.shortages.food).toBe(1100);
  });
});
