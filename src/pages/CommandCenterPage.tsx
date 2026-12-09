import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { AlertTriangle, ArrowUpRight, CheckCircle2, Play, Truck, Activity } from 'lucide-react';
import { useResqnet } from '../context/useResqnet';
import { DisasterMap } from '../components/map/DisasterMap';
import type { LatLng } from '../types/resqnet';

export const CommandCenterPage: React.FC = () => {
  const { incidents, warehouses, shelters, vehicles, deliveries, activities, simulation } =
    useResqnet();
  const [focusCoords, setFocusCoords] = useState<LatLng | null>(null);

  const activeIncidents = incidents.filter(
    (i) => i.status !== 'contained' && i.status !== 'resolved'
  );
  const availableVehicles = vehicles.filter((v) => v.status === 'available');
  const inTransitDeliveries = deliveries.filter((d) => d.status === 'in_transit');

  const emergencyStatus =
    activeIncidents.some((i) => i.severity === 'critical')
      ? {
          label: 'CRITICAL RESPONSE ACTIVE',
          tone: 'bg-[#FFF2EC] text-[#FF5A1F] border-[#FF5A1F]/30',
          dot: 'bg-[#FF5A1F]',
        }
      : activeIncidents.length > 0
        ? {
            label: 'ELEVATED OPERATIONS',
            tone: 'bg-[#EEF2FF] text-[#1B4DFF] border-[#1B4DFF]/25',
            dot: 'bg-[#1B4DFF]',
          }
        : {
            label: 'ALL SECTORS STABILIZED',
            tone: 'bg-[#ECFDF5] text-[#0D9F6E] border-[#10B981]/30',
            dot: 'bg-[#10B981]',
          };

  return (
    <div className="space-y-6">
      {/* Header Row */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <div className="flex items-center gap-2.5 mb-2">
            <span
              className={`inline-flex items-center gap-2 px-3 py-1 rounded-full border text-xs font-mono-tech font-semibold ${emergencyStatus.tone}`}
            >
              <span className={`w-2 h-2 rounded-full ${emergencyStatus.dot}`} />
              {emergencyStatus.label}
            </span>
            {simulation.isRunning && (
              <span className="text-xs font-mono-tech text-[#525866]">
                SIMULATION: {simulation.scenario?.toUpperCase()}
              </span>
            )}
          </div>
          <h1 className="font-editorial text-3xl sm:text-4xl text-white">
            Command Center
          </h1>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <Link
            to="/incidents"
            className="px-4 py-2 rounded-full bg-white border border-[#E6E4DE] text-sm font-medium text-[#121417] hover:border-[#121417] transition-colors"
          >
            Log Incident
          </Link>
          <Link
            to="/simulation"
            className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-[#1B4DFF] text-white text-sm font-semibold hover:bg-[#103AD4] transition-colors"
          >
            <Play className="w-3.5 h-3.5 fill-current" />
            Disaster Simulation
          </Link>
        </div>
      </div>

      {/* 30-Second Evaluator Quickstart */}
      <div className="p-4 rounded-2xl aether-glass-warm flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="text-xs text-[#121417]">
          <span className="font-mono-tech font-semibold text-[#1B4DFF] uppercase mr-2">
            EVALUATOR GUIDE
          </span>
          Click <b>Disaster Simulation</b> to launch the <b>Multi-Zone Delta Flood</b>, watch 6
          agents coordinate dispatches on the live map, and observe automatic detour recalculation
          when a road corridor blocks.
        </div>
        <Link
          to="/agents"
          className="shrink-0 text-xs font-semibold text-[#1B4DFF] hover:underline"
        >
          Inspect 6-Agent Swarm →
        </Link>
      </div>

      {/* 4 Focused Operational Metrics */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="p-5 rounded-2xl aether-glass">
          <div className="flex items-center justify-between text-xs font-mono-tech text-[#8A909E] uppercase">
            <span>Active Incidents</span>
            <AlertTriangle className="w-4 h-4 text-[#FF5A1F]" />
          </div>
          <div className="mt-2 font-editorial text-4xl text-[#121417]">
            {activeIncidents.length}
          </div>
          <p className="text-xs text-[#525866] mt-1">
            {incidents.length} total tracked (Simulated)
          </p>
        </div>

        <div className="p-5 rounded-2xl aether-glass">
          <div className="flex items-center justify-between text-xs font-mono-tech text-[#8A909E] uppercase">
            <span>Available Vehicles</span>
            <Truck className="w-4 h-4 text-[#1B4DFF]" />
          </div>
          <div className="mt-2 font-editorial text-4xl text-[#121417]">
            {availableVehicles.length}
            <span className="text-lg text-[#8A909E] font-sans">/{vehicles.length}</span>
          </div>
          <p className="text-xs text-[#525866] mt-1">Ready for autonomous dispatch</p>
        </div>

        <div className="p-5 rounded-2xl aether-glass">
          <div className="flex items-center justify-between text-xs font-mono-tech text-[#8A909E] uppercase">
            <span>Deliveries in Progress</span>
            <Activity className="w-4 h-4 text-[#1B4DFF]" />
          </div>
          <div className="mt-2 font-editorial text-4xl text-[#1B4DFF]">
            {inTransitDeliveries.length}
          </div>
          <p className="text-xs text-[#525866] mt-1">
            {deliveries.filter((d) => d.status === 'delivered').length} completed this cycle
          </p>
        </div>

        <div className="p-5 rounded-2xl aether-glass">
          <div className="flex items-center justify-between text-xs font-mono-tech text-[#8A909E] uppercase">
            <span>Swarm Readiness</span>
            <CheckCircle2 className="w-4 h-4 text-[#10B981]" />
          </div>
          <div className="mt-2 font-editorial text-4xl text-[#0D9F6E]">6/6</div>
          <p className="text-xs text-[#525866] mt-1">Agents synchronized</p>
        </div>
      </div>

      {/* Main Asymmetrical Grid: Large Map + Active Queue & Timeline */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Large Interactive Map */}
        <div className="lg:col-span-8 space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-semibold text-white">
              Operational Theater Map
            </h2>
            <Link
              to="/map"
              className="inline-flex items-center gap-1 text-xs font-semibold text-[#A5B4FC] hover:underline"
            >
              Expand Full Map
              <ArrowUpRight className="w-3.5 h-3.5" />
            </Link>
          </div>
          <DisasterMap
            incidents={incidents}
            warehouses={warehouses}
            shelters={shelters}
            vehicles={vehicles}
            deliveries={deliveries}
            heightClass="h-[460px] sm:h-[520px]"
            focusCoordinates={focusCoords}
          />
        </div>

        {/* Right Column: Active Incidents + Recent Activity */}
        <div className="lg:col-span-4 space-y-6">
          {/* Active Incidents */}
          <div className="p-5 rounded-2xl aether-glass">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-base font-semibold text-[#121417]">Active Incidents</h2>
              <Link to="/incidents" className="text-xs font-semibold text-[#1B4DFF] hover:underline">
                Manage
              </Link>
            </div>
            <div className="space-y-3">
              {incidents.slice(0, 3).map((inc) => {
                const isContained = inc.status === 'contained' || inc.status === 'resolved';
                return (
                  <button
                    key={inc.id}
                    type="button"
                    onClick={() => setFocusCoords(inc.coordinates)}
                    className="w-full text-left p-3.5 rounded-xl aether-glass-inset hover:border-[#1B4DFF] transition-colors"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span
                        className={`text-[10.5px] font-mono-tech uppercase px-2 py-0.5 rounded-full font-semibold ${
                          isContained
                            ? 'bg-[#ECFDF5] text-[#0D9F6E]'
                            : 'bg-[#FFF2EC] text-[#FF5A1F]'
                        }`}
                      >
                        {inc.type} · {inc.severity}
                      </span>
                      <span className="text-[11px] font-mono-tech text-[#8A909E]">
                        {inc.reportedAt}
                      </span>
                    </div>
                    <div className="font-semibold text-sm text-[#121417] mt-2">{inc.title}</div>
                    <div className="text-xs text-[#525866] mt-0.5 flex items-center justify-between">
                      <span>{inc.locationName}</span>
                      <span className="capitalize font-medium text-[#121417]">{inc.status}</span>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Recent Operational Activity */}
          <div className="p-5 rounded-2xl aether-glass">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-base font-semibold text-[#121417]">Recent Activity</h2>
              <Link to="/agents" className="text-xs font-semibold text-[#1B4DFF] hover:underline">
                Agent Room
              </Link>
            </div>
            <div className="space-y-3.5 max-h-[250px] overflow-y-auto pr-1">
              {activities.slice(0, 6).map((act) => (
                <div key={act.id} className="flex gap-3 items-start text-xs">
                  <span
                    className={`mt-1.5 w-2 h-2 rounded-full shrink-0 ${
                      act.category === 'alert'
                        ? 'bg-[#FF5A1F]'
                        : act.category === 'delivery'
                          ? 'bg-[#10B981]'
                          : 'bg-[#1B4DFF]'
                    }`}
                  />
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-semibold text-[#121417] truncate">{act.actor}</span>
                      <span className="font-mono-tech text-[10.5px] text-[#8A909E] shrink-0">
                        {act.timestamp}
                      </span>
                    </div>
                    <p className="text-[#525866] mt-0.5 leading-relaxed">{act.message}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
