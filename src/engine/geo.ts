import type { BlockedCorridor, LatLng } from '../types/resqnet';

const routeCache = new Map<string, { route: LatLng[]; distanceKm: number }>();

export function clearRouteCache(): void {
  routeCache.clear();
}

export function haversineKm(a: LatLng, b: LatLng): number {
  const R = 6371;
  const dLat = ((b.lat - a.lat) * Math.PI) / 180;
  const dLng = ((b.lng - a.lng) * Math.PI) / 180;
  const s =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos((a.lat * Math.PI) / 180) *
      Math.cos((b.lat * Math.PI) / 180) *
      Math.sin(dLng / 2) *
      Math.sin(dLng / 2);
  return Number((2 * R * Math.atan2(Math.sqrt(s), Math.sqrt(1 - s))).toFixed(2));
}

export function interpolateRoute(route: LatLng[], progressPct: number): LatLng {
  if (route.length === 0) return { lat: 37.78, lng: -122.41 };
  if (route.length === 1 || progressPct <= 0) return route[0];
  if (progressPct >= 100) return route[route.length - 1];

  const totalSegments = route.length - 1;
  const scaled = (progressPct / 100) * totalSegments;
  const segIndex = Math.min(Math.floor(scaled), totalSegments - 1);
  const segT = scaled - segIndex;
  const start = route[segIndex];
  const end = route[segIndex + 1];

  return {
    lat: start.lat + (end.lat - start.lat) * segT,
    lng: start.lng + (end.lng - start.lng) * segT,
  };
}

export function routeIntersectsBlockage(
  route: LatLng[],
  blockedCorridors: BlockedCorridor[]
): BlockedCorridor | null {
  const activeBlockages = blockedCorridors.filter((b) => b.active);
  if (activeBlockages.length === 0 || route.length === 0) return null;

  for (const point of route) {
    for (const blockage of activeBlockages) {
      const distKm = haversineKm(point, blockage.coordinates);
      if (distKm * 1000 <= blockage.radiusMeters + 450) {
        return blockage;
      }
    }
  }
  return null;
}

export function buildSafeRoute(
  origin: LatLng,
  dest: LatLng,
  blockedCorridors: BlockedCorridor[] = []
): { route: LatLng[]; distanceKm: number; avoidedHazards: string[]; fromCache: boolean } {
  const activeBlockages = blockedCorridors.filter((b) => b.active);
  const cacheKey = `${origin.lat.toFixed(4)},${origin.lng.toFixed(4)}->${dest.lat.toFixed(
    4
  )},${dest.lng.toFixed(4)}|${activeBlockages.map((b) => b.id).join(',')}`;

  const cached = routeCache.get(cacheKey);
  if (cached) {
    return {
      route: cached.route,
      distanceKm: cached.distanceKm,
      avoidedHazards: activeBlockages.map((b) => b.name),
      fromCache: true,
    };
  }

  let mid1: LatLng = {
    lat: origin.lat + (dest.lat - origin.lat) * 0.33 + 0.008,
    lng: origin.lng + (dest.lng - origin.lng) * 0.33 - 0.006,
  };
  let mid2: LatLng = {
    lat: origin.lat + (dest.lat - origin.lat) * 0.68 - 0.004,
    lng: origin.lng + (dest.lng - origin.lng) * 0.68 + 0.005,
  };

  const avoidedHazards: string[] = [];

  for (const blockage of activeBlockages) {
    const baseRoute = [origin, mid1, mid2, dest];
    if (routeIntersectsBlockage(baseRoute, [blockage])) {
      avoidedHazards.push(blockage.name);
      // Shift waypoints perpendicular to avoid the blocked corridor
      const latOffset = blockage.coordinates.lat > origin.lat ? -0.022 : 0.022;
      const lngOffset = blockage.coordinates.lng > origin.lng ? -0.018 : 0.018;
      mid1 = {
        lat: mid1.lat + latOffset,
        lng: mid1.lng + lngOffset,
      };
      mid2 = {
        lat: mid2.lat + latOffset * 0.85,
        lng: mid2.lng + lngOffset * 0.85,
      };
    }
  }

  const route = [origin, mid1, mid2, dest];
  let totalDist = 0;
  for (let i = 0; i < route.length - 1; i++) {
    totalDist += haversineKm(route[i], route[i + 1]);
  }
  const distanceKm = Number(totalDist.toFixed(2));

  routeCache.set(cacheKey, { route, distanceKm });

  return { route, distanceKm, avoidedHazards, fromCache: false };
}
