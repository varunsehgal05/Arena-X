"use client";
import { motion } from "motion/react";
import { Shield, ChevronRight, Search, Users, Trophy, Star, ShieldAlert } from "lucide-react";
import Link from "next/link";
import { useState, useEffect } from "react";
import AppLayout from "@/components/layout/AppLayout";
import { api } from "@/lib/api";
import { staggerContainerVariants, staggerItemVariants } from "@/lib/animations";

export default function ClansPage() {
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState<"all" | "recruiting">("all");
  const [selectedGame, setSelectedGame] = useState("All");
  const [clans, setClans] = useState<any[]>([]);
  const [currentUser, setCurrentUser] = useState<any>(null);

  useEffect(() => {
    api.clans.getAll().then(data => {
      setClans(data || []);
    });
    api.auth.getProfile().then(setCurrentUser).catch(() => {});
  }, []);

  const filtered = clans.filter(c => {
    const matchSearch = c.name.toLowerCase().includes(search.toLowerCase()) || c.tag.toLowerCase().includes(search.toLowerCase());
    const matchFilter = filter === "all" || (filter === "recruiting" && c.recruiting);
    const matchGame = selectedGame === "All" || (c.game || "CODM") === selectedGame;
    return matchSearch && matchFilter && matchGame;
  });

  return (
    <AppLayout>
      <div style={{ maxWidth: 1100 }}>
        {currentUser && (!currentUser.isEmailVerified || !currentUser.isPhoneVerified) && (
          <motion.div initial={{ opacity: 0, y: -10 }} animate={{ opacity: 1, y: 0 }} style={{
            background: "rgba(239, 68, 68, 0.08)",
            border: "1px solid rgba(239, 68, 68, 0.25)",
            borderRadius: 8,
            padding: "12px 16px",
            fontSize: "0.8rem",
            color: "#ef4444",
            marginBottom: 20,
            display: "flex",
            alignItems: "center",
            gap: 10,
          }}>
            <ShieldAlert size={16} />
            <div>
              <strong>Verification Required:</strong> You must verify both your email and mobile number in your <Link href="/profile" style={{ color: "var(--cyan)", textDecoration: "underline" }}>Profile</Link> before you can create or join clans.
            </div>
          </motion.div>
        )}

        <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} style={{ marginBottom: 28 }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", flexWrap: "wrap", gap: 16 }}>
            <div>
              <h1 className="headline-lg" style={{ margin: 0, fontSize: "1.8rem" }}>
                <Shield size={26} color="var(--purple-glow)" style={{ marginRight: 10, verticalAlign: "middle" }} />
                Clan Discovery
              </h1>
              <p style={{ color: "var(--on-surface-variant)", marginTop: 6, fontSize: "0.875rem" }}>
                {clans.length} active clans · {clans.filter(c => c.recruiting).length} recruiting
              </p>
            </div>
            {currentUser && (!currentUser.isEmailVerified || !currentUser.isPhoneVerified) ? (
              <button
                onClick={() => alert("Verification Required: You must verify both your email and mobile number in your Profile before creating a clan.")}
                className="btn-primary"
              >
                <Shield size={16} /> Create Clan
              </button>
            ) : (
              <Link href="/clans/create" className="btn-primary">
                <Shield size={16} /> Create Clan
              </Link>
            )}
          </div>
        </motion.div>

        {/* Filters */}
        <div style={{ display: "flex", gap: 12, marginBottom: 24, flexWrap: "wrap", alignItems: "center" }}>
          <div style={{ position: "relative", flex: 1, minWidth: 200 }}>
            <Search size={14} style={{ position: "absolute", left: 12, top: "50%", transform: "translateY(-50%)", color: "var(--outline)" }} />
            <input
              value={search}
              onChange={e => setSearch(e.target.value)}
              placeholder="Search clans..."
              style={{
                width: "100%",
                background: "var(--surface-container)",
                border: "1px solid rgba(188,19,254,0.12)",
                borderRadius: 8,
                padding: "10px 12px 10px 36px",
                color: "var(--on-surface)",
                fontFamily: "var(--font-body)",
                fontSize: "0.875rem",
                outline: "none",
              }}
            />
          </div>

          {/* Game Selection Selector */}
          <select
            value={selectedGame}
            onChange={e => setSelectedGame(e.target.value)}
            style={{
              padding: "10px 14px",
              borderRadius: 8,
              background: "var(--surface-container)",
              border: "1px solid rgba(188,19,254,0.12)",
              color: "var(--outline)",
              fontFamily: "var(--font-data)",
              fontSize: "0.75rem",
              fontWeight: 600,
              outline: "none",
              cursor: "pointer"
            }}
          >
            <option value="All">ALL GAMES</option>
            <option value="CODM">CODM</option>
            <option value="Valorant">VALORANT</option>
            <option value="BGMI">BGMI</option>
            <option value="Free Fire">FREE FIRE</option>
          </select>

          {(["all", "recruiting"] as const).map(f => (
            <button key={f} onClick={() => setFilter(f)} style={{
              padding: "10px 18px",
              borderRadius: 8,
              border: filter === f ? "1px solid var(--purple)" : "1px solid rgba(255,255,255,0.08)",
              background: filter === f ? "rgba(188,19,254,0.12)" : "transparent",
              color: filter === f ? "var(--purple-glow)" : "var(--outline)",
              fontFamily: "var(--font-data)",
              fontSize: "0.7rem",
              fontWeight: 600,
              cursor: "pointer",
              textTransform: "uppercase",
              letterSpacing: "0.06em",
            }}>{f === "all" ? "All Clans" : "Recruiting"}</button>
          ))}
        </div>
        <motion.div
          variants={staggerContainerVariants}
          initial="hidden"
          animate="visible"
          style={{ display: "flex", flexDirection: "column", gap: 16 }}
        >
          {filtered.map((clan) => (
            <motion.div
              key={clan._id || clan.id}
              variants={staggerItemVariants}
              whileHover={{ y: -4, transition: { duration: 0.15 } }}
            >
              <Link href={`/clans/${clan._id || clan.id}`} style={{ textDecoration: "none" }}>
                <div className="glass glass-hover" style={{ padding: 24, display: "flex", gap: 20, alignItems: "flex-start" }}>
                  {/* Logo */}
                  <div style={{
                    width: 64, height: 64, borderRadius: 14,
                    overflow: "hidden", flexShrink: 0,
                    boxShadow: (clan.rank || clan.stats?.rank || 1) <= 3 ? "0 0 20px rgba(188,19,254,0.3)" : "none",
                  }}>
                    <img src={clan.logo || `https://ui-avatars.com/api/?name=${encodeURIComponent(clan.name || 'Clan')}&background=bc13fe&color=fff`} alt={clan.name} style={{ width: "100%", height: "100%", objectFit: "cover" }} />
                  </div>

                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 4, flexWrap: "wrap" }}>
                      <h3 style={{ fontFamily: "var(--font-headline)", fontWeight: 800, fontSize: "1.1rem", color: "#e2e2e2", margin: 0 }}>{clan.name}</h3>
                      <span style={{ fontFamily: "var(--font-data)", fontSize: "0.7rem", color: "var(--outline)" }}>{clan.tag}</span>
                      {clan.verified && <span className="badge-cyan" style={{ padding: "1px 6px" }}>✓ Verified</span>}
                      {clan.recruiting && <span className="badge-success">Recruiting</span>}
                      <span className="badge-purple">{clan.game || "CODM"}</span>
                    </div>
                    <p style={{ color: "var(--on-surface-variant)", fontSize: "0.875rem", marginBottom: 14, lineHeight: 1.5 }}>{clan.description}</p>
                    <div style={{ display: "flex", gap: 20, flexWrap: "wrap" }}>
                      {[
                        { icon: Users, label: `${Array.isArray(clan.members) ? clan.members.length : 0}/${clan.maxMembers || 25} Members` },
                        { icon: Trophy, label: `${clan.stats?.wins || clan.wins || 0}W ${clan.stats?.losses || clan.losses || 0}L` },
                        { icon: Star, label: `Rank #${clan.rank || clan.stats?.rank || 1}` },
                      ].map(s => (
                        <div key={s.label} style={{ display: "flex", alignItems: "center", gap: 5 }}>
                          <s.icon size={12} color="var(--outline)" />
                          <span style={{ fontFamily: "var(--font-data)", fontSize: "0.72rem", color: "var(--on-surface-variant)" }}>{s.label}</span>
                        </div>
                      ))}
                    </div>
                    {(clan.achievements || []).length > 0 && (
                      <div style={{ display: "flex", gap: 6, marginTop: 10, flexWrap: "wrap" }}>
                        {(clan.achievements || []).map((a: any) => (
                          <span key={a} style={{
                            fontFamily: "var(--font-data)", fontSize: "0.6rem",
                            background: "rgba(255,215,0,0.08)", color: "#ffd700",
                            border: "1px solid rgba(255,215,0,0.15)",
                            padding: "2px 8px", borderRadius: 4,
                          }}>🏆 {a}</span>
                        ))}
                      </div>
                    )}
                  </div>

                  {/* Right side */}
                  <div style={{ textAlign: "right", flexShrink: 0 }}>
                    <div style={{ fontFamily: "var(--font-data)", fontSize: "0.6rem", color: "var(--outline)", marginBottom: 4 }}>MIN RANK</div>
                    <div style={{ fontFamily: "var(--font-data)", fontSize: "0.85rem", fontWeight: 600, color: "var(--purple-glow)", marginBottom: 12 }}>
                      {clan.requirements?.minRank || clan.minRank || "Any"}
                    </div>
                    <div style={{ fontFamily: "var(--font-data)", fontSize: "0.6rem", color: "var(--outline)", marginBottom: 4 }}>MIN K/D</div>
                    <div style={{ fontFamily: "var(--font-data)", fontSize: "0.85rem", fontWeight: 600, color: "var(--cyan-glow)" }}>
                      {clan.requirements?.minKD || clan.minKD || 0}
                    </div>
                  </div>
                </div>
              </Link>
            </motion.div>
          ))}
        </motion.div>
      </div>
    </AppLayout>
  );
}
