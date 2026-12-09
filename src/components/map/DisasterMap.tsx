import React, { useEffect, useRef } from 'react';
import L from 'leaflet';
import { MAP_DEFAULT_CENTER } from '../../data/mockData';
import type {
  BlockedCorridor,
  Delivery,
  Incident,
  Shelter,
  Vehicle,
  Warehouse,
} from '../../types/resqnet';

interface DisasterMapProps {
  incidents: Incident[];
  warehouses: Warehouse[];
  shelters: Shelter[];
  vehicles: Vehicle[];
  deliveries: Delivery[];
  blockedCorridors?: BlockedCorridor[];
  heightClass?: string;
  showLayers?: {
    incidents?: boolean;
    warehouses?: boolean;
    shelters?: boolean;
    vehicles?: boolean;
    routes?: boolean;
  };
  focusCoordinates?: { lat: number; lng: number } | null;
  onSelectIncident?: (incident: Incident) => void;
}

export const DisasterMap: React.FC<DisasterMapProps> = ({
  incidents,
  warehouses,
  shelters,
  vehicles,
  deliveries,
  blockedCorridors = [],
  heightClass = 'h-[480px]',
  showLayers = {
    incidents: true,
    warehouses: true,
    shelters: true,
    vehicles: true,
    routes: true,
  },
  focusCoordinates = null,
  onSelectIncident,
}) => {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<L.Map | null>(null);
  const layerGroupRef = useRef<L.LayerGroup | null>(null);

  // Initialize Leaflet map once
  useEffect(() => {
    if (!containerRef.current || mapRef.current) return;

    const map = L.map(containerRef.current, {
      center: [MAP_DEFAULT_CENTER.lat, MAP_DEFAULT_CENTER.lng],
      zoom: 12,
      zoomControl: true,
      attributionControl: true,
    });

    L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
      attribution:
        '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors',
      maxZoom: 19,
    }).addTo(map);

    const group = L.layerGroup().addTo(map);
    mapRef.current = map;
    layerGroupRef.current = group;

    return () => {
      map.remove();
      mapRef.current = null;
      layerGroupRef.current = null;
    };
  }, []);

  // Pan when focusCoordinates changes
  useEffect(() => {
    if (mapRef.current && focusCoordinates) {
      mapRef.current.flyTo([focusCoordinates.lat, focusCoordinates.lng], 13, {
        duration: 0.9,
      });
    }
  }, [focusCoordinates]);

  // Sync markers and routes
  useEffect(() => {
    const group = layerGroupRef.current;
    if (!group) return;
    group.clearLayers();

    // 0. Blocked Corridors (Hazard Obstructions)
    blockedCorridors
      .filter((b) => b.active)
      .forEach((blk) => {
        L.circle([blk.coordinates.lat, blk.coordinates.lng], {
          color: '#DC2626',
          fillColor: '#DC2626',
          fillOpacity: 0.14,
          weight: 2,
          dashArray: '6 5',
          radius: blk.radiusMeters,
        })
          .bindPopup(
            `<div style="min-width:190px">
              <div style="font-size:11px;font-weight:700;color:#DC2626;text-transform:uppercase">Blocked Corridor (Sim)</div>
              <div style="font-weight:600;margin-top:2px">${blk.name}</div>
              <div style="font-size:12px;color:#525866;margin-top:4px">${blk.reason}</div>
            </div>`
          )
          .addTo(group);
      });

    // 1. Delivery Routes
    if (showLayers.routes !== false) {
      deliveries.forEach((del) => {
        if (del.route.length < 2) return;
        const latLngs = del.route.map((p) => [p.lat, p.lng] as [number, number]);
        const isDone = del.status === 'delivered';
        L.polyline(latLngs, {
          color: isDone ? '#10B981' : '#1B4DFF',
          weight: isDone ? 2.5 : 3.2,
          opacity: isDone ? 0.5 : 0.85,
          dashArray: isDone ? undefined : '7 6',
        })
          .bindPopup(
            `<div style="min-width:170px">
              <div style="font-size:11px;font-weight:700;color:#1B4DFF;text-transform:uppercase;letter-spacing:0.05em">Simulated Route · ${del.id}</div>
              <div style="font-weight:600;margin-top:3px">${del.originName} → ${del.destinationName}</div>
              <div style="font-size:12px;color:#525866;margin-top:4px">Progress: <b>${del.progressPct}%</b> · ETA: <b>${del.etaMinutes} min</b></div>
            </div>`
          )
          .addTo(group);
      });
    }

    // 2. Warehouses
    if (showLayers.warehouses !== false) {
      warehouses.forEach((wh) => {
        const icon = L.divIcon({
          className: 'resq-marker-wrapper',
          iconSize: [28, 28],
          iconAnchor: [14, 14],
          html: `<div style="width:28px;height:28px;border-radius:8px;background:#1B4DFF;border:2px solid #FFFFFF;box-shadow:0 4px 10px rgba(27,77,255,0.35);display:flex;align-items:center;justify-content:center;color:#FFFFFF;font-weight:700;font-size:11px;font-family:JetBrains Mono,monospace">W</div>`,
        });

        L.marker([wh.coordinates.lat, wh.coordinates.lng], { icon })
          .bindPopup(
            `<div style="min-width:190px">
              <div style="font-size:11px;font-weight:700;color:#1B4DFF;text-transform:uppercase">Relief Warehouse (Sim)</div>
              <div style="font-weight:600;font-size:13.5px;margin-top:2px">${wh.name}</div>
              <div style="font-size:12px;color:#525866;margin-top:6px;line-height:1.5">
                Food: <b>${wh.inventory.food.toLocaleString()}</b> packs<br/>
                Water: <b>${wh.inventory.water.toLocaleString()}</b> L<br/>
                Medical: <b>${wh.inventory.medical}</b> kits
              </div>
            </div>`
          )
          .addTo(group);
      });
    }

    // 3. Shelters
    if (showLayers.shelters !== false) {
      shelters.forEach((sh) => {
        const icon = L.divIcon({
          className: 'resq-marker-wrapper',
          iconSize: [26, 26],
          iconAnchor: [13, 13],
          html: `<div style="width:26px;height:26px;border-radius:999px;background:#10B981;border:2px solid #FFFFFF;box-shadow:0 4px 10px rgba(16,185,129,0.35);display:flex;align-items:center;justify-content:center;color:#FFFFFF;font-weight:700;font-size:13px">+</div>`,
        });

        L.marker([sh.coordinates.lat, sh.coordinates.lng], { icon })
          .bindPopup(
            `<div style="min-width:180px">
              <div style="font-size:11px;font-weight:700;color:#0D9F6E;text-transform:uppercase">Emergency Shelter (Sim)</div>
              <div style="font-weight:600;font-size:13.5px;margin-top:2px">${sh.name}</div>
              <div style="font-size:12px;color:#525866;margin-top:5px">
                Occupancy: <b>${sh.occupancy} / ${sh.capacity}</b>
              </div>
            </div>`
          )
          .addTo(group);
      });
    }

    // 4. Incidents (Affected Locations)
    if (showLayers.incidents !== false) {
      incidents.forEach((inc) => {
        const isContained = inc.status === 'contained' || inc.status === 'resolved';
        const color = isContained ? '#10B981' : '#FF5A1F';

        // Radius halo
        L.circle([inc.coordinates.lat, inc.coordinates.lng], {
          color,
          fillColor: color,
          fillOpacity: isContained ? 0.08 : 0.14,
          weight: 1.5,
          radius: inc.severity === 'critical' ? 950 : 650,
        }).addTo(group);

        const icon = L.divIcon({
          className: 'resq-marker-wrapper',
          iconSize: [32, 32],
          iconAnchor: [16, 16],
          html: `<div style="position:relative;width:32px;height:32px;display:flex;align-items:center;justify-content:center;">
            ${
              !isContained
                ? `<span class="animate-pulse-ring" style="position:absolute;inset:0;border-radius:999px;background:${color};opacity:0.45;"></span>`
                : ''
            }
            <span style="position:relative;width:18px;height:18px;border-radius:999px;background:${color};border:2.5px solid #FFFFFF;box-shadow:0 3px 8px rgba(0,0,0,0.22);"></span>
          </div>`,
        });

        const marker = L.marker([inc.coordinates.lat, inc.coordinates.lng], { icon })
          .bindPopup(
            `<div style="min-width:210px">
              <div style="font-size:11px;font-weight:700;color:${color};text-transform:uppercase">${inc.type} · ${inc.severity} (Sim)</div>
              <div style="font-weight:600;font-size:14px;margin-top:2px">${inc.title}</div>
              <div style="font-size:12px;color:#525866;margin-top:4px">${inc.locationName}</div>
              <div style="font-size:12px;color:#121417;margin-top:6px">
                Affected: <b>${inc.affectedPopulation.toLocaleString()}</b> · Status: <b style="text-transform:capitalize">${inc.status}</b>
              </div>
            </div>`
          )
          .addTo(group);

        if (onSelectIncident) {
          marker.on('click', () => onSelectIncident(inc));
        }
      });
    }

    // 5. Rescue Vehicles
    if (showLayers.vehicles !== false) {
      vehicles.forEach((veh) => {
        const isActive = veh.status === 'en_route' || veh.status === 'delivering';
        const bg = isActive ? '#121417' : '#FFFFFF';
        const fg = isActive ? '#FFFFFF' : '#121417';
        const border = isActive ? '#1B4DFF' : '#8A909E';

        const icon = L.divIcon({
          className: 'resq-marker-wrapper',
          iconSize: [74, 24],
          iconAnchor: [37, 12],
          html: `<div style="padding:2px 7px;border-radius:999px;background:${bg};color:${fg};border:1.5px solid ${border};font-size:10px;font-weight:700;font-family:JetBrains Mono,monospace;white-space:nowrap;box-shadow:0 3px 10px rgba(18,20,23,0.14);text-align:center;">
            ${veh.callsign}
          </div>`,
        });

        L.marker([veh.coordinates.lat, veh.coordinates.lng], { icon })
          .bindPopup(
            `<div style="min-width:170px">
              <div style="font-size:11px;font-weight:700;color:#1B4DFF;text-transform:uppercase">Simulated Unit</div>
              <div style="font-weight:700;font-size:13.5px;margin-top:2px">${veh.callsign}</div>
              <div style="font-size:12px;color:#525866;margin-top:4px">
                Type: <b>${veh.type.replace('_', ' ')}</b><br/>
                Status: <b>${veh.status.replace('_', ' ')}</b><br/>
                Speed: <b>${veh.speedKmh} km/h</b>
              </div>
            </div>`
          )
          .addTo(group);
      });
    }
  }, [incidents, warehouses, shelters, vehicles, deliveries, blockedCorridors, showLayers, onSelectIncident]);

  return (
    <div className={`relative w-full ${heightClass} rounded-2xl overflow-hidden border border-[#E6E4DE] bg-[#F3F2EE]`}>
      <div ref={containerRef} className="w-full h-full z-0" />

      {/* Top-right Simulated Data Badge */}
      <div className="absolute top-3 right-3 z-[400] px-2.5 py-1 rounded-full bg-white/92 backdrop-blur-sm border border-[#E6E4DE] text-[10.5px] font-mono-tech font-medium text-[#525866] shadow-xs pointer-events-none">
        SIMULATED GEO-TELEMETRY · OSM
      </div>

      {/* Compact Elegant Map Legend */}
      <div className="absolute bottom-3 left-3 z-[400] bg-white/94 backdrop-blur-sm border border-[#E6E4DE] rounded-xl px-3 py-2 shadow-sm flex flex-wrap items-center gap-x-4 gap-y-1.5 text-[11.5px] text-[#121417]">
        <span className="inline-flex items-center gap-1.5">
          <span className="w-2.5 h-2.5 rounded-full bg-[#FF5A1F]" />
          Incident
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="w-2.5 h-2.5 rounded-[3px] bg-[#1B4DFF]" />
          Warehouse
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="w-2.5 h-2.5 rounded-full bg-[#10B981]" />
          Shelter
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="w-3.5 h-0.5 border-t-2 border-dashed border-[#1B4DFF]" />
          Route
        </span>
      </div>
    </div>
  );
};
