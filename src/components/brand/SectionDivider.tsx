import React from 'react';
import { motion } from 'framer-motion';

interface SectionDividerProps {
  intensity?: 'soft' | 'medium' | 'radiant';
}

export const SectionDivider: React.FC<SectionDividerProps> = ({ intensity = 'medium' }) => {
  const glowOpacity =
    intensity === 'radiant' ? 'opacity-90' : intensity === 'soft' ? 'opacity-55' : 'opacity-75';

  return (
    <div
      className="relative max-w-[1360px] mx-auto px-5 sm:px-8 lg:px-12 py-4 sm:py-6 flex items-center justify-center select-none pointer-events-none"
      aria-hidden="true"
    >
      <motion.div
        initial={{ opacity: 0, scaleX: 0.82 }}
        whileInView={{ opacity: 1, scaleX: 1 }}
        viewport={{ once: true, amount: 0.6 }}
        transition={{ duration: 0.75, ease: 'easeOut' }}
        className={`relative w-full max-w-4xl flex items-center justify-center ${glowOpacity}`}
      >
        {/* Left radiant line */}
        <div
          className="flex-1 h-px"
          style={{
            background:
              'linear-gradient(90deg, rgba(160,32,240,0) 0%, rgba(167,139,250,0.45) 65%, rgba(255,208,166,0.7) 100%)',
          }}
        />

        {/* Center AETHER Orbital / Star Emblem */}
        <div className="relative mx-4 flex items-center justify-center">
          {/* Soft violet + light-orange ambient halo */}
          <div
            className="absolute w-12 h-12 rounded-full blur-md"
            style={{
              background:
                'radial-gradient(circle, rgba(255,208,166,0.45) 0%, rgba(160,32,240,0.35) 55%, rgba(160,32,240,0) 75%)',
            }}
          />
          <svg
            viewBox="0 0 36 36"
            fill="none"
            xmlns="http://www.w3.org/2000/svg"
            className="relative w-7 h-7"
          >
            {/* Delicate orbital ellipse */}
            <ellipse
              cx="18"
              cy="18"
              rx="13.5"
              ry="6.2"
              transform="rotate(-24 18 18)"
              stroke="#C4A1FF"
              strokeOpacity="0.65"
              strokeWidth="1"
            />
            {/* Minimal 4-point AETHER star */}
            <path
              d="M18 7.5L20.1 15.9L28.5 18L20.1 20.1L18 28.5L15.9 20.1L7.5 18L15.9 15.9L18 7.5Z"
              fill="#F8F5FF"
              fillOpacity="0.92"
              stroke="#A78BFA"
              strokeWidth="0.9"
              strokeLinejoin="round"
            />
            {/* Subtle light-orange central highlight */}
            <circle cx="18" cy="18" r="2.2" fill="#FFD0A6" />
          </svg>
        </div>

        {/* Right radiant line */}
        <div
          className="flex-1 h-px"
          style={{
            background:
              'linear-gradient(90deg, rgba(255,208,166,0.7) 0%, rgba(167,139,250,0.45) 35%, rgba(160,32,240,0) 100%)',
          }}
        />
      </motion.div>
    </div>
  );
};
