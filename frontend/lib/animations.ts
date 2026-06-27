// ============================================================
// ARENA X — Shared Framer Motion Animation Variants
// Pro-level animation presets for consistent, premium UX
// ============================================================

import type { Variants, Transition } from "motion/react";

// ── Spring Physics Presets ──
export const SPRING_SMOOTH: Transition = { type: "spring", stiffness: 300, damping: 30 };
export const SPRING_BOUNCY: Transition = { type: "spring", stiffness: 400, damping: 20 };
export const SPRING_GENTLE: Transition = { type: "spring", stiffness: 200, damping: 25 };
export const SPRING_SNAPPY: Transition = { type: "spring", stiffness: 500, damping: 35 };

// ── Page Entry Animation ──
export const pageVariants: Variants = {
  hidden: { opacity: 0 },
  visible: {
    opacity: 1,
    transition: { staggerChildren: 0.06, delayChildren: 0.05 },
  },
};

// ── Fade + Rise (standard card/section entry) ──
export const fadeUpVariants: Variants = {
  hidden: { opacity: 0, y: 24, filter: "blur(4px)" },
  visible: {
    opacity: 1,
    y: 0,
    filter: "blur(0px)",
    transition: { duration: 0.5, ease: [0.22, 1, 0.36, 1] },
  },
};

// ── Fade + Slide from left ──
export const fadeLeftVariants: Variants = {
  hidden: { opacity: 0, x: -20 },
  visible: {
    opacity: 1,
    x: 0,
    transition: { duration: 0.45, ease: [0.22, 1, 0.36, 1] },
  },
};

// ── Fade + Slide from right ──
export const fadeRightVariants: Variants = {
  hidden: { opacity: 0, x: 20 },
  visible: {
    opacity: 1,
    x: 0,
    transition: { duration: 0.45, ease: [0.22, 1, 0.36, 1] },
  },
};

// ── Scale entry (modals, badges) ──
export const scaleVariants: Variants = {
  hidden: { opacity: 0, scale: 0.9, filter: "blur(8px)" },
  visible: {
    opacity: 1,
    scale: 1,
    filter: "blur(0px)",
    transition: { duration: 0.35, ease: [0.22, 1, 0.36, 1] },
  },
  exit: {
    opacity: 0,
    scale: 0.92,
    filter: "blur(4px)",
    transition: { duration: 0.2 },
  },
};

// ── Stagger container (for lists / grids) ──
export const staggerContainerVariants: Variants = {
  hidden: { opacity: 0 },
  visible: {
    opacity: 1,
    transition: { staggerChildren: 0.05, delayChildren: 0.1 },
  },
};

// ── Stagger child ──
export const staggerItemVariants: Variants = {
  hidden: { opacity: 0, y: 16 },
  visible: {
    opacity: 1,
    y: 0,
    transition: { duration: 0.4, ease: [0.22, 1, 0.36, 1] },
  },
};

// ── Card hover effect ──
export const cardHover = {
  scale: 1.015,
  transition: SPRING_SMOOTH,
};

export const cardTap = {
  scale: 0.98,
};

// ── Notification slide ──
export const notificationVariants: Variants = {
  hidden: { opacity: 0, x: -16, height: 0 },
  visible: {
    opacity: 1,
    x: 0,
    height: "auto",
    transition: { duration: 0.35, ease: [0.22, 1, 0.36, 1] },
  },
  exit: {
    opacity: 0,
    x: 40,
    height: 0,
    transition: { duration: 0.25 },
  },
};

// ── Tab switch ──
export const tabContentVariants: Variants = {
  hidden: { opacity: 0, y: 8 },
  visible: {
    opacity: 1,
    y: 0,
    transition: { duration: 0.3, ease: [0.22, 1, 0.36, 1] },
  },
  exit: {
    opacity: 0,
    y: -8,
    transition: { duration: 0.15 },
  },
};

// ── Modal overlay ──
export const overlayVariants: Variants = {
  hidden: { opacity: 0 },
  visible: { opacity: 1, transition: { duration: 0.2 } },
  exit: { opacity: 0, transition: { duration: 0.15 } },
};

// ── Modal content ──
export const modalVariants: Variants = {
  hidden: { opacity: 0, scale: 0.92, y: 20 },
  visible: {
    opacity: 1,
    scale: 1,
    y: 0,
    transition: { ...SPRING_BOUNCY, duration: 0.35 },
  },
  exit: {
    opacity: 0,
    scale: 0.95,
    y: 10,
    transition: { duration: 0.2 },
  },
};

// ── Counter (for number animations) ──
export const counterVariants: Variants = {
  hidden: { opacity: 0, y: 10, scale: 0.8 },
  visible: {
    opacity: 1,
    y: 0,
    scale: 1,
    transition: { duration: 0.6, ease: [0.22, 1, 0.36, 1] },
  },
};

// ── Progress bar fill ──
export const progressVariants: Variants = {
  hidden: { scaleX: 0, originX: 0 },
  visible: {
    scaleX: 1,
    transition: { duration: 1.2, ease: [0.22, 1, 0.36, 1], delay: 0.3 },
  },
};

// ── Podium effect for top 3 leaderboard ──
export const podiumVariants = (rank: number): Variants => ({
  hidden: { opacity: 0, y: 40, scale: 0.8 },
  visible: {
    opacity: 1,
    y: 0,
    scale: 1,
    transition: {
      delay: rank === 1 ? 0.3 : rank === 2 ? 0.15 : 0.45,
      duration: 0.6,
      ease: [0.22, 1, 0.36, 1],
    },
  },
});

// ── Chat message bubble ──
export const chatBubbleVariants: Variants = {
  hidden: { opacity: 0, y: 12, scale: 0.95 },
  visible: {
    opacity: 1,
    y: 0,
    scale: 1,
    transition: { duration: 0.25, ease: [0.22, 1, 0.36, 1] },
  },
};

// ── Badge unlock pulse ──
export const badgeUnlockVariants: Variants = {
  hidden: { opacity: 0, scale: 0.5, rotate: -10 },
  visible: {
    opacity: 1,
    scale: [0.5, 1.15, 1],
    rotate: [-10, 5, 0],
    transition: { duration: 0.6, ease: [0.22, 1, 0.36, 1] },
  },
};

// ── Accordion ──
export const accordionVariants: Variants = {
  hidden: { opacity: 0, height: 0, overflow: "hidden" },
  visible: {
    opacity: 1,
    height: "auto",
    transition: { duration: 0.3, ease: [0.22, 1, 0.36, 1] },
  },
  exit: {
    opacity: 0,
    height: 0,
    transition: { duration: 0.2 },
  },
};

// ── Scroll-triggered viewport config ──
export const viewportConfig = { once: true, amount: 0.2 as const };

// ── Utility: generate stagger delay ──
export const staggerDelay = (index: number, base = 0.05) => ({
  delay: index * base,
});

// ── Hero text reveal ──
export const heroTextVariants: Variants = {
  hidden: { opacity: 0, y: 30, filter: "blur(8px)" },
  visible: {
    opacity: 1,
    y: 0,
    filter: "blur(0px)",
    transition: { duration: 0.7, ease: [0.22, 1, 0.36, 1] },
  },
};

// ── Glow pulse animation (for CTAs) ──
export const glowPulseVariants: Variants = {
  initial: { boxShadow: "0 0 12px rgba(188,19,254,0.3)" },
  animate: {
    boxShadow: [
      "0 0 12px rgba(188,19,254,0.3)",
      "0 0 30px rgba(188,19,254,0.6)",
      "0 0 12px rgba(188,19,254,0.3)",
    ],
    transition: { duration: 2.5, repeat: Infinity, ease: "easeInOut" },
  },
};

// ── Skeleton shimmer ──
export const shimmerVariants: Variants = {
  initial: { backgroundPosition: "-200% 0" },
  animate: {
    backgroundPosition: "200% 0",
    transition: { duration: 1.5, repeat: Infinity, ease: "linear" },
  },
};
