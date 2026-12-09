import React, { useState } from 'react';
import { Plus, Search, Send, AlertTriangle } from 'lucide-react';
import { useResqnet } from '../context/useResqnet';
import type { DisasterType, IncidentStatus, SeverityLevel } from '../types/resqnet';

export const IncidentsPage: React.FC = () => {
  const { incidents, createIncident, updateIncidentStatus, dispatchReliefForIncident } =
    useResqnet();

  const [search, setSearch] = useState('');
  const [typeFilter, setTypeFilter] = useState<'all' | DisasterType>('all');

  // Form state
  const [title, setTitle] = useState('');
  const [locationName, setLocationName] = useState('');
  const [type, setType] = useState<DisasterType>('flood');
  const [severity, setSeverity] = useState<SeverityLevel>('high');
  const [population, setPopulation] = useState('850');
  const [formNotice, setFormNotice] = useState<string | null>(null);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !locationName.trim()) return;

    const created = createIncident({
      title: title.trim(),
      locationName: `${locationName.trim()} (Sim)`,
      type,
      severity,
      affectedPopulation: Math.max(50, parseInt(population, 10) || 500),
    });

    setTitle('');
    setLocationName('');
    setPopulation('850');
    setFormNotice(`Logged simulated incident "${created.title}". You can now dispatch relief.`);
    setTimeout(() => setFormNotice(null), 4000);
  };

  const filtered = incidents.filter((inc) => {
    const matchesSearch =
      inc.title.toLowerCase().includes(search.toLowerCase()) ||
      inc.locationName.toLowerCase().includes(search.toLowerCase());
    const matchesType = typeFilter === 'all' || inc.type === typeFilter;
    return matchesSearch && matchesType;
  });

  return (
    <div className="space-y-6">
      <div>
        <p className="font-mono-tech text-xs uppercase tracking-widest text-[#FF8A5B] mb-1">
          INCIDENT REPORTING &amp; TRIAGE (SIMULATED)
        </p>
        <h1 className="font-editorial text-3xl sm:text-4xl text-white">
          Incident Management
        </h1>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Create Incident Form */}
        <form
          onSubmit={handleSubmit}
          className="lg:col-span-4 p-6 rounded-2xl aether-glass space-y-4"
        >
          <div className="flex items-center gap-2">
            <Plus className="w-4 h-4 text-[#1B4DFF]" />
            <h2 className="text-base font-semibold text-[#121417]">Log Simulated Incident</h2>
          </div>

          <div>
            <label className="block text-xs font-medium text-[#525866] mb-1">
              Incident Title
            </label>
            <input
              type="text"
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g., North Harbor Levee Breach"
              className="w-full px-3.5 py-2.5 rounded-xl aether-glass-inset text-sm focus:outline-none focus:border-[#1B4DFF]"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-[#525866] mb-1">
              Location / District
            </label>
            <input
              type="text"
              required
              value={locationName}
              onChange={(e) => setLocationName(e.target.value)}
              placeholder="e.g., Marina Waterfront"
              className="w-full px-3.5 py-2.5 rounded-xl aether-glass-inset text-sm focus:outline-none focus:border-[#1B4DFF]"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-[#525866] mb-1">
                Disaster Type
              </label>
              <select
                value={type}
                onChange={(e) => setType(e.target.value as DisasterType)}
                className="w-full px-3 py-2.5 rounded-xl aether-glass-inset text-sm focus:outline-none focus:border-[#1B4DFF]"
              >
                <option value="flood">Flood</option>
                <option value="earthquake">Earthquake</option>
                <option value="cyclone">Cyclone</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-medium text-[#525866] mb-1">Severity</label>
              <select
                value={severity}
                onChange={(e) => setSeverity(e.target.value as SeverityLevel)}
                className="w-full px-3 py-2.5 rounded-xl aether-glass-inset text-sm focus:outline-none focus:border-[#1B4DFF]"
              >
                <option value="critical">Critical</option>
                <option value="high">High</option>
                <option value="moderate">Moderate</option>
              </select>
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-[#525866] mb-1">
              Affected Population (Est.)
            </label>
            <input
              type="number"
              min={50}
              max={50000}
              required
              value={population}
              onChange={(e) => setPopulation(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl aether-glass-inset text-sm font-mono-tech focus:outline-none focus:border-[#1B4DFF]"
            />
          </div>

          <button
            type="submit"
            className="w-full py-2.5 rounded-full bg-[#1B4DFF] text-white text-sm font-semibold hover:bg-[#103AD4] transition-colors"
          >
            Create Simulated Incident
          </button>

          {formNotice && (
            <div className="p-3 rounded-xl bg-[#ECFDF5] border border-[#10B981]/30 text-xs text-[#0D9F6E]">
              {formNotice}
            </div>
          )}
        </form>

        {/* Incidents List */}
        <div className="lg:col-span-8 space-y-4">
          <div className="flex flex-col sm:flex-row gap-3">
            <div className="relative flex-1">
              <Search className="w-4 h-4 text-[#8A909E] absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search incidents by title or location..."
                className="w-full pl-10 pr-4 py-2.5 rounded-xl aether-glass text-sm focus:outline-none focus:border-[#1B4DFF]"
              />
            </div>

            <div className="inline-flex p-1 rounded-xl aether-glass">
              {(['all', 'flood', 'earthquake', 'cyclone'] as const).map((t) => (
                <button
                  key={t}
                  type="button"
                  onClick={() => setTypeFilter(t)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-medium capitalize ${
                    typeFilter === t
                      ? 'bg-[#121417] text-white'
                      : 'text-[#525866] hover:text-[#121417]'
                  }`}
                >
                  {t}
                </button>
              ))}
            </div>
          </div>

          <div className="space-y-3">
            {filtered.map((inc) => {
              const isContained = inc.status === 'contained' || inc.status === 'resolved';
              return (
                <div
                  key={inc.id}
                  className="p-5 rounded-2xl aether-glass space-y-4"
                >
                  <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
                    <div>
                      <div className="flex items-center gap-2">
                        <span
                          className={`inline-flex items-center gap-1 text-[10.5px] font-mono-tech uppercase px-2.5 py-0.5 rounded-full font-semibold ${
                            isContained
                              ? 'bg-[#ECFDF5] text-[#0D9F6E]'
                              : 'bg-[#FFF2EC] text-[#FF5A1F]'
                          }`}
                        >
                          <AlertTriangle className="w-3 h-3" />
                          {inc.type} · {inc.severity}
                        </span>
                        <span className="text-xs font-mono-tech text-[#8A909E]">
                          {inc.reportedAt}
                        </span>
                      </div>
                      <h3 className="text-lg font-semibold text-[#121417] mt-1.5">{inc.title}</h3>
                      <p className="text-xs text-[#525866] mt-0.5">{inc.locationName}</p>
                    </div>

                    <div className="flex items-center gap-2">
                      <select
                        value={inc.status}
                        onChange={(e) =>
                          updateIncidentStatus(inc.id, e.target.value as IncidentStatus)
                        }
                        aria-label={`Status for ${inc.title}`}
                        className="px-3 py-1.5 rounded-full bg-[#FAFAF8] border border-[#E6E4DE] text-xs font-medium text-[#121417]"
                      >
                        <option value="detected">Detected</option>
                        <option value="assessing">Assessing</option>
                        <option value="responding">Responding</option>
                        <option value="contained">Contained</option>
                        <option value="resolved">Resolved</option>
                      </select>

                      {!isContained && (
                        <button
                          type="button"
                          onClick={() => dispatchReliefForIncident(inc.id)}
                          className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-[#1B4DFF] text-white text-xs font-semibold hover:bg-[#103AD4] transition-colors"
                        >
                          <Send className="w-3 h-3" />
                          Dispatch Relief
                        </button>
                      )}
                    </div>
                  </div>

                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-3 border-t border-[#F3F2EE] text-xs">
                    <div>
                      <span className="text-[#8A909E] block">Affected</span>
                      <span className="font-mono-tech font-semibold text-[#121417]">
                        {inc.affectedPopulation.toLocaleString()}
                      </span>
                    </div>
                    <div>
                      <span className="text-[#8A909E] block">Food Fulfilled</span>
                      <span className="font-mono-tech text-[#121417]">
                        {inc.fulfilled.food}/{inc.requirements.food}
                      </span>
                    </div>
                    <div>
                      <span className="text-[#8A909E] block">Water Fulfilled</span>
                      <span className="font-mono-tech text-[#121417]">
                        {inc.fulfilled.water}/{inc.requirements.water}L
                      </span>
                    </div>
                    <div>
                      <span className="text-[#8A909E] block">Medical Kits</span>
                      <span className="font-mono-tech text-[#121417]">
                        {inc.fulfilled.medical}/{inc.requirements.medical}
                      </span>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
};
