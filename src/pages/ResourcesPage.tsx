import React from 'react';
import { Package, Droplets, HeartPulse, Shield, RefreshCw, AlertCircle } from 'lucide-react';
import { useResqnet } from '../context/useResqnet';

export const ResourcesPage: React.FC = () => {
  const { warehouses, vehicles, incidents, restockWarehouse } = useResqnet();

  const totalInventory = warehouses.reduce(
    (acc, w) => ({
      food: acc.food + w.inventory.food,
      water: acc.water + w.inventory.water,
      medical: acc.medical + w.inventory.medical,
      blankets: acc.blankets + w.inventory.blankets,
    }),
    { food: 0, water: 0, medical: 0, blankets: 0 }
  );

  const totalDemand = incidents
    .filter((i) => i.status !== 'resolved')
    .reduce(
      (acc, inc) => ({
        food: acc.food + Math.max(0, inc.requirements.food - inc.fulfilled.food),
        water: acc.water + Math.max(0, inc.requirements.water - inc.fulfilled.water),
        medical: acc.medical + Math.max(0, inc.requirements.medical - inc.fulfilled.medical),
        blankets: acc.blankets + Math.max(0, inc.requirements.blankets - inc.fulfilled.blankets),
      }),
      { food: 0, water: 0, medical: 0, blankets: 0 }
    );

  const CATEGORIES = [
    {
      key: 'food' as const,
      label: 'Food Supplies',
      unit: 'meal packs',
      icon: <Package className="w-5 h-5 text-[#1B4DFF]" />,
      available: totalInventory.food,
      needed: totalDemand.food,
    },
    {
      key: 'water' as const,
      label: 'Drinking Water',
      unit: 'liters',
      icon: <Droplets className="w-5 h-5 text-[#0EA5E9]" />,
      available: totalInventory.water,
      needed: totalDemand.water,
    },
    {
      key: 'medical' as const,
      label: 'Medical Kits',
      unit: 'kits',
      icon: <HeartPulse className="w-5 h-5 text-[#FF5A1F]" />,
      available: totalInventory.medical,
      needed: totalDemand.medical,
    },
    {
      key: 'blankets' as const,
      label: 'Thermal Blankets',
      unit: 'units',
      icon: <Shield className="w-5 h-5 text-[#10B981]" />,
      available: totalInventory.blankets,
      needed: totalDemand.blankets,
    },
  ];

  const idleVehicles = vehicles.filter((v) => v.status === 'available').length;

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <p className="font-mono-tech text-xs uppercase tracking-widest text-[#A5B4FC] mb-1">
            INVENTORY &amp; FLEET READINESS (SIMULATED)
          </p>
          <h1 className="font-editorial text-3xl sm:text-4xl text-white">
            Resource Management
          </h1>
        </div>
        <div className="text-xs font-mono-tech px-3.5 py-1.5 rounded-full aether-glass text-[#525866]">
          AVAILABLE VEHICLES: <b className="text-[#121417]">{idleVehicles}</b> / {vehicles.length}
        </div>
      </div>

      {/* Category Availability vs Active Shortage */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {CATEGORIES.map((cat) => {
          const isShort = cat.available < cat.needed;
          return (
            <div
              key={cat.key}
              className="p-5 rounded-2xl aether-glass flex flex-col justify-between"
            >
              <div className="flex items-center justify-between">
                <div className="p-2.5 rounded-xl bg-[#FAFAF8] border border-[#F3F2EE]">
                  {cat.icon}
                </div>
                {isShort ? (
                  <span className="inline-flex items-center gap-1 text-[10.5px] font-mono-tech font-semibold px-2.5 py-0.5 rounded-full bg-[#FFF2EC] text-[#FF5A1F]">
                    <AlertCircle className="w-3 h-3" />
                    SHORTAGE RISK
                  </span>
                ) : (
                  <span className="text-[10.5px] font-mono-tech font-semibold px-2.5 py-0.5 rounded-full bg-[#ECFDF5] text-[#0D9F6E]">
                    SUFFICIENT
                  </span>
                )}
              </div>

              <div className="mt-4">
                <div className="text-xs text-[#525866] font-medium">{cat.label}</div>
                <div className="font-editorial text-3xl text-[#121417] mt-0.5">
                  {cat.available.toLocaleString()}
                </div>
                <div className="text-xs font-mono-tech text-[#8A909E]">{cat.unit} in reserve</div>
              </div>

              <div className="mt-4 pt-3 border-t border-[#F3F2EE] flex items-center justify-between text-xs">
                <span className="text-[#8A909E]">Active Demand</span>
                <span className="font-mono-tech font-semibold text-[#121417]">
                  {cat.needed.toLocaleString()} {cat.unit}
                </span>
              </div>
            </div>
          );
        })}
      </div>

      {/* Warehouse Inventory Breakdown */}
      <div className="space-y-4">
        <h2 className="text-lg font-semibold text-white">
          Regional Relief Warehouses (Simulated)
        </h2>
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
          {warehouses.map((wh) => (
            <div
              key={wh.id}
              className="p-6 rounded-2xl aether-glass space-y-5"
            >
              <div className="flex items-start justify-between gap-3">
                <div>
                  <span className="text-[11px] font-mono-tech uppercase text-[#1B4DFF] font-semibold">
                    {wh.district}
                  </span>
                  <h3 className="text-lg font-semibold text-[#121417] mt-0.5">{wh.name}</h3>
                </div>
                <button
                  type="button"
                  onClick={() => restockWarehouse(wh.id)}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-[#F3F2EE] hover:bg-[#1B4DFF] hover:text-white text-xs font-medium text-[#121417] transition-colors"
                  title="Simulate emergency replenishment"
                >
                  <RefreshCw className="w-3.5 h-3.5" />
                  Restock
                </button>
              </div>

              <div className="space-y-3">
                {(
                  [
                    { label: 'Food Packs', cur: wh.inventory.food, cap: wh.capacity.food },
                    { label: 'Water (L)', cur: wh.inventory.water, cap: wh.capacity.water },
                    { label: 'Medical Kits', cur: wh.inventory.medical, cap: wh.capacity.medical },
                    { label: 'Blankets', cur: wh.inventory.blankets, cap: wh.capacity.blankets },
                  ] as const
                ).map((row) => {
                  const pct = Math.round((row.cur / row.cap) * 100);
                  const low = pct < 35;
                  return (
                    <div key={row.label}>
                      <div className="flex items-center justify-between text-xs mb-1">
                        <span className="text-[#525866]">{row.label}</span>
                        <span className="font-mono-tech text-[#121417]">
                          {row.cur.toLocaleString()} / {row.cap.toLocaleString()} ({pct}%)
                        </span>
                      </div>
                      <div className="h-2 w-full rounded-full bg-[#F3F2EE] overflow-hidden">
                        <div
                          className={`h-full rounded-full transition-all duration-500 ${
                            low ? 'bg-[#FF5A1F]' : 'bg-[#1B4DFF]'
                          }`}
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
