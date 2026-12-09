import React, { useState } from 'react';
import {
  Play,
  Pause,
  RotateCcw,
  Waves,
  Activity,
  Wind,
  FastForward,
  AlertOctagon,
  CheckCircle2,
  ShieldAlert,
  Wrench,
} from 'lucide-react';
import { useResqnet } from '../context/useResqnet';
import { MULTI_FLOOD_ZONES, SCENARIO_PRESETS } from '../data/mockData';
import { DisasterMap } from '../components/map/DisasterMap';
import type { DisasterType, SimulationPhase } from '../types/resqnet';

type ScenarioChoice = DisasterType | 'multi_flood';

const SCENARIO_META: {
  id: ScenarioChoice;
  label: string;
  subtitle: string;
  badge?: string;
  icon: React.ReactNode;
}[] = [
  {
    id: 'multi_flood',
    label: 'Multi-Zone Delta Flood',
    subtitle: '3 simultaneous communities, road blockage & auto-reroute',
    badge: 'SIGNATURE DEMO',
    icon: <Waves className="w-5 h-5 text-[#1B4DFF]" />,
  },
  {
    id: 'flood',
    label: 'Single-Sector Flood',
    subtitle: 'Riverine overflow & submerged arterial roads',
    icon: <Waves className="w-5 h-5 text-[#0EA5E9]" />,
  },
  {
    id: 'earthquake',
    label: 'Earthquake Scenario',
    subtitle: '6.4M fault rupture & urgent medical triage',
    icon: <Activity className="w-5 h-5 text-[#FF5A1F]" />,
  },
  {
    id: 'cyclone',
    label: 'Cyclone Scenario',
    subtitle: 'Category 3 coastal storm & drone resupply',
    icon: <Wind className="w-5 h-5 text-[#6366F1]" />,
  },
];

const PHASES: { key: SimulationPhase; label: string }[] = [
  { key: 'detecting', label: '1. Detection' },
  { key: 'assessing_resources', label: '2. Resource Triage' },
  { key: 'optimizing_routes', label: '3. Route Calc' },
  { key: 'dispatching_fleet', label: '4. Fleet Dispatch' },
  { key: 'active_delivery', label: '5. Live Transit' },
  { key: 'completed', label: '6. Verified' },
];

export const SimulationPage: React.FC = () => {
  const {
    incidents,
    warehouses,
    shelters,
    vehicles,
    deliveries,
    activities,
    blockedCorridors,
    decisionExplanations,
    pendingApprovals,
    jointPlans,
    simulation,
    startSimulation,
    pauseSimulation,
    resumeSimulation,
    resetSimulation,
    setSimulationSpeed,
    triggerRoadBlockage,
    triggerVehicleBreakdown,
    resolveApproval,
  } = useResqnet();

  const [selectedScenario, setSelectedScenario] = useState<ScenarioChoice>(
    simulation.scenario || 'multi_flood'
  );

  const isMulti = selectedScenario === 'multi_flood';
  const preview = isMulti ? null : SCENARIO_PRESETS[selectedScenario];
  const simIncident = incidents.find((i) => i.id === simulation.activeSimIncidentId);
  const simDeliveries = deliveries.filter((d) =>
    simulation.activeSimIncidentIds.includes(d.incidentId)
  );

  const effectivePhase = simulation.phase === 'rerouting' ? 'active_delivery' : simulation.phase;
  const currentPhaseIdx = PHASES.findIndex((p) => p.key === effectivePhase);

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <p className="font-mono-tech text-xs uppercase tracking-widest text-[#FF8A5B] mb-1">
            INTERACTIVE ENGINE · SIMULATED SCENARIOS
          </p>
          <h1 className="font-editorial text-3xl sm:text-4xl text-white">
            Disaster Simulation Studio
          </h1>
        </div>
        <div className="text-xs font-mono-tech px-3 py-1.5 rounded-full aether-glass text-[#525866]">
          STATUS:{' '}
          <span className="font-semibold text-[#121417] uppercase">
            {simulation.phase.replace('_', ' ')}
          </span>
        </div>
      </div>

      {/* Simulation Control Panel */}
      <div className="p-6 rounded-2xl aether-glass space-y-6">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {SCENARIO_META.map((item) => {
            const isSelected = selectedScenario === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setSelectedScenario(item.id)}
                className={`text-left p-4 rounded-xl border transition-all ${
                  isSelected
                    ? 'bg-[#E5F0FF]/90 border-[#121417] shadow-xs'
                    : 'aether-glass-inset hover:border-[#121417]/40'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="p-2 rounded-lg bg-[#F3F2EE]">{item.icon}</div>
                  {item.badge ? (
                    <span className="text-[10px] font-mono-tech uppercase px-2 py-0.5 rounded-full bg-[#1B4DFF] text-white font-semibold">
                      {item.badge}
                    </span>
                  ) : isSelected ? (
                    <span className="text-[10px] font-mono-tech uppercase px-2 py-0.5 rounded-full bg-[#121417] text-white">
                      Selected
                    </span>
                  ) : null}
                </div>
                <div className="font-semibold text-sm text-[#121417] mt-3">{item.label}</div>
                <p className="text-xs text-[#525866] mt-1">{item.subtitle}</p>
              </button>
            );
          })}
        </div>

        {/* Scenario Brief + Action Controls */}
        <div className="pt-5 border-t border-[#F3F2EE] flex flex-col lg:flex-row lg:items-center justify-between gap-5">
          <div className="space-y-1">
            <div className="text-xs font-mono-tech uppercase text-[#8A909E]">
              SCENARIO PARAMETERS (SIMULATED)
            </div>
            {isMulti ? (
              <>
                <div className="text-base font-semibold text-[#121417]">
                  Multi-Zone Delta Flood · 3 Communities (Critical / High / Moderate)
                </div>
                <div className="text-xs text-[#525866]">
                  Affected: <b>5,670 residents</b> across Eastshore, Embarcadero &amp; Bayview ·
                  Includes automatic road blockage &amp; route recalculation
                </div>
              </>
            ) : (
              <>
                <div className="text-base font-semibold text-[#121417]">
                  {preview?.title} · {preview?.locationName}
                </div>
                <div className="text-xs text-[#525866]">
                  Est. Affected: <b>{preview?.affectedPopulation.toLocaleString()}</b> · Water:{' '}
                  <b>{preview?.requirements.water.toLocaleString()}L</b> · Food:{' '}
                  <b>{preview?.requirements.food.toLocaleString()}</b> · Medical:{' '}
                  <b>{preview?.requirements.medical} kits</b>
                </div>
              </>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={() => startSimulation(selectedScenario)}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-[#1B4DFF] text-white text-sm font-semibold hover:bg-[#103AD4] transition-colors shadow-xs"
            >
              <Play className="w-4 h-4 fill-current" />
              {simulation.isRunning ? 'Restart Scenario' : 'Start Simulation'}
            </button>

            {simulation.isRunning && (
              <>
                <button
                  type="button"
                  onClick={simulation.isPaused ? resumeSimulation : pauseSimulation}
                  className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-full bg-white border border-[#E6E4DE] text-sm font-medium text-[#121417] hover:border-[#121417]"
                >
                  {simulation.isPaused ? (
                    <>
                      <Play className="w-3.5 h-3.5" /> Resume
                    </>
                  ) : (
                    <>
                      <Pause className="w-3.5 h-3.5" /> Pause
                    </>
                  )}
                </button>

                {!simulation.roadBlockedTriggered && (
                  <button
                    type="button"
                    onClick={triggerRoadBlockage}
                    className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-full bg-[#FFF2EC] border border-[#FF5A1F]/40 text-xs font-semibold text-[#FF5A1F] hover:bg-[#FF5A1F] hover:text-white transition-colors"
                  >
                    <AlertOctagon className="w-3.5 h-3.5" />
                    Trigger Road Blockage
                  </button>
                )}

                <button
                  type="button"
                  onClick={triggerVehicleBreakdown}
                  className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-full bg-[#EEF2FF] border border-[#1B4DFF]/35 text-xs font-semibold text-[#1B4DFF] hover:bg-[#1B4DFF] hover:text-white transition-colors"
                >
                  <Wrench className="w-3.5 h-3.5" />
                  Simulate Vehicle Breakdown
                </button>
              </>
            )}

            <button
              type="button"
              onClick={() => setSimulationSpeed(simulation.speedMultiplier === 1 ? 2 : 1)}
              className={`inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-full border text-xs font-mono-tech font-semibold ${
                simulation.speedMultiplier === 2
                  ? 'bg-[#EEF2FF] border-[#1B4DFF] text-[#1B4DFF]'
                  : 'bg-white border-[#E6E4DE] text-[#525866]'
              }`}
            >
              <FastForward className="w-3.5 h-3.5" />
              {simulation.speedMultiplier}x SPEED
            </button>

            <button
              type="button"
              onClick={resetSimulation}
              className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-full bg-[#F3F2EE] text-sm font-medium text-[#525866] hover:text-[#121417]"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              Reset
            </button>
          </div>
        </div>

        {/* Phase Progress Stepper */}
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2 pt-2">
          {PHASES.map((p, idx) => {
            const isDone = currentPhaseIdx > idx || simulation.phase === 'completed';
            const isCurrent = currentPhaseIdx === idx && simulation.phase !== 'completed';
            return (
              <div
                key={p.key}
                className={`px-3 py-2 rounded-xl border text-xs font-mono-tech transition-colors ${
                  isCurrent
                    ? 'bg-[#EEF2FF] border-[#1B4DFF] text-[#1B4DFF] font-semibold'
                    : isDone
                      ? 'bg-[#ECFDF5] border-[#10B981]/40 text-[#0D9F6E]'
                      : 'bg-[#FAFAF8] border-[#E6E4DE] text-[#8A909E]'
                }`}
              >
                {p.label}
              </div>
            );
          })}
        </div>
      </div>

      {/* Human-in-the-Loop Approval Banner */}
      {pendingApprovals.map((apr) => (
        <div
          key={apr.id}
          className="p-5 rounded-2xl aether-glass-warm flex flex-col sm:flex-row sm:items-center justify-between gap-4"
        >
          <div className="flex items-start gap-3">
            <ShieldAlert className="w-5 h-5 text-[#1B4DFF] shrink-0 mt-0.5" />
            <div>
              <div className="text-[11px] font-mono-tech uppercase text-[#1B4DFF] font-semibold">
                HUMAN-IN-THE-LOOP AUTHORIZATION
              </div>
              <h3 className="text-sm font-semibold text-[#121417] mt-0.5">{apr.title}</h3>
              <p className="text-xs text-[#525866] mt-0.5">
                {apr.description} · Recommended: <b>{apr.recommendedAction}</b>
              </p>
            </div>
          </div>

          {apr.status === 'pending' ? (
            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() => resolveApproval(apr.id, 'approved')}
                className="px-4 py-2 rounded-full bg-[#10B981] text-white text-xs font-semibold hover:bg-[#0D9F6E]"
              >
                Approve Release
              </button>
              <button
                type="button"
                onClick={() => resolveApproval(apr.id, 'overridden')}
                className="px-4 py-2 rounded-full bg-[#F3F2EE] text-[#121417] text-xs font-medium hover:bg-[#E6E4DE]"
              >
                Override
              </button>
            </div>
          ) : (
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#ECFDF5] text-[#0D9F6E] text-xs font-mono-tech uppercase font-semibold">
              <CheckCircle2 className="w-3.5 h-3.5" />
              {apr.status}
            </span>
          )}
        </div>
      ))}

      {/* Live Map & Telemetry Timeline */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-8 space-y-4">
          <DisasterMap
            incidents={incidents}
            warehouses={warehouses}
            shelters={shelters}
            vehicles={vehicles}
            deliveries={deliveries}
            blockedCorridors={blockedCorridors}
            heightClass="h-[460px]"
            focusCoordinates={
              simIncident
                ? simIncident.coordinates
                : isMulti
                  ? MULTI_FLOOD_ZONES[0].coordinates
                  : preview?.coordinates
            }
          />

          {/* Joint Multi-Incident Optimization Summary (when active) */}
          {jointPlans.length > 0 && (
            <div className="p-5 rounded-2xl aether-glass">
              <div className="flex items-center justify-between mb-3">
                <h2 className="text-base font-semibold text-[#121417]">
                  Joint Resource Allocation ({jointPlans.length} Incidents)
                </h2>
                <span className="text-[10.5px] font-mono-tech uppercase text-[#1B4DFF] font-semibold">
                  SHARED FLEET &amp; STOCK
                </span>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                {jointPlans.map((plan) => (
                  <div key={plan.incidentId} className="p-3.5 rounded-xl aether-glass-inset text-xs">
                    <div className="flex items-center justify-between font-mono-tech text-[10.5px] mb-1">
                      <span className="font-semibold text-[#1B4DFF]">
                        RANK #{plan.priorityRank} · {plan.assessedSeverity.toUpperCase()}
                      </span>
                      <span className="text-[#525866]">{plan.priorityScore}/100</span>
                    </div>
                    <div className="font-semibold text-[#121417] truncate">{plan.title}</div>
                    <div className="text-[#525866] mt-1">
                      Allocated: <b>{plan.allocated.water.toLocaleString()}L</b> water ·{' '}
                      <b>{plan.allocated.food}</b> food
                    </div>
                    <div className="text-[#8A909E] mt-0.5">
                      Unmet: {plan.unmetDemand.water.toLocaleString()}L water · Units:{' '}
                      {plan.assignments.map((a) => a.callsign).join(', ') || 'Queued'}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Decision Explanations */}
          <div className="p-5 rounded-2xl aether-glass">
            <h2 className="text-base font-semibold text-[#121417] mb-3">
              Autonomous Decision Explanations
            </h2>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {decisionExplanations.slice(0, 4).map((exp) => (
                <div
                  key={exp.id}
                  className="p-3.5 rounded-xl aether-glass-inset text-xs"
                >
                  <div className="flex items-center justify-between gap-2 mb-1">
                    <span className="font-semibold text-[#1B4DFF]">{exp.agentName}</span>
                    <span className="font-mono-tech text-[10px] uppercase px-2 py-0.5 rounded-full bg-white border border-[#E6E4DE] text-[#525866]">
                      {exp.source}
                    </span>
                  </div>
                  <div className="font-semibold text-[#121417]">{exp.decision}</div>
                  <p className="text-[#525866] mt-1 leading-relaxed">{exp.rationale}</p>
                </div>
              ))}
            </div>
          </div>
        </div>

        <div className="lg:col-span-4 space-y-5">
          {/* Active Simulated Deliveries */}
          <div className="p-5 rounded-2xl aether-glass">
            <h2 className="text-base font-semibold text-[#121417] mb-3">
              Simulated Wave Deliveries
            </h2>
            {simDeliveries.length === 0 ? (
              <div className="py-6 text-center text-xs text-[#8A909E] bg-[#FAFAF8] rounded-xl border border-dashed border-[#E6E4DE]">
                Start a simulation to watch autonomous vehicle dispatch and live route progress.
              </div>
            ) : (
              <div className="space-y-3">
                {simDeliveries.map((del) => (
                  <div
                    key={del.id}
                    className="p-3.5 rounded-xl aether-glass-inset"
                  >
                    <div className="flex items-center justify-between text-xs font-mono-tech">
                      <span className="font-semibold text-[#121417]">{del.id}</span>
                      <span
                        className={
                          del.status === 'delivered' ? 'text-[#0D9F6E]' : 'text-[#1B4DFF]'
                        }
                      >
                        {del.status === 'delivered' ? 'DELIVERED' : `${del.progressPct}%`}
                      </span>
                    </div>
                    <div className="text-xs text-[#525866] mt-1">
                      {del.originName} → {del.destinationName}
                    </div>
                    <div className="mt-2 h-1.5 w-full rounded-full bg-[#E6E4DE] overflow-hidden">
                      <div
                        className={`h-full transition-all duration-500 ${
                          del.status === 'delivered' ? 'bg-[#10B981]' : 'bg-[#1B4DFF]'
                        }`}
                        style={{ width: `${del.progressPct}%` }}
                      />
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Live Timeline */}
          <div className="p-5 rounded-2xl aether-glass">
            <h2 className="text-base font-semibold text-[#121417] mb-3">
              Operational Timeline
            </h2>
            <div className="space-y-3 max-h-[280px] overflow-y-auto pr-1">
              {activities.slice(0, 8).map((act) => (
                <div key={act.id} className="text-xs border-l-2 border-[#E6E4DE] pl-3 py-0.5">
                  <div className="flex items-center justify-between">
                    <span className="font-semibold text-[#121417]">{act.actor}</span>
                    <span className="font-mono-tech text-[10px] text-[#8A909E]">
                      {act.timestamp}
                    </span>
                  </div>
                  <p className="text-[#525866] mt-0.5">{act.message}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
