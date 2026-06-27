"use client";
import { motion, AnimatePresence } from "motion/react";
import AppLayout from "@/components/layout/AppLayout";
import { Wallet, Plus, ArrowDown, ArrowUp, CreditCard, Loader2, X, QrCode, Upload, CheckCircle, Clock, XCircle, Building2, AlertTriangle, Download } from "lucide-react";
import { formatINR } from "@/lib/config";
import { useLiveData } from "@/lib/useLiveData";
import { api } from "@/lib/api";
import { useState, useRef, useMemo } from "react";
import { ResponsiveContainer, AreaChart, Area } from "recharts";

const PRESET_AMOUNTS = [50, 100, 200, 500, 1000, 2000];

const statusBadge = (status: string) => {
  const map: Record<string, { bg: string; color: string; label: string }> = {
    pending: { bg: "rgba(251,191,36,0.12)", color: "#fbbf24", label: "Pending" },
    in_review: { bg: "rgba(96,165,250,0.12)", color: "#60a5fa", label: "In Review" },
    approved: { bg: "rgba(74,222,128,0.12)", color: "#4ade80", label: "Approved" },
    rejected: { bg: "rgba(248,113,113,0.12)", color: "#f87171", label: "Rejected" },
    completed: { bg: "rgba(74,222,128,0.12)", color: "#4ade80", label: "Completed" },
  };
  const s = map[status] || map.pending;
  return (
    <span style={{ background: s.bg, color: s.color, padding: "2px 10px", borderRadius: 99, fontSize: "0.65rem", fontFamily: "var(--font-data)", fontWeight: 700, letterSpacing: "0.06em", border: `1px solid ${s.color}22` }}>
      {s.label}
    </span>
  );
};

export default function WalletPage() {
  const { data: wallet, loading, error, refresh } = useLiveData(() => api.wallet.getBalance(), { interval: 10000 });
  const [modal, setModal] = useState<"deposit" | "withdraw" | null>(null);
  const [step, setStep] = useState(1);
  const [amount, setAmount] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [actionError, setActionError] = useState("");
  // Deposit
  const [depositData, setDepositData] = useState<any>(null);
  const [upiId, setUpiId] = useState("");
  const [screenshot, setScreenshot] = useState("");
  const [screenshotName, setScreenshotName] = useState("");
  // Withdraw
  const [bankName, setBankName] = useState("");
  const [accountNumber, setAccountNumber] = useState("");
  const [ifscCode, setIfscCode] = useState("");
  const [accountHolder, setAccountHolder] = useState("");
  const [withdrawUpi, setWithdrawUpi] = useState("");
  const fileRef = useRef<HTMLInputElement>(null);

  const balance = wallet?.balance ?? 0;
  const transactions = wallet?.transactions ?? [];
  const paymentRequests = wallet?.paymentRequests ?? [];

  const totalEarned = transactions.filter((tx: any) => tx.type === "credit").reduce((s: number, tx: any) => s + (tx.amount || 0), 0);
  const totalSpent = transactions.filter((tx: any) => tx.type === "debit").reduce((s: number, tx: any) => s + (tx.amount || 0), 0);
  const pendingCount = paymentRequests.filter((r: any) => r.status === "pending" || r.status === "in_review").length;

  const balanceHistory = useMemo(() => {
    let current = balance;
    const points = [{ val: current }];
    // Traverse backwards through transactions to construct a running balance
    for (const tx of transactions) {
      if (tx.type === "credit") {
        current -= tx.amount;
      } else {
        current += tx.amount;
      }
      points.unshift({ val: current });
    }
    // Pad points to at least 5 entries for a nice chart
    while (points.length < 5) {
      points.unshift({ val: 0 });
    }
    return points;
  }, [balance, transactions]);

  const downloadReceipt = (tx: any) => {
    import("jspdf").then(({ jsPDF }) => {
      const doc = new jsPDF({
        orientation: "portrait",
        unit: "mm",
        format: "a6",
      });

      // Dark background
      doc.setFillColor(15, 17, 17);
      doc.rect(0, 0, 105, 148, "F");

      // Cyan header text
      doc.setTextColor(0, 238, 252);
      doc.setFont("helvetica", "bold");
      doc.setFontSize(16);
      doc.text("ARENA X", 52.5, 20, { align: "center" });

      // Purple subheader text
      doc.setTextColor(188, 19, 254);
      doc.setFontSize(8);
      doc.text("TRANSACTION RECEIPT", 52.5, 26, { align: "center" });

      doc.setDrawColor(255, 255, 255, 0.1);
      doc.line(10, 32, 95, 32);

      doc.setTextColor(226, 226, 226);
      doc.setFontSize(9);
      doc.setFont("helvetica", "normal");
      doc.text(`Reference ID: ${tx.id || tx._id || "N/A"}`, 12, 42);
      doc.text(`Date: ${tx.createdAt ? new Date(tx.createdAt).toLocaleDateString("en-IN") : "—"}`, 12, 50);
      doc.text(`Description: ${tx.description}`, 12, 58);
      doc.text(`Type: ${tx.type.toUpperCase()}`, 12, 66);

      doc.line(10, 74, 95, 74);

      doc.setFontSize(12);
      doc.setFont("helvetica", "bold");
      doc.setTextColor(tx.type === "credit" ? 74 : 248, tx.type === "credit" ? 222 : 113, tx.type === "credit" ? 128 : 113);
      doc.text(`Amount: ${tx.type === "credit" ? "+" : "-"}${formatINR(tx.amount)}`, 52.5, 86, { align: "center" });

      doc.line(10, 96, 95, 96);

      doc.setFont("helvetica", "normal");
      doc.setTextColor(150, 150, 150);
      doc.setFontSize(7);
      doc.text("This is an automatically generated receipt.", 52.5, 110, { align: "center" });
      doc.text("Arena X Payout Protocol Approved.", 52.5, 115, { align: "center" });

      doc.save(`receipt-${tx.id || tx._id || "tx"}.pdf`);
    });
  };

  const resetModal = () => { setModal(null); setStep(1); setAmount(""); setActionError(""); setDepositData(null); setUpiId(""); setScreenshot(""); setScreenshotName(""); setBankName(""); setAccountNumber(""); setIfscCode(""); setAccountHolder(""); setWithdrawUpi(""); };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 5 * 1024 * 1024) { setActionError("Screenshot must be under 5MB"); return; }
    setScreenshotName(file.name);
    const reader = new FileReader();
    reader.onload = () => setScreenshot(reader.result as string);
    reader.readAsDataURL(file);
  };

  // DEPOSIT FLOW
  const handleDepositStep1 = async () => {
    const val = Number(amount);
    if (!val || val < 10) { setActionError("Minimum deposit is ₹10"); return; }
    setSubmitting(true); setActionError("");
    try {
      const res = await api.wallet.requestDeposit(val);
      setDepositData(res);
      setStep(2);
    } catch (e: any) { setActionError(e.message || "Failed"); }
    finally { setSubmitting(false); }
  };

  const handleDepositStep2 = async () => {
    if (!upiId.trim()) { setActionError("Enter the UPI ID you paid from"); return; }
    setSubmitting(true); setActionError("");
    try {
      await api.wallet.confirmDeposit(depositData.requestId, { upiId, screenshot });
      setStep(3);
      refresh();
    } catch (e: any) { setActionError(e.message || "Failed"); }
    finally { setSubmitting(false); }
  };

  // WITHDRAW FLOW
  const handleWithdrawStep1 = () => {
    const val = Number(amount);
    if (!val || val < 50) { setActionError("Minimum withdrawal is ₹50"); return; }
    if (val > balance) { setActionError("Insufficient balance"); return; }
    setActionError(""); setStep(2);
  };

  const handleWithdrawStep2 = async () => {
    if (!withdrawUpi && (!bankName || !accountNumber || !ifscCode || !accountHolder)) {
      setActionError("Enter bank details or UPI ID"); return;
    }
    setSubmitting(true); setActionError("");
    try {
      await api.wallet.withdraw({ amount: Number(amount), bankName, accountNumber, ifscCode, accountHolder, upiId: withdrawUpi });
      setStep(3);
      refresh();
      const profile = await api.auth.getProfile();
      localStorage.setItem("user", JSON.stringify(profile));
    } catch (e: any) { setActionError(e.message || "Failed"); }
    finally { setSubmitting(false); }
  };

  const inputStyle: React.CSSProperties = { width: "100%", background: "var(--surface-dim)", border: "1px solid rgba(255,255,255,0.08)", borderRadius: 8, padding: "11px 14px", color: "#e2e2e2", fontSize: "0.875rem", fontFamily: "var(--font-data)" };
  const labelStyle: React.CSSProperties = { display: "block", color: "var(--outline)", marginBottom: 6, fontFamily: "var(--font-data)", fontSize: "0.65rem", letterSpacing: "0.08em" };

  return (
    <AppLayout>
      <div style={{ maxWidth: 820 }}>
        <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} style={{ marginBottom: 28 }}>
          <h1 className="headline-lg" style={{ margin: 0, fontSize: "1.8rem" }}>Wallet</h1>
        </motion.div>

        {/* Balance card */}
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ type: "spring", stiffness: 300, damping: 25, delay: 0.1 }} whileHover={{ y: -4 }}>
          <div className="glass gradient-border" style={{ padding: "36px 40px", marginBottom: 24, position: "relative", overflow: "hidden" }}>
            <div className="bg-radial-purple" style={{ position: "absolute", inset: 0 }} />
            <div style={{ position: "relative", zIndex: 1, display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 20 }}>
              <div>
                <div style={{ fontFamily: "var(--font-data)", fontSize: "0.7rem", color: "var(--outline)", letterSpacing: "0.1em", marginBottom: 8 }}>AVAILABLE BALANCE</div>
                <div style={{ fontFamily: "var(--font-headline)", fontSize: "3rem", fontWeight: 800, color: "#fff", marginBottom: 20 }}>{formatINR(balance)}</div>
                <div style={{ display: "flex", gap: 12 }}>
                  <button className="btn-primary btn-sm" onClick={() => { resetModal(); setModal("deposit"); }}><Plus size={14} /> Add Money</button>
                  <button className="btn-ghost btn-sm" onClick={() => { resetModal(); setModal("withdraw"); }}><ArrowUp size={14} /> Withdraw</button>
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

        {/* Stats */}
        <div style={{ display: "grid", gridTemplateColumns: "repeat(3, 1fr)", gap: 14, marginBottom: 28 }}>
          {[
            { label: "Total Earned", value: formatINR(totalEarned), icon: ArrowDown, color: "#4ade80" },
            { label: "Total Spent", value: formatINR(totalSpent), icon: ArrowUp, color: "#f87171" },
            { label: "Pending Requests", value: String(pendingCount), icon: Clock, color: "#fbbf24" },
          ].map((s, i) => (
            <motion.div key={s.label} initial={{ opacity: 0, y: 15 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.08 + 0.2 }} whileHover={{ y: -3 }} className="glass" style={{ padding: 18 }}>
              <div style={{ display: "flex", gap: 8, alignItems: "center", marginBottom: 8 }}>
                <s.icon size={14} color={s.color} />
                <span style={{ fontFamily: "var(--font-data)", fontSize: "0.6rem", color: "var(--outline)", letterSpacing: "0.08em" }}>{s.label.toUpperCase()}</span>
              </div>
              <div style={{ fontFamily: "var(--font-data)", fontSize: "1.2rem", fontWeight: 700, color: s.color }}>{s.value}</div>
            </motion.div>
          ))}
        </div>

        {/* Info banner */}
        <div className="glass" style={{ padding: "12px 18px", marginBottom: 24, borderColor: "rgba(251,191,36,0.15)", display: "flex", gap: 10, alignItems: "center" }}>
          <AlertTriangle size={16} color="#fbbf24" />
          <p style={{ margin: 0, fontSize: "0.8rem", color: "var(--on-surface-variant)" }}>
            All deposits & withdrawals are manually verified. Your balance will be updated <strong style={{ color: "#fbbf24" }}>within 24 hours</strong>.
          </p>
        </div>

        {/* Payment Requests */}
        {paymentRequests.length > 0 && (
          <div style={{ marginBottom: 28 }}>
            <h2 className="headline-md" style={{ fontSize: "1.1rem", marginBottom: 16 }}>Payment Requests</h2>
            <div className="glass" style={{ overflow: "hidden" }}>
              {paymentRequests.map((r: any, i: number) => (
                <motion.div key={r._id || r.id || i} initial={{ opacity: 0, x: -12 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: Math.min(i * 0.05, 0.4) }} style={{ display: "flex", alignItems: "center", gap: 14, padding: "14px 20px", borderBottom: i < paymentRequests.length - 1 ? "1px solid rgba(80,66,84,0.2)" : "none" }}>
                  <div style={{ width: 36, height: 36, borderRadius: 10, flexShrink: 0, background: r.type === "deposit" ? "rgba(74,222,128,0.1)" : "rgba(248,113,113,0.1)", display: "flex", alignItems: "center", justifyContent: "center" }}>
                    {r.type === "deposit" ? <ArrowDown size={16} color="#4ade80" /> : <ArrowUp size={16} color="#f87171" />}
                  </div>
                  <div style={{ flex: 1 }}>
                    <div style={{ fontWeight: 500, fontSize: "0.875rem", marginBottom: 2 }}>{r.type === "deposit" ? "Deposit" : "Withdrawal"} — {formatINR(r.amount)}</div>
                    <div style={{ fontFamily: "var(--font-data)", fontSize: "0.65rem", color: "var(--outline)" }}>{r.createdAt ? new Date(r.createdAt).toLocaleString("en-IN") : "—"}</div>
                    {r.type === "withdraw" && (r.status === "pending" || r.status === "in_review") && (
                      <div style={{ fontSize: "0.65rem", color: "#fbbf24", marginTop: 4, fontFamily: "var(--font-data)", display: "flex", alignItems: "center", gap: 4 }}>
                        <Clock size={10} /> Under Review — funds will be transferred to your account soon
                      </div>
                    )}
                  </div>
                  {statusBadge(r.status)}
                </motion.div>
              ))}
            </div>
          </div>
        )}

        {/* Transactions */}
        <div>
          <h2 className="headline-md" style={{ fontSize: "1.1rem", marginBottom: 16 }}>Transaction History</h2>
          <div className="glass" style={{ overflow: "hidden" }}>
            {loading && <div style={{ padding: 20, color: "var(--outline)", textAlign: "center" }}>Loading wallet...</div>}
            {error && <div style={{ padding: 20, color: "#f87171", textAlign: "center" }}>{error}</div>}
            {!loading && !error && transactions.length === 0 && <div style={{ padding: 20, color: "var(--outline)", textAlign: "center" }}>No transactions yet</div>}
             {transactions.map((tx: any, i: number) => (
              <motion.div key={tx.id || tx._id || i} initial={{ opacity: 0, x: -12 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: Math.min(i * 0.05 + 0.3, 0.6) }} style={{ display: "flex", alignItems: "center", gap: 14, padding: "16px 20px", borderBottom: i < transactions.length - 1 ? "1px solid rgba(80,66,84,0.2)" : "none" }}>
                <div style={{ width: 36, height: 36, borderRadius: 10, flexShrink: 0, background: tx.type === "credit" ? "rgba(74,222,128,0.1)" : "rgba(248,113,113,0.1)", display: "flex", alignItems: "center", justifyContent: "center" }}>
                  {tx.type === "credit" ? <ArrowDown size={16} color="#4ade80" /> : <ArrowUp size={16} color="#f87171" />}
                </div>
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div style={{ fontWeight: 500, fontSize: "0.875rem", marginBottom: 2 }}>{tx.description}</div>
                  <div style={{ fontFamily: "var(--font-data)", fontSize: "0.65rem", color: "var(--outline)" }}>{tx.createdAt ? new Date(tx.createdAt).toLocaleDateString("en-IN") : "—"}</div>
                </div>
                <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
                  <button
                    onClick={() => downloadReceipt(tx)}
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
                  <div style={{ fontFamily: "var(--font-data)", fontWeight: 700, fontSize: "1rem", color: tx.type === "credit" ? "#4ade80" : "#f87171", minWidth: 60, textAlign: "right" }}>
                    {tx.type === "credit" ? "+" : "-"}{formatINR(tx.amount)}
                  </div>
                </div>
              </motion.div>
            ))}
          </div>
        </div>
      </div>

      {/* ===== DEPOSIT MODAL ===== */}
      <AnimatePresence>
        {modal === "deposit" && (
          <div style={{ position: "fixed", inset: 0, background: "rgba(0,0,0,0.7)", zIndex: 1000, display: "flex", alignItems: "center", justifyContent: "center", padding: 20 }}>
            <motion.div initial={{ opacity: 0, scale: 0.9 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.95 }} className="glass gradient-border" style={{ width: "100%", maxWidth: 440, padding: 28, position: "relative", maxHeight: "90vh", overflowY: "auto" }}>
              <button onClick={resetModal} style={{ position: "absolute", top: 16, right: 16, background: "transparent", border: "none", cursor: "pointer", color: "var(--outline)" }}><X size={18} /></button>

              {step === 1 && (<>
                <h3 className="headline-md" style={{ marginBottom: 6 }}><Plus size={18} style={{ verticalAlign: "middle", marginRight: 6 }} />Add Money</h3>
                <p style={{ color: "var(--outline)", fontSize: "0.8rem", marginBottom: 20 }}>Select or enter amount to deposit via UPI</p>
                <div style={{ display: "grid", gridTemplateColumns: "repeat(3, 1fr)", gap: 8, marginBottom: 16 }}>
                  {PRESET_AMOUNTS.map(a => (
                    <button key={a} onClick={() => setAmount(String(a))} style={{ padding: "12px 0", borderRadius: 8, border: amount === String(a) ? "1px solid var(--purple)" : "1px solid rgba(255,255,255,0.08)", background: amount === String(a) ? "rgba(188,19,254,0.15)" : "rgba(255,255,255,0.03)", color: amount === String(a) ? "var(--purple-glow)" : "#e2e2e2", fontFamily: "var(--font-data)", fontSize: "1rem", fontWeight: 700, cursor: "pointer", transition: "all 0.2s" }}>{formatINR(a)}</button>
                  ))}
                </div>
                <input type="number" min="10" value={amount} onChange={e => setAmount(e.target.value)} placeholder="Custom amount (min ₹10)" style={{ ...inputStyle, marginBottom: 12 }} />
                {actionError && <p style={{ color: "#f87171", fontSize: "0.8rem", marginBottom: 12 }}>{actionError}</p>}
                <button className="btn-primary" style={{ width: "100%" }} onClick={handleDepositStep1} disabled={submitting}>
                  {submitting ? <Loader2 size={14} className="animate-spin" /> : <QrCode size={14} />} Generate QR Code
                </button>
              </>)}

              {step === 2 && depositData && (<>
                <h3 className="headline-md" style={{ marginBottom: 6 }}>Pay {formatINR(depositData.amount)}</h3>
                <p style={{ color: "var(--outline)", fontSize: "0.8rem", marginBottom: 16 }}>Scan QR or pay to UPI ID below</p>
                <div style={{ textAlign: "center", marginBottom: 16 }}>
                  <img src={depositData.qrUrl} alt="UPI QR Code" style={{ width: 200, height: 200, borderRadius: 12, background: "#fff", padding: 8 }} />
                </div>
                <div className="glass" style={{ padding: "12px 16px", marginBottom: 16, textAlign: "center" }}>
                  <div style={{ fontFamily: "var(--font-data)", fontSize: "0.65rem", color: "var(--outline)", letterSpacing: "0.08em", marginBottom: 4 }}>PAY TO UPI ID</div>
                  <div style={{ fontFamily: "var(--font-data)", fontSize: "1.1rem", fontWeight: 700, color: "var(--cyan-glow)" }}>{depositData.merchantUpi}</div>
                </div>
                <label style={labelStyle}>YOUR UPI ID (that you paid from) *</label>
                <input value={upiId} onChange={e => setUpiId(e.target.value)} placeholder="yourname@upi" style={{ ...inputStyle, marginBottom: 12 }} />
                <label style={labelStyle}>PAYMENT SCREENSHOT (optional)</label>
                <input ref={fileRef} type="file" accept="image/*" onChange={handleFileUpload} style={{ display: "none" }} />
                <button onClick={() => fileRef.current?.click()} className="btn-ghost btn-sm" style={{ width: "100%", marginBottom: 4, justifyContent: "center", display: "flex", gap: 6 }}>
                  <Upload size={14} /> {screenshotName || "Upload Screenshot"}
                </button>
                {screenshot && <div style={{ fontSize: "0.7rem", color: "#4ade80", marginBottom: 12, textAlign: "center" }}>✓ Screenshot attached</div>}
                {actionError && <p style={{ color: "#f87171", fontSize: "0.8rem", marginBottom: 12 }}>{actionError}</p>}
                <button className="btn-primary" style={{ width: "100%", marginTop: 8 }} onClick={handleDepositStep2} disabled={submitting}>
                  {submitting ? <Loader2 size={14} className="animate-spin" /> : <CheckCircle size={14} />} Submit for Review
                </button>
              </>)}

              {step === 3 && (<>
                <div style={{ textAlign: "center", padding: "20px 0" }}>
                  <div style={{ fontSize: "3rem", marginBottom: 16 }}>✅</div>
                  <h3 className="headline-md" style={{ marginBottom: 8 }}>Payment Submitted!</h3>
                  <p style={{ color: "var(--on-surface-variant)", fontSize: "0.875rem", marginBottom: 8 }}>Your deposit of <strong style={{ color: "var(--cyan-glow)" }}>{formatINR(Number(amount))}</strong> is under review.</p>
                  <p style={{ color: "var(--outline)", fontSize: "0.8rem", marginBottom: 24 }}>Your balance will be updated within <strong style={{ color: "#fbbf24" }}>24 hours</strong>.</p>
                  <button className="btn-primary" onClick={resetModal}>Done</button>
                </div>
              </>)}
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* ===== WITHDRAW MODAL ===== */}
      <AnimatePresence>
        {modal === "withdraw" && (
          <div style={{ position: "fixed", inset: 0, background: "rgba(0,0,0,0.7)", zIndex: 1000, display: "flex", alignItems: "center", justifyContent: "center", padding: 20 }}>
            <motion.div initial={{ opacity: 0, scale: 0.9 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.95 }} className="glass gradient-border" style={{ width: "100%", maxWidth: 440, padding: 28, position: "relative", maxHeight: "90vh", overflowY: "auto" }}>
              <button onClick={resetModal} style={{ position: "absolute", top: 16, right: 16, background: "transparent", border: "none", cursor: "pointer", color: "var(--outline)" }}><X size={18} /></button>

              {step === 1 && (<>
                <h3 className="headline-md" style={{ marginBottom: 6 }}><ArrowUp size={18} style={{ verticalAlign: "middle", marginRight: 6 }} />Withdraw</h3>
                <p style={{ color: "var(--outline)", fontSize: "0.8rem", marginBottom: 6 }}>Available: <strong style={{ color: "var(--cyan-glow)" }}>{formatINR(balance)}</strong></p>
                <p style={{ color: "var(--outline)", fontSize: "0.75rem", marginBottom: 16 }}>Minimum withdrawal: ₹50</p>
                <input type="number" min="50" value={amount} onChange={e => setAmount(e.target.value)} placeholder="Amount to withdraw" style={{ ...inputStyle, marginBottom: 12 }} />
                {actionError && <p style={{ color: "#f87171", fontSize: "0.8rem", marginBottom: 12 }}>{actionError}</p>}
                <button className="btn-primary" style={{ width: "100%" }} onClick={handleWithdrawStep1}>Continue</button>
              </>)}

              {step === 2 && (<>
                <h3 className="headline-md" style={{ marginBottom: 6 }}><Building2 size={18} style={{ verticalAlign: "middle", marginRight: 6 }} />Bank Details</h3>
                <p style={{ color: "var(--outline)", fontSize: "0.8rem", marginBottom: 16 }}>Withdrawing <strong style={{ color: "#f87171" }}>{formatINR(Number(amount))}</strong></p>
                <div style={{ display: "flex", flexDirection: "column", gap: 10, marginBottom: 16 }}>
                  <div><label style={labelStyle}>UPI ID (for instant transfer)</label><input value={withdrawUpi} onChange={e => setWithdrawUpi(e.target.value)} placeholder="yourname@upi" style={inputStyle} /></div>
                  <div style={{ textAlign: "center", color: "var(--outline)", fontSize: "0.75rem", padding: "4px 0" }}>— OR enter bank details —</div>
                  <div><label style={labelStyle}>BANK NAME</label><input value={bankName} onChange={e => setBankName(e.target.value)} placeholder="State Bank of India" style={inputStyle} /></div>
                  <div><label style={labelStyle}>ACCOUNT NUMBER</label><input value={accountNumber} onChange={e => setAccountNumber(e.target.value)} placeholder="1234567890" style={inputStyle} /></div>
                  <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10 }}>
                    <div><label style={labelStyle}>IFSC CODE</label><input value={ifscCode} onChange={e => setIfscCode(e.target.value)} placeholder="SBIN0001234" style={inputStyle} /></div>
                    <div><label style={labelStyle}>ACCOUNT HOLDER</label><input value={accountHolder} onChange={e => setAccountHolder(e.target.value)} placeholder="Full Name" style={inputStyle} /></div>
                  </div>
                </div>
                {actionError && <p style={{ color: "#f87171", fontSize: "0.8rem", marginBottom: 12 }}>{actionError}</p>}
                <button className="btn-primary" style={{ width: "100%" }} onClick={handleWithdrawStep2} disabled={submitting}>
                  {submitting ? <Loader2 size={14} className="animate-spin" /> : <CheckCircle size={14} />} Submit Withdrawal
                </button>
              </>)}

              {step === 3 && (<>
                <div style={{ textAlign: "center", padding: "20px 0" }}>
                  <div style={{ fontSize: "3rem", marginBottom: 16 }}>🏦</div>
                  <h3 className="headline-md" style={{ marginBottom: 8 }}>Withdrawal Submitted!</h3>
                  <p style={{ color: "var(--on-surface-variant)", fontSize: "0.875rem", marginBottom: 8 }}>Your withdrawal of <strong style={{ color: "#f87171" }}>{formatINR(Number(amount))}</strong> is being processed.</p>
                  <p style={{ color: "var(--outline)", fontSize: "0.8rem", marginBottom: 24 }}>Funds will be transferred within <strong style={{ color: "#fbbf24" }}>24 hours</strong>.</p>
                  <button className="btn-primary" onClick={resetModal}>Done</button>
                </div>
              </>)}
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </AppLayout>
  );
}
