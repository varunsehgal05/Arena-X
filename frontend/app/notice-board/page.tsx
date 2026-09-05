"use client";
import React, { useState, useEffect } from "react";
import AppLayout from "@/components/layout/AppLayout";
import { motion, AnimatePresence } from "motion/react";
import { MessageSquare, Plus, CheckCircle2, CircleDashed, Clock, Trash2, ArrowRight } from "lucide-react";
import { api } from "@/lib/api";
import { useLiveData } from "@/lib/useLiveData";

type Feedback = {
    _id: string;
    user: { _id: string; name: string; username: string; avatar: string; role: string };
    type: string;
    content: string;
    status: string;
    adminResponse?: string;
    createdAt: string;
};

export default function NoticeBoardPage() {
    const [user, setUser] = useState<any>(null);
    const [showModal, setShowModal] = useState(false);
    const [form, setForm] = useState({ type: "improvement", content: "" });
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [actionError, setActionError] = useState("");
    const [filter, setFilter] = useState("all");

    const { data: notices, refresh } = useLiveData<Feedback[]>(
        () => api.feedback.getAll(),
        { interval: 30000 }
    );

    useEffect(() => {
        const auth = localStorage.getItem("user");
        if (auth) {
            setUser(JSON.parse(auth));
        }
    }, []);

    const isAdmin = user?.role === "admin" || user?.role === "owner";

    const handleSubmit = async () => {
        if (!form.content.trim()) {
            setActionError("Please enter your message.");
            return;
        }
        setIsSubmitting(true);
        setActionError("");
        try {
            await api.feedback.create(form);
            setForm({ type: "improvement", content: "" });
            setShowModal(false);
            refresh();
        } catch (e: any) {
            setActionError(e.message || "Failed to post notice.");
        } finally {
            setIsSubmitting(false);
        }
    };

    const updateStatus = async (id: string, status: string) => {
        try {
            await api.feedback.updateStatus(id, status);
            refresh();
        } catch (e: any) {
            alert(e.message || "Failed to update");
        }
    };

    const deleteNotice = async (id: string) => {
        if (!confirm("Delete this notice?")) return;
        try {
            await api.feedback.delete(id);
            refresh();
        } catch (e: any) {
            alert(e.message || "Failed to delete");
        }
    };

    const displayedNotices = (notices || []).filter(n => filter === "all" || n.status === filter);

    return (
        <AppLayout>
            <div style={{ maxWidth: 1000, margin: "0 auto" }}>

                {/* Header */}
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 32, flexWrap: "wrap", gap: 16 }}>
                    <motion.div initial={{ opacity: 0, x: -20 }} animate={{ opacity: 1, x: 0 }}>
                        <h1 className="headline-lg" style={{ margin: 0, fontSize: "2rem", display: "flex", alignItems: "center", gap: 12 }}>
                            <MessageSquare size={28} color="var(--purple-glow)" />
                            Notice Board
                        </h1>
                        <p style={{ color: "var(--on-surface-variant)", marginTop: 6, fontSize: "0.9rem" }}>
                            Help us improve! Post suggestions, report bugs, and view admin updates here.
                        </p>
                    </motion.div>
                    <motion.div initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }}>
                        <button className="btn-primary" onClick={() => setShowModal(true)}>
                            <Plus size={16} /> Post Notice
                        </button>
                    </motion.div>
                </div>

                {/* Filters */}
                <div style={{ display: "flex", gap: 10, marginBottom: 24, borderBottom: "1px solid rgba(255,255,255,0.05)", paddingBottom: 16 }}>
                    {["all", "pending", "in_progress", "resolved", "completed"].map(f => (
                        <button
                            key={f}
                            onClick={() => setFilter(f)}
                            style={{
                                background: filter === f ? "rgba(188,19,254,0.15)" : "transparent",
                                color: filter === f ? "var(--purple-glow)" : "var(--outline)",
                                border: filter === f ? "1px solid rgba(188,19,254,0.4)" : "1px solid transparent",
                                padding: "6px 14px",
                                borderRadius: 20,
                                fontSize: "0.75rem",
                                textTransform: "capitalize",
                                fontWeight: 600,
                                cursor: "pointer",
                                transition: "all 0.2s"
                            }}
                        >
                            {f.replace("_", " ")}
                        </button>
                    ))}
                </div>

                {/* Notices Grid */}
                {displayedNotices.length === 0 ? (
                    <div style={{ textAlign: "center", padding: "60px 0", color: "var(--outline)" }}>
                        <MessageSquare size={48} style={{ opacity: 0.2, marginBottom: 16 }} />
                        <div>No notices found in this category.</div>
                    </div>
                ) : (
                    <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(300px, 1fr))", gap: 20 }}>
                        <AnimatePresence>
                            {displayedNotices.map((notice: any) => {
                                let statusColor = "var(--outline)";
                                let StatusIcon = CircleDashed;
                                if (notice.status === "in_progress") { statusColor = "var(--cyan)"; StatusIcon = Clock; }
                                if (notice.status === "resolved" || notice.status === "completed") { statusColor = "#10b981"; StatusIcon = CheckCircle2; }
                                if (notice.status === "pending") { statusColor = "var(--purple)"; }

                                return (
                                    <motion.div
                                        key={notice._id}
                                        layout
                                        initial={{ opacity: 0, scale: 0.95 }}
                                        animate={{ opacity: 1, scale: 1 }}
                                        exit={{ opacity: 0, scale: 0.9 }}
                                        className="glass-card flex-col"
                                        style={{ padding: 20, position: "relative", overflow: "hidden", display: "flex", flexDirection: "column", gap: 16 }}
                                    >
                                        {/* Top Row: User & Status */}
                                        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start" }}>
                                            <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                                                <img
                                                    src={notice.user?.avatar || `https://api.dicebear.com/7.x/initials/svg?seed=${notice.user?.name}&background=bc13fe`}
                                                    alt="avatar"
                                                    style={{ width: 36, height: 36, borderRadius: "50%", border: "1px solid rgba(255,255,255,0.1)" }}
                                                />
                                                <div>
                                                    <div style={{ fontSize: "0.85rem", fontWeight: 700, color: "#fff" }}>
                                                        {notice.user?.name}
                                                        {notice.user?.role === "admin" && <span style={{ color: "var(--cyan)", marginLeft: 6, fontSize: "0.7rem", padding: "2px 6px", background: "rgba(0,238,252,0.1)", borderRadius: 4 }}>ADMIN</span>}
                                                    </div>
                                                    <div style={{ fontSize: "0.7rem", color: "var(--outline)" }}>
                                                        {new Date(notice.createdAt).toLocaleDateString()}
                                                    </div>
                                                </div>
                                            </div>
                                            <div style={{ display: "flex", alignItems: "center", gap: 4, color: statusColor, fontSize: "0.7rem", fontWeight: 600, background: `${statusColor}22`, padding: "4px 8px", borderRadius: 12 }}>
                                                <StatusIcon size={12} />
                                                <span style={{ textTransform: "capitalize" }}>{notice.status.replace("_", " ")}</span>
                                            </div>
                                        </div>

                                        {/* Content */}
                                        <div style={{ fontSize: "0.9rem", color: "var(--on-surface-variant)", lineHeight: 1.5, flexGrow: 1 }}>
                                            <div style={{ marginBottom: 12 }}>
                                                <span style={{ fontSize: "0.6rem", textTransform: "uppercase", letterSpacing: "0.1em", color: "var(--cyan)", background: "rgba(0,238,252,0.1)", padding: "2px 6px", borderRadius: 4, marginRight: 8 }}>
                                                    {notice.type}
                                                </span>
                                            </div>
                                            {notice.content}
                                        </div>

                                        {/* Admin Actions */}
                                        {isAdmin && (
                                            <div style={{ display: "flex", gap: 8, borderTop: "1px solid rgba(255,255,255,0.05)", paddingTop: 16, marginTop: "auto" }}>
                                                {notice.status !== "resolved" && notice.status !== "completed" && (
                                                    <>
                                                        <button onClick={() => updateStatus(notice._id, "in_progress")} className="btn-ghost btn-sm" style={{ flex: 1, fontSize: "0.7rem" }}>Progress</button>
                                                        <button onClick={() => updateStatus(notice._id, "resolved")} className="btn-primary btn-sm" style={{ flex: 1, fontSize: "0.7rem", background: "rgba(16, 185, 129, 0.2)", color: "#10b981", borderColor: "#10b981" }}>Resolve</button>
                                                    </>
                                                )}
                                                <button onClick={() => deleteNotice(notice._id)} className="btn-ghost btn-sm" style={{ padding: "0 10px", color: "#ef4444" }}><Trash2 size={14} /></button>
                                            </div>
                                        )}
                                    </motion.div>
                                );
                            })}
                        </AnimatePresence>
                    </div>
                )}
            </div>

            {/* Modal */}
            {showModal && (
                <div style={{ position: "fixed", inset: 0, zIndex: 9999, display: "flex", alignItems: "center", justifyContent: "center", background: "rgba(0,0,0,0.7)", backdropFilter: "blur(4px)" }}>
                    <motion.div initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }} className="glass gradient-border" style={{ width: "90%", maxWidth: 500, padding: 32 }}>
                        <h2 className="headline-md" style={{ marginBottom: 24, fontSize: "1.4rem" }}>Post a Notice</h2>

                        {actionError && (
                            <div style={{ color: "#ef4444", fontSize: "0.8rem", background: "rgba(239, 68, 68, 0.1)", padding: 12, borderRadius: 8, marginBottom: 16 }}>
                                {actionError}
                            </div>
                        )}

                        <div style={{ marginBottom: 20 }}>
                            <label style={{ display: "block", fontSize: "0.75rem", color: "var(--outline)", marginBottom: 8, letterSpacing: "0.05em" }}>TYPE</label>
                            <select
                                value={form.type}
                                onChange={(e) => setForm({ ...form, type: e.target.value })}
                                style={{ width: "100%", background: "var(--surface-dim)", border: "1px solid rgba(255,255,255,0.1)", borderRadius: 8, padding: 12, color: "#fff", outline: "none" }}
                            >
                                <option value="improvement">Improvement / Suggestion</option>
                                <option value="bug">Report a Bug</option>
                                <option value="feature">Request a Feature</option>
                                <option value="other">Other</option>
                            </select>
                        </div>

                        <div style={{ marginBottom: 24 }}>
                            <label style={{ display: "block", fontSize: "0.75rem", color: "var(--outline)", marginBottom: 8, letterSpacing: "0.05em" }}>MESSAGE</label>
                            <textarea
                                rows={5}
                                value={form.content}
                                onChange={(e) => setForm({ ...form, content: e.target.value })}
                                placeholder="What can we improve? Or what bug did you find?"
                                style={{ width: "100%", background: "var(--surface-dim)", border: "1px solid rgba(255,255,255,0.1)", borderRadius: 8, padding: 12, color: "#fff", outline: "none", resize: "vertical" }}
                            />
                        </div>

                        <div style={{ display: "flex", gap: 12, justifyContent: "flex-end" }}>
                            <button className="btn-ghost" onClick={() => setShowModal(false)}>Cancel</button>
                            <button className="btn-primary" onClick={handleSubmit} disabled={isSubmitting}>
                                {isSubmitting ? "Posting..." : "Post Notice"}
                            </button>
                        </div>
                    </motion.div>
                </div>
            )}
        </AppLayout>
    );
}
