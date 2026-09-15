"use client";
import { useState, useEffect } from "react";
import Sidebar from "@/components/layout/Sidebar";
import { motion } from "motion/react";
import { Activity, Clock, CheckCircle, XCircle, Search, Trophy } from "lucide-react";
import { api } from "@/lib/api";

export default function MyRequestsPage() {
    const [requests, setRequests] = useState<any[]>([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");
    const [isMobileSidebarOpen, setIsMobileSidebarOpen] = useState(false);

    useEffect(() => {
        fetchRequests();
    }, []);

    const fetchRequests = async () => {
        try {
            const stored = localStorage.getItem("user");
            if (!stored) {
                setError("User not found. Please log in.");
                setLoading(false);
                return;
            }
            const user = JSON.parse(stored);
            // apiFetch returns the raw array directly, unwrapping { success, data }
            const data = await api.tournaments.getAll();
            if (Array.isArray(data)) {
                const myId = user._id || user.id;
                const hosted = data.filter((t: any) =>
                    t.host === myId || (t.host && t.host._id === myId) || (t.host && t.host.id === myId)
                );
                // Sort pending first, then by date created
                const sorted = hosted.sort((a: any, b: any) => {
                    if (a.status === 'pending' && b.status !== 'pending') return -1;
                    if (b.status === 'pending' && a.status !== 'pending') return 1;
                    return new Date(b.createdAt || 0).getTime() - new Date(a.createdAt || 0).getTime();
                });
                setRequests(sorted);
            } else {
                setError((data as any)?.message || "Failed to load requests.");
            }
        } catch (err: any) {
            setError(err?.message || "Failed to load requests.");
        } finally {
            setLoading(false);
        }
    };

    const getStatusIcon = (status: string) => {
        switch (status) {
            case "pending": return <Clock size={16} color="#FBBF24" />;
            case "open":
            case "live":
            case "completed": return <CheckCircle size={16} color="#10B981" />;
            case "rejected": return <XCircle size={16} color="#EF4444" />;
            default: return <Activity size={16} color="#6366F1" />;
        }
    };

    const getStatusText = (status: string) => {
        switch (status) {
            case "pending": return "ESCROW REVIEW";
            case "open": return "APPROVED & OPEN";
            case "live": return "LIVE";
            case "completed": return "COMPLETED";
            case "rejected": return "REJECTED";
            default: return status.toUpperCase();
        }
    };

    const getStatusColor = (status: string) => {
        switch (status) {
            case "pending": return "#FBBF24";
            case "open":
            case "live":
            case "completed": return "#10B981";
            case "rejected": return "#EF4444";
            default: return "#6366F1";
        }
    };

    return (
        <div className="dashboard-layout">
            <Sidebar isMobileOpen={isMobileSidebarOpen} setIsMobileOpen={setIsMobileSidebarOpen} />

            <main className="dashboard-main">
                <header className="dashboard-header">
                    <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
                        <button className="mobile-menu-btn" onClick={() => setIsMobileSidebarOpen(true)}>
                            <Activity size={20} />
                        </button>
                        <h2>MY REQUESTS</h2>
                    </div>
                </header>

                <div className="dashboard-content" style={{ padding: 24, maxWidth: 1000, margin: "0 auto" }}>

                    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 24 }}>
                        <div>
                            <h3 style={{ fontSize: "1.5rem", fontWeight: 700, margin: 0, textTransform: "uppercase" }}>HOSTED TOURNAMENTS</h3>
                            <p style={{ color: "var(--outline)", fontSize: "0.85rem", marginTop: 4, textTransform: "uppercase" }}>
                                TRACK THE APPROVAL STATUS OF YOUR ESCROW PAYMENTS.
                            </p>
                        </div>
                    </div>

                    {error && (
                        <div style={{ padding: 16, background: "rgba(239, 68, 68, 0.1)", border: "1px solid #EF4444", borderRadius: 8, color: "#EF4444", marginBottom: 24 }}>
                            {error}
                        </div>
                    )}

                    {loading ? (
                        <div style={{ display: "flex", justifyContent: "center", padding: 64 }}>
                            <div className="pulse-ring" style={{ width: 40, height: 40, border: "3px solid var(--purple)", borderTopColor: "transparent", borderRadius: "50%", animation: "spin 1s linear infinite" }} />
                        </div>
                    ) : requests.length === 0 ? (
                        <div style={{ padding: 64, textAlign: "center", background: "var(--surface-base)", borderRadius: 12, border: "1px solid var(--border)" }}>
                            <Trophy size={48} color="var(--outline)" style={{ margin: "0 auto 16px", opacity: 0.5 }} />
                            <h3 style={{ fontSize: "1.1rem", marginBottom: 8, textTransform: "uppercase" }}>NO REQUESTS FOUND</h3>
                            <p style={{ color: "var(--outline)", fontSize: "0.85rem", maxWidth: 400, margin: "0 auto", textTransform: "uppercase" }}>
                                YOU HAVEN'T HOSTED ANY TOURNAMENTS YET.
                            </p>
                        </div>
                    ) : (
                        <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
                            {requests.map((req, idx) => (
                                <motion.div
                                    key={req._id}
                                    initial={{ opacity: 0, y: 10 }}
                                    animate={{ opacity: 1, y: 0 }}
                                    transition={{ delay: idx * 0.05 }}
                                    style={{
                                        display: "flex", alignItems: "center", justifyContent: "space-between",
                                        padding: 24, background: "var(--surface-base)",
                                        borderRadius: 12, border: "1px solid var(--border)",
                                        boxShadow: "0 4px 20px rgba(0,0,0,0.2)" // Standard UI shadow
                                    }}
                                >
                                    <div style={{ display: "flex", gap: 20, alignItems: "center" }}>
                                        <img
                                            src={req.game === "PUBG" ? "/pubg.webp" : req.game === "Arena Breakout" ? "/arena.webp" : "/pubg.webp"}
                                            style={{ width: 80, height: 80, borderRadius: 8, objectFit: "cover" }}
                                            alt={req.game}
                                        />
                                        <div>
                                            <h4 style={{ margin: 0, fontSize: "1.1rem" }}>{req.title}</h4>
                                            <p style={{ color: "var(--outline)", fontSize: "0.85rem", margin: "4px 0 8px" }}>
                                                Prize Pool: <span style={{ color: "var(--accent-white)" }}>₹{req.prizePool}</span> • Entry: ₹{req.entryFee}
                                            </p>

                                            {req.status === 'pending' && (
                                                <div style={{ display: "inline-flex", gap: 6, alignItems: "center", background: "rgba(251, 191, 36, 0.1)", color: "#FBBF24", padding: "4px 8px", borderRadius: 4, fontSize: "0.75rem", fontWeight: 700 }}>
                                                    <Clock size={14} /> ESCROW REVIEW PENDING
                                                </div>
                                            )}
                                            {(req.status === 'open' || req.status === 'live') && (
                                                <div style={{ display: "inline-flex", gap: 6, alignItems: "center", background: "rgba(16, 185, 129, 0.1)", color: "#10B981", padding: "4px 8px", borderRadius: 4, fontSize: "0.75rem", fontWeight: 700 }}>
                                                    <CheckCircle size={14} /> APPROVED & ONLINE
                                                </div>
                                            )}

                                        </div>
                                    </div>

                                    <div style={{ textAlign: "right" }}>
                                        <div style={{ fontSize: "0.75rem", color: "var(--outline)" }}>Request ID</div>
                                        <div style={{ fontFamily: "monospace", color: "var(--on-surface-variant)", fontSize: "0.8rem", marginBottom: 8 }}>
                                            {req._id.substring(req._id.length - 8).toUpperCase()}
                                        </div>
                                        {req.paymentUtr && (
                                            <div style={{ fontSize: "0.75rem", color: "var(--outline)" }}>
                                                UTR: <span style={{ color: "var(--accent-white)" }}>{req.paymentUtr}</span>
                                            </div>
                                        )}
                                    </div>
                                </motion.div>
                            ))}
                        </div>
                    )}
                </div>
            </main>
        </div>
    );
}
