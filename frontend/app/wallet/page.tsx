"use client";
import { motion } from "motion/react";
import AppLayout from "@/components/layout/AppLayout";
import { Wallet, Plus, ArrowDown, ArrowUp, CreditCard, Loader2, X } from "lucide-react";
import { formatINR } from "@/lib/config";
import { useLiveData } from "@/lib/useLiveData";
import { api } from "@/lib/api";
import { useState } from "react";

export default function WalletPage() {
  const { data: wallet, loading, error, refresh } = useLiveData(
    () => api.wallet.getBalance(),
    { interval: 15000 }
  );

  const [modal, setModal] = useState<"deposit" | "withdraw" | null>(null);
  const [amount, setAmount] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [actionError, setActionError] = useState("");

  const balance = wallet?.balance ?? 0;
  const transactions = wallet?.transactions ?? [];

  const totalEarned = transactions
    .filter((tx: any) => tx.type === "credit")
    .reduce((sum: number, tx: any) => sum + (tx.amount || 0), 0);
  const totalSpent = transactions
    .filter((tx: any) => tx.type === "debit")
    .reduce((sum: number, tx: any) => sum + (tx.amount || 0), 0);
  const pending = transactions
    .filter((tx: any) => tx.status === "pending")
    .reduce((sum: number, tx: any) => sum + (tx.amount || 0), 0);

  const handleSubmit = async () => {
    const val = Number(amount);
    if (!val || val <= 0) {
      setActionError("Enter a valid amount greater than 0.");
      return;
    }
    setSubmitting(true);
    setActionError("");
    try {
      if (modal === "deposit") {
        await api.wallet.deposit(val);
      } else {
        await api.wallet.withdraw(val);
      }
      await refresh();
      const profile = await api.auth.getProfile();
      localStorage.setItem("user", JSON.stringify(profile));
      setModal(null);
      setAmount("");
    } catch (e) {
      setActionError(e instanceof Error ? e.message : "Transaction failed");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AppLayout>
      <div style={{ maxWidth: 780 }}>
        <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} style={{ marginBottom: 28 }}>
          <h1 className="headline-lg" style={{ margin: 0, fontSize: "1.8rem" }}>Wallet</h1>
        </motion.div>

        {/* Balance card */}
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 }}>
          <div className="glass gradient-border" style={{ padding: "36px 40px", marginBottom: 24, position: "relative", overflow: "hidden" }}>
            <div className="bg-radial-purple" style={{ position: "absolute", inset: 0 }} />
            <div style={{ position: "relative", zIndex: 1 }}>
              <div style={{ fontFamily: "var(--font-data)", fontSize: "0.7rem", color: "var(--outline)", letterSpacing: "0.1em", marginBottom: 8 }}>
                AVAILABLE BALANCE
              </div>
              <div style={{ fontFamily: "var(--font-headline)", fontSize: "3rem", fontWeight: 800, color: "#fff", marginBottom: 20 }}>
                {formatINR(balance)}
              </div>
              <div style={{ display: "flex", gap: 12 }}>
                <button className="btn-primary btn-sm" onClick={() => { setModal("deposit"); setActionError(""); setAmount(""); }}>
                  <Plus size={14} /> Add Money
                </button>
                <button className="btn-ghost btn-sm" onClick={() => { setModal("withdraw"); setActionError(""); setAmount(""); }}>
                  <ArrowUp size={14} /> Withdraw
                </button>
              </div>
            </div>
          </div>
        </motion.div>

        {/* Stats */}
        <div style={{ display: "grid", gridTemplateColumns: "repeat(3, 1fr)", gap: 14, marginBottom: 28 }}>
          {[
            { label: "Total Earned", value: formatINR(totalEarned), icon: ArrowDown, color: "#4ade80" },
            { label: "Total Spent", value: formatINR(totalSpent), icon: ArrowUp, color: "#f87171" },
            { label: "Pending", value: formatINR(pending), icon: CreditCard, color: "var(--outline)" },
          ].map((s, i) => (
            <motion.div key={s.label} initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.08 + 0.2 }} className="glass" style={{ padding: 18 }}>
              <div style={{ display: "flex", gap: 8, alignItems: "center", marginBottom: 8 }}>
                <s.icon size={14} color={s.color} />
                <span style={{ fontFamily: "var(--font-data)", fontSize: "0.6rem", color: "var(--outline)", letterSpacing: "0.08em" }}>{s.label.toUpperCase()}</span>
              </div>
              <div style={{ fontFamily: "var(--font-data)", fontSize: "1.2rem", fontWeight: 700, color: s.color }}>{s.value}</div>
            </motion.div>
          ))}
        </div>

        {/* Transactions */}
        <div>
          <h2 className="headline-md" style={{ fontSize: "1.1rem", marginBottom: 16 }}>Transaction History</h2>
          <div className="glass" style={{ overflow: "hidden" }}>
            {loading && (
              <div style={{ padding: 20, color: "var(--outline)", textAlign: "center" }}>Loading wallet...</div>
            )}
            {error && (
              <div style={{ padding: 20, color: "#f87171", textAlign: "center" }}>{error}</div>
            )}
            {!loading && !error && transactions.length === 0 && (
              <div style={{ padding: 20, color: "var(--outline)", textAlign: "center" }}>No transactions yet</div>
            )}
            {transactions.map((tx: any, i: number) => (
              <motion.div
                key={tx.id || tx._id || i}
                initial={{ opacity: 0, x: -10 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: i * 0.06 + 0.3 }}
                style={{
                  display: "flex", alignItems: "center", gap: 14,
                  padding: "16px 20px",
                  borderBottom: i < transactions.length - 1 ? "1px solid rgba(80,66,84,0.2)" : "none",
                }}
              >
                <div style={{
                  width: 36, height: 36, borderRadius: 10, flexShrink: 0,
                  background: tx.type === "credit" ? "rgba(74,222,128,0.1)" : "rgba(248,113,113,0.1)",
                  display: "flex", alignItems: "center", justifyContent: "center",
                }}>
                  {tx.type === "credit" ? <ArrowDown size={16} color="#4ade80" /> : <ArrowUp size={16} color="#f87171" />}
                </div>
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div style={{ fontWeight: 500, fontSize: "0.875rem", marginBottom: 2 }}>{tx.description}</div>
                  <div style={{ fontFamily: "var(--font-data)", fontSize: "0.65rem", color: "var(--outline)" }}>
                    {tx.date || (tx.createdAt ? new Date(tx.createdAt).toLocaleDateString() : "—")}
                  </div>
                </div>
                <div style={{
                  fontFamily: "var(--font-data)", fontWeight: 700, fontSize: "1rem",
                  color: tx.type === "credit" ? "#4ade80" : "#f87171",
                }}>
                  {tx.type === "credit" ? "+" : "-"}{formatINR(tx.amount)}
                </div>
              </motion.div>
            ))}
          </div>
        </div>
      </div>

      {modal && (
        <div style={{ position: "fixed", inset: 0, background: "rgba(0,0,0,0.65)", zIndex: 1000, display: "flex", alignItems: "center", justifyContent: "center", padding: 20 }}>
          <div className="glass gradient-border" style={{ width: "100%", maxWidth: 400, padding: 28, position: "relative" }}>
            <button onClick={() => setModal(null)} style={{ position: "absolute", top: 16, right: 16, background: "transparent", border: "none", cursor: "pointer", color: "var(--outline)" }}>
              <X size={18} />
            </button>
            <h3 className="headline-md" style={{ marginBottom: 16 }}>{modal === "deposit" ? "Add Money" : "Withdraw"}</h3>
            <p style={{ color: "var(--outline)", fontSize: "0.8rem", marginBottom: 16 }}>
              Mock wallet — no real payment gateway. Balance updates instantly.
            </p>
            <input
              type="number"
              min="1"
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              placeholder="Amount in INR"
              style={{ width: "100%", background: "var(--surface-dim)", border: "1px solid rgba(255,255,255,0.08)", borderRadius: 8, padding: "12px 14px", color: "#e2e2e2", marginBottom: 12 }}
            />
            {actionError && <p style={{ color: "#f87171", fontSize: "0.8rem", marginBottom: 12 }}>{actionError}</p>}
            <button className="btn-primary" style={{ width: "100%" }} onClick={handleSubmit} disabled={submitting}>
              {submitting ? <Loader2 size={14} className="animate-spin" /> : null}
              {modal === "deposit" ? "Deposit" : "Withdraw"} {amount ? formatINR(Number(amount)) : ""}
            </button>
          </div>
        </div>
      )}
    </AppLayout>
  );
}
