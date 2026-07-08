"use client";
import React from "react";
import { motion } from "motion/react";
import { ArrowDown, ArrowUp, Download } from "lucide-react";
import { formatINR } from "@/lib/config";

interface Transaction {
  id?: string;
  _id?: string;
  type: "credit" | "debit";
  description: string;
  amount: number;
  createdAt: string;
}

interface TransactionListProps {
  transactions: Transaction[];
  loading: boolean;
  error?: string;
  onDownloadReceipt: (tx: Transaction) => void;
}

export default function TransactionList({
  transactions,
  loading,
  error,
  onDownloadReceipt,
}: TransactionListProps) {
  return (
    <div>
      <h2 className="headline-md" style={{ fontSize: "1.1rem", marginBottom: 16 }}>Transaction History</h2>
      <div className="glass" style={{ overflow: "hidden" }}>
        {loading && <div style={{ padding: 20, color: "var(--outline)", textAlign: "center" }}>Loading wallet...</div>}
        {error && <div style={{ padding: 20, color: "#f87171", textAlign: "center" }}>{error}</div>}
        {!loading && !error && transactions.length === 0 && (
          <div style={{ padding: 20, color: "var(--outline)", textAlign: "center" }}>No transactions yet</div>
        )}
        {transactions.map((tx, i) => (
          <motion.div
            key={tx.id || tx._id || i}
            initial={{ opacity: 0, x: -12 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ delay: Math.min(i * 0.05 + 0.3, 0.6) }}
            style={{
              display: "flex",
              alignItems: "center",
              gap: 14,
              padding: "16px 20px",
              borderBottom: i < transactions.length - 1 ? "1px solid rgba(80,66,84,0.2)" : "none",
            }}
          >
            <div
              style={{
                width: 36,
                height: 36,
                borderRadius: 10,
                flexShrink: 0,
                background: tx.type === "credit" ? "rgba(74,222,128,0.1)" : "rgba(248,113,113,0.1)",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
              }}
            >
              {tx.type === "credit" ? <ArrowDown size={16} color="#4ade80" /> : <ArrowUp size={16} color="#f87171" />}
            </div>
            <div style={{ flex: 1, minWidth: 0 }}>
              <div style={{ fontWeight: 500, fontSize: "0.875rem", marginBottom: 2 }}>{tx.description}</div>
              <div style={{ fontFamily: "var(--font-data)", fontSize: "0.65rem", color: "var(--outline)" }}>
                {tx.createdAt ? new Date(tx.createdAt).toLocaleDateString("en-IN") : "—"}
              </div>
            </div>
            <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
              <button
                onClick={() => onDownloadReceipt(tx)}
                className="btn-ghost"
                style={{
                  padding: "4px 8px",
                  fontSize: "0.7rem",
                  fontFamily: "var(--font-data)",
                  display: "flex",
                  alignItems: "center",
                  gap: 4,
                  height: "auto",
                  border: "1px solid rgba(255,255,255,0.06)",
                  color: "var(--outline)",
                }}
              >
                <Download size={10} /> PDF
              </button>
              <div
                style={{
                  fontFamily: "var(--font-data)",
                  fontWeight: 700,
                  fontSize: "1rem",
                  color: tx.type === "credit" ? "#4ade80" : "#f87171",
                  minWidth: 60,
                  textAlign: "right",
                }}
              >
                {tx.type === "credit" ? "+" : "-"}{formatINR(tx.amount)}
              </div>
            </div>
          </motion.div>
        ))}
      </div>
    </div>
  );
}
