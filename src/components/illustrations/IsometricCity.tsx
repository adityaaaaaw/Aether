import React from 'react';
import { motion } from 'framer-motion';

export const IsometricCity: React.FC = () => {
  return (
    <div className="relative w-full max-w-[640px] mx-auto select-none">
      <svg
        viewBox="0 0 640 500"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className="w-full h-auto drop-shadow-[0_24px_48px_rgba(18,20,23,0.08)]"
        role="img"
        aria-label="Isometric miniature city showing AETHER emergency response swarm"
      >
        {/* Soft ambient ground shadow */}
        <ellipse cx="320" cy="432" rx="250" ry="38" fill="#121417" fillOpacity="0.06" />

        {/* Base Isometric Terrain Slab */}
        <path d="M320 92L588 228L320 364L52 228L320 92Z" fill="#F3F2EE" stroke="#D8D5CC" strokeWidth="1.5" />
        {/* Left extruded slab edge */}
        <path d="M52 228L320 364V386L52 250V228Z" fill="#E3E0D7" stroke="#C9C5B9" strokeWidth="1.2" />
        {/* Right extruded slab edge */}
        <path d="M588 228L320 364V386L588 250V228Z" fill="#D4D0C5" stroke="#C9C5B9" strokeWidth="1.2" />

        {/* Subtle isometric grid lines */}
        <g stroke="#E5E2D9" strokeWidth="1">
          <path d="M186 160L454 296" />
          <path d="M119 194L387 330" />
          <path d="M253 126L521 262" />
          <path d="M454 160L186 296" />
          <path d="M521 194L253 330" />
          <path d="M387 126L119 262" />
        </g>

        {/* River / Estuary cutting across terrain */}
        <path
          d="M150 278C210 250 255 245 315 215C375 185 425 182 482 174L514 190C455 202 405 205 345 235C285 265 235 274 182 294L150 278Z"
          fill="#DCE7FF"
          stroke="#9BB5FF"
          strokeWidth="1.2"
        />

        {/* Roadways */}
        <path d="M210 148L442 266" stroke="#FFFFFF" strokeWidth="12" strokeLinecap="round" />
        <path d="M210 148L442 266" stroke="#D5D2C8" strokeWidth="1" strokeDasharray="4 4" />
        <path d="M170 246L390 134" stroke="#FFFFFF" strokeWidth="12" strokeLinecap="round" />
        <path d="M170 246L390 134" stroke="#D5D2C8" strokeWidth="1" strokeDasharray="4 4" />

        {/* Bridge over river */}
        <path d="M268 188L318 214L304 222L254 196L268 188Z" fill="#FFFFFF" stroke="#121417" strokeWidth="1.2" />

        {/* BUILDING 1: Left District Mid-rise */}
        <g>
          <path d="M155 190L195 170L235 190L195 210L155 190Z" fill="#FFFFFF" stroke="#121417" strokeWidth="1.2" />
          <path d="M155 190L195 210V242L155 222V190Z" fill="#F7F6F2" stroke="#121417" strokeWidth="1.2" />
          <path d="M195 210L235 190V222L195 242V210Z" fill="#E8E5DC" stroke="#121417" strokeWidth="1.2" />
          {/* Windows */}
          <path d="M165 204L185 214M165 214L185 224" stroke="#B6B2A6" strokeWidth="1.4" strokeLinecap="round" />
        </g>

        {/* BUILDING 2: Relief Warehouse Hub (Cobalt Roof + Helipad) */}
        <g>
          {/* Roof */}
          <path d="M270 120L325 92L380 120L325 148L270 120Z" fill="#1B4DFF" stroke="#121417" strokeWidth="1.4" />
          {/* Left wall */}
          <path d="M270 120L325 148V182L270 154V120Z" fill="#FFFFFF" stroke="#121417" strokeWidth="1.4" />
          {/* Right wall */}
          <path d="M325 148L380 120V154L325 182V148Z" fill="#E9ECF5" stroke="#121417" strokeWidth="1.4" />
          {/* Helipad Circle */}
          <ellipse cx="325" cy="120" rx="18" ry="9" fill="#EEF2FF" stroke="#FFFFFF" strokeWidth="1.5" />
          <text
            x="325"
            y="123"
            textAnchor="middle"
            fill="#1B4DFF"
            fontSize="10"
            fontWeight="700"
            fontFamily="JetBrains Mono, monospace"
          >
            H
          </text>
          {/* Loading bay doors */}
          <path d="M338 152L352 145V164L338 171V152Z" fill="#1B4DFF" fillOpacity="0.18" stroke="#1B4DFF" strokeWidth="1" />
          <path d="M358 142L372 135V154L358 161V142Z" fill="#1B4DFF" fillOpacity="0.18" stroke="#1B4DFF" strokeWidth="1" />
        </g>

        {/* BUILDING 3: Central Civic Tower */}
        <g>
          <path d="M235 194L265 179L295 194L265 209L235 194Z" fill="#FFFFFF" stroke="#121417" strokeWidth="1.2" />
          <path d="M235 194L265 209V265L235 250V194Z" fill="#FFFFFF" stroke="#121417" strokeWidth="1.2" />
          <path d="M265 209L295 194V250L265 265V209Z" fill="#E6E4DE" stroke="#121417" strokeWidth="1.2" />
          <path d="M244 212L257 219M244 222L257 229M244 232L257 239" stroke="#C5C2B8" strokeWidth="1.5" strokeLinecap="round" />
        </g>

        {/* BUILDING 4: Emergency Shelter (Mint Green Cross) */}
        <g>
          <path d="M138 264L184 241L230 264L184 287L138 264Z" fill="#ECFDF5" stroke="#10B981" strokeWidth="1.5" />
          <path d="M138 264L184 287V312L138 289V264Z" fill="#FFFFFF" stroke="#121417" strokeWidth="1.3" />
          <path d="M184 287L230 264V289L184 312V287Z" fill="#E2F4EC" stroke="#121417" strokeWidth="1.3" />
          {/* Medical Cross on roof */}
          <path d="M178 264H190M184 259V269" stroke="#10B981" strokeWidth="2.6" strokeLinecap="round" />
        </g>

        {/* AFFECTED INCIDENT ZONE (Right Sector - Orange Alert Pulse) */}
        <g>
          {/* Flooded/Alert perimeter */}
          <ellipse cx="440" cy="252" rx="46" ry="23" fill="#FF5A1F" fillOpacity="0.13" stroke="#FF5A1F" strokeWidth="1.5" strokeDasharray="4 3" />
          <motion.ellipse
            cx="440"
            cy="252"
            rx="28"
            ry="14"
            stroke="#FF5A1F"
            strokeWidth="1.6"
            fill="none"
            animate={{ scale: [0.85, 1.55], opacity: [0.85, 0] }}
            transition={{ duration: 2.2, repeat: Infinity, ease: 'easeOut' }}
            style={{ transformOrigin: '440px 252px' }}
          />
          {/* Small affected structure */}
          <path d="M416 232L440 220L464 232L440 244L416 232Z" fill="#FFF2EC" stroke="#FF5A1F" strokeWidth="1.4" />
          <path d="M416 232L440 244V262L416 250V232Z" fill="#FFFFFF" stroke="#121417" strokeWidth="1.2" />
          <path d="M440 244L464 232V250L440 262V244Z" fill="#FFE6DC" stroke="#121417" strokeWidth="1.2" />
          {/* Beacon pin */}
          <circle cx="440" cy="212" r="5" fill="#FF5A1F" stroke="#FFFFFF" strokeWidth="1.8" />
        </g>

        {/* Active Cobalt Route Path from Warehouse to Incident */}
        <path
          d="M325 148C355 185 395 215 440 232"
          stroke="#1B4DFF"
          strokeWidth="2.2"
          strokeDasharray="5 4"
          strokeLinecap="round"
        />

        {/* Animated Autonomous Supply Drone */}
        <motion.g
          animate={{
            x: [0, 56, 112, 56, 0],
            y: [0, -18, 86, 40, 0],
          }}
          transition={{ duration: 8, repeat: Infinity, ease: 'easeInOut' }}
        >
          {/* Drone shadow */}
          <ellipse cx="325" cy="116" rx="8" ry="4" fill="#121417" fillOpacity="0.14" />
          {/* Drone body */}
          <circle cx="325" cy="96" r="6" fill="#1B4DFF" stroke="#FFFFFF" strokeWidth="1.6" />
          <path d="M316 92L334 100M316 100L334 92" stroke="#121417" strokeWidth="1.6" strokeLinecap="round" />
          <circle cx="316" cy="92" r="2.2" fill="#10B981" />
          <circle cx="334" cy="92" r="2.2" fill="#10B981" />
          <circle cx="316" cy="100" r="2.2" fill="#10B981" />
          <circle cx="334" cy="100" r="2.2" fill="#10B981" />
        </motion.g>

        {/* Animated Relief Convoy Vehicle on Road */}
        <motion.g
          animate={{
            x: [0, -78, 0],
            y: [0, 39, 0],
          }}
          transition={{ duration: 10, repeat: Infinity, ease: 'easeInOut' }}
        >
          <path d="M294 176L306 170L314 174L302 180L294 176Z" fill="#1B4DFF" stroke="#FFFFFF" strokeWidth="1.2" />
        </motion.g>

        {/* Editorial Callout Badges */}
        {/* Warehouse Callout */}
        <g>
          <path d="M362 98L398 74H482" stroke="#121417" strokeWidth="1" strokeOpacity="0.45" />
          <circle cx="362" cy="98" r="2.5" fill="#1B4DFF" />
          <rect x="398" y="58" width="128" height="26" rx="7" fill="#FFFFFF" stroke="#E6E4DE" />
          <text x="410" y="75" fill="#121417" fontSize="10.5" fontWeight="600" fontFamily="JetBrains Mono, monospace">
            HUB-01 · STOCK 94%
          </text>
        </g>

        {/* Shelter Callout */}
        <g>
          <path d="M150 282L108 312H44" stroke="#121417" strokeWidth="1" strokeOpacity="0.45" />
          <circle cx="150" cy="282" r="2.5" fill="#10B981" />
          <rect x="20" y="300" width="132" height="26" rx="7" fill="#FFFFFF" stroke="#E6E4DE" />
          <text x="32" y="317" fill="#0D9F6E" fontSize="10.5" fontWeight="600" fontFamily="JetBrains Mono, monospace">
            SHELTER · ACTIVE
          </text>
        </g>

        {/* Alert Callout */}
        <g>
          <path d="M462 232L504 204H574" stroke="#FF5A1F" strokeWidth="1.1" />
          <circle cx="462" cy="232" r="2.5" fill="#FF5A1F" />
          <rect x="478" y="182" width="142" height="26" rx="7" fill="#FFF2EC" stroke="#FF5A1F" strokeOpacity="0.4" />
          <text x="490" y="199" fill="#FF5A1F" fontSize="10.5" fontWeight="600" fontFamily="JetBrains Mono, monospace">
            SURGE · DISPATCHING
          </text>
        </g>
      </svg>
    </div>
  );
};
