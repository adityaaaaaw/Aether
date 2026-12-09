import { describe, expect, it } from 'vitest';
import {
  applyCompletedDeliveriesToIncidents,
  applyDeliveryUpdatesToVehicles,
  computeRemainingNeed,
  deductWarehouseInventory,
  mapPersistedIncidents,
  subtractCargo,
} from '../src/engine/stateHelpers';
import { INITIAL_INCIDENTS, INITIAL_VEHICLES, INITIAL_WAREHOUSES } from '../src/data/mockData';
import type { Delivery } from '../src/types/resqnet';

describe('stateHelpers unit tests', () => {
  it('subtractCargo and deductWarehouseInventory never produce negative stock', () => {
    const result = subtractCargo(
      { food: 100, water: 200, medical: 10, blankets: 20 },
      { food: 150, water: 50, medical: 10, blankets: 30 }
    );
    expect(result).toEqual({ food: 0, water: 150, medical: 0, blankets: 0 });

    const wh = INITIAL_WAREHOUSES[0];
    const updated = deductWarehouseInventory(INITIAL_WAREHOUSES, wh.id, {
      food: 100,
      water: 500,
      medical: 25,
      blankets: 50,
    });
    expect(updated[0].inventory.food).toBe(Math.max(0, wh.inventory.food - 100));
    expect(updated[0].inventory.water).toBe(Math.max(0, wh.inventory.water - 500));
  });

  it('computeRemainingNeed respects minimum dispatch floors', () => {
    const inc = {
      ...INITIAL_INCIDENTS[0],
      requirements: { food: 100, water: 300, medical: 20, blankets: 80 },
      fulfilled: { food: 90, water: 290, medical: 18, blankets: 70 },
    };
    expect(computeRemainingNeed(inc)).toEqual({
      food: 100,
      water: 300,
      medical: 20,
      blankets: 80,
    });
  });

  it('applyDeliveryUpdatesToVehicles releases vehicle when delivery completes', () => {
    const veh = { ...INITIAL_VEHICLES[0], status: 'en_route' as const, assignedDeliveryId: 'del-1' };
    const del: Delivery = {
      id: 'del-1',
      incidentId: INITIAL_INCIDENTS[0].id,
      warehouseId: INITIAL_WAREHOUSES[0].id,
      vehicleId: veh.id,
      originName: 'Hub',
      destinationName: 'Zone',
      route: [
        { lat: 37.75, lng: -122.4 },
        { lat: 37.78, lng: -122.42 },
      ],
      progressPct: 100,
      etaMinutes: 0,
      status: 'delivered',
      cargo: { food: 100, water: 300, medical: 10, blankets: 50 },
      distanceKm: 5,
    };

    const updated = applyDeliveryUpdatesToVehicles([veh], [del]);
    expect(updated[0].status).toBe('available');
    expect(updated[0].assignedDeliveryId).toBeUndefined();
  });

  it('applyCompletedDeliveriesToIncidents marks incident contained at >=70% food & water', () => {
    const inc = {
      ...INITIAL_INCIDENTS[0],
      requirements: { food: 100, water: 200, medical: 20, blankets: 40 },
      fulfilled: { food: 0, water: 0, medical: 0, blankets: 0 },
      status: 'responding' as const,
    };
    const del: Delivery = {
      id: 'del-2',
      incidentId: inc.id,
      warehouseId: 'wh-1',
      vehicleId: 'veh-1',
      originName: 'Hub',
      destinationName: 'Zone',
      route: [{ lat: 37.75, lng: -122.4 }],
      progressPct: 100,
      etaMinutes: 0,
      status: 'delivered',
      cargo: { food: 75, water: 150, medical: 15, blankets: 30 },
      distanceKm: 3,
    };

    const updated = applyCompletedDeliveriesToIncidents([inc], [del]);
    expect(updated[0].status).toBe('contained');
    expect(updated[0].fulfilled.water).toBe(150);
  });

  it('mapPersistedIncidents merges without duplicating existing incident IDs', () => {
    const existing = [INITIAL_INCIDENTS[0]];
    const merged = mapPersistedIncidents(
      [
        {
          id: INITIAL_INCIDENTS[0].id,
          title: 'Duplicate',
          locationName: 'Dup',
          coordinates: { lat: 37.7, lng: -122.4 },
          type: 'flood',
          severity: 'high',
          affectedPopulation: 100,
        },
        {
          id: 'inc-recovered-99',
          title: 'Recovered Surge',
          locationName: 'Bayview',
          coordinates: { lat: 37.73, lng: -122.39 },
          type: 'flood',
          severity: 'critical',
          affectedPopulation: 800,
        },
      ],
      existing
    );

    expect(merged).toHaveLength(2);
    expect(merged[0].id).toBe('inc-recovered-99');
  });
});
