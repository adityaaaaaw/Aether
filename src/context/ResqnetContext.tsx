import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  INITIAL_ACTIVITIES,
  INITIAL_AGENT_MESSAGES,
  INITIAL_AGENTS,
  INITIAL_DELIVERIES,
  INITIAL_INCIDENTS,
  INITIAL_SHELTERS,
  INITIAL_VEHICLES,
  INITIAL_WAREHOUSES,
  MULTI_FLOOD_ZONES,
  SCENARIO_PRESETS,
} from '../data/mockData';
import {
  orchestrateDisasterResponse,
  runDeliveryMonitoringAgent,
  runFleetManagementAgent,
  runResourceDiscoveryAgent,
} from '../engine/agents';
import { buildSafeRoute, clearRouteCache, interpolateRoute } from '../engine/geo';
import {
  fetchPersistedState,
  requestBackendOrchestration,
  requestBackendRoute,
  requestJointOrchestration,
  resetPersistedState,
  type JointIncidentPlan,
} from '../services/aiClient';
import type {
  ActivityEvent,
  AgentId,
  AgentMessage,
  AgentState,
  AgentStatus,
  BlockedCorridor,
  DecisionExplanation,
  Delivery,
  DisasterType,
  Incident,
  IncidentStatus,
  LatLng,
  PendingApproval,
  Shelter,
  SimulationState,
  Vehicle,
  Warehouse,
} from '../types/resqnet';
import { ResqnetContext, type CreateIncidentInput } from './useResqnet';

function nowTimeLabel(): string {
  return new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
}

function nowSecLabel(): string {
  return new Date().toLocaleTimeString([], {
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
  });
}

export const ResqnetProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [incidents, setIncidents] = useState<Incident[]>(INITIAL_INCIDENTS);
  const [warehouses, setWarehouses] = useState<Warehouse[]>(INITIAL_WAREHOUSES);
  const [shelters] = useState<Shelter[]>(INITIAL_SHELTERS);
  const [vehicles, setVehicles] = useState<Vehicle[]>(INITIAL_VEHICLES);
  const [deliveries, setDeliveries] = useState<Delivery[]>(INITIAL_DELIVERIES);
  const [agents, setAgents] = useState<AgentState[]>(INITIAL_AGENTS);
  const [agentMessages, setAgentMessages] = useState<AgentMessage[]>(INITIAL_AGENT_MESSAGES);
  const [activities, setActivities] = useState<ActivityEvent[]>(INITIAL_ACTIVITIES);
  const [blockedCorridors, setBlockedCorridors] = useState<BlockedCorridor[]>([]);
  const [decisionExplanations, setDecisionExplanations] = useState<DecisionExplanation[]>([
    {
      id: 'exp-init-1',
      agentId: 'fleet',
      agentName: 'Fleet Management Agent',
      decision: 'Assigned AQUA-01 to Sector 4 Surge',
      rationale:
        'Selected amphibious carrier due to street flooding and proximity to Peninsula Relief Hub.',
      timestamp: '10:15:02',
      source: 'deterministic',
    },
  ]);
  const [pendingApprovals, setPendingApprovals] = useState<PendingApproval[]>([]);
  const [jointPlans, setJointPlans] = useState<JointIncidentPlan[]>([]);
  const [backendMode, setBackendMode] = useState<'fastapi' | 'offline-fallback' | 'checking'>(
    'checking'
  );

  const [simulation, setSimulation] = useState<SimulationState>({
    isRunning: false,
    isPaused: false,
    scenario: null,
    phase: 'idle',
    tickCount: 0,
    speedMultiplier: 1,
    activeSimIncidentId: null,
    activeSimIncidentIds: [],
    startedAt: null,
    roadBlockedTriggered: false,
  });

  const dispatchInFlightRef = useRef(false);

  const stateRef = useRef({
    simulation,
    incidents,
    warehouses,
    shelters,
    vehicles,
    deliveries,
    blockedCorridors,
  });

  useEffect(() => {
    stateRef.current = {
      simulation,
      incidents,
      warehouses,
      shelters,
      vehicles,
      deliveries,
      blockedCorridors,
    };
  }, [simulation, incidents, warehouses, shelters, vehicles, deliveries, blockedCorridors]);

  // Hydrate persisted operational state from FastAPI on startup
  useEffect(() => {
    let active = true;
    void fetchPersistedState().then((persisted) => {
      if (!active) return;
      if (!persisted) {
        setBackendMode('offline-fallback');
        return;
      }
      setBackendMode('fastapi');
      if (persisted.decisions && persisted.decisions.length > 0) {
        setDecisionExplanations(
          persisted.decisions.slice(0, 12).map((d) => ({
            id: d.id,
            agentId: (d.agentId as AgentId | 'orchestrator') || 'orchestrator',
            agentName: d.agentName,
            decision: d.decision,
            rationale: d.rationale,
            timestamp: d.timestamp,
            source: d.source,
          }))
        );
      }
      if (persisted.incidents && persisted.incidents.length > 0) {
        setIncidents((prev) => {
          const existingIds = new Set(prev.map((i) => i.id));
          const recovered = persisted.incidents
            .filter((p) => p.id && !existingIds.has(p.id))
            .map((p) => ({
              ...p,
              status: p.status || ('responding' as const),
              reportedAt: p.reportedAt || 'Recovered',
              requirements: p.requirements || {
                food: Math.round((p.affectedPopulation || 500) * 0.65),
                water: Math.round((p.affectedPopulation || 500) * 2.0),
                medical: Math.round((p.affectedPopulation || 500) * 0.1),
                blankets: Math.round((p.affectedPopulation || 500) * 0.45),
              },
              fulfilled: p.fulfilled || { food: 0, water: 0, medical: 0, blankets: 0 },
              isSimulated: true,
              description: p.description || 'Recovered from FastAPI operational persistence.',
            }));
          return recovered.length > 0 ? [...recovered, ...prev] : prev;
        });
      }
    });
    return () => {
      active = false;
    };
  }, []);

  const pushActivity = useCallback(
    (actor: string, category: ActivityEvent['category'], message: string) => {
      setActivities((prev) => [
        {
          id: `act-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
          timestamp: nowTimeLabel(),
          actor,
          category,
          message,
          isSimulated: true,
        },
        ...prev.slice(0, 29),
      ]);
    },
    []
  );

  const pushAgentMsg = useCallback(
    (from: AgentId | 'orchestrator', to: AgentId | 'orchestrator', summary: string) => {
      setAgentMessages((prev) => [
        {
          id: `msg-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
          from,
          to,
          summary,
          timestamp: nowSecLabel(),
        },
        ...prev.slice(0, 19),
      ]);
    },
    []
  );

  const pushExplanation = useCallback(
    (entry: Omit<DecisionExplanation, 'id' | 'timestamp'>) => {
      setDecisionExplanations((prev) => [
        {
          ...entry,
          id: `exp-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
          timestamp: nowSecLabel(),
        },
        ...prev.slice(0, 15),
      ]);
    },
    []
  );

  const setAgentUpdate = useCallback(
    (id: AgentId, status: AgentStatus, assignedTask: string, decision?: string) => {
      setAgents((prev) =>
        prev.map((a) =>
          a.id === id
            ? {
                ...a,
                status,
                assignedTask,
                tasksCompleted: decision ? a.tasksCompleted + 1 : a.tasksCompleted,
                recentDecisions: decision
                  ? [decision, ...a.recentDecisions.slice(0, 3)]
                  : a.recentDecisions,
              }
            : a
        )
      );
    },
    []
  );

  const triggerRoadBlockage = useCallback(() => {
    const newBlockage: BlockedCorridor = {
      id: `blk-${Date.now().toString().slice(-4)}`,
      name: 'Bay Bridge & 3rd St Causeway',
      coordinates: { lat: 37.785, lng: -122.345 },
      radiusMeters: 2400,
      reason: 'Sudden floodwater surge & debris obstruction (Simulated)',
      active: true,
    };

    const nextBlocked = [...stateRef.current.blockedCorridors, newBlockage];
    setBlockedCorridors(nextBlocked);
    setSimulation((prev) => ({
      ...prev,
      roadBlockedTriggered: true,
      phase: prev.isRunning ? 'rerouting' : prev.phase,
    }));

    setAgentUpdate(
      'routing',
      'executing',
      'Recalculating safe detours via A* around Bay Bridge & 3rd St Causeway',
      'Detected sudden road blockage; computed elevated detour corridors'
    );
    pushAgentMsg(
      'monitoring',
      'routing',
      `ALERT: ${newBlockage.name} blocked. Requesting A* detour recalculation.`
    );
    pushActivity(
      'Route Optimization Agent',
      'alert',
      `Sudden road blockage at ${newBlockage.name}. Recalculating active delivery corridors.`
    );

    // Recalculate active deliveries using FastAPI POST /api/route (or local fallback)
    const activeDels = stateRef.current.deliveries.filter((d) => d.status === 'in_transit');
    void (async () => {
      for (const del of activeDels) {
        const curPos = interpolateRoute(del.route, del.progressPct);
        const dest = del.route[del.route.length - 1];
        const backendRoute = await requestBackendRoute({
          origin: curPos,
          destination: dest,
          blockedCorridors: nextBlocked,
        });
        if (backendRoute) {
          setBackendMode('fastapi');
          setDeliveries((prev) =>
            prev.map((d) =>
              d.id === del.id
                ? { ...d, route: backendRoute.route, distanceKm: backendRoute.distanceKm }
                : d
            )
          );
          pushExplanation({
            agentId: 'routing',
            agentName: 'Route Optimization Agent (FastAPI A*)',
            decision: `Rerouted ${del.id} (${backendRoute.corridorMode})`,
            rationale: `${newBlockage.name} blocked; A* graph avoided [${backendRoute.avoidedHazards.join(', ') || newBlockage.name}] (${backendRoute.distanceKm} km).`,
            source: 'deterministic',
          });
        } else {
          setBackendMode('offline-fallback');
          const localRoute = buildSafeRoute(curPos, dest, nextBlocked);
          setDeliveries((prev) =>
            prev.map((d) =>
              d.id === del.id
                ? { ...d, route: localRoute.route, distanceKm: localRoute.distanceKm }
                : d
            )
          );
          pushExplanation({
            agentId: 'routing',
            agentName: 'Route Optimization Agent (Offline Fallback)',
            decision: `Rerouted ${del.id} via local engine`,
            rationale: `FastAPI /api/route unreachable; local fallback shifted waypoints around ${newBlockage.name}.`,
            source: 'deterministic',
          });
        }
      }
    })();
  }, [pushActivity, pushAgentMsg, pushExplanation, setAgentUpdate]);

  const triggerVehicleBreakdown = useCallback(() => {
    const activeDels = stateRef.current.deliveries.filter((d) => d.status === 'in_transit');
    if (activeDels.length === 0) {
      pushActivity(
        'Fleet Management Agent',
        'alert',
        'No active in-transit deliveries to simulate a vehicle breakdown.'
      );
      return;
    }

    const targetDel = activeDels[0];
    const failedVeh = stateRef.current.vehicles.find((v) => v.id === targetDel.vehicleId);
    const backupVeh = stateRef.current.vehicles.find(
      (v) => v.status === 'available' && v.id !== targetDel.vehicleId
    );

    if (!backupVeh) {
      pushActivity(
        'Fleet Management Agent',
        'alert',
        `Unit ${failedVeh?.callsign || targetDel.vehicleId} disabled, and no idle backup units are available.`
      );
      return;
    }

    const breakdownPos = interpolateRoute(targetDel.route, targetDel.progressPct);
    const dest = targetDel.route[targetDel.route.length - 1];

    // Mark failed vehicle as returning (disabled) and assign backup vehicle
    setVehicles((prev) =>
      prev.map((v) => {
        if (v.id === targetDel.vehicleId) {
          return {
            ...v,
            status: 'returning',
            assignedDeliveryId: undefined,
            coordinates: breakdownPos,
          };
        }
        if (v.id === backupVeh.id) {
          return {
            ...v,
            status: 'en_route',
            assignedDeliveryId: targetDel.id,
          };
        }
        return v;
      })
    );

    void (async () => {
      const backendRoute = await requestBackendRoute({
        origin: backupVeh.coordinates,
        destination: dest,
        blockedCorridors: stateRef.current.blockedCorridors,
      });

      const newRoute = backendRoute
        ? backendRoute.route
        : buildSafeRoute(backupVeh.coordinates, dest, stateRef.current.blockedCorridors).route;
      const newDist = backendRoute
        ? backendRoute.distanceKm
        : buildSafeRoute(backupVeh.coordinates, dest, stateRef.current.blockedCorridors)
            .distanceKm;

      if (backendRoute) {
        setBackendMode('fastapi');
      } else {
        setBackendMode('offline-fallback');
      }

      setDeliveries((prev) =>
        prev.map((d) =>
          d.id === targetDel.id
            ? {
                ...d,
                vehicleId: backupVeh.id,
                route: newRoute,
                distanceKm: newDist,
                progressPct: 12,
                etaMinutes: Math.max(3, Math.round((newDist / backupVeh.speedKmh) * 60)),
              }
            : d
        )
      );

      setAgentUpdate(
        'fleet',
        'executing',
        `Reassigned ${backupVeh.callsign} after ${failedVeh?.callsign || 'unit'} breakdown`,
        `Recovered ${targetDel.id} with backup unit ${backupVeh.callsign}`
      );
      pushAgentMsg(
        'monitoring',
        'fleet',
        `BREAKDOWN: ${failedVeh?.callsign || targetDel.vehicleId} disabled. Reassigned to ${backupVeh.callsign}.`
      );
      pushActivity(
        'Fleet Management Agent',
        'alert',
        `Vehicle ${failedVeh?.callsign || targetDel.vehicleId} broke down; reassigned ${targetDel.id} to ${backupVeh.callsign} (${newDist} km).`
      );
      pushExplanation({
        agentId: 'fleet',
        agentName: backendRoute
          ? 'Fleet Management Agent (FastAPI)'
          : 'Fleet Management Agent (Offline Fallback)',
        decision: `Reassigned ${targetDel.id} → ${backupVeh.callsign}`,
        rationale: `${failedVeh?.callsign || 'Primary unit'} became unavailable mid-transit; backup unit ${backupVeh.callsign} dispatched via ${backendRoute ? 'A* road graph' : 'local fallback'}.`,
        source: 'deterministic',
      });
    })();
  }, [pushActivity, pushAgentMsg, pushExplanation, setAgentUpdate]);

  const resolveApproval = useCallback(
    (id: string, decision: 'approved' | 'overridden') => {
      setPendingApprovals((prev) =>
        prev.map((p) => (p.id === id ? { ...p, status: decision } : p))
      );
      pushActivity(
        'Operator Console',
        'system',
        `Human operator ${decision} critical reserve reallocation (${id}).`
      );
      pushExplanation({
        agentId: 'orchestrator',
        agentName: 'Master Orchestrator',
        decision: `Operator ${decision} reserve release`,
        rationale:
          decision === 'approved'
            ? 'Human-in-the-loop approved emergency reserve transfer from Northgate Central Depot.'
            : 'Human operator overrode automatic transfer to preserve local medical buffer.',
        source: 'deterministic',
      });
    },
    [pushActivity, pushExplanation]
  );

  const dispatchReliefForIncident = useCallback(
    (incidentId: string) => {
      if (dispatchInFlightRef.current) return;
      const targetIncident = stateRef.current.incidents.find((i) => i.id === incidentId);
      if (!targetIncident) return;

      dispatchInFlightRef.current = true;
      void (async () => {
        try {
          const backendRes = await requestBackendOrchestration({
            incident: targetIncident,
            warehouses: stateRef.current.warehouses,
            vehicles: stateRef.current.vehicles,
            blockedCorridors: stateRef.current.blockedCorridors,
          });

          if (backendRes.ok && backendRes.data.assignments.length > 0) {
            setBackendMode('fastapi');
            const primary = backendRes.data.assignments[0];
            const newDelivery: Delivery = {
              id: `del-${Date.now().toString().slice(-4)}`,
              incidentId: targetIncident.id,
              warehouseId: primary.warehouseId,
              vehicleId: primary.vehicleId,
              originName: primary.warehouseName,
              destinationName: targetIncident.locationName,
              route: primary.routeResult.route,
              progressPct: 4,
              etaMinutes: primary.etaMinutes,
              status: 'in_transit',
              cargo: primary.cargo,
              distanceKm: primary.routeResult.distanceKm,
            };

            setDeliveries((prev) => [newDelivery, ...prev]);
            setVehicles((prev) =>
              prev.map((v) =>
                v.id === primary.vehicleId
                  ? {
                      ...v,
                      status: 'en_route',
                      assignedDeliveryId: newDelivery.id,
                      coordinates: primary.routeResult.route[0],
                    }
                  : v
              )
            );
            setWarehouses((prev) =>
              prev.map((w) =>
                w.id === primary.warehouseId
                  ? {
                      ...w,
                      inventory: {
                        food: Math.max(0, w.inventory.food - primary.cargo.food),
                        water: Math.max(0, w.inventory.water - primary.cargo.water),
                        medical: Math.max(0, w.inventory.medical - primary.cargo.medical),
                        blankets: Math.max(0, w.inventory.blankets - primary.cargo.blankets),
                      },
                    }
                  : w
              )
            );
            setIncidents((prev) =>
              prev.map((inc) =>
                inc.id === targetIncident.id && inc.status !== 'contained'
                  ? { ...inc, status: 'responding' }
                  : inc
              )
            );

            pushExplanation({
              agentId: 'fleet',
              agentName: 'Fleet Management Agent (FastAPI)',
              decision: `Dispatched ${primary.callsign} (${primary.capacityUtilPct}% payload)`,
              rationale: primary.explanation,
              source: 'deterministic',
            });
            pushActivity(
              'Fleet Management Agent',
              'dispatch',
              `[FastAPI] Dispatched ${primary.callsign} from ${primary.warehouseName} to ${targetIncident.locationName}.`
            );
            return;
          }

          if (!backendRes.ok) {
            setBackendMode('offline-fallback');
            pushActivity(
              'Master Orchestrator',
              'system',
              `${backendRes.reason}; using explicit local deterministic fallback.`
            );
          }

          // Local deterministic fallback
          const remainingNeed = {
            food: Math.max(100, targetIncident.requirements.food - targetIncident.fulfilled.food),
            water: Math.max(
              300,
              targetIncident.requirements.water - targetIncident.fulfilled.water
            ),
            medical: Math.max(
              20,
              targetIncident.requirements.medical - targetIncident.fulfilled.medical
            ),
            blankets: Math.max(
              80,
              targetIncident.requirements.blankets - targetIncident.fulfilled.blankets
            ),
          };

          const discovery = runResourceDiscoveryAgent(
            targetIncident,
            remainingNeed,
            stateRef.current.warehouses,
            stateRef.current.shelters
          );

          const fleet = runFleetManagementAgent(
            targetIncident,
            stateRef.current.vehicles,
            discovery.allocations,
            stateRef.current.warehouses,
            stateRef.current.blockedCorridors
          );

          if (fleet.assignments.length === 0) {
            pushActivity(
              'Fleet Management Agent',
              'alert',
              fleet.unassignedReason || `No idle vehicles available for ${targetIncident.title}.`
            );
            return;
          }

          const primary = fleet.assignments[0];
          const newDelivery: Delivery = {
            id: `del-${Date.now().toString().slice(-4)}`,
            incidentId: targetIncident.id,
            warehouseId: primary.warehouseId,
            vehicleId: primary.vehicleId,
            originName: primary.warehouseName,
            destinationName: targetIncident.locationName,
            route: primary.route,
            progressPct: 4,
            etaMinutes: primary.etaMinutes,
            status: 'in_transit',
            cargo: primary.cargo,
            distanceKm: primary.distanceKm,
          };

          setDeliveries((prev) => [newDelivery, ...prev]);
          setVehicles((prev) =>
            prev.map((v) =>
              v.id === primary.vehicleId
                ? {
                    ...v,
                    status: 'en_route',
                    assignedDeliveryId: newDelivery.id,
                    coordinates: primary.route[0],
                  }
                : v
            )
          );
          setIncidents((prev) =>
            prev.map((inc) =>
              inc.id === targetIncident.id && inc.status !== 'contained'
                ? { ...inc, status: 'responding' }
                : inc
            )
          );
          pushExplanation({
            agentId: 'fleet',
            agentName: 'Fleet Management Agent (Offline Fallback)',
            decision: `Dispatched ${primary.callsign}`,
            rationale: primary.explanation,
            source: 'deterministic',
          });
          pushActivity(
            'Fleet Management Agent',
            'dispatch',
            `[Offline Fallback] Dispatched ${primary.callsign} from ${primary.warehouseName} to ${targetIncident.locationName}.`
          );
        } finally {
          dispatchInFlightRef.current = false;
        }
      })();
    },
    [pushActivity, pushExplanation]
  );

  const startSimulation = useCallback(
    (scenario: DisasterType | 'multi_flood') => {
      clearRouteCache();
      setBlockedCorridors([]);
      setPendingApprovals([]);

      let spawnedIncidents: Incident[] = [];

      if (scenario === 'multi_flood') {
        spawnedIncidents = MULTI_FLOOD_ZONES.map((zone, idx) => ({
          id: `inc-sim-${idx + 1}-${Date.now().toString().slice(-3)}`,
          title: zone.title,
          locationName: zone.locationName,
          coordinates: zone.coordinates,
          type: 'flood',
          severity: zone.severity,
          affectedPopulation: zone.affectedPopulation,
          status: 'detected',
          reportedAt: nowTimeLabel(),
          requirements: {
            food: Math.round(zone.affectedPopulation * 0.65),
            water: Math.round(zone.affectedPopulation * 2.0),
            medical: Math.round(zone.affectedPopulation * 0.1),
            blankets: Math.round(zone.affectedPopulation * 0.45),
          },
          fulfilled: { food: 0, water: 0, medical: 0, blankets: 0 },
          isSimulated: true,
          description: zone.description,
        }));
      } else {
        const preset = SCENARIO_PRESETS[scenario];
        spawnedIncidents = [
          {
            id: `inc-sim-${Date.now().toString().slice(-4)}`,
            title: preset.title,
            locationName: preset.locationName,
            coordinates: preset.coordinates,
            type: scenario,
            severity: preset.severity,
            affectedPopulation: preset.affectedPopulation,
            status: 'detected',
            reportedAt: nowTimeLabel(),
            requirements: { ...preset.requirements },
            fulfilled: { food: 0, water: 0, medical: 0, blankets: 0 },
            isSimulated: true,
            description: preset.description,
          },
        ];
      }

      setIncidents((prev) => [
        ...spawnedIncidents,
        ...prev.filter((i) => !i.id.startsWith('inc-sim-')),
      ]);

      const primaryInc = spawnedIncidents[0];
      setSimulation((prev) => ({
        isRunning: true,
        isPaused: false,
        scenario,
        phase: 'detecting',
        tickCount: 0,
        speedMultiplier: prev.speedMultiplier,
        activeSimIncidentId: primaryInc.id,
        activeSimIncidentIds: spawnedIncidents.map((i) => i.id),
        startedAt: nowTimeLabel(),
        roadBlockedTriggered: false,
      }));

      setAgentUpdate(
        'detection',
        'analyzing',
        `Evaluating ${spawnedIncidents.length} affected zone(s)`,
        `Detected ${primaryInc.title} (${primaryInc.severity.toUpperCase()})`
      );
      pushAgentMsg(
        'detection',
        'orchestrator',
        `URGENT (SIM): ${spawnedIncidents.length} flood/hazard zone(s) confirmed. Primary: ${primaryInc.title}.`
      );
      pushActivity(
        'Disaster Detection Agent',
        'alert',
        scenario === 'multi_flood'
          ? 'Signature Multi-Zone Flood triggered across 3 communities (5,670 total residents).'
          : `Simulated ${scenario} scenario initiated: ${primaryInc.title}.`
      );
    },
    [pushActivity, pushAgentMsg, setAgentUpdate]
  );

  const pauseSimulation = useCallback(() => {
    setSimulation((prev) => ({ ...prev, isPaused: true }));
    pushActivity('Master Orchestrator', 'system', 'Simulation paused by operator.');
  }, [pushActivity]);

  const resumeSimulation = useCallback(() => {
    setSimulation((prev) => ({ ...prev, isPaused: false }));
    pushActivity('Master Orchestrator', 'system', 'Simulation resumed by operator.');
  }, [pushActivity]);

  const resetSimulation = useCallback(() => {
    clearRouteCache();
    void resetPersistedState();
    setIncidents(INITIAL_INCIDENTS);
    setWarehouses(INITIAL_WAREHOUSES);
    setVehicles(INITIAL_VEHICLES);
    setDeliveries(INITIAL_DELIVERIES);
    setAgents(INITIAL_AGENTS);
    setAgentMessages(INITIAL_AGENT_MESSAGES);
    setActivities(INITIAL_ACTIVITIES);
    setBlockedCorridors([]);
    setPendingApprovals([]);
    setJointPlans([]);
    setSimulation({
      isRunning: false,
      isPaused: false,
      scenario: null,
      phase: 'idle',
      tickCount: 0,
      speedMultiplier: 1,
      activeSimIncidentId: null,
      activeSimIncidentIds: [],
      startedAt: null,
      roadBlockedTriggered: false,
    });
  }, []);

  const setSimulationSpeed = useCallback((speed: 1 | 2) => {
    setSimulation((prev) => ({ ...prev, speedMultiplier: speed }));
  }, []);

  const createIncident = useCallback(
    (input: CreateIncidentInput): Incident => {
      const newInc: Incident = {
        id: `inc-${Date.now().toString().slice(-4)}`,
        title: input.title,
        locationName: input.locationName,
        coordinates: input.coordinates || {
          lat: 37.76 + (Math.random() - 0.5) * 0.06,
          lng: -122.41 + (Math.random() - 0.5) * 0.12,
        },
        type: input.type,
        severity: input.severity,
        affectedPopulation: input.affectedPopulation,
        status: 'detected',
        reportedAt: nowTimeLabel(),
        requirements: {
          food: Math.round(input.affectedPopulation * 0.65),
          water: Math.round(input.affectedPopulation * 2.0),
          medical: Math.max(25, Math.round(input.affectedPopulation * 0.1)),
          blankets: Math.round(input.affectedPopulation * 0.45),
        },
        fulfilled: { food: 0, water: 0, medical: 0, blankets: 0 },
        isSimulated: true,
        description:
          input.description ||
          `Operator-logged simulated ${input.type} incident at ${input.locationName}.`,
      };

      setIncidents((prev) => [newInc, ...prev]);
      pushActivity(
        'Operator Console',
        'alert',
        `Logged new simulated incident: ${newInc.title} (${newInc.severity}).`
      );
      return newInc;
    },
    [pushActivity]
  );

  const updateIncidentStatus = useCallback(
    (id: string, status: IncidentStatus) => {
      setIncidents((prev) => prev.map((inc) => (inc.id === id ? { ...inc, status } : inc)));
      pushActivity('Operator Console', 'system', `Updated incident ${id} status to ${status}.`);
    },
    [pushActivity]
  );

  const restockWarehouse = useCallback(
    (warehouseId: string) => {
      setWarehouses((prev) =>
        prev.map((w) =>
          w.id === warehouseId
            ? {
                ...w,
                status: 'operational',
                inventory: { ...w.capacity },
              }
            : w
        )
      );
      const wh = stateRef.current.warehouses.find((w) => w.id === warehouseId);
      if (wh) {
        pushActivity(
          'Resource Discovery Agent',
          'system',
          `Replenished ${wh.name} to 100% emergency reserve capacity (Simulated).`
        );
      }
    },
    [pushActivity]
  );

  // Stable simulation heartbeat loop
  useEffect(() => {
    const intervalMs = simulation.speedMultiplier === 2 ? 900 : 1500;
    const timer = setInterval(() => {
      const {
        simulation: sim,
        incidents: curIncidents,
        warehouses: curWarehouses,
        shelters: curShelters,
        vehicles: curVehicles,
        deliveries: curDeliveries,
        blockedCorridors: curBlocked,
      } = stateRef.current;

      if (!sim.isPaused) {
        const hasTransit = curDeliveries.some((d) => d.status === 'in_transit');
        if (hasTransit) {
          const monitor = runDeliveryMonitoringAgent(
            curDeliveries,
            curBlocked,
            curIncidents,
            sim.isRunning ? 14 : 6
          );

          setDeliveries(monitor.updatedDeliveries);
          setVehicles((prevVeh) =>
            prevVeh.map((v) => {
              const del = monitor.updatedDeliveries.find((d) => d.id === v.assignedDeliveryId);
              if (!del) return v;
              const pos = interpolateRoute(del.route, del.progressPct);
              if (del.status === 'delivered') {
                return {
                  ...v,
                  coordinates: pos,
                  status: 'available',
                  assignedDeliveryId: undefined,
                };
              }
              return {
                ...v,
                coordinates: pos,
                status: del.progressPct > 85 ? 'delivering' : 'en_route',
              };
            })
          );

          if (monitor.completedDeliveries.length > 0) {
            setIncidents((prevInc) =>
              prevInc.map((inc) => {
                const matching = monitor.completedDeliveries.filter(
                  (d) => d.incidentId === inc.id
                );
                if (matching.length === 0) return inc;
                const added = matching.reduce(
                  (acc, d) => ({
                    food: acc.food + d.cargo.food,
                    water: acc.water + d.cargo.water,
                    medical: acc.medical + d.cargo.medical,
                    blankets: acc.blankets + d.cargo.blankets,
                  }),
                  { food: 0, water: 0, medical: 0, blankets: 0 }
                );
                const nextFulfilled = {
                  food: Math.min(inc.requirements.food, inc.fulfilled.food + added.food),
                  water: Math.min(inc.requirements.water, inc.fulfilled.water + added.water),
                  medical: Math.min(inc.requirements.medical, inc.fulfilled.medical + added.medical),
                  blankets: Math.min(
                    inc.requirements.blankets,
                    inc.fulfilled.blankets + added.blankets
                  ),
                };
                const allMet =
                  nextFulfilled.food >= inc.requirements.food * 0.7 &&
                  nextFulfilled.water >= inc.requirements.water * 0.7;
                return {
                  ...inc,
                  fulfilled: nextFulfilled,
                  status: allMet ? 'contained' : 'responding',
                };
              })
            );

            monitor.completedDeliveries.forEach((d) => {
              pushActivity(
                'Delivery Monitoring Agent',
                'delivery',
                `Delivery ${d.id} arrived at ${d.destinationName} (${d.cargo.water}L water, ${d.cargo.medical} medical kits).`
              );
            });
          }
        }
      }

      if (!sim.isRunning || sim.isPaused || !sim.scenario || sim.activeSimIncidentIds.length === 0) {
        return;
      }

      const nextTick = sim.tickCount + 1;

      if (nextTick === 1) {
        setSimulation((p) => ({ ...p, tickCount: nextTick, phase: 'assessing_resources' }));
        setAgentUpdate(
          'allocation',
          'coordinating',
          'Computing survival-critical rations & medical kit ratios',
          'Allocated priority relief quotas across active zones'
        );
        setAgentUpdate(
          'discovery',
          'analyzing',
          'Indexing 3 regional depots for immediate stock availability',
          'Verified regional hubs and flagged shelter water needs'
        );
        pushAgentMsg(
          'orchestrator',
          'allocation',
          'Compute immediate 24h relief manifest and query Discovery for nearest hubs.'
        );
        pushActivity(
          'Resource Allocation Agent',
          'agent',
          'Calculated relief manifests and matched operational warehouses.'
        );
      } else if (nextTick === 2) {
        setSimulation((p) => ({ ...p, tickCount: nextTick, phase: 'optimizing_routes' }));
        setAgentUpdate(
          'routing',
          'executing',
          'Calculating A* hazard-avoidant corridors from staging hubs',
          'Locked primary & aerial relief corridors'
        );
        pushAgentMsg(
          'discovery',
          'routing',
          'Warehouse inventory locked. Computing multi-modal safe corridors.'
        );
        pushActivity(
          'Route Optimization Agent',
          'agent',
          'Computed multi-modal relief corridors bypassing flood zones.'
        );
      } else if (nextTick === 3 && !dispatchInFlightRef.current) {
        setSimulation((p) => ({ ...p, tickCount: nextTick, phase: 'dispatching_fleet' }));
        const simIncidents = curIncidents.filter((i) =>
          sim.activeSimIncidentIds.includes(i.id)
        );
        if (simIncidents.length > 0) {
          dispatchInFlightRef.current = true;
          void (async () => {
            try {
              const newDeliveries: Delivery[] = [];
              const assignedVehMap: Record<string, { delId: string; pos: LatLng }> = {};
              let usedOfflineFallback = false;

              // Primary path: Joint Multi-Incident Optimizer (POST /api/orchestrate/joint)
              const jointRes = await requestJointOrchestration({
                incidents: simIncidents,
                warehouses: curWarehouses,
                vehicles: curVehicles,
                blockedCorridors: curBlocked,
                reoptimizationTrigger: sim.roadBlockedTriggered
                  ? 'road_blockage'
                  : 'initial_joint_wave',
              });

              if (jointRes.ok) {
                setBackendMode('fastapi');
                setJointPlans(jointRes.data.plans);

                const whMap = new Map(
                  jointRes.data.updatedWarehouses.map((w) => [w.id, w.inventory])
                );
                setWarehouses((prev) =>
                  prev.map((w) => (whMap.has(w.id) ? { ...w, inventory: whMap.get(w.id)! } : w))
                );

                for (const plan of jointRes.data.plans) {
                  for (const assign of plan.assignments) {
                    const delId = `del-sim-${newDeliveries.length + 1}-${Date.now()
                      .toString()
                      .slice(-3)}`;
                    newDeliveries.push({
                      id: delId,
                      incidentId: plan.incidentId,
                      warehouseId: assign.warehouseId,
                      vehicleId: assign.vehicleId,
                      originName: assign.warehouseName,
                      destinationName:
                        simIncidents.find((s) => s.id === plan.incidentId)?.locationName ||
                        plan.title,
                      route: assign.routeResult.route,
                      progressPct: 6,
                      etaMinutes: assign.etaMinutes,
                      status: 'in_transit',
                      cargo: assign.cargo,
                      distanceKm: assign.routeResult.distanceKm,
                    });
                    assignedVehMap[assign.vehicleId] = {
                      delId,
                      pos: assign.routeResult.route[0],
                    };
                  }
                  pushExplanation({
                    agentId: 'orchestrator',
                    agentName: `Joint Optimizer (Rank #${plan.priorityRank})`,
                    decision: `${plan.title} · ${plan.assignments.length} unit(s)`,
                    rationale: `${plan.priorityRationale} Unmet water: ${plan.unmetDemand.water}L.`,
                    source: 'deterministic',
                  });
                }

                for (const dec of jointRes.data.decisions) {
                  pushExplanation({
                    agentId: 'orchestrator',
                    agentName: dec.agentName,
                    decision: dec.decision,
                    rationale: dec.rationale,
                    source: dec.source,
                  });
                }
              } else {
                usedOfflineFallback = true;
                const availablePool = [...curVehicles];
                const warehousePool = curWarehouses.map((w) => ({
                  ...w,
                  inventory: { ...w.inventory },
                }));

                for (const simInc of simIncidents) {
                  const orch = await orchestrateDisasterResponse({
                    incident: simInc,
                    warehouses: warehousePool,
                    shelters: curShelters,
                    vehicles: availablePool,
                    blockedCorridors: curBlocked,
                  });

                  const firstAssign = orch.fleet.assignments[0];
                  if (firstAssign) {
                    const delId = `del-sim-${newDeliveries.length + 1}-${Date.now()
                      .toString()
                      .slice(-3)}`;
                    newDeliveries.push({
                      id: delId,
                      incidentId: simInc.id,
                      warehouseId: firstAssign.warehouseId,
                      vehicleId: firstAssign.vehicleId,
                      originName: firstAssign.warehouseName,
                      destinationName: simInc.locationName,
                      route: firstAssign.route,
                      progressPct: 6,
                      etaMinutes: firstAssign.etaMinutes,
                      status: 'in_transit',
                      cargo: firstAssign.cargo,
                      distanceKm: firstAssign.distanceKm,
                    });
                    assignedVehMap[firstAssign.vehicleId] = {
                      delId,
                      pos: firstAssign.route[0],
                    };
                    const idx = availablePool.findIndex((v) => v.id === firstAssign.vehicleId);
                    if (idx >= 0) {
                      availablePool[idx] = { ...availablePool[idx], status: 'en_route' };
                    }
                    const whIdx = warehousePool.findIndex((w) => w.id === firstAssign.warehouseId);
                    if (whIdx >= 0) {
                      warehousePool[whIdx].inventory = {
                        food: Math.max(
                          0,
                          warehousePool[whIdx].inventory.food - firstAssign.cargo.food
                        ),
                        water: Math.max(
                          0,
                          warehousePool[whIdx].inventory.water - firstAssign.cargo.water
                        ),
                        medical: Math.max(
                          0,
                          warehousePool[whIdx].inventory.medical - firstAssign.cargo.medical
                        ),
                        blankets: Math.max(
                          0,
                          warehousePool[whIdx].inventory.blankets - firstAssign.cargo.blankets
                        ),
                      };
                    }
                    pushExplanation({
                      agentId: 'fleet',
                      agentName: 'Fleet Management Agent (Offline Fallback)',
                      decision: `${firstAssign.callsign} → ${simInc.locationName}`,
                      rationale: firstAssign.explanation,
                      source: 'deterministic',
                    });
                  }
                }
              }

              if (usedOfflineFallback) {
                setBackendMode('offline-fallback');
                pushActivity(
                  'Master Orchestrator',
                  'system',
                  'FastAPI backend unreachable; executed simulation via local deterministic fallback.'
                );
              }

              if (newDeliveries.length > 0) {
                setDeliveries((prev) => [...newDeliveries, ...prev]);
                setVehicles((prev) =>
                  prev.map((v) =>
                    assignedVehMap[v.id]
                      ? {
                          ...v,
                          status: 'en_route',
                          assignedDeliveryId: assignedVehMap[v.id].delId,
                          coordinates: assignedVehMap[v.id].pos,
                        }
                      : v
                  )
                );
                setIncidents((prev) =>
                  prev.map((i) =>
                    sim.activeSimIncidentIds.includes(i.id) ? { ...i, status: 'responding' } : i
                  )
                );
                setAgentUpdate(
                  'fleet',
                  'executing',
                  `Coordinating ${newDeliveries.length} active relief units en route`,
                  `Dispatched ${newDeliveries.length} convoy/drone units across affected zones`
                );
                setAgentUpdate(
                  'monitoring',
                  'executing',
                  'Streaming live GPS & cargo integrity telemetry',
                  'Telemetry lock established on simulated relief convoy'
                );
                pushAgentMsg(
                  'fleet',
                  'monitoring',
                  `Convoy (${newDeliveries.length} units) departed. Live ETA tracking active.`
                );
                pushActivity(
                  'Fleet Management Agent',
                  'dispatch',
                  `Dispatched ${newDeliveries.length} relief units across ${simIncidents.length} zone(s).`
                );

                if (sim.scenario === 'multi_flood') {
                  setPendingApprovals([
                    {
                      id: 'apr-1',
                      title: 'Approve Critical Reserve Reallocation',
                      description:
                        'Eastshore Zone A requires 40% reserve water release from Northgate Central Depot.',
                      recommendedAction: 'Release 4,800L reserve water & 200 medical kits',
                      targetIncidentId: simIncidents[0].id,
                      warehouseId: 'wh-1',
                      status: 'pending',
                    },
                  ]);
                }
              }
            } finally {
              dispatchInFlightRef.current = false;
            }
          })();
        }
      } else if (nextTick === 6 && sim.scenario === 'multi_flood' && !sim.roadBlockedTriggered) {
        setSimulation((p) => ({ ...p, tickCount: nextTick }));
        triggerRoadBlockage();
      } else if (nextTick >= 4 && nextTick < 12) {
        setSimulation((p) => ({ ...p, tickCount: nextTick, phase: 'active_delivery' }));
      } else if (nextTick >= 12) {
        setSimulation((p) => ({
          ...p,
          tickCount: nextTick,
          phase: 'completed',
          isRunning: false,
        }));
        setAgentUpdate(
          'monitoring',
          'verified',
          'All simulated wave deliveries verified at destination',
          'Closed active simulation wave with 100% route completion'
        );
        setAgentUpdate('detection', 'standby', 'Continuous perimeter watch (Simulated)');
        setAgentUpdate('routing', 'verified', 'Corridors clear; standing by for next event');
        pushAgentMsg(
          'monitoring',
          'orchestrator',
          'Simulation wave completed. All relief quotas delivered and verified.'
        );
        pushActivity(
          'Master Orchestrator',
          'system',
          'Simulated disaster response cycle completed successfully.'
        );
      }
    }, intervalMs);

    return () => clearInterval(timer);
  }, [
    simulation.speedMultiplier,
    pushActivity,
    pushAgentMsg,
    pushExplanation,
    setAgentUpdate,
    triggerRoadBlockage,
  ]);

  return (
    <ResqnetContext.Provider
      value={{
        incidents,
        warehouses,
        shelters,
        vehicles,
        deliveries,
        agents,
        agentMessages,
        activities,
        blockedCorridors,
        decisionExplanations,
        pendingApprovals,
        jointPlans,
        simulation,
        backendMode,
        startSimulation,
        pauseSimulation,
        resumeSimulation,
        resetSimulation,
        setSimulationSpeed,
        triggerRoadBlockage,
        triggerVehicleBreakdown,
        resolveApproval,
        createIncident,
        updateIncidentStatus,
        restockWarehouse,
        dispatchReliefForIncident,
      }}
    >
      {children}
    </ResqnetContext.Provider>
  );
};
