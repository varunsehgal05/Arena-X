"use client";
import React, { useEffect, useRef } from "react";
import { motion, useMotionValue, animate } from "motion/react";
import { Plus, ArrowUp } from "lucide-react";
import { formatINR } from "@/lib/config";
import { ResponsiveContainer, AreaChart, Area } from "recharts";

interface WalletCardProps {
  balance: number;
  balanceHistory: Array<{ val: number }>;
  onDepositClick: () => void;
  onWithdrawClick: () => void;
}

function AnimatedINR({ value }: { value: number }) {
  const count = useMotionValue(0);
  const ref = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    const controls = animate(count, value, {
      duration: 1.0,
      ease: "easeOut",
      onUpdate: (latest) => {
        if (ref.current) {
          ref.current.textContent = "₹" + Math.round(latest).toLocaleString("en-IN");
        }
      }
    });
    return () => controls.stop();
  }, [value, count]);

  return <span ref={ref}>₹{Math.round(value).toLocaleString("en-IN")}</span>;
}

export default function WalletCard({
  balance,
  balanceHistory,
  onDepositClick,
  onWithdrawClick,
}: WalletCardProps) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ type: "spring", stiffness: 300, damping: 25, delay: 0.1 }}
      whileHover={{ y: -4 }}
    >
      <div className="glass gradient-border" style={{ padding: "36px 40px", marginBottom: 24, position: "relative", overflow: "hidden" }}>
        <div className="bg-radial-purple" style={{ position: "absolute", inset: 0 }} />
        <div style={{ position: "relative", zIndex: 1, display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 20 }}>
          <div>
            <div style={{ fontFamily: "var(--font-data)", fontSize: "0.7rem", color: "var(--outline)", letterSpacing: "0.1em", marginBottom: 8 }}>AVAILABLE BALANCE</div>
            <div style={{ fontFamily: "var(--font-headline)", fontSize: "3rem", fontWeight: 800, color: "#fff", marginBottom: 20 }}>
              <AnimatedINR value={balance} />
            </div>
            <div style={{ display: "flex", gap: 12 }}>
              <button
                className="btn-primary btn-sm"
                onClick={(e) => {
                  e.preventDefault();
                  alert("Add Money is temporarily paused pending regulatory compliance approval.");
                }}
                style={{ opacity: 0.5, cursor: "not-allowed", filter: "grayscale(100%)" }}
              >
                <Plus size={14} /> Add Money (Paused)
              </button>
              <button
                className="btn-ghost btn-sm"
                onClick={onWithdrawClick}
                disabled={balance <= 0}
                style={{
                  opacity: balance <= 0 ? 0.5 : 1,
                  cursor: balance <= 0 ? "not-allowed" : "pointer"
                }}
              >
                <ArrowUp size={14} /> Withdraw
              </button>
            </div>
          </div>
          <div style={{ width: 140, height: 60, display: "flex", flexDirection: "column", alignItems: "flex-end" }}>
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={balanceHistory}>
                <defs>
                  <linearGradient id="balanceGlow" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="var(--cyan)" stopOpacity={0.4} />
                    <stop offset="95%" stopColor="var(--cyan)" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <Area type="monotone" dataKey="val" stroke="var(--cyan)" strokeWidth={1.5} fillOpacity={1} fill="url(#balanceGlow)" />
              </AreaChart>
            </ResponsiveContainer>
            <div style={{ fontFamily: "var(--font-data)", fontSize: "0.55rem", color: "var(--outline)", letterSpacing: "0.05em", marginTop: 4 }}>BALANCE TRAJECTORY</div>
          </div>
        </div>
      </div>
    </motion.div>
  );
}
