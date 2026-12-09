import React from 'react';
import { Link } from 'react-router-dom';

interface LogoProps {
  to?: string;
  showTagline?: boolean;
  size?: 'sm' | 'md' | 'lg';
  tone?: 'dark' | 'light';
}

export const AetherMark: React.FC<{ className?: string }> = ({ className = 'w-9 h-9' }) => (
  <svg
    viewBox="0 0 40 40"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    className={className}
    aria-hidden="true"
  >
    {/* Subtle editorial frame */}
    <rect
      x="2"
      y="2"
      width="36"
      height="36"
      rx="10"
      fill="#FFFFFF"
      stroke="#E6E4DE"
      strokeWidth="1.4"
    />
    {/* Architectural A-frame struts representing coordinated lift & response */}
    <path
      d="M20 8.5L30.5 30.5M20 8.5L9.5 30.5"
      stroke="#121417"
      strokeWidth="2.1"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
    {/* Connectivity signal bridge */}
    <path
      d="M13.2 23H26.8"
      stroke="#1B4DFF"
      strokeWidth="2.1"
      strokeLinecap="round"
    />
    {/* Apex emergency beacon node */}
    <circle cx="20" cy="8.5" r="2.8" fill="#FF5A1F" stroke="#FFFFFF" strokeWidth="1.4" />
    {/* Supply & verification nodes */}
    <circle cx="13.2" cy="23" r="2.2" fill="#1B4DFF" />
    <circle cx="26.8" cy="23" r="2.2" fill="#10B981" />
  </svg>
);

export const Logo: React.FC<LogoProps> = ({
  to = '/',
  showTagline = false,
  size = 'md',
  tone = 'light',
}) => {
  const titleSize =
    size === 'lg' ? 'text-xl' : size === 'sm' ? 'text-base' : 'text-[17px]';
  const markSize = size === 'lg' ? 'w-10 h-10' : size === 'sm' ? 'w-7 h-7' : 'w-8 h-8';
  const titleColor = tone === 'light' ? 'text-white' : 'text-[#121417]';
  const subColor = tone === 'light' ? 'text-white/65' : 'text-[#525866]';

  return (
    <Link to={to} className="inline-flex items-center gap-2.5 group focus:outline-none">
      <AetherMark
        className={`${markSize} transition-transform duration-300 group-hover:scale-105`}
      />
      <div className="flex flex-col leading-none">
        <div
          className={`font-semibold tracking-[0.14em] uppercase ${titleSize} ${titleColor}`}
        >
          AETHER
        </div>
        {showTagline && (
          <span className={`text-[11px] mt-0.5 tracking-wide ${subColor}`}>
            Autonomous Relief Swarm
          </span>
        )}
      </div>
    </Link>
  );
};
