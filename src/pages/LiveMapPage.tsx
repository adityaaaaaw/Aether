import React, { useState } from 'react';
import { Layers, Search, MapPin } from 'lucide-react';
import { useResqnet } from '../context/useResqnet';
import { DisasterMap } from '../components/map/DisasterMap';
import type { Incident, LatLng } from '../types/resqnet';

export const LiveMapPage: React.FC = () => {
  const { incidents, warehouses, shelters, vehicles, deliveries } = useResqnet();
  const [search, setSearch] = useState('');
  const [selectedIncident, setSelectedIncident] = useState<Incident | null>(incidents[0] || null);
  const [focusCoords, setFocusCoords] = useState<LatLng | null>(null);
  const [layers, setLayers] = useState({
    incidents: true,
    warehouses: true,
    shelters: true,
    vehicles: true,
    routes: true,
  });

  const toggleLayer = (key: keyof typeof layers) => {
    setLayers((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  const filteredIncidents = incidents.filter(
    (i) =>
      i.title.toLowerCase().includes(search.toLowerCase()) ||
      i.locationName.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div className="space-y-5">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <p className="font-mono-tech text-xs uppercase tracking-widest text-[#A5B4FC] mb-1">
            OPENSTREETMAP · SIMULATED TELEMETRY
          </p>
          <h1 className="font-editorial text-3xl sm:text-4xl text-white">Live Disaster Map</h1>
        </div>

        {/* Layer Filter Pills */}
        <div className="flex flex-wrap items-center gap-2">
          <span className="inline-flex items-center gap-1.5 text-xs text-white/75 mr-1">
            <Layers className="w-3.5 h-3.5" />
            Layers:
          </span>
          {(
            [
              { key: 'incidents', label: 'Incidents', color: '#FF5A1F' },
              { key: 'warehouses', label: 'Warehouses', color: '#1B4DFF' },
              { key: 'shelters', label: 'Shelters', color: '#10B981' },
              { key: 'vehicles', label: 'Vehicles', color: '#121417' },
              { key: 'routes', label: 'Routes', color: '#1B4DFF' },
            ] as const
          ).map((item) => {
            const active = layers[item.key];
            return (
              <button
                key={item.key}
                type="button"
                onClick={() => toggleLayer(item.key)}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-medium border transition-colors ${
                  active
                    ? 'bg-white border-[#121417] text-[#121417]'
                    : 'bg-[#F3F2EE] border-transparent text-[#8A909E]'
                }`}
              >
                <span
                  className="w-2 h-2 rounded-full"
                  style={{ backgroundColor: active ? item.color : '#C5C2B8' }}
                />
                {item.label}
              </button>
            );
          })}
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Map */}
        <div className="lg:col-span-9">
          <DisasterMap
            incidents={incidents}
            warehouses={warehouses}
            shelters={shelters}
            vehicles={vehicles}
            deliveries={deliveries}
            showLayers={layers}
            heightClass="h-[540px] sm:h-[620px]"
            focusCoordinates={focusCoords}
            onSelectIncident={(inc) => setSelectedIncident(inc)}
          />
        </div>

        {/* Locator & Inspector Panel */}
        <div className="lg:col-span-3 space-y-4">
          <div className="p-4 rounded-2xl aether-glass">
            <div className="relative">
              <Search className="w-4 h-4 text-[#8A909E] absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Filter locations..."
                className="w-full pl-9 pr-3 py-2 rounded-xl aether-glass-inset text-sm focus:outline-none focus:border-[#1B4DFF]"
              />
            </div>

            <div className="mt-4 space-y-2 max-h-[240px] overflow-y-auto">
              {filteredIncidents.map((inc) => (
                <button
                  key={inc.id}
                  type="button"
                  onClick={() => {
                    setSelectedIncident(inc);
                    setFocusCoords(inc.coordinates);
                  }}
                  className={`w-full text-left p-3 rounded-xl border transition-colors ${
                    selectedIncident?.id === inc.id
                      ? 'bg-[#E5F0FF]/90 border-[#1B4DFF]'
                      : 'aether-glass-inset hover:border-[#121417]/30'
                  }`}
                >
                  <div className="flex items-center gap-1.5 text-[11px] font-mono-tech uppercase text-[#FF5A1F]">
                    <MapPin className="w-3 h-3" />
                    {inc.type} · {inc.severity}
                  </div>
                  <div className="text-sm font-semibold text-[#121417] mt-1">{inc.title}</div>
                  <div className="text-xs text-[#525866]">{inc.locationName}</div>
                </button>
              ))}
              {filteredIncidents.length === 0 && (
                <p className="text-xs text-[#8A909E] py-4 text-center">No matching locations.</p>
              )}
            </div>
          </div>

          {selectedIncident && (
            <div className="p-5 rounded-2xl aether-glass space-y-3">
              <div className="text-[11px] font-mono-tech uppercase text-[#8A909E]">
                SELECTED ZONE (SIMULATED)
              </div>
              <h3 className="font-semibold text-base text-[#121417]">{selectedIncident.title}</h3>
              <p className="text-xs text-[#525866] leading-relaxed">
                {selectedIncident.description}
              </p>
              <div className="pt-2 border-t border-[#F3F2EE] grid grid-cols-2 gap-2 text-xs">
                <div>
                  <span className="text-[#8A909E] block">Affected</span>
                  <span className="font-semibold text-[#121417]">
                    {selectedIncident.affectedPopulation.toLocaleString()}
                  </span>
                </div>
                <div>
                  <span className="text-[#8A909E] block">Status</span>
                  <span className="font-semibold capitalize text-[#1B4DFF]">
                    {selectedIncident.status}
                  </span>
                </div>
                <div>
                  <span className="text-[#8A909E] block">Water Needed</span>
                  <span className="font-mono-tech text-[#121417]">
                    {selectedIncident.fulfilled.water}/{selectedIncident.requirements.water}L
                  </span>
                </div>
                <div>
                  <span className="text-[#8A909E] block">Medical Kits</span>
                  <span className="font-mono-tech text-[#121417]">
                    {selectedIncident.fulfilled.medical}/{selectedIncident.requirements.medical}
                  </span>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
