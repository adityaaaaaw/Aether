from backend.models import BlockedCorridorInput, LatLng
from backend.routing import find_safe_route


def test_astar_finds_road_graph_route():
    origin = LatLng(lat=37.8044, lng=-122.2712)  # Northgate
    dest = LatLng(lat=37.7793, lng=-122.4193)    # Civic Center
    res = find_safe_route(origin, dest, [], provider="astar")
    assert res.corridorMode == "road_graph"
    assert res.provider == "astar"
    assert res.distanceKm > 0
    assert len(res.nodePath) >= 2


def test_dijkstra_avoids_blocked_corridor():
    origin = LatLng(lat=37.8044, lng=-122.2712)  # Northgate
    dest = LatLng(lat=37.7985, lng=-122.3980)    # Embarcadero
    blocked = BlockedCorridorInput(
        id="blk-bridge",
        name="Bay Bridge Midspan",
        coordinates=LatLng(lat=37.7980, lng=-122.3450),
        radiusMeters=1800,
        active=True,
    )
    res = find_safe_route(origin, dest, [blocked], provider="dijkstra")
    assert res.provider == "dijkstra"
    assert "Bay Bridge Midspan" in res.avoidedHazards
    assert "bay_bridge_mid" not in res.nodePath
    assert res.corridorMode == "road_graph"


def test_severed_ground_graph_triggers_aerial_fallback():
    origin = LatLng(lat=37.8044, lng=-122.2712)
    dest = LatLng(lat=37.7520, lng=-122.4980)
    # Huge radius blockage severing all regional ground edges
    total_blockage = BlockedCorridorInput(
        id="blk-total",
        name="Region-Wide Flood Severance",
        coordinates=LatLng(lat=37.775, lng=-122.39),
        radiusMeters=50000,
        active=True,
    )
    res = find_safe_route(origin, dest, [total_blockage], provider="astar")
    assert res.corridorMode == "aerial_fallback"
    assert res.nodePath == ["aerial_direct"]
    assert res.distanceKm > 0
