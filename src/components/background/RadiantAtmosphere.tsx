import React, { useEffect, useRef } from 'react';

/**
 * RadiantAtmosphere
 * Bright, vivid, GPU-composited pointer-following ambient lighting background.
 * Uses electric purple (#A020F0), vivid violet (#742BFF), radiant magenta (#E52BFF),
 * electric blue (#245BFF), and bright lavender highlights.
 */
export const RadiantAtmosphere: React.FC = () => {
  const primaryGlowRef = useRef<HTMLDivElement | null>(null);
  const accentGlowRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reducedMotion) return;

    let rafId = 0;
    let hasPointer = false;
    let t = 0;

    const target = {
      x: window.innerWidth * 0.52,
      y: window.innerHeight * 0.42,
    };
    const current = { ...target };
    const accent = { ...target };

    const handlePointerMove = (e: PointerEvent) => {
      if (e.pointerType === 'mouse' || e.pointerType === 'pen') {
        hasPointer = true;
        target.x = e.clientX;
        target.y = e.clientY;
      }
    };

    window.addEventListener('pointermove', handlePointerMove, { passive: true });

    const tick = () => {
      t += 0.008;

      if (!hasPointer) {
        target.x = window.innerWidth * (0.5 + Math.sin(t * 0.7) * 0.22);
        target.y = window.innerHeight * (0.42 + Math.cos(t * 0.55) * 0.16);
      }

      current.x += (target.x - current.x) * 0.085;
      current.y += (target.y - current.y) * 0.085;

      accent.x += (target.x - accent.x) * 0.048;
      accent.y += (target.y - accent.y) * 0.048;

      if (primaryGlowRef.current) {
        primaryGlowRef.current.style.transform = `translate3d(${current.x - 510}px, ${
          current.y - 510
        }px, 0)`;
      }
      if (accentGlowRef.current) {
        accentGlowRef.current.style.transform = `translate3d(${accent.x - 410}px, ${
          accent.y - 410
        }px, 0)`;
      }

      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);

    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener('pointermove', handlePointerMove);
    };
  }, []);

  return (
    <div
      className="fixed inset-0 z-0 pointer-events-none overflow-hidden select-none"
      style={{
        background:
          'linear-gradient(135deg, #2D1068 0%, #3E1794 42%, #242E8F 76%, #1D3B9E 100%)',
      }}
      aria-hidden="true"
    >
      {/* Electric Purple (#A020F0) & Vivid Violet (#742BFF) Field (Top-Left) */}
      <div
        className="absolute -top-[18%] -left-[12%] w-[78vw] h-[78vw] max-w-[1080px] max-h-[1080px] rounded-full opacity-95 blur-[80px]"
        style={{
          background:
            'radial-gradient(circle, rgba(160,32,240,0.88) 0%, rgba(116,43,255,0.68) 44%, rgba(116,43,255,0.22) 72%, rgba(45,16,104,0) 86%)',
        }}
      />

      {/* Electric Blue (#245BFF) & Bright Lavender Field (Top-Right) */}
      <div
        className="absolute -top-[8%] -right-[14%] w-[74vw] h-[74vw] max-w-[1020px] max-h-[1020px] rounded-full opacity-95 blur-[85px]"
        style={{
          background:
            'radial-gradient(circle, rgba(36,91,255,0.92) 0%, rgba(116,43,255,0.60) 48%, rgba(196,161,255,0.24) 72%, rgba(36,46,143,0) 86%)',
        }}
      />

      {/* Radiant Magenta (#E52BFF) & Electric Purple Field (Bottom-Left) */}
      <div
        className="absolute -bottom-[20%] left-[6%] w-[72vw] h-[72vw] max-w-[980px] max-h-[980px] rounded-full opacity-90 blur-[88px]"
        style={{
          background:
            'radial-gradient(circle, rgba(229,43,255,0.78) 0%, rgba(160,32,240,0.56) 44%, rgba(116,43,255,0.24) 70%, rgba(45,16,104,0) 85%)',
        }}
      />

      {/* Bright Lavender & Electric Blue Field (Bottom-Right / Center) */}
      <div
        className="absolute top-[30%] right-[12%] w-[60vw] h-[60vw] max-w-[820px] max-h-[820px] rounded-full opacity-85 blur-[85px]"
        style={{
          background:
            'radial-gradient(circle, rgba(196,161,255,0.68) 0%, rgba(116,43,255,0.44) 45%, rgba(36,91,255,0.24) 70%, rgba(36,46,143,0) 84%)',
        }}
      />

      {/* Pointer-Following Primary Glow (Soft Light Orange / Peach Spotlight) */}
      <div
        ref={primaryGlowRef}
        className="absolute top-0 left-0 w-[1060px] h-[1060px] rounded-full will-change-transform opacity-95"
        style={{
          background:
            'radial-gradient(circle, rgba(255,208,166,0.58) 0%, rgba(255,193,138,0.38) 28%, rgba(255,184,120,0.18) 52%, rgba(255,184,120,0) 75%)',
        }}
      />

      {/* Pointer-Following Secondary Diffused Peach Halo */}
      <div
        ref={accentGlowRef}
        className="absolute top-0 left-0 w-[860px] h-[860px] rounded-full will-change-transform opacity-90"
        style={{
          background:
            'radial-gradient(circle, rgba(255,208,166,0.30) 0%, rgba(255,193,138,0.18) 38%, rgba(255,184,120,0.08) 60%, rgba(255,184,120,0) 78%)',
        }}
      />

      {/* Subtle Tactile Grain Texture */}
      <div
        className="absolute inset-0 opacity-[0.025] mix-blend-overlay"
        style={{
          backgroundImage:
            "url(\"data:image/svg+xml,%3Csvg viewBox='0 0 200 200' xmlns='http://www.w3.org/2000/svg'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.85' numOctaves='3' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23n)'/%3E%3C/svg%3E\")",
        }}
      />
    </div>
  );
};
