import React from 'react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
  AreaChart,
  Area,
} from 'recharts';
import { useResqnet } from '../context/useResqnet';

const RESPONSE_TIME_DATA = [
  { wave: '06:00', minutes: 6.2 },
  { wave: '08:00', minutes: 5.1 },
  { wave: '10:00', minutes: 4.4 },
  { wave: '12:00', minutes: 3.9 },
  { wave: '14:00', minutes: 4.1 },
];

export const AnalyticsPage: React.FC = () => {
  const { agents, deliveries, warehouses, incidents } = useResqnet();

  const completedCount = deliveries.filter((d) => d.status === 'delivered').length;
  const completionRate =
    deliveries.length > 0 ? Math.round((completedCount / deliveries.length) * 100) : 100;

  const resourceDistributionData = [
    {
      name: 'Food',
      available: warehouses.reduce((s, w) => s + w.inventory.food, 0),
    },
    {
      name: 'Water (L)',
      available: warehouses.reduce((s, w) => s + w.inventory.water, 0),
    },
    {
      name: 'Medical',
      available: warehouses.reduce((s, w) => s + w.inventory.medical, 0),
    },
    {
      name: 'Blankets',
      available: warehouses.reduce((s, w) => s + w.inventory.blankets, 0),
    },
  ];

  const agentPerfData = agents.map((a) => ({
    name: a.shortName,
    score: a.efficiencyScore,
  }));

  return (
    <div className="space-y-6">
      <div>
        <p className="font-mono-tech text-xs uppercase tracking-widest text-[#A5B4FC] mb-1">
          OPERATIONAL METRICS · SIMULATED PERFORMANCE
        </p>
        <h1 className="font-editorial text-3xl sm:text-4xl text-white">
          Analytics &amp; Telemetry
        </h1>
      </div>

      {/* Top Editorial Benchmarks */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="p-5 rounded-2xl aether-glass">
          <div className="text-xs font-mono-tech text-[#8A909E] uppercase">Mean Response Time</div>
          <div className="font-editorial text-4xl text-[#121417] mt-2">4.2m</div>
          <div className="text-xs text-[#0D9F6E] mt-1">-31% vs manual baseline</div>
        </div>
        <div className="p-5 rounded-2xl aether-glass">
          <div className="text-xs font-mono-tech text-[#8A909E] uppercase">
            Delivery Completion
          </div>
          <div className="font-editorial text-4xl text-[#1B4DFF] mt-2">{completionRate}%</div>
          <div className="text-xs text-[#525866] mt-1">
            {completedCount} of {deliveries.length} wave manifests
          </div>
        </div>
        <div className="p-5 rounded-2xl aether-glass">
          <div className="text-xs font-mono-tech text-[#8A909E] uppercase">Incidents Tracked</div>
          <div className="font-editorial text-4xl text-[#121417] mt-2">{incidents.length}</div>
          <div className="text-xs text-[#525866] mt-1">Across simulated bay sectors</div>
        </div>
        <div className="p-5 rounded-2xl aether-glass">
          <div className="text-xs font-mono-tech text-[#8A909E] uppercase">
            Swarm Avg Efficiency
          </div>
          <div className="font-editorial text-4xl text-[#0D9F6E] mt-2">97.8%</div>
          <div className="text-xs text-[#525866] mt-1">6 active specialist agents</div>
        </div>
      </div>

      {/* Clean, Readable Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="p-6 rounded-2xl aether-glass">
          <div className="mb-4">
            <h2 className="text-base font-semibold text-[#121417]">
              Dispatch Response Time (Minutes)
            </h2>
            <p className="text-xs text-[#525866]">
              Simulated alert-to-dispatch latency across operational waves
            </p>
          </div>
          <div className="h-[250px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={RESPONSE_TIME_DATA}>
                <CartesianGrid strokeDasharray="3 3" stroke="#F3F2EE" />
                <XAxis dataKey="wave" tick={{ fontSize: 12, fill: '#8A909E' }} />
                <YAxis tick={{ fontSize: 12, fill: '#8A909E' }} />
                <Tooltip />
                <Area
                  type="monotone"
                  dataKey="minutes"
                  stroke="#1B4DFF"
                  strokeWidth={2.5}
                  fill="#EEF2FF"
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="p-6 rounded-2xl aether-glass">
          <div className="mb-4">
            <h2 className="text-base font-semibold text-[#121417]">
              Agent Efficiency Benchmark (%)
            </h2>
            <p className="text-xs text-[#525866]">
              Decision accuracy and handoff speed per autonomous specialist
            </p>
          </div>
          <div className="h-[250px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={agentPerfData}>
                <CartesianGrid strokeDasharray="3 3" stroke="#F3F2EE" />
                <XAxis dataKey="name" tick={{ fontSize: 12, fill: '#8A909E' }} />
                <YAxis domain={[85, 100]} tick={{ fontSize: 12, fill: '#8A909E' }} />
                <Tooltip />
                <Bar dataKey="score" fill="#10B981" radius={[8, 8, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Resource Distribution + Incident History Summary */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-5 p-6 rounded-2xl aether-glass">
          <h2 className="text-base font-semibold text-[#121417] mb-1">
            Regional Reserve Distribution
          </h2>
          <p className="text-xs text-[#525866] mb-4">Current units across all 3 warehouses</p>
          <div className="h-[220px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={resourceDistributionData}>
                <CartesianGrid strokeDasharray="3 3" stroke="#F3F2EE" />
                <XAxis dataKey="name" tick={{ fontSize: 12, fill: '#8A909E' }} />
                <YAxis tick={{ fontSize: 12, fill: '#8A909E' }} />
                <Tooltip />
                <Bar dataKey="available" fill="#1B4DFF" radius={[8, 8, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="lg:col-span-7 p-6 rounded-2xl aether-glass">
          <h2 className="text-base font-semibold text-[#121417] mb-4">
            Incident History Log (Simulated)
          </h2>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-[#E6E4DE] text-[#8A909E] font-mono-tech uppercase">
                  <th className="pb-2.5 font-medium">Incident</th>
                  <th className="pb-2.5 font-medium">Type</th>
                  <th className="pb-2.5 font-medium">Affected</th>
                  <th className="pb-2.5 font-medium">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#F3F2EE]">
                {incidents.map((inc) => (
                  <tr key={inc.id}>
                    <td className="py-3 font-medium text-[#121417]">{inc.title}</td>
                    <td className="py-3 capitalize text-[#525866]">{inc.type}</td>
                    <td className="py-3 font-mono-tech text-[#121417]">
                      {inc.affectedPopulation.toLocaleString()}
                    </td>
                    <td className="py-3">
                      <span className="capitalize font-semibold text-[#1B4DFF]">{inc.status}</span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
};
