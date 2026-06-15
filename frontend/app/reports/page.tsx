"use client";
import AppLayout from "@/components/layout/AppLayout";
import { motion } from "motion/react";
import { Flag, AlertTriangle, Loader2 } from "lucide-react";
import { useState } from "react";
import { api } from "@/lib/api";

const REPORT_TYPES = ["Cheating / Hacking", "Fake Result Submission", "Toxic Behavior", "Scam / Fraud", "Impersonation", "Other"];

export default function ReportsPage() {
  const [type, setType] = useState("");
  const [targetId, setTargetId] = useState("");
  const [matchId, setMatchId] = useState("");
  const [description, setDescription] = useState("");
  const [submitted, setSubmitted] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");

  const handleSubmit = async () => {
    if (!type || !description.trim()) {
      setError("Please select a report type and enter a description.");
      return;
    }
    setSubmitting(true);
    setError("");
    try {
      await api.reports.submit({
        type,
        reportedId: targetId.trim() || undefined,
        tournamentId: matchId.trim() || undefined,
        description: description.trim(),
      });
      setSubmitted(true);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Failed to submit report");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AppLayout>
      <div style={{ maxWidth: 680 }}>
        <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} style={{ marginBottom: 28 }}>
          <h1 className="headline-lg" style={{ margin: 0, fontSize: "1.8rem" }}>Report Center</h1>
          <p style={{ color: "var(--on-surface-variant)", marginTop: 6, fontSize: "0.875rem" }}>
            Reports are reviewed by Sub-Admins within 24 hours.
          </p>
        </motion.div>

        {submitted ? (
          <motion.div initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }} className="glass" style={{ padding: 40, textAlign: "center" }}>
            <div style={{ fontSize: "3rem", marginBottom: 16 }}>✅</div>
            <h2 className="headline-md">Report Submitted</h2>
            <p style={{ color: "var(--on-surface-variant)", marginTop: 8 }}>Our team will review your report within 24 hours.</p>
            <button className="btn-ghost btn-sm" style={{ marginTop: 20 }} onClick={() => setSubmitted(false)}>Submit Another</button>
          </motion.div>
        ) : (
          <div className="glass" style={{ padding: 28 }}>
            <div style={{ display: "flex", flexDirection: "column", gap: 20 }}>
              <div>
                <label className="label-caps" style={{ display: "block", color: "var(--outline)", marginBottom: 10 }}>Report Type</label>
                <div style={{ display: "flex", flexWrap: "wrap", gap: 8 }}>
                  {REPORT_TYPES.map(t => (
                    <button key={t} onClick={() => setType(t)} style={{
                      padding: "6px 14px", borderRadius: 99,
                      border: type === t ? "1px solid var(--purple)" : "1px solid rgba(255,255,255,0.08)",
                      background: type === t ? "rgba(188,19,254,0.12)" : "transparent",
                      color: type === t ? "var(--purple-glow)" : "var(--outline)",
                      fontFamily: "var(--font-data)", fontSize: "0.72rem", fontWeight: 600,
                      cursor: "pointer", transition: "all 0.2s",
                    }}>{t}</button>
                  ))}
                </div>
              </div>

              <div>
                <label className="label-caps" style={{ display: "block", color: "var(--outline)", marginBottom: 8 }}>Player / Team ID</label>
                <input value={targetId} onChange={(e) => setTargetId(e.target.value)} placeholder="Enter player tag or ID (e.g. #A52F8D)" style={{ width: "100%", background: "var(--surface-dim)", border: "1px solid rgba(255,255,255,0.08)", borderRadius: 8, padding: "11px 14px", color: "#e2e2e2", fontFamily: "var(--font-body)", fontSize: "0.875rem", outline: "none" }} />
              </div>

              <div>
                <label className="label-caps" style={{ display: "block", color: "var(--outline)", marginBottom: 8 }}>Tournament / Match ID (if applicable)</label>
                <input value={matchId} onChange={(e) => setMatchId(e.target.value)} placeholder="e.g. tournament ID or scrim ID" style={{ width: "100%", background: "var(--surface-dim)", border: "1px solid rgba(255,255,255,0.08)", borderRadius: 8, padding: "11px 14px", color: "#e2e2e2", fontFamily: "var(--font-body)", fontSize: "0.875rem", outline: "none" }} />
              </div>

              <div>
                <label className="label-caps" style={{ display: "block", color: "var(--outline)", marginBottom: 8 }}>Description</label>
                <textarea value={description} onChange={(e) => setDescription(e.target.value)} rows={4} placeholder="Describe what happened in detail..." style={{ width: "100%", background: "var(--surface-dim)", border: "1px solid rgba(255,255,255,0.08)", borderRadius: 8, padding: "11px 14px", color: "#e2e2e2", fontFamily: "var(--font-body)", fontSize: "0.875rem", outline: "none", resize: "vertical" }} />
              </div>

              {error && <p style={{ color: "#f87171", fontSize: "0.85rem", margin: 0 }}>{error}</p>}

              <button className="btn-primary" style={{ alignSelf: "flex-start" }} onClick={handleSubmit} disabled={submitting}>
                {submitting ? <Loader2 size={14} className="animate-spin" /> : <Flag size={14} />} Submit Report
              </button>
            </div>
          </div>
        )}
      </div>
    </AppLayout>
  );
}
