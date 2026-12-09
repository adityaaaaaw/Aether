import React from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { ArrowRight, ArrowUpRight, Compass, Layers, ShieldCheck, Zap } from 'lucide-react';
import { Logo } from '../components/brand/Logo';
import { SectionDivider } from '../components/brand/SectionDivider';
import { IsometricCity } from '../components/illustrations/IsometricCity';
import { AgentAvatar, OrchestratorEmblem } from '../components/illustrations/AgentAvatars';
import { INITIAL_AGENTS } from '../data/mockData';

const WORKFLOW_STEPS = [
  {
    step: '01',
    title: 'Signal & Anomaly Detection',
    detail: 'Telemetry agents fuse seismic, hydrological, and weather feeds to isolate affected zones in seconds.',
    accent: '#FF5A1F',
  },
  {
    step: '02',
    title: 'Humanitarian Triage',
    detail: 'Allocation models translate affected population density into exact food, water, medical, and shelter quotas.',
    accent: '#1B4DFF',
  },
  {
    step: '03',
    title: 'Dynamic Corridor Pathfinding',
    detail: 'Routing agents bypass flooded roads and damaged bridges using multi-modal ground and aerial paths.',
    accent: '#6366F1',
  },
  {
    step: '04',
    title: 'Autonomous Fleet Dispatch',
    detail: 'Amphibious units, cargo convoys, and medical drones deploy simultaneously with live delivery verification.',
    accent: '#10B981',
  },
];

export const LandingPage: React.FC = () => {
  return (
    <div className="min-h-screen bg-transparent text-[#F8F7FC]">
      {/* Editorial Header */}
      <header className="max-w-[1360px] mx-auto px-5 sm:px-8 lg:px-12 h-20 flex items-center justify-between">
        <Logo to="/" size="md" showTagline tone="light" />
        <nav className="hidden md:flex items-center gap-8 text-sm font-medium text-white/75">
          <a href="#mission" className="hover:text-white transition-colors">
            Mission
          </a>
          <a href="#swarm" className="hover:text-white transition-colors">
            AI Swarm
          </a>
          <a href="#workflow" className="hover:text-white transition-colors">
            Workflow
          </a>
          <Link to="/simulation" className="hover:text-white transition-colors">
            Simulation
          </Link>
        </nav>
        <Link
          to="/command"
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-full bg-white text-[#121417] text-sm font-semibold hover:bg-[#1B4DFF] hover:text-white transition-colors"
        >
          Command Center
          <ArrowRight className="w-4 h-4" />
        </Link>
      </header>

      {/* Asymmetrical Editorial Hero */}
      <section className="max-w-[1360px] mx-auto px-5 sm:px-8 lg:px-12 pt-10 pb-20 lg:pt-16 lg:pb-28">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 lg:gap-8 items-center">
          <motion.div
            initial={{ opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, ease: 'easeOut' }}
            className="lg:col-span-6 space-y-7"
          >
            <div className="inline-flex items-center gap-2.5 px-3.5 py-1.5 rounded-full bg-white/10 backdrop-blur-md border border-white/15">
              <span className="w-2 h-2 rounded-full bg-[#FF5A1F]" />
              <span className="text-xs font-mono-tech uppercase tracking-wider text-white/85">
                AETHER · Simulated Crisis Intelligence
              </span>
            </div>

            <h1 className="font-editorial text-5xl sm:text-6xl lg:text-[66px] leading-[1.03] text-white font-normal">
              Disasters don&apos;t wait.{' '}
              <span className="italic text-[#A5B4FC]">Neither should relief.</span>
            </h1>

            <p className="text-lg sm:text-[19px] text-white/75 leading-relaxed max-w-xl">
              When disaster strikes, intelligence delivers hope. AETHER orchestrates six
              specialized autonomous agents to detect emergencies, locate critical supplies, and
              route relief convoys across disrupted cities in real time.
            </p>

            <div className="flex flex-wrap items-center gap-4 pt-2">
              <Link
                to="/command"
                className="inline-flex items-center gap-2.5 px-6 py-3.5 rounded-full bg-[#1B4DFF] text-white font-semibold text-sm sm:text-base hover:bg-[#3B68FF] transition-all shadow-[0_10px_28px_-6px_rgba(27,77,255,0.55)]"
              >
                Enter Command Center
                <ArrowRight className="w-4 h-4" />
              </Link>
              <a
                href="#mission"
                className="inline-flex items-center gap-2 px-6 py-3.5 rounded-full bg-white/10 backdrop-blur-md border border-white/20 text-white font-medium text-sm sm:text-base hover:bg-white/20 transition-colors"
              >
                Explore the Mission
              </a>
            </div>

            <div className="pt-4 border-t border-white/15 flex flex-wrap items-center gap-x-8 gap-y-3 text-xs font-mono-tech text-white/60">
              <span>06 AUTONOMOUS AGENTS</span>
              <span>OPENSTREETMAP LIVE ROUTING</span>
              <span>INTERACTIVE DISASTER ENGINE</span>
            </div>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, scale: 0.97 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.75, delay: 0.12, ease: 'easeOut' }}
            className="lg:col-span-6"
          >
            <IsometricCity />
          </motion.div>
        </div>
      </section>

      {/* Editorial Mission & How It Works */}
      <SectionDivider intensity="radiant" />
      <section id="mission" className="relative bg-transparent text-white py-20 lg:py-28">
        <div className="max-w-[1360px] mx-auto px-5 sm:px-8 lg:px-12">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-start">
            <div className="lg:col-span-5">
              <p className="font-mono-tech text-xs uppercase tracking-widest text-[#C4A1FF] mb-3">
                01 / THE ARCHITECTURE
              </p>
              <h2 className="font-editorial text-4xl sm:text-5xl leading-[1.08] text-white">
                From fragmented crisis data to coordinated survival logistics.
              </h2>
            </div>

            <div className="lg:col-span-7 grid grid-cols-1 sm:grid-cols-2 gap-8 text-[#121417]">
              <div className="p-7 rounded-2xl aether-glass">
                <Compass className="w-6 h-6 text-[#1B4DFF] mb-4" />
                <h3 className="text-lg font-semibold mb-2">Zero-Bottleneck Triage</h3>
                <p className="text-sm text-[#525866] leading-relaxed">
                  Traditional relief chains stall when roads wash out and spreadsheets desync.
                  AETHER models demand per neighborhood and locks warehouse stock automatically.
                </p>
              </div>
              <div className="p-7 rounded-2xl aether-glass">
                <Zap className="w-6 h-6 text-[#FF5A1F] mb-4" />
                <h3 className="text-lg font-semibold mb-2">Swarm Consensus</h3>
                <p className="text-sm text-[#525866] leading-relaxed">
                  Instead of a single monolithic model, six specialized agents negotiate routes,
                  vehicle suitability, and shelter shortages under a Master Orchestrator.
                </p>
              </div>
              <div className="p-7 rounded-2xl aether-glass">
                <Layers className="w-6 h-6 text-[#10B981] mb-4" />
                <h3 className="text-lg font-semibold mb-2">Multi-Modal Fleet</h3>
                <p className="text-sm text-[#525866] leading-relaxed">
                  Flooded sectors receive amphibious carriers and aerial drones; seismic zones
                  receive heavy cargo trucks and medical helicopters.
                </p>
              </div>
              <div className="p-7 rounded-2xl aether-glass">
                <ShieldCheck className="w-6 h-6 text-[#121417] mb-4" />
                <h3 className="text-lg font-semibold mb-2">Transparent Simulation</h3>
                <p className="text-sm text-[#525866] leading-relaxed">
                  Operators can stress-test Flood, Earthquake, and Cyclone scenarios end-to-end
                  with live map telemetry and clear simulated-data boundaries.
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Autonomous AI Agents Showcase */}
      <SectionDivider intensity="medium" />
      <section id="swarm" className="relative py-20 lg:py-28 bg-transparent text-white">
        <div className="max-w-[1360px] mx-auto px-5 sm:px-8 lg:px-12">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-14">
            <div className="max-w-2xl">
              <p className="font-mono-tech text-xs uppercase tracking-widest text-[#C4A1FF] mb-3">
                02 / THE SWARM
              </p>
              <h2 className="font-editorial text-4xl sm:text-5xl leading-[1.08] text-white">
                Six autonomous specialists. One Master Orchestrator.
              </h2>
            </div>
            <Link
              to="/agents"
              className="inline-flex items-center gap-2 text-sm font-semibold text-[#C4A1FF] hover:text-white transition-colors"
            >
              Open Agent Control Room
              <ArrowUpRight className="w-4 h-4" />
            </Link>
          </div>

          {/* Master Orchestrator Banner */}
          <div className="mb-8 p-6 sm:p-8 rounded-2xl aether-glass-warm text-[#121417] flex flex-col sm:flex-row items-start sm:items-center justify-between gap-6">
            <div className="flex items-center gap-5">
              <OrchestratorEmblem className="w-16 h-16 shrink-0" />
              <div>
                <span className="text-[11px] font-mono-tech uppercase tracking-wider text-[#1B4DFF] font-semibold">
                  Central Coordination Core
                </span>
                <h3 className="text-xl font-semibold text-[#121417] mt-0.5">
                  Master Orchestrator
                </h3>
                <p className="text-sm text-[#525866] mt-1 max-w-2xl">
                  Arbitrates priorities across all six field agents, resolves resource contention,
                  and maintains a unified operational timeline.
                </p>
              </div>
            </div>
            <Link
              to="/simulation"
              className="shrink-0 px-5 py-2.5 rounded-full bg-[#EEF2FF] text-[#1B4DFF] text-sm font-semibold hover:bg-[#1B4DFF] hover:text-white transition-colors"
            >
              Trigger Swarm Simulation
            </Link>
          </div>

          {/* 6 Agents Grid */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5 text-[#121417]">
            {INITIAL_AGENTS.map((agent) => (
              <div
                key={agent.id}
                className="p-6 rounded-2xl aether-glass hover:border-[#121417]/30 transition-colors flex flex-col justify-between"
              >
                <div>
                  <div className="flex items-center justify-between gap-4 mb-5">
                    <AgentAvatar id={agent.id} className="w-12 h-12" />
                    <span
                      className="text-[11px] font-mono-tech uppercase px-2.5 py-1 rounded-full font-medium"
                      style={{ backgroundColor: agent.softBg, color: agent.accentColor }}
                    >
                      {agent.role}
                    </span>
                  </div>
                  <h3 className="text-lg font-semibold text-[#121417]">{agent.name}</h3>
                  <p className="text-sm text-[#525866] mt-2 leading-relaxed">
                    {agent.recentDecisions[0]}
                  </p>
                </div>
                <div className="mt-5 pt-4 border-t border-[#F3F2EE] flex items-center justify-between text-xs font-mono-tech text-[#8A909E]">
                  <span>EFFICIENCY {agent.efficiencyScore}%</span>
                  <span style={{ color: agent.accentColor }}>READY</span>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Emergency Response Workflow */}
      <SectionDivider intensity="soft" />
      <section id="workflow" className="relative py-20 lg:py-28 bg-transparent text-white">
        <div className="max-w-[1360px] mx-auto px-5 sm:px-8 lg:px-12">
          <div className="max-w-xl mb-14">
            <p className="font-mono-tech text-xs uppercase tracking-widest text-[#C4A1FF] mb-3">
              03 / RESPONSE WORKFLOW
            </p>
            <h2 className="font-editorial text-4xl sm:text-5xl leading-[1.08] text-white">
              Four minutes from detection to wheels rolling.
            </h2>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 text-[#121417]">
            {WORKFLOW_STEPS.map((item) => (
              <div
                key={item.step}
                className="p-6 rounded-2xl aether-glass flex flex-col justify-between"
              >
                <div>
                  <div
                    className="font-mono-tech text-sm font-semibold mb-4"
                    style={{ color: item.accent }}
                  >
                    STEP {item.step}
                  </div>
                  <h3 className="text-lg font-semibold text-[#121417] mb-2">{item.title}</h3>
                  <p className="text-sm text-[#525866] leading-relaxed">{item.detail}</p>
                </div>
                <div
                  className="mt-6 h-1 w-12 rounded-full"
                  style={{ backgroundColor: item.accent }}
                />
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Editorial Impact Benchmarks */}
      <SectionDivider intensity="medium" />
      <section className="py-20 bg-transparent text-white">
        <div className="max-w-[1360px] mx-auto px-5 sm:px-8 lg:px-12">
          <div className="p-8 sm:p-10 rounded-3xl aether-glass text-[#121417]">
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-10">
              <div>
                <div className="font-editorial text-5xl sm:text-6xl text-[#121417]">4.2m</div>
                <p className="text-sm text-[#525866] mt-2">
                  Simulated mean dispatch latency from alert to convoy departure
                </p>
              </div>
              <div>
                <div className="font-editorial text-5xl sm:text-6xl text-[#1B4DFF]">98.4%</div>
                <p className="text-sm text-[#525866] mt-2">
                  Route completion reliability under multi-artery disruption
                </p>
              </div>
              <div>
                <div className="font-editorial text-5xl sm:text-6xl text-[#121417]">6 + 1</div>
                <p className="text-sm text-[#525866] mt-2">
                  Autonomous specialist agents coordinated by Master Orchestrator
                </p>
              </div>
              <div>
                <div className="font-editorial text-5xl sm:text-6xl text-[#0D9F6E]">100%</div>
                <p className="text-sm text-[#525866] mt-2">
                  Transparent simulated telemetry with live OpenStreetMap tracking
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Sculptural Editorial Footer */}
      <SectionDivider intensity="soft" />
      <footer className="bg-[#140836]/45 backdrop-blur-md text-white py-16 sm:py-20">
        <div className="max-w-[1360px] mx-auto px-5 sm:px-8 lg:px-12">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-end pb-12 border-b border-white/15">
            <div className="lg:col-span-7">
              <p className="font-mono-tech text-xs uppercase tracking-widest text-[#9BB5FF] mb-3">
                AETHER · AUTONOMOUS RELIEF SWARM
              </p>
              <h2 className="font-editorial text-4xl sm:text-5xl text-white leading-tight">
                &ldquo;When disaster strikes, intelligence delivers hope.&rdquo;
              </h2>
            </div>
            <div className="lg:col-span-5 flex flex-wrap lg:justify-end gap-3">
              <Link
                to="/command"
                className="px-6 py-3 rounded-full bg-[#1B4DFF] text-white font-semibold text-sm hover:bg-[#3B68FF] transition-colors"
              >
                Enter Command Center
              </Link>
              <Link
                to="/simulation"
                className="px-6 py-3 rounded-full bg-white/10 text-white font-medium text-sm hover:bg-white/20 transition-colors"
              >
                Launch Simulation
              </Link>
            </div>
          </div>
          <div className="pt-8 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-white/60">
            <span>AETHER — Stage 1 Interactive Prototype (Simulated Operations Data)</span>
            <div className="flex items-center gap-6">
              <Link to="/map" className="hover:text-white">
                Live Map
              </Link>
              <Link to="/agents" className="hover:text-white">
                Agents
              </Link>
              <Link to="/analytics" className="hover:text-white">
                Analytics
              </Link>
            </div>
          </div>
        </div>
      </footer>
    </div>
  );
};
