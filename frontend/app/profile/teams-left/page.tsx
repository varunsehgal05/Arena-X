"use client";
import { useState, useEffect } from "react";
import { motion } from "motion/react";
import AppLayout from "@/components/layout/AppLayout";
import { api } from "@/lib/api";
import { useLiveData } from "@/lib/useLiveData";
import { Search, ChevronLeft, Shield, Users, Trophy } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";

export default function TeamsLeftPage() {
  const router = useRouter();
  const [search, setSearch] = useState("");
  const [teams, setTeams] = useState<any[]>([]);

  const { data: profile } = useLiveData(() => api.auth.getProfile(), { interval: 0 });

  useEffect(() => {
    const history = profile?.conductRecord?.teamsLeftHistory || [];
    setTeams(history);
  }, [profile]);

  const filteredTeams = teams.filter(t => 
    t.name.toLowerCase().includes(search.toLowerCase()) || 
    t.tag.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <AppLayout>
      <div style={{ maxWidth: 700 }}>
        {/* Back Link & Header */}
        <div style={{ marginBottom: 24 }}>
          <button 
            onClick={() => router.back()}
            style={{
              background: "transparent", border: "none", cursor: "pointer", 
              color: "var(--outline)", display: "flex", alignItems: "center", gap: 6,
              fontFamily: "var(--font-data)", fontSize: "0.75rem", padding: 0, marginBottom: 16
            }}
            onMouseEnter={e => e.currentTarget.style.color = "var(--purple-glow)"}
            onMouseLeave={e => e.currentTarget.style.color = "var(--outline)"}
          >
            <ChevronLeft size={14} /> Back to Profile
          </button>

          <h1 className="headline-lg" style={{ margin: 0, fontSize: "1.8rem", display: "flex", alignItems: "center", gap: 10 }}>
            🚪 Left Teams History
          </h1>
          <p style={{ color: "var(--on-surface-variant)", marginTop: 6, fontSize: "0.875rem" }}>
            Search and view details of clans you previously participated in.
          </p>
        </div>

        {/* Search Input */}
        <div style={{ position: "relative", marginBottom: 20 }}>
          <Search size={16} style={{ position: "absolute", left: 14, top: "50%", transform: "translateY(-50%)", color: "var(--outline)" }} />
          <input
            value={search}
            onChange={e => setSearch(e.target.value)}
            placeholder="Search teams by name or tag..."
            style={{
              width: "100%",
              background: "var(--surface-container)",
              border: "1px solid rgba(188,19,254,0.12)",
              borderRadius: 8,
              padding: "12px 14px 12px 42px",
              color: "var(--on-surface)",
              fontFamily: "var(--font-body)",
              fontSize: "0.9rem",
              outline: "none",
            }}
          />
        </div>

        {/* Left Teams List */}
        <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
          {filteredTeams.length === 0 ? (
            <div className="glass" style={{ padding: "40px 20px", textAlign: "center", color: "var(--outline)" }}>
              <Shield size={36} style={{ opacity: 0.3, marginBottom: 12 }} />
              <p style={{ margin: 0, fontSize: "0.9rem" }}>No matching teams found.</p>
            </div>
          ) : (
            filteredTeams.map((t, idx) => (
              <motion.div
                key={idx}
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: idx * 0.05 }}
                onClick={() => router.push(`/clans/${t.id}`)}
                className="glass glass-hover"
                style={{
                  padding: "16px 20px",
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "center",
                  cursor: "pointer",
                  background: "rgba(255,255,255,0.02)",
                  borderColor: t.status === "disbanded" ? "rgba(239,68,68,0.15)" : undefined
                }}
              >
                <div>
                  <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                    <span style={{ fontWeight: 700, fontSize: "1.05rem", color: "#fff" }}>
                      {t.name}
                    </span>
                    <span style={{ fontFamily: "var(--font-data)", fontSize: "0.72rem", color: "var(--outline)" }}>
                      {t.tag}
                    </span>
                    {t.status === "disbanded" && (
                      <span style={{ color: "#ef4444", fontSize: "0.8rem", fontWeight: 500 }}>
                        (disbanded)
                      </span>
                    )}
                  </div>
                  <div style={{ fontSize: "0.75rem", color: "var(--outline)", marginTop: 4, fontFamily: "var(--font-data)" }}>
                    Left on: {t.leftAt}
                  </div>
                </div>

                <div>
                  {t.status === "disbanded" ? (
                    <span style={{
                      fontSize: "0.65rem", fontWeight: 600,
                      background: "rgba(239,68,68,0.1)", color: "#ef4444",
                      border: "1px solid rgba(239,68,68,0.2)", padding: "4px 8px", borderRadius: 4,
                      fontFamily: "var(--font-data)"
                    }}>
                      DISBANDED
                    </span>
                  ) : (
                    <span style={{
                      fontSize: "0.65rem", fontWeight: 600,
                      background: "rgba(74,222,128,0.1)", color: "#4ade80",
                      border: "1px solid rgba(74,222,128,0.2)", padding: "4px 8px", borderRadius: 4,
                      fontFamily: "var(--font-data)"
                    }}>
                      ACTIVE
                    </span>
                  )}
                </div>
              </motion.div>
            ))
          )}
        </div>
      </div>
    </AppLayout>
  );
}
