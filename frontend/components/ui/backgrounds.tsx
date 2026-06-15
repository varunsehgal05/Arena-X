"use client";
import { useEffect, useRef, useState } from "react";

/**
 * CyberGrid — animated perspective grid background (21st.dev style)
 * Pure CSS + canvas, no external deps
 */
export function CyberGrid({ className = "" }: { className?: string }) {
  return (
    <div className={`cyber-grid-bg ${className}`} aria-hidden>
      <div className="cyber-grid-lines" />
      <div className="cyber-scanline" />
    </div>
  );
}

/**
 * ParticleField — floating glowing orbs (react-bits / 21st.dev style)
 * Particles are generated client-side only to avoid hydration mismatches.
 */
export function ParticleField({ count = 18 }: { count?: number }) {
  const [particles, setParticles] = useState<
    { id: number; x: number; y: number; size: number; duration: number; delay: number; color: string }[]
  >([]);

  useEffect(() => {
    setParticles(
      Array.from({ length: count }, (_, i) => ({
        id: i,
        x: Math.random() * 100,
        y: Math.random() * 100,
        size: Math.random() * 3 + 1,
        duration: Math.random() * 8 + 6,
        delay: Math.random() * 6,
        color: i % 3 === 0 ? "var(--cyan)" : i % 3 === 1 ? "var(--purple)" : "rgba(255,255,255,0.3)",
      }))
    );
  }, [count]);

  return (
    <div className="particle-field" aria-hidden>
      {particles.map((p) => (
        <div
          key={p.id}
          className="particle"
          style={{
            left: `${p.x}%`,
            top: `${p.y}%`,
            width: p.size,
            height: p.size,
            background: p.color,
            animationDuration: `${p.duration}s`,
            animationDelay: `${p.delay}s`,
            boxShadow: `0 0 ${p.size * 4}px ${p.color}`,
          }}
        />
      ))}
    </div>
  );
}

/**
 * AuroraBackground — moving gradient aurora (21st.dev aceternity style)
 */
export function Aurora({ className = "" }: { className?: string }) {
  return (
    <div className={`aurora-bg ${className}`} aria-hidden>
      <div className="aurora aurora-1" />
      <div className="aurora aurora-2" />
      <div className="aurora aurora-3" />
    </div>
  );
}

/**
 * NeonBeams — diagonal scanning light beams
 */
export function NeonBeams() {
  return (
    <div className="neon-beams" aria-hidden>
      <div className="beam beam-1" />
      <div className="beam beam-2" />
    </div>
  );
}

/**
 * HeroBackground — full hero section bg combining all effects
 */
export function HeroBackground() {
  return (
    <div className="hero-bg" aria-hidden>
      <CyberGrid />
      <Aurora />
      <ParticleField count={24} />
      <NeonBeams />
    </div>
  );
}
