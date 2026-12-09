import React, { useState } from 'react';
import { NavLink, Link } from 'react-router-dom';
import { Menu, X, Play, Pause, Radio } from 'lucide-react';
import { Logo } from '../brand/Logo';
import { useResqnet } from '../../context/useResqnet';

const NAV_ITEMS = [
  { to: '/command', label: 'Command' },
  { to: '/map', label: 'Live Map' },
  { to: '/agents', label: 'Agents' },
  { to: '/simulation', label: 'Simulation' },
  { to: '/resources', label: 'Resources' },
  { to: '/logistics', label: 'Logistics' },
  { to: '/incidents', label: 'Incidents' },
  { to: '/analytics', label: 'Analytics' },
];

export const AppShell: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [mobileOpen, setMobileOpen] = useState(false);
  const { simulation, backendMode, pauseSimulation, resumeSimulation } = useResqnet();

  return (
    <div className="min-h-screen bg-transparent text-[#121417] flex flex-col">
      {/* Top Editorial Navigation */}
      <header className="sticky top-0 z-40 bg-[#0D0A19]/65 backdrop-blur-md border-b border-white/10">
        <div className="max-w-[1400px] mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-4">
          <div className="flex items-center gap-6">
            <Logo to="/" size="md" tone="light" />
            <span className="hidden xl:inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-white/10 border border-white/15 text-[11px] font-mono-tech text-white/80">
              <Radio
                className={`w-3 h-3 ${
                  backendMode === 'fastapi'
                    ? 'text-[#10B981]'
                    : backendMode === 'offline-fallback'
                      ? 'text-[#FFB15C]'
                      : 'text-[#9BB5FF]'
                }`}
              />
              {backendMode === 'fastapi'
                ? 'FASTAPI + A* · SIMULATED'
                : backendMode === 'offline-fallback'
                  ? 'OFFLINE FALLBACK · SIMULATED'
                  : 'SIMULATED OPS'}
            </span>
          </div>

          {/* Desktop Nav */}
          <nav className="hidden lg:flex items-center gap-1" aria-label="Primary">
            {NAV_ITEMS.map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                className={({ isActive }) =>
                  `px-3 py-1.5 rounded-lg text-[13.5px] font-medium transition-colors ${
                    isActive
                      ? 'bg-white text-[#121417]'
                      : 'text-white/75 hover:text-white hover:bg-white/10'
                  }`
                }
              >
                {item.label}
              </NavLink>
            ))}
          </nav>

          {/* Right Status & Mobile Toggle */}
          <div className="flex items-center gap-2.5">
            {simulation.isRunning || simulation.phase !== 'idle' ? (
              <div className="hidden sm:flex items-center gap-2 px-3 py-1.5 rounded-full bg-white border border-[#E6E4DE] shadow-xs">
                <span
                  className={`w-2 h-2 rounded-full ${
                    simulation.phase === 'completed'
                      ? 'bg-[#10B981]'
                      : simulation.isPaused
                        ? 'bg-[#F59E0B]'
                        : 'bg-[#FF5A1F] animate-pulse'
                  }`}
                />
                <span className="text-xs font-mono-tech font-medium text-[#121417] uppercase">
                  {simulation.scenario} · {simulation.phase.replace('_', ' ')}
                </span>
                {simulation.isRunning && (
                  <button
                    onClick={simulation.isPaused ? resumeSimulation : pauseSimulation}
                    className="p-1 rounded-full hover:bg-[#F3F2EE] text-[#121417]"
                    title={simulation.isPaused ? 'Resume Simulation' : 'Pause Simulation'}
                  >
                    {simulation.isPaused ? (
                      <Play className="w-3.5 h-3.5" />
                    ) : (
                      <Pause className="w-3.5 h-3.5" />
                    )}
                  </button>
                )}
              </div>
            ) : (
              <Link
                to="/simulation"
                className="hidden sm:inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-[#1B4DFF] text-white text-xs font-semibold hover:bg-[#103AD4] transition-colors"
              >
                <Play className="w-3 h-3 fill-current" />
                Run Simulation
              </Link>
            )}

            <button
              type="button"
              onClick={() => setMobileOpen((o) => !o)}
              className="lg:hidden p-2 rounded-lg border border-[#E6E4DE] bg-white text-[#121417] hover:bg-[#F3F2EE]"
              aria-label="Toggle navigation menu"
            >
              {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
          </div>
        </div>

        {/* Mobile Nav Drawer */}
        {mobileOpen && (
          <div className="lg:hidden border-t border-[#E6E4DE] bg-white px-4 py-3 space-y-1">
            {NAV_ITEMS.map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                onClick={() => setMobileOpen(false)}
                className={({ isActive }) =>
                  `block px-3 py-2.5 rounded-lg text-sm font-medium ${
                    isActive
                      ? 'bg-[#121417] text-white'
                      : 'text-[#525866] hover:bg-[#F3F2EE] hover:text-[#121417]'
                  }`
                }
              >
                {item.label}
              </NavLink>
            ))}
          </div>
        )}
      </header>

      {/* Main Content */}
      <main className="flex-1 max-w-[1400px] w-full mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8">
        {children}
      </main>

      {/* Subtle Simulated Disclaimer Footer */}
      <footer className="border-t border-white/10 bg-[#0D0A19]/50 backdrop-blur-sm py-4 px-4 sm:px-6 lg:px-8">
        <div className="max-w-[1400px] mx-auto flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-white/60">
          <span>
            AETHER — Autonomous Emergency Response &amp; Supply Chain Logistics Swarm
          </span>
          <span className="font-mono-tech">
            DEMO ENVIRONMENT · ALL TELEMETRY, INCIDENTS &amp; DISPATCHES ARE SIMULATED
          </span>
        </div>
      </footer>
    </div>
  );
};
