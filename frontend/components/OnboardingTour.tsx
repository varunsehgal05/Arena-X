"use client";

import { useState, useEffect, useCallback, useRef } from "react";
import { motion, AnimatePresence } from "motion/react";
import { X, ChevronRight, ChevronLeft, MapPin, Target, Users, Zap, Trophy } from "lucide-react";

type Step = {
  target: string;
  title: string;
  description: string;
  icon: React.ReactNode;
  placement: "top" | "bottom" | "left" | "right";
};

const TOUR_STEPS: Step[] = [
  {
    target: "[data-tour='stats']",
    title: "Your Performance",
    description: "Track your wins, earnings, and tournament history at a glance. Click any stat card for detailed breakdowns.",
    icon: <Target size={20} />,
    placement: "bottom",
  },
  {
    target: "[data-tour='schedule']",
    title: "Active Schedule",
    description: "See all your upcoming tournaments and scrims in one place. Never miss a match again.",
    icon: <MapPin size={20} />,
    placement: "top",
  },
  {
    target: "[data-tour='events']",
    title: "Live Events",
    description: "Browse live and upcoming tournaments. Join with one click and compete for prize pools.",
    icon: <Trophy size={20} />,
    placement: "top",
  },
  {
    target: "[data-tour='leaderboard']",
    title: "Global Rankings",
    description: "See where you stand against the competition. The leaderboard updates in real-time.",
    icon: <Users size={20} />,
    placement: "left",
  },
  {
    target: "[data-tour='actions']",
    title: "Quick Actions",
    description: "Jump straight to scrims, wallet, support, and more. Use keyboard shortcuts for even faster navigation.",
    icon: <Zap size={20} />,
    placement: "top",
  },
];

type Props = {
  onComplete?: () => void;
  onSkip?: () => void;
};

export default function OnboardingTour({ onComplete, onSkip }: Props) {
  const [currentStep, setCurrentStep] = useState(0);
  const [isVisible, setIsVisible] = useState(false);
  const [targetRect, setTargetRect] = useState<DOMRect | null>(null);
  const [dismissed, setDismissed] = useState(false);
  const tooltipRef = useRef<HTMLDivElement>(null);

  const updatePosition = useCallback(() => {
    const step = TOUR_STEPS[currentStep];
    const target = document.querySelector(step.target);
    if (target) {
      const rect = target.getBoundingClientRect();
      setTargetRect(rect);
    }
  }, [currentStep]);

  useEffect(() => {
    const saved = localStorage.getItem("arena-x-tour-completed");
    if (saved === "true") return;

    const timer = setTimeout(() => {
      setIsVisible(true);
    }, 1500);
    return () => clearTimeout(timer);
  }, []);

  useEffect(() => {
    if (!isVisible) return;

    updatePosition();
    window.addEventListener("resize", updatePosition);
    window.addEventListener("scroll", updatePosition, true);

    return () => {
      window.removeEventListener("resize", updatePosition);
      window.removeEventListener("scroll", updatePosition, true);
    };
  }, [isVisible, currentStep, updatePosition]);

  // Add highlight ring to target element
  useEffect(() => {
    if (!isVisible) return;
    const step = TOUR_STEPS[currentStep];
    const target = document.querySelector(step.target);

    // Remove all previous highlights
    document.querySelectorAll("[data-tour-highlight]").forEach((el) => {
      el.removeAttribute("data-tour-highlight");
      el.classList.remove("ring-2", "ring-primary-container", "ring-offset-2", "ring-offset-black", "z-50", "relative");
    });

    if (target) {
      target.setAttribute("data-tour-highlight", "true");
      target.classList.add("ring-2", "ring-primary-container", "ring-offset-2", "ring-offset-black", "z-50", "relative");
    }
  }, [isVisible, currentStep]);

  const handleNext = () => {
    if (currentStep < TOUR_STEPS.length - 1) {
      setCurrentStep((prev) => prev + 1);
    } else {
      handleComplete();
    }
  };

  const handlePrev = () => {
    if (currentStep > 0) {
      setCurrentStep((prev) => prev - 1);
    }
  };

  const handleComplete = () => {
    localStorage.setItem("arena-x-tour-completed", "true");
    setDismissed(true);
    setIsVisible(false);
    // Clean up highlights
    document.querySelectorAll("[data-tour-highlight]").forEach((el) => {
      el.removeAttribute("data-tour-highlight");
      el.classList.remove("ring-2", "ring-primary-container", "ring-offset-2", "ring-offset-black", "z-50", "relative");
    });
    onComplete?.();
  };

  const handleSkip = () => {
    localStorage.setItem("arena-x-tour-completed", "true");
    setDismissed(true);
    setIsVisible(false);
    document.querySelectorAll("[data-tour-highlight]").forEach((el) => {
      el.removeAttribute("data-tour-highlight");
      el.classList.remove("ring-2", "ring-primary-container", "ring-offset-2", "ring-offset-black", "z-50", "relative");
    });
    onSkip?.();
  };

  if (!isVisible || dismissed) return null;

  const step = TOUR_STEPS[currentStep];
  const target = document.querySelector(step.target);
  if (!target) {
    // Target not found yet, skip to next
    if (currentStep < TOUR_STEPS.length - 1) {
      setTimeout(() => setCurrentStep((p) => p + 1), 300);
    } else {
      handleComplete();
    }
    return null;
  }

  // Calculate tooltip position near the target
  let tooltipStyle: React.CSSProperties = {
    position: "fixed",
    zIndex: 200,
  };

  if (targetRect) {
    const gap = 16;
    const tooltipWidth = 340;

    switch (step.placement) {
      case "bottom":
        tooltipStyle.top = targetRect.bottom + gap;
        tooltipStyle.left = Math.max(16, targetRect.left + targetRect.width / 2 - tooltipWidth / 2);
        break;
      case "top":
        tooltipStyle.bottom = window.innerHeight - targetRect.top + gap;
        tooltipStyle.left = Math.max(16, targetRect.left + targetRect.width / 2 - tooltipWidth / 2);
        break;
      case "left":
        tooltipStyle.right = window.innerWidth - targetRect.left + gap;
        tooltipStyle.top = targetRect.top + targetRect.height / 2 - 80;
        break;
      case "right":
        tooltipStyle.left = targetRect.right + gap;
        tooltipStyle.top = targetRect.top + targetRect.height / 2 - 80;
        break;
    }
  }

  return (
    <>
      {/* Backdrop */}
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        className="fixed inset-0 bg-black/60 backdrop-blur-sm z-[150]"
        onClick={handleSkip}
      />

      {/* Highlight spotlight */}
      {targetRect && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          className="fixed z-[160] pointer-events-none"
          style={{
            top: targetRect.top - 4,
            left: targetRect.left - 4,
            width: targetRect.width + 8,
            height: targetRect.height + 8,
            boxShadow: "0 0 0 9999px rgba(0,0,0,0.6)",
            borderRadius: 8,
          }}
        />
      )}

      {/* Tooltip */}
      <motion.div
        ref={tooltipRef}
        initial={{ opacity: 0, scale: 0.95, y: 8 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.95, y: 8 }}
        transition={{ type: "spring", damping: 20, stiffness: 300 }}
        className="fixed z-[170] w-[340px]"
        style={tooltipStyle}
      >
        <div className="bg-surface-card border-t-2 border-primary-container shadow-2xl shadow-black/50">
          <div className="p-5">
            <div className="flex items-start justify-between mb-4">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 bg-primary-container/20 border border-primary-container/30 flex items-center justify-center text-primary-container">
                  {step.icon}
                </div>
                <div>
                  <h3 className="font-headline-lg text-[16px] uppercase text-white m-0 leading-tight">
                    {step.title}
                  </h3>
                  <div className="text-[10px] uppercase tracking-widest text-on-surface-variant">
                    Step {currentStep + 1} of {TOUR_STEPS.length}
                  </div>
                </div>
              </div>
              <button
                onClick={handleSkip}
                className="text-on-surface hover:text-white transition-colors shrink-0"
              >
                <X size={16} />
              </button>
            </div>

            <p className="text-sm text-on-surface leading-relaxed mb-6">
              {step.description}
            </p>

            {/* Progress dots */}
            <div className="flex items-center gap-2 mb-5">
              {TOUR_STEPS.map((_, i) => (
                <div
                  key={i}
                  className={`h-1 rounded-full transition-all duration-300 ${
                    i === currentStep
                      ? "w-6 bg-primary-container"
                      : i < currentStep
                        ? "w-3 bg-primary-container/40"
                        : "w-3 bg-white/10"
                  }`}
                />
              ))}
            </div>

            <div className="flex items-center justify-between">
              <button
                onClick={handleSkip}
                className="text-[10px] font-bold uppercase tracking-widest text-on-surface hover:text-white transition-colors"
              >
                Skip Tour
              </button>
              <div className="flex gap-2">
                {currentStep > 0 && (
                  <button
                    onClick={handlePrev}
                    className="btn-secondary px-4 py-2 text-[10px] font-bold uppercase tracking-widest flex items-center gap-1"
                  >
                    <ChevronLeft size={14} /> Back
                  </button>
                )}
                <button
                  onClick={handleNext}
                  className="btn-primary px-4 py-2 text-[10px] font-bold uppercase tracking-widest flex items-center gap-1"
                >
                  {currentStep === TOUR_STEPS.length - 1 ? "Done" : "Next"}
                  <ChevronRight size={14} />
                </button>
              </div>
            </div>
          </div>
        </div>
      </motion.div>
    </>
  );
}
