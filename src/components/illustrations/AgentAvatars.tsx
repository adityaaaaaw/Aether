import React from 'react';
import type { AgentId } from '../../types/resqnet';

export const OrchestratorEmblem: React.FC<{ className?: string }> = ({
  className = 'w-14 h-14',
}) => (
  <svg viewBox="0 0 64 64" fill="none" className={className} aria-hidden="true">
    <circle cx="32" cy="32" r="28" fill="#EEF2FF" stroke="#1B4DFF" strokeWidth="1.5" strokeDasharray="4 3" />
    <path
      d="M32 10L51 21V43L32 54L13 43V21L32 10Z"
      fill="#FFFFFF"
      stroke="#121417"
      strokeWidth="1.75"
      strokeLinejoin="round"
    />
    <path d="M32 10L51 21L32 32L13 21L32 10Z" fill="#1B4DFF" fillOpacity="0.12" />
    <circle cx="32" cy="32" r="6" fill="#1B4DFF" />
    <circle cx="32" cy="18" r="2.5" fill="#FF5A1F" />
    <circle cx="44" cy="39" r="2.5" fill="#10B981" />
    <circle cx="20" cy="39" r="2.5" fill="#1B4DFF" />
    <path
      d="M32 20.5V26M37 35L42 38M27 35L22 38"
      stroke="#121417"
      strokeWidth="1.4"
      strokeLinecap="round"
    />
  </svg>
);

export const AgentAvatar: React.FC<{ id: AgentId; className?: string }> = ({
  id,
  className = 'w-11 h-11',
}) => {
  switch (id) {
    case 'detection':
      return (
        <svg viewBox="0 0 48 48" fill="none" className={className} aria-hidden="true">
          <rect x="4" y="4" width="40" height="40" rx="12" fill="#FFF2EC" stroke="#FF5A1F" strokeWidth="1.5" />
          <circle cx="24" cy="24" r="11" stroke="#FF5A1F" strokeWidth="1.5" strokeDasharray="3 3" />
          <circle cx="24" cy="24" r="6" stroke="#121417" strokeWidth="1.5" />
          <path d="M24 24L32 16" stroke="#FF5A1F" strokeWidth="2" strokeLinecap="round" />
          <circle cx="24" cy="24" r="2.5" fill="#FF5A1F" />
        </svg>
      );
    case 'allocation':
      return (
        <svg viewBox="0 0 48 48" fill="none" className={className} aria-hidden="true">
          <rect x="4" y="4" width="40" height="40" rx="12" fill="#EEF2FF" stroke="#1B4DFF" strokeWidth="1.5" />
          <path d="M24 12L35 18.5V29.5L24 36L13 29.5V18.5L24 12Z" fill="#FFFFFF" stroke="#121417" strokeWidth="1.5" />
          <path d="M24 12L35 18.5L24 25L13 18.5L24 12Z" fill="#1B4DFF" fillOpacity="0.22" />
          <path d="M24 25V36" stroke="#1B4DFF" strokeWidth="1.6" />
        </svg>
      );
    case 'discovery':
      return (
        <svg viewBox="0 0 48 48" fill="none" className={className} aria-hidden="true">
          <rect x="4" y="4" width="40" height="40" rx="12" fill="#F0F9FF" stroke="#0EA5E9" strokeWidth="1.5" />
          <circle cx="22" cy="22" r="7.5" fill="#FFFFFF" stroke="#121417" strokeWidth="1.6" />
          <path d="M27.5 27.5L34 34" stroke="#0EA5E9" strokeWidth="2.4" strokeLinecap="round" />
          <circle cx="22" cy="22" r="2.5" fill="#0EA5E9" />
        </svg>
      );
    case 'routing':
      return (
        <svg viewBox="0 0 48 48" fill="none" className={className} aria-hidden="true">
          <rect x="4" y="4" width="40" height="40" rx="12" fill="#EEF2FF" stroke="#6366F1" strokeWidth="1.5" />
          <path
            d="M14 33C14 25 22 27 24 22C26 17 34 19 34 14"
            stroke="#6366F1"
            strokeWidth="2.2"
            strokeLinecap="round"
          />
          <circle cx="14" cy="33" r="3" fill="#FFFFFF" stroke="#121417" strokeWidth="1.6" />
          <circle cx="34" cy="14" r="3" fill="#6366F1" stroke="#FFFFFF" strokeWidth="1.2" />
        </svg>
      );
    case 'fleet':
      return (
        <svg viewBox="0 0 48 48" fill="none" className={className} aria-hidden="true">
          <rect x="4" y="4" width="40" height="40" rx="12" fill="#FFFBEB" stroke="#F59E0B" strokeWidth="1.5" />
          <path d="M13 28L24 14L35 28L24 24L13 28Z" fill="#FFFFFF" stroke="#121417" strokeWidth="1.6" strokeLinejoin="round" />
          <circle cx="24" cy="24" r="2.5" fill="#F59E0B" />
        </svg>
      );
    case 'monitoring':
      return (
        <svg viewBox="0 0 48 48" fill="none" className={className} aria-hidden="true">
          <rect x="4" y="4" width="40" height="40" rx="12" fill="#ECFDF5" stroke="#10B981" strokeWidth="1.5" />
          <path
            d="M12 25H17.5L21 17L26 31L29.5 23H36"
            stroke="#10B981"
            strokeWidth="2.2"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <circle cx="36" cy="23" r="2.5" fill="#121417" />
        </svg>
      );
  }
};
