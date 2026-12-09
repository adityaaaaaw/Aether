import React, { useState } from 'react';
import { ArrowRight, CheckCircle2, Cpu } from 'lucide-react';
import { useResqnet } from '../context/useResqnet';
import { AgentAvatar, OrchestratorEmblem } from '../components/illustrations/AgentAvatars';
import type { AgentState } from '../types/resqnet';

const STATUS_BADGE: Record<AgentState['status'], { label: string; cls: string }> = {
  standby: { label: 'STANDBY', cls: 'bg-[#F3F2EE] text-[#525866]' },
  analyzing: { label: 'ANALYZING', cls: 'bg-[#FFF2EC] text-[#FF5A1F]' },
  coordinating: { label: 'COORDINATING', cls: 'bg-[#EEF2FF] text-[#1B4DFF]' },
  executing: { label: 'EXECUTING', cls: 'bg-[#EEF2FF] text-[#1B4DFF]' },
  verified: { label: 'VERIFIED', cls: 'bg-[#ECFDF5] text-[#0D9F6E]' },
};

export const AgentControlRoomPage: React.FC = () => {
  const { agents, agentMessages, simulation } = useResqnet();
  const [selectedId, setSelectedId] = useState<string>(agents[0].id);

  const selectedAgent = agents.find((a) => a.id === selectedId) || agents[0];

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <p className="font-mono-tech text-xs uppercase tracking-widest text-[#A5B4FC] mb-1">
            SWARM TOPOLOGY · SIMULATED ORCHESTRATION
          </p>
          <h1 className="font-editorial text-3xl sm:text-4xl text-white">
            AI Agent Control Room
          </h1>
        </div>
        <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full aether-glass text-xs font-mono-tech text-[#525866]">
          <Cpu className="w-3.5 h-3.5 text-[#1B4DFF]" />
          ORCHESTRATOR:{' '}
          <span className="font-semibold text-[#121417]">
            {simulation.isRunning ? 'ACTIVE COORDINATION' : 'SYNCHRONIZED'}
          </span>
        </div>
      </div>

      {/* Central Master Orchestrator Node */}
      <div className="p-6 rounded-2xl aether-glass-warm">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6">
          <div className="flex items-center gap-4">
            <OrchestratorEmblem className="w-16 h-16 shrink-0" />
            <div>
              <div className="text-[11px] font-mono-tech uppercase tracking-wider text-[#1B4DFF] font-semibold">
                Central Master Orchestrator
              </div>
              <h2 className="text-xl font-semibold text-[#121417]">
                Swarm Consensus &amp; Priority Engine
              </h2>
              <p className="text-sm text-[#525866] mt-0.5">
                Coordinates handoffs across Detection, Allocation, Discovery, Routing, Fleet, and
                Monitoring without human bottlenecks.
              </p>
            </div>
          </div>

          {/* Visual Pipeline Strip */}
          <div className="flex flex-wrap items-center gap-1.5 text-[11px] font-mono-tech">
            {agents.map((ag, idx) => (
              <React.Fragment key={ag.id}>
                <button
                  type="button"
                  onClick={() => setSelectedId(ag.id)}
                  className={`px-2.5 py-1 rounded-full border transition-colors ${
                    selectedId === ag.id
                      ? 'border-[#121417] bg-[#121417] text-white'
                      : 'border-[#E6E4DE] bg-[#FAFAF8] text-[#525866] hover:border-[#121417]'
                  }`}
                >
                  {ag.shortName}
                </button>
                {idx < agents.length - 1 && <ArrowRight className="w-3 h-3 text-[#8A909E]" />}
              </React.Fragment>
            ))}
          </div>
        </div>
      </div>

      {/* 6 Agents Visual Grid + Selected Agent Inspector */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-8 grid grid-cols-1 sm:grid-cols-2 gap-4">
          {agents.map((agent) => {
            const badge = STATUS_BADGE[agent.status];
            const isSelected = agent.id === selectedAgent.id;
            return (
              <button
                key={agent.id}
                type="button"
                onClick={() => setSelectedId(agent.id)}
                className={`text-left p-5 rounded-2xl aether-glass transition-all ${
                  isSelected
                    ? 'ring-2 ring-[#121417]/35'
                    : 'hover:ring-1 hover:ring-[#121417]/20'
                }`}
              >
                <div className="flex items-start justify-between gap-3">
                  <AgentAvatar id={agent.id} className="w-12 h-12 shrink-0" />
                  <span
                    className={`text-[10.5px] font-mono-tech font-semibold px-2.5 py-1 rounded-full ${badge.cls}`}
                  >
                    {badge.label}
                  </span>
                </div>

                <div className="mt-4">
                  <div
                    className="text-[11px] font-mono-tech uppercase font-semibold"
                    style={{ color: agent.accentColor }}
                  >
                    {agent.role}
                  </div>
                  <h3 className="text-base font-semibold text-[#121417] mt-0.5">{agent.name}</h3>
                </div>

                <div className="mt-3 p-3 rounded-xl aether-glass-inset">
                  <div className="text-[10.5px] font-mono-tech uppercase text-[#8A909E]">
                    ASSIGNED TASK
                  </div>
                  <p className="text-xs text-[#121417] mt-1 leading-relaxed">{agent.assignedTask}</p>
                </div>

                <div className="mt-4 flex items-center justify-between text-xs font-mono-tech text-[#8A909E]">
                  <span>SCORE {agent.efficiencyScore}%</span>
                  <span>{agent.tasksCompleted} TASKS</span>
                </div>
              </button>
            );
          })}
        </div>

        {/* Right Column: Selected Agent Decisions & Structured Handoff Flow */}
        <div className="lg:col-span-4 space-y-5">
          <div className="p-5 rounded-2xl aether-glass space-y-4">
            <div className="flex items-center gap-3">
              <AgentAvatar id={selectedAgent.id} className="w-11 h-11" />
              <div>
                <div className="text-[10.5px] font-mono-tech uppercase text-[#8A909E]">
                  AGENT INSPECTOR
                </div>
                <h3 className="font-semibold text-base text-[#121417]">{selectedAgent.name}</h3>
              </div>
            </div>

            <div>
              <div className="text-xs font-semibold text-[#121417] mb-2">Recent Decisions</div>
              <ul className="space-y-2">
                {selectedAgent.recentDecisions.map((dec, i) => (
                  <li
                    key={i}
                    className="flex items-start gap-2 text-xs text-[#525866] aether-glass-inset p-2.5 rounded-lg"
                  >
                    <CheckCircle2
                      className="w-3.5 h-3.5 shrink-0 mt-0.5"
                      style={{ color: selectedAgent.accentColor }}
                    />
                    <span>{dec}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>

          {/* Inter-Agent Workflow Handoffs (Structured Protocol Log) */}
          <div className="p-5 rounded-2xl aether-glass">
            <h3 className="text-base font-semibold text-[#121417] mb-1">
              Swarm Handoff Protocol
            </h3>
            <p className="text-xs text-[#8A909E] mb-4">
              Structured telemetry directives between agents
            </p>
            <div className="space-y-3 max-h-[300px] overflow-y-auto pr-1">
              {agentMessages.map((msg) => (
                <div
                  key={msg.id}
                  className="p-3 rounded-xl aether-glass-inset text-xs"
                >
                  <div className="flex items-center justify-between font-mono-tech text-[10.5px] mb-1">
                    <span className="font-semibold text-[#1B4DFF] uppercase">
                      {msg.from} → {msg.to}
                    </span>
                    <span className="text-[#8A909E]">{msg.timestamp}</span>
                  </div>
                  <p className="text-[#121417] leading-relaxed">{msg.summary}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
