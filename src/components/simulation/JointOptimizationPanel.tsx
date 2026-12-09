import React from 'react';
import type { JointIncidentPlan } from '../../services/aiClient';

interface JointOptimizationPanelProps {
  jointPlans: JointIncidentPlan[];
}

/**
 * Displays ranked multi-incident optimization allocations and remaining unmet demand
 * across shared warehouse inventory and fleet units.
 */
export const JointOptimizationPanel: React.FC<JointOptimizationPanelProps> = ({ jointPlans }) => {
  if (jointPlans.length === 0) return null;

  return (
    <div className="p-5 rounded-2xl aether-glass">
      <div className="flex items-center justify-between mb-3">
        <h2 className="text-base font-semibold text-[#121417]">
          Joint Resource Allocation ({jointPlans.length} Incidents)
        </h2>
        <span className="text-[10.5px] font-mono-tech uppercase text-[#1B4DFF] font-semibold">
          SHARED FLEET &amp; STOCK
        </span>
      </div>
      <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
        {jointPlans.map((plan) => (
          <div key={plan.incidentId} className="p-3.5 rounded-xl aether-glass-inset text-xs">
            <div className="flex items-center justify-between font-mono-tech text-[10.5px] mb-1">
              <span className="font-semibold text-[#1B4DFF]">
                RANK #{plan.priorityRank} · {plan.assessedSeverity.toUpperCase()}
              </span>
              <span className="text-[#525866]">{plan.priorityScore}/100</span>
            </div>
            <div className="font-semibold text-[#121417] truncate">{plan.title}</div>
            <div className="text-[#525866] mt-1">
              Allocated: <b>{plan.allocated.water.toLocaleString()}L</b> water ·{' '}
              <b>{plan.allocated.food}</b> food
            </div>
            <div className="text-[#8A909E] mt-0.5">
              Unmet: {plan.unmetDemand.water.toLocaleString()}L water · Units:{' '}
              {plan.assignments.map((a) => a.callsign).join(', ') || 'Queued'}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};
