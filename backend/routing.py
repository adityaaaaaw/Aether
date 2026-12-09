import heapq
import math
import os
from typing import Dict, List, Tuple

from .models import BlockedCorridorInput, LatLng, RouteResult, RoutingProvider


def haversine_km(a: LatLng, b: LatLng) -> float:
    earth_radius_km = 6371.0
    d_lat = math.radians(b.lat - a.lat)
    d_lng = math.radians(b.lng - a.lng)
    sin_lat = math.sin(d_lat / 2)
    sin_lng = math.sin(d_lng / 2)
    h = (
        sin_lat * sin_lat
        + math.cos(math.radians(a.lat))
        * math.cos(math.radians(b.lat))
        * sin_lng
        * sin_lng
    )
    return round(2 * earth_radius_km * math.atan2(math.sqrt(h), math.sqrt(1 - h)), 3)


# Regional Bayport / SF Bay Road Network Graph (nodes + bidirectional road segments)
ROAD_NODES: Dict[str, LatLng] = {
    "northgate_wh": LatLng(lat=37.8044, lng=-122.2712),
    "eastshore_basin": LatLng(lat=37.7850, lng=-122.2550),
    "bay_bridge_mid": LatLng(lat=37.7980, lng=-122.3450),
    "embarcadero": LatLng(lat=37.7985, lng=-122.3980),
    "civic_center": LatLng(lat=37.7793, lng=-122.4193),
    "mission_corridor": LatLng(lat=37.7640, lng=-122.4250),
    "third_st_causeway": LatLng(lat=37.7680, lng=-122.3950),
    "peninsula_wh": LatLng(lat=37.7340, lng=-122.3920),
    "bayview_lowlands": LatLng(lat=37.7280, lng=-122.3820),
    "sunset_coast": LatLng(lat=37.7520, lng=-122.4980),
    "westward_approach": LatLng(lat=37.8190, lng=-122.4780),
    "marin_staging": LatLng(lat=37.8590, lng=-122.4850),
    "san_mateo_elevated": LatLng(lat=37.7050, lng=-122.3200),
}

ROAD_EDGES: List[Tuple[str, str]] = [
    ("northgate_wh", "eastshore_basin"),
    ("northgate_wh", "bay_bridge_mid"),
    ("northgate_wh", "san_mateo_elevated"),
    ("eastshore_basin", "san_mateo_elevated"),
    ("eastshore_basin", "bay_bridge_mid"),
    ("bay_bridge_mid", "embarcadero"),
    ("embarcadero", "civic_center"),
    ("embarcadero", "third_st_causeway"),
    ("civic_center", "mission_corridor"),
    ("civic_center", "westward_approach"),
    ("civic_center", "sunset_coast"),
    ("mission_corridor", "third_st_causeway"),
    ("mission_corridor", "sunset_coast"),
    ("mission_corridor", "peninsula_wh"),
    ("third_st_causeway", "peninsula_wh"),
    ("peninsula_wh", "bayview_lowlands"),
    ("peninsula_wh", "san_mateo_elevated"),
    ("bayview_lowlands", "san_mateo_elevated"),
    ("sunset_coast", "westward_approach"),
    ("westward_approach", "marin_staging"),
    ("embarcadero", "westward_approach"),
]


def _edge_blocked(
    a: LatLng, b: LatLng, blocked_corridors: List[BlockedCorridorInput]
) -> List[str]:
    midpoint = LatLng(lat=(a.lat + b.lat) / 2, lng=(a.lng + b.lng) / 2)
    hits: List[str] = []
    for blk in blocked_corridors:
        if not blk.active:
            continue
        radius_km = blk.radiusMeters / 1000.0 + 0.45
        if (
            haversine_km(a, blk.coordinates) <= radius_km
            or haversine_km(b, blk.coordinates) <= radius_km
            or haversine_km(midpoint, blk.coordinates) <= radius_km
        ):
            hits.append(blk.name)
    return hits


def _nearest_node(point: LatLng) -> str:
    return min(ROAD_NODES.keys(), key=lambda nid: haversine_km(point, ROAD_NODES[nid]))


def find_safe_route(
    origin: LatLng,
    destination: LatLng,
    blocked_corridors: List[BlockedCorridorInput] | None = None,
    provider: RoutingProvider | None = None,
) -> RouteResult:
    """
    Computes shortest hazard-free path over the regional road graph using A* or Dijkstra.
    Falls back to elevated/aerial corridor only if all ground paths are severed.
    """
    active_provider: RoutingProvider = provider or (
        "dijkstra" if os.getenv("ROUTING_PROVIDER") == "dijkstra" else "astar"
    )
    corridors = blocked_corridors or []

    start_node = _nearest_node(origin)
    end_node = _nearest_node(destination)

    # Build adjacency list excluding blocked edges
    adjacency: Dict[str, List[Tuple[str, float]]] = {nid: [] for nid in ROAD_NODES}
    avoided_hazards: set[str] = set()

    for u, v in ROAD_EDGES:
        hits = _edge_blocked(ROAD_NODES[u], ROAD_NODES[v], corridors)
        if hits:
            avoided_hazards.update(hits)
            continue
        dist = haversine_km(ROAD_NODES[u], ROAD_NODES[v])
        adjacency[u].append((v, dist))
        adjacency[v].append((u, dist))

    # A* / Dijkstra search
    open_heap: List[Tuple[float, float, str]] = [(0.0, 0.0, start_node)]
    came_from: Dict[str, str] = {}
    g_score: Dict[str, float] = {start_node: 0.0}
    visited: set[str] = set()

    while open_heap:
        _, cur_g, current = heapq.heappop(open_heap)
        if current in visited:
            continue
        visited.add(current)

        if current == end_node:
            # Reconstruct node path
            node_path = [end_node]
            while node_path[-1] in came_from:
                node_path.append(came_from[node_path[-1]])
            node_path.reverse()

            waypoints = [origin] + [ROAD_NODES[n] for n in node_path] + [destination]
            total_km = round(
                sum(haversine_km(waypoints[i], waypoints[i + 1]) for i in range(len(waypoints) - 1)),
                2,
            )
            return RouteResult(
                route=waypoints,
                distanceKm=total_km,
                nodePath=node_path,
                avoidedHazards=sorted(avoided_hazards),
                corridorMode="road_graph",
                provider=active_provider,
            )

        for neighbor, weight in adjacency[current]:
            tentative_g = cur_g + weight
            if tentative_g < g_score.get(neighbor, float("inf")):
                came_from[neighbor] = current
                g_score[neighbor] = tentative_g
                h = (
                    haversine_km(ROAD_NODES[neighbor], ROAD_NODES[end_node])
                    if active_provider == "astar"
                    else 0.0
                )
                heapq.heappush(open_heap, (tentative_g + h, tentative_g, neighbor))

    # Aerial fallback if ground graph is completely severed by blockages
    direct_km = round(haversine_km(origin, destination), 2)
    return RouteResult(
        route=[origin, destination],
        distanceKm=direct_km,
        nodePath=["aerial_direct"],
        avoidedHazards=sorted(avoided_hazards),
        corridorMode="aerial_fallback",
        provider=active_provider,
    )
