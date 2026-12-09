from typing import Literal, Optional
from pydantic import BaseModel, Field

DisasterType = Literal["flood", "earthquake", "cyclone"]
SeverityLevel = Literal["critical", "high", "moderate"]
VehicleType = Literal["amphibious", "drone", "cargo_truck", "medical_heli"]
RoutingProvider = Literal["astar", "dijkstra"]


class LatLng(BaseModel):
    lat: float = Field(..., ge=-90, le=90)
    lng: float = Field(..., ge=-180, le=180)


class ReliefRequirement(BaseModel):
    food: int = Field(0, ge=0)
    water: int = Field(0, ge=0)
    medical: int = Field(0, ge=0)
    blankets: int = Field(0, ge=0)


class IncidentInput(BaseModel):
    id: Optional[str] = Field(default=None, max_length=64)
    title: str = Field(..., min_length=3, max_length=140)
    locationName: str = Field(..., min_length=2, max_length=140)
    type: DisasterType
    severity: SeverityLevel
    affectedPopulation: int = Field(..., ge=1, le=1_000_000)
    coordinates: LatLng = Field(default_factory=lambda: LatLng(lat=37.785, lng=-122.255))
    description: Optional[str] = Field(default=None, max_length=600)


class WarehouseInput(BaseModel):
    id: str
    name: str
    coordinates: LatLng
    inventory: ReliefRequirement


class VehicleInput(BaseModel):
    id: str
    callsign: str
    type: VehicleType
    status: Literal["available", "en_route", "delivering", "returning"] = "available"
    coordinates: LatLng
    capacityKg: int = Field(..., ge=1)
    speedKmh: float = Field(..., gt=0)


class BlockedCorridorInput(BaseModel):
    id: str
    name: str
    coordinates: LatLng
    radiusMeters: float = Field(default=1800, gt=0)
    active: bool = True


class RouteRequest(BaseModel):
    origin: LatLng
    destination: LatLng
    blockedCorridors: list[BlockedCorridorInput] = Field(default_factory=list)
    provider: RoutingProvider = "astar"


class RouteResult(BaseModel):
    route: list[LatLng]
    distanceKm: float
    nodePath: list[str]
    avoidedHazards: list[str]
    corridorMode: Literal["road_graph", "aerial_fallback"]
    provider: RoutingProvider


class WeatherSnapshot(BaseModel):
    temperatureC: float
    windSpeedKmh: float
    precipitationMm: float
    condition: str
    source: Literal["open-meteo", "deterministic-fallback"]
    cached: bool
    attribution: str = "Weather data by Open-Meteo.com (CC BY 4.0)"


class AiAnalysisOutput(BaseModel):
    recommendedSeverity: SeverityLevel
    priorityScore: int = Field(..., ge=1, le=100)
    preferredVehicleType: VehicleType
    rationale: str = Field(..., min_length=10, max_length=400)
    tacticalNotes: list[str] = Field(..., min_length=1, max_length=4)


class AiAnalyzeResponse(BaseModel):
    source: Literal["gemini", "deterministic-fallback"]
    model: str
    notice: Optional[str] = None
    analysis: AiAnalysisOutput


class AgentMessage(BaseModel):
    from_agent: str
    to_agent: str
    summary: str


class DecisionLog(BaseModel):
    id: str
    agentId: str
    agentName: str
    decision: str
    rationale: str
    source: Literal["gemini", "deterministic"]
    timestamp: str


class FleetAssignment(BaseModel):
    vehicleId: str
    callsign: str
    warehouseId: str
    warehouseName: str
    cargo: ReliefRequirement
    cargoWeightKg: float
    capacityUtilPct: float
    routeResult: RouteResult
    etaMinutes: int
    explanation: str


class OrchestrateRequest(BaseModel):
    incident: IncidentInput
    warehouses: list[WarehouseInput] = Field(default_factory=list)
    vehicles: list[VehicleInput] = Field(default_factory=list)
    blockedCorridors: list[BlockedCorridorInput] = Field(default_factory=list)
    routingProvider: RoutingProvider = "astar"
    includeWeather: bool = True


class OrchestrateResponse(BaseModel):
    assessedSeverity: SeverityLevel
    priorityScore: int
    requirements: ReliefRequirement
    shortages: ReliefRequirement
    assignments: list[FleetAssignment]
    weather: Optional[WeatherSnapshot] = None
    aiAdvisory: Optional[AiAnalyzeResponse] = None
    messages: list[AgentMessage]
    decisions: list[DecisionLog]
    persistedTo: Literal["firestore", "local-json"]


class ActiveDeliveryInput(BaseModel):
    id: str
    incidentId: str
    warehouseId: str
    vehicleId: str
    progressPct: float = Field(0, ge=0, le=100)
    status: Literal["queued", "dispatched", "in_transit", "delivered"] = "in_transit"


class JointOrchestrateRequest(BaseModel):
    incidents: list[IncidentInput] = Field(..., min_length=1)
    warehouses: list[WarehouseInput] = Field(default_factory=list)
    vehicles: list[VehicleInput] = Field(default_factory=list)
    blockedCorridors: list[BlockedCorridorInput] = Field(default_factory=list)
    existingDeliveries: list[ActiveDeliveryInput] = Field(default_factory=list)
    routingProvider: RoutingProvider = "astar"
    reoptimizationTrigger: Optional[str] = Field(default=None, max_length=64)
    includeWeather: bool = False


class IncidentOptimizationPlan(BaseModel):
    incidentId: str
    title: str
    assessedSeverity: SeverityLevel
    priorityScore: int
    priorityRank: int
    priorityRationale: str
    requirements: ReliefRequirement
    allocated: ReliefRequirement
    unmetDemand: ReliefRequirement
    assignments: list[FleetAssignment]
    constraintsApplied: list[str]


class JointOrchestrateResponse(BaseModel):
    plans: list[IncidentOptimizationPlan]
    updatedWarehouses: list[WarehouseInput]
    updatedVehicles: list[VehicleInput]
    totalUnmetDemand: ReliefRequirement
    reoptimized: bool
    reoptimizationReason: Optional[str] = None
    preservedDeliveryIds: list[str] = Field(default_factory=list)
    messages: list[AgentMessage]
    decisions: list[DecisionLog]
    persistedTo: Literal["firestore", "local-json"]
