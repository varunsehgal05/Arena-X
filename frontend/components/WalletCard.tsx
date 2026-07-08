"use client";
import React from "react";
import { motion } from "motion/react";
import { Plus, ArrowUp } from "lucide-react";
import { formatINR } from "@/lib/config";
import { ResponsiveContainer, AreaChart, Area } from "recharts";

interface WalletCardProps {
  balance: number;
  balanceHistory: Array<{ val: number }>;
  onDepositClick: () => void;
  onWithdrawClick: () => void;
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
            <div style={{ fontFamily: "var(--font-headline)", fontSize: "3rem", fontWeight: 800, color: "#fff", marginBottom: 20 }}>{formatINR(balance)}</div>
            <div style={{ display: "flex", gap: 12 }}>
              <button className="btn-primary btn-sm" onClick={onDepositClick}>
                <Plus size={14} /> Add Money
              </button>
              <button className="btn-ghost btn-sm" onClick={onWithdrawClick}>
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
