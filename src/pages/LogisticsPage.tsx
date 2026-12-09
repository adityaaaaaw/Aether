import React, { useState } from 'react';
import { Truck, Navigation, Clock, CheckCircle2, BatteryCharging } from 'lucide-react';
import { useResqnet } from '../context/useResqnet';
import type { VehicleType } from '../types/resqnet';

const VEHICLE_LABELS: Record<VehicleType, string> = {
  amphibious: 'Amphibious Carrier',
  drone: 'Autonomous Drone',
  cargo_truck: 'Heavy Cargo Truck',
  medical_heli: 'Medical Helicopter',
};

export const LogisticsPage: React.FC = () => {
  const { deliveries, vehicles } = useResqnet();
  const [filter, setFilter] = useState<'all' | 'in_transit' | 'delivered'>('all');

  const filteredDeliveries = deliveries.filter((d) =>
    filter === 'all' ? true : d.status === filter
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <p className="font-mono-tech text-xs uppercase tracking-widest text-[#A5B4FC] mb-1">
            SUPPLY CHAIN CORRIDORS · SIMULATED FLEET
          </p>
          <h1 className="font-editorial text-3xl sm:text-4xl text-white">
            Logistics &amp; Fleet Dispatch
          </h1>
        </div>

        <div className="inline-flex p-1 rounded-full aether-glass">
          {(['all', 'in_transit', 'delivered'] as const).map((tab) => (
            <button
              key={tab}
              type="button"
              onClick={() => setFilter(tab)}
              className={`px-3.5 py-1.5 rounded-full text-xs font-medium capitalize transition-colors ${
                filter === tab
                  ? 'bg-[#121417] text-white'
                  : 'text-[#525866] hover:text-[#121417]'
              }`}
            >
              {tab.replace('_', ' ')}
            </button>
          ))}
        </div>
      </div>

      {/* Active & Completed Deliveries */}
      <div className="space-y-4">
        <h2 className="text-lg font-semibold text-white">
          Delivery Manifests ({filteredDeliveries.length})
        </h2>

        {filteredDeliveries.length === 0 ? (
          <div className="p-10 rounded-2xl bg-white border border-dashed border-[#E6E4DE] text-center text-sm text-[#8A909E]">
            No deliveries match the selected filter.
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            {filteredDeliveries.map((del) => {
              const veh = vehicles.find((v) => v.id === del.vehicleId);
              const isDone = del.status === 'delivered';
              return (
                <div
                  key={del.id}
                  className="p-5 rounded-2xl aether-glass space-y-4"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="font-mono-tech text-xs font-semibold text-[#1B4DFF]">
                          {del.id}
                        </span>
                        <span className="text-xs text-[#8A909E]">·</span>
                        <span className="font-mono-tech text-xs font-semibold text-[#121417]">
                          {veh?.callsign || del.vehicleId}
                        </span>
                      </div>
                      <div className="text-base font-semibold text-[#121417] mt-1">
                        {del.originName} → {del.destinationName}
                      </div>
                    </div>

                    <span
                      className={`inline-flex items-center gap-1.5 text-[11px] font-mono-tech font-semibold px-2.5 py-1 rounded-full ${
                        isDone
                          ? 'bg-[#ECFDF5] text-[#0D9F6E]'
                          : 'bg-[#EEF2FF] text-[#1B4DFF]'
                      }`}
                    >
                      {isDone ? (
                        <>
                          <CheckCircle2 className="w-3.5 h-3.5" /> DELIVERED
                        </>
                      ) : (
                        <>
                          <Navigation className="w-3.5 h-3.5" /> IN TRANSIT
                        </>
                      )}
                    </span>
                  </div>

                  {/* Progress Bar */}
                  <div>
                    <div className="flex items-center justify-between text-xs mb-1.5">
                      <span className="text-[#525866]">
                        Route Distance: <b>{del.distanceKm} km</b> ({del.route.length} waypoints)
                      </span>
                      <span className="font-mono-tech font-semibold text-[#121417]">
                        {del.progressPct}%
                      </span>
                    </div>
                    <div className="h-2 w-full rounded-full bg-[#F3F2EE] overflow-hidden">
                      <div
                        className={`h-full rounded-full transition-all duration-500 ${
                          isDone ? 'bg-[#10B981]' : 'bg-[#1B4DFF]'
                        }`}
                        style={{ width: `${del.progressPct}%` }}
                      />
                    </div>
                  </div>

                  {/* Cargo & ETA */}
                  <div className="pt-3 border-t border-[#F3F2EE] flex flex-wrap items-center justify-between gap-2 text-xs text-[#525866]">
                    <span>
                      Cargo: <b>{del.cargo.food}</b> food · <b>{del.cargo.water}L</b> water ·{' '}
                      <b>{del.cargo.medical}</b> med kits
                    </span>
                    <span className="inline-flex items-center gap-1 font-mono-tech text-[#121417]">
                      <Clock className="w-3.5 h-3.5 text-[#8A909E]" />
                      {isDone ? 'Arrived' : `ETA ${del.etaMinutes} min`}
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Fleet Availability Table */}
      <div className="space-y-4 pt-2">
        <h2 className="text-lg font-semibold text-white">
          Fleet Availability ({vehicles.length} Units)
        </h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {vehicles.map((v) => {
            const isAvailable = v.status === 'available';
            return (
              <div
                key={v.id}
                className="p-5 rounded-2xl aether-glass flex flex-col justify-between gap-4"
              >
                <div className="flex items-start justify-between">
                  <div className="flex items-center gap-3">
                    <div className="p-2.5 rounded-xl bg-[#FAFAF8] border border-[#E6E4DE]">
                      <Truck className="w-5 h-5 text-[#121417]" />
                    </div>
                    <div>
                      <div className="font-mono-tech font-semibold text-sm text-[#121417]">
                        {v.callsign}
                      </div>
                      <div className="text-xs text-[#525866]">{VEHICLE_LABELS[v.type]}</div>
                    </div>
                  </div>
                  <span
                    className={`text-[10.5px] font-mono-tech uppercase px-2.5 py-1 rounded-full font-semibold ${
                      isAvailable
                        ? 'bg-[#ECFDF5] text-[#0D9F6E]'
                        : 'bg-[#EEF2FF] text-[#1B4DFF]'
                    }`}
                  >
                    {v.status.replace('_', ' ')}
                  </span>
                </div>

                <div className="grid grid-cols-3 gap-2 pt-3 border-t border-[#F3F2EE] text-xs">
                  <div>
                    <span className="text-[#8A909E] block">Payload</span>
                    <span className="font-mono-tech font-semibold text-[#121417]">
                      {v.capacityKg} kg
                    </span>
                  </div>
                  <div>
                    <span className="text-[#8A909E] block">Speed</span>
                    <span className="font-mono-tech font-semibold text-[#121417]">
                      {v.speedKmh} km/h
                    </span>
                  </div>
                  <div>
                    <span className="text-[#8A909E] block">Power</span>
                    <span className="inline-flex items-center gap-1 font-mono-tech font-semibold text-[#0D9F6E]">
                      <BatteryCharging className="w-3.5 h-3.5" />
                      {v.batteryOrFuelPct}%
                    </span>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};
