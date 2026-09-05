"use client";
import React, { useEffect, useRef, useState } from "react";
import { motion, useMotionValue, animate, AnimatePresence } from "motion/react";
import { Plus, ArrowUp, X, Upload, CheckCircle2 } from "lucide-react";
import { ResponsiveContainer, AreaChart, Area } from "recharts";
import { api } from "@/lib/api";

interface WalletCardProps {
  balance: number;
  balanceHistory: Array<{ val: number }>;
  onDepositClick?: () => void;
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
  onWithdrawClick,
}: WalletCardProps) {
  const [showDeposit, setShowDeposit] = useState(false);
  const [step, setStep] = useState(1);
  const [amount, setAmount] = useState("");
  const [utr, setUtr] = useState("");
  const [screenshotBase64, setScreenshotBase64] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [success, setSuccess] = useState(false);

  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleGenerateQR = () => {
    if (Number(amount) >= 10) {
      setStep(2);
    } else {
      alert("Minimum deposit is ₹10");
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => {
        setScreenshotBase64(reader.result as string);
      };
      reader.readAsDataURL(file);
    }
  };

  const handleSubmit = async () => {
    if (!utr || !screenshotBase64) {
      return alert("UTR and Screenshot are mandatory.");
    }

    setIsSubmitting(true);
    try {
      await api.payments.submitDeposit({
        amount: Number(amount),
        utr,
        screenshotUrl: screenshotBase64 // sent as base64, backend uploads to Cloudinary
      });
      setSuccess(true);
    } catch (err: any) {
      alert("Failed to submit deposit: " + err.message);
    } finally {
      setIsSubmitting(false);
    }
  };

  // Generate UPI URI dynamically. Hardcoded Arena-X UPI for demo/env purposes
  const upiId = process.env.NEXT_PUBLIC_UPI_ID || "arena-x@ybl";
  const upiUri = `upi://pay?pa=${encodeURIComponent(upiId)}&pn=ArenaX&am=${amount}&cu=INR&tn=ArenaX-DEP`;
  const qrUrl = `https://api.qrserver.com/v1/create-qr-code/?size=200x200&data=${encodeURIComponent(upiUri)}`;

  return (
    <>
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
                  onClick={() => alert("Deposits are temporarily paused.")}
                  disabled
                  style={{ opacity: 0.5, cursor: "not-allowed", filter: "grayscale(1)" }}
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

      {/* Manual UPI Deposit Modal */}
      <AnimatePresence>
        {showDeposit && (
          <div className="modal-overlay" style={{ zIndex: 9999 }}>
            <motion.div
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              className="modal-content glass"
              style={{ width: 450, padding: 30, display: "flex", flexDirection: "column" }}
            >
              <button
                onClick={() => {
                  setShowDeposit(false);
                  setStep(1);
                  setSuccess(false);
                  setAmount("");
                  setUtr("");
                  setScreenshotBase64("");
                }}
                className="close-btn"
                style={{ position: 'absolute', top: 20, right: 20, cursor: 'pointer', background: 'transparent', border: 'none', color: '#fff' }}
              >
                <X size={24} />
              </button>

              <h2 style={{ fontFamily: "var(--font-headline)", fontSize: "1.5rem", marginBottom: 20, textAlign: 'center' }}>
                Secure Deposit
              </h2>

              {success ? (
                <div style={{ textAlign: 'center', padding: "20px 0" }}>
                  <CheckCircle2 size={48} color="var(--success)" style={{ margin: "0 auto 16px" }} />
                  <h3 style={{ fontSize: "1.2rem", fontWeight: 700, marginBottom: 8 }}>Payment Submitted Successfully</h3>
                  <p style={{ color: "var(--outline)", fontSize: "0.9rem", lineHeight: 1.5, marginBottom: 24 }}>
                    Your deposit is currently <strong>Pending Admin Verification</strong>. <br />
                    Your wallet will be credited immediately after approval.
                  </p>
                  <button className="btn-primary" style={{ width: "100%" }} onClick={() => setShowDeposit(false)}>
                    Close
                  </button>
                </div>
              ) : step === 1 ? (
                <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
                  <div>
                    <label style={{ display: 'block', marginBottom: 8, color: 'var(--outline)', fontSize: '0.85rem' }}>ENTER AMOUNT (₹)</label>
                    <input
                      type="number"
                      value={amount}
                      onChange={(e) => setAmount(e.target.value)}
                      placeholder="e.g. 500"
                      className="input-field"
                      style={{ width: '100%', fontSize: '1.5rem', textAlign: 'center', padding: '15px' }}
                    />
                  </div>
                  <button className="btn-primary" onClick={handleGenerateQR} style={{ padding: '16px', fontSize: '1rem', fontWeight: 600 }}>
                    Generate UPI QR
                  </button>
                </div>
              ) : (
                <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
                  <div style={{ background: '#fff', padding: 20, borderRadius: 12, margin: '0 auto' }}>
                    <img src={qrUrl} alt="UPI QR Code" style={{ width: 160, height: 160 }} />
                  </div>

                  <div style={{ textAlign: 'center' }}>
                    <h4 style={{ fontSize: "1.2rem", fontWeight: 600, color: "var(--cyan)", marginBottom: 4 }}>Pay ₹{amount}</h4>
                    <p style={{ color: 'var(--outline)', fontSize: '0.8rem', lineHeight: 1.5 }}>
                      1. Scan this QR using GPay, PhonePe, or Paytm.<br />
                      2. Complete the exact payment.<br />
                      3. Upload the screenshot and UTR manually below.
                    </p>
                  </div>

                  <div style={{ display: "flex", flexDirection: "column", gap: 12, marginTop: 10 }}>
                    <label style={{ fontSize: "0.85rem", color: "var(--outline)" }}>1. UPLOAD SCREENSHOT</label>
                    <input
                      type="file"
                      accept="image/*"
                      ref={fileInputRef}
                      onChange={handleFileChange}
                      style={{ display: "none" }}
                    />
                    <button
                      className="btn-ghost"
                      onClick={() => fileInputRef.current?.click()}
                      style={{ border: screenshotBase64 ? '1px solid var(--success)' : '1px solid rgba(255,255,255,0.1)' }}
                    >
                      <Upload size={16} /> {screenshotBase64 ? 'Proof Uploaded ✓' : 'Select Screenshot (Required)'}
                    </button>
                  </div>

                  <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
                    <label style={{ fontSize: "0.85rem", color: "var(--outline)" }}>2. ENTER 12-DIGIT UTR / TXN ID</label>
                    <input
                      type="text"
                      value={utr}
                      onChange={(e) => setUtr(e.target.value)}
                      placeholder="e.g. 319283746192"
                      className="input-field"
                    />
                  </div>

                  <button
                    className="btn-primary"
                    onClick={handleSubmit}
                    disabled={isSubmitting || !utr || !screenshotBase64}
                    style={{ marginTop: 10, padding: 16 }}
                  >
                    {isSubmitting ? 'Submitting to Queue...' : 'Submit for Verification'}
                  </button>
                </div>
              )}
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </>
  );
}
