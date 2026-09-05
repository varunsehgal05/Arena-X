"use client";
import React, { useState, useEffect } from "react";
import AppLayout from "@/components/layout/AppLayout";
import { motion, AnimatePresence } from "motion/react";
import { Activity, Trophy, Shield, Clock, CheckCircle2, XCircle, AlertCircle, Loader2 } from "lucide-react";
import { api } from "@/lib/api";
import { useLiveData } from "@/lib/useLiveData";
import Link from "next/link";
import { formatINR } from "@/lib/config";

type TournamentRequest = {
    _id: string;
    title: string;
    game: string;
    status: string;
    paymentStatus?: string;
    paymentUtr?: string;
    createdAt: string;
    host: { _id: string; name: string };
};

export default function RequestsHubPage() {
    const [user, setUser] = useState<any>(null);
    const [filter, setFilter] = useState("all");

    useEffect(() => {
        const auth = localStorage.getItem("user");
        if (auth) {
            setUser(JSON.parse(auth));
        }
    }, []);

    const { data: tournaments, loading } = useLiveData<TournamentRequest[]>(
        () => api.tournaments.getAll(),
        { interval: 30000 }
    );

    // Filter requests belonging exclusively to the current user
    const myTournaments = (tournaments || []).filter(t => t.host?._id === user?.id || t.host === user?.id);

    // Optional: In the future, fetch my clan join requests here too

    // Aggregated list of requests
    const myRequests = myTournaments.map(t => ({
        id: t._id,
        type: "tournament_host" as const,
        title: `Hosting: ${t.title}`,
        game: t.game,
        status: t.status, // "pending", "open", "live", "completed", "cancelled"
        paymentStatus: t.paymentStatus || (t.status === "pending" ? "pending" : "verified"),
        paymentUtr: t.paymentUtr,
        createdAt: t.createdAt,
        original: t
    })).sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());

    const displayedRequests = myRequests.filter(r => {
        if (filter === "all") return true;
        if (filter === "pending" && (r.status === "pending" || r.paymentStatus === "pending")) return true;
        if (filter === "approved" && (r.status === "open" || r.status === "live" || r.status === "upcoming")) return true;
        if (filter === "rejected" && r.status === "cancelled") return true;
        return false;
    });

    return (
        <AppLayout>
            <div style={{ maxWidth: 1000, margin: "0 auto" }}>
                {/* Header */}
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 32, flexWrap: "wrap", gap: 16 }}>
                    <motion.div initial={{ opacity: 0, x: -20 }} animate={{ opacity: 1, x: 0 }}>
                        <h1 className="headline-lg" style={{ margin: 0, fontSize: "2rem", display: "flex", alignItems: "center", gap: 12 }}>
                            <Activity size={28} color="var(--purple-glow)" />
                            My Action Hub
                        </h1>
                        <p style={{ color: "var(--on-surface-variant)", marginTop: 6, fontSize: "0.9rem" }}>
                            Track the status of your hosted tournaments, escrow verifications, and platform requests.
                        </p>
                    </motion.div>
                </div>

                {/* Filters */}
                <div style={{ display: "flex", gap: 10, marginBottom: 24, borderBottom: "1px solid rgba(255,255,255,0.05)", paddingBottom: 16 }}>
                    {["all", "pending", "approved", "rejected"].map(f => (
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
                            {f}
                        </button>
                    ))}
                </div>

                {/* Content */}
                {loading ? (
                    <div style={{ padding: "60px 0", textAlign: "center" }}>
                        <Loader2 className="animate-spin" size={32} color="var(--purple)" style={{ margin: "0 auto 16px" }} />
                        <div style={{ color: "var(--outline)", fontSize: "0.85rem" }}>Loading your requests...</div>
                    </div>
                ) : displayedRequests.length === 0 ? (
                    <div style={{ textAlign: "center", padding: "80px 0", background: "rgba(30, 20, 45, 0.4)", borderRadius: 16, border: "1px dashed rgba(255,255,255,0.1)" }}>
                        <AlertCircle size={48} style={{ opacity: 0.2, marginBottom: 16, margin: "0 auto" }} />
                        <div style={{ color: "#fff", fontWeight: 600, marginBottom: 8 }}>No Requests Found</div>
                        <div style={{ color: "var(--outline)", fontSize: "0.85rem", marginBottom: 20 }}>You haven't made any requests that match this filter.</div>
                        <Link href="/tournaments/create" className="btn-primary" style={{ display: "inline-block" }}>Host a Tournament</Link>
                    </div>
                ) : (
                    <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
                        <AnimatePresence>
                            {displayedRequests.map((req) => {
                                let badgeColor = "var(--outline)";
                                let StatusIcon = Clock;
                                let bgPattern = "rgba(255,255,255,0.02)";

                                const isActuallyPending = req.status === "pending" || req.paymentStatus === "pending";
                                const isApproved = req.status === "open" || req.status === "live" || req.status === "upcoming" || req.paymentStatus === "verified";
                                const isRejected = req.status === "cancelled" || req.paymentStatus === "rejected";

                                if (isActuallyPending) {
                                    badgeColor = "var(--purple-glow)";
                                    StatusIcon = Clock;
                                    bgPattern = "rgba(188, 19, 254, 0.05)";
                                } else if (isApproved) {
                                    badgeColor = "#10b981";
                                    StatusIcon = CheckCircle2;
                                    bgPattern = "rgba(16, 185, 129, 0.05)";
                                } else if (isRejected) {
                                    badgeColor = "#f43f5e";
                                    StatusIcon = XCircle;
                                    bgPattern = "rgba(244, 63, 94, 0.05)";
                                }

                                return (
                                    <motion.div
                                        key={req.id}
                                        initial={{ opacity: 0, y: 10 }}
                                        animate={{ opacity: 1, y: 0 }}
                                        exit={{ opacity: 0, scale: 0.95 }}
                                        className="glass-card"
                                        style={{
                                            padding: 24,
                                            display: "flex",
                                            justifyContent: "space-between",
                                            alignItems: "center",
                                            borderLeft: `4px solid ${badgeColor}`,
                                            background: `linear-gradient(90deg, ${bgPattern} 0%, rgba(30,20,45,0.4) 100%)`
                                        }}
                                    >
                                        <div style={{ display: "flex", gap: 20, alignItems: "center" }}>
                                            <div style={{
                                                width: 48, height: 48, borderRadius: 12,
                                                background: "rgba(255,255,255,0.05)", display: "flex",
                                                alignItems: "center", justifyContent: "center", color: "var(--outline)"
                                            }}>
                                                {req.type === "tournament_host" && <Trophy size={24} />}
                                            </div>
                                            <div>
                                                <h3 className="headline-md" style={{ fontSize: "1.1rem", margin: "0 0 4px", color: "#fff" }}>
                                                    {req.title}
                                                </h3>
                                                <div style={{ display: "flex", gap: 12, fontSize: "0.8rem", color: "var(--outline)", fontFamily: "var(--font-data)" }}>
                                                    <span>{new Date(req.createdAt).toLocaleDateString()}</span>
                                                    {req.paymentUtr && (
                                                        <>
                                                            <span>•</span>
                                                            <span>UTR: {req.paymentUtr}</span>
                                                        </>
                                                    )}
                                                </div>
                                            </div>
                                        </div>

                                        <div style={{ textAlign: "right" }}>
                                            <div style={{
                                                display: "inline-flex", alignItems: "center", gap: 6,
                                                color: badgeColor, background: "rgba(255,255,255,0.05)",
                                                padding: "6px 12px", borderRadius: 20, fontSize: "0.8rem",
                                                fontWeight: 600, letterSpacing: "0.05em", textTransform: "uppercase"
                                            }}>
                                                <StatusIcon size={14} />
                                                {isActuallyPending ? "Reviewing" : isApproved ? "Approved" : "Rejected"}
                                            </div>
                                            <div style={{ marginTop: 8, fontSize: "0.75rem", color: "var(--on-surface-variant)" }}>
                                                {req.type === "tournament_host" && isActuallyPending && "Prize pool escrow pending manual admin verification."}
                                                {req.type === "tournament_host" && isApproved && "Tournament is now publicly visible."}
                                            </div>
                                        </div>
                                    </motion.div>
                                );
                            })}
                        </AnimatePresence>
                    </div>
                )}
            </div>
        </AppLayout>
    );
}
