"use client";
import AppLayout from "@/components/layout/AppLayout";
import { motion } from "motion/react";
import { Globe, Users, MessageSquare, Lock, Search, Plus } from "lucide-react";
import Link from "next/link";
import { useState, useEffect } from "react";
import { api } from "@/lib/api";
import { useLiveData } from "@/lib/useLiveData";

export default function CommunitiesPage() {
  const [search, setSearch] = useState("");
  const [selectedGame, setSelectedGame] = useState("All");
  const [user, setUser] = useState<any>(null);

  useEffect(() => {
    const saved = localStorage.getItem("user");
    if (saved) setUser(JSON.parse(saved));
  }, []);

  const { data: communitiesData, loading, error } = useLiveData(
    () => api.communities.getAll(),
    { interval: 30000 }
  );
  const communities = Array.isArray(communitiesData) ? communitiesData : [];

  const filtered = communities.filter(c => {
    const nameStr = c.name || "";
    const descStr = c.desc || c.description || "";
    const catStr = c.category || "";
    const gameStr = c.game || c.gameTitle || "";
    const matchSearch = nameStr.toLowerCase().includes(search.toLowerCase()) || 
                        descStr.toLowerCase().includes(search.toLowerCase()) || 
                        catStr.toLowerCase().includes(search.toLowerCase());
    const matchGame = selectedGame === "All" || gameStr.toUpperCase() === selectedGame.toUpperCase();
    return matchSearch && matchGame;
  });

  return (
    <AppLayout>
      <div style={{ maxWidth: 900 }}>
        <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} style={{ marginBottom: 28 }}>
          <h1 className="headline-lg" style={{ margin: 0, fontSize: "1.8rem" }}>
            <Globe size={26} color="var(--purple-glow)" style={{ marginRight: 10, verticalAlign: "middle" }} />
            Communities
          </h1>
          <p style={{ color: "var(--on-surface-variant)", marginTop: 6, fontSize: "0.875rem" }}>
            Join discussions, share highlights, and connect with gamers.
          </p>
        </motion.div>

        {/* Search & Filters */}
        <div style={{ display: "flex", gap: 12, marginBottom: 24, flexWrap: "wrap", alignItems: "center" }}>
          <div style={{ position: "relative", flex: 1, minWidth: 200 }}>
            <Search size={14} style={{ position: "absolute", left: 12, top: "50%", transform: "translateY(-50%)", color: "var(--outline)" }} />
            <input
              value={search}
              onChange={e => setSearch(e.target.value)}
              placeholder="Search communities..."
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
          <select
            value={selectedGame}
            onChange={e => setSelectedGame(e.target.value)}
            style={{
              background: "var(--surface-container)",
              border: "1px solid rgba(0, 240, 255, 0.2)",
              borderRadius: 8,
              padding: "10px 14px",
              color: "var(--on-surface)",
              fontFamily: "var(--font-body)",
              fontSize: "0.875rem",
              outline: "none",
              cursor: "pointer"
            }}
          >
            <option value="All">ALL GAMES</option>
            <option value="CODM">CODM</option>
            <option value="VALORANT">VALORANT</option>
            <option value="PUBGM">PUBGM</option>
            <option value="BGMI">BGMI</option>
            <option value="FREEFIRE">FREEFIRE</option>
          </select>
          {user?.isCreator && (
            <Link href="/communities/create" className="btn-primary" style={{ textDecoration: "none", display: "flex", alignItems: "center", gap: 8, padding: "10px 16px" }}>
              <Plus size={16} /> Create Community
            </Link>
          )}
        </div>

        <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
          {loading ? (
            Array.from({ length: 3 }).map((_, i) => (
              <div key={i} className="glass" style={{ padding: 22 }}>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: 14 }}>
                  <div style={{ flex: 1, display: "flex", flexDirection: "column", gap: 8 }}>
                    <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                      <div className="skeleton" style={{ width: 150, height: 20 }} />
                      <div className="skeleton" style={{ width: 60, height: 16, borderRadius: 99 }} />
                      <div className="skeleton" style={{ width: 60, height: 16, borderRadius: 99 }} />
                    </div>
                    <div className="skeleton" style={{ width: "90%", height: 14 }} />
                    <div className="skeleton" style={{ width: "60%", height: 14 }} />
                    <div style={{ display: "flex", gap: 16, marginTop: 4 }}>
                      <div className="skeleton" style={{ width: 80, height: 12 }} />
                      <div className="skeleton" style={{ width: 60, height: 12 }} />
                    </div>
                  </div>
                  <div className="skeleton" style={{ width: 64, height: 32, borderRadius: 6 }} />
                </div>
              </div>
            ))
          ) : filtered.length === 0 ? (
            <div style={{ padding: 40, textAlign: "center", color: "var(--outline)", fontSize: "0.9rem" }}>
              No communities found matching your filter criteria.
            </div>
          ) : (
            filtered.map((c: any, i: number) => (
              <motion.div key={c._id || c.id} initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.08 }}>
                <Link href={`/communities/${c._id || c.id}`} style={{ textDecoration: "none" }}>
                  <div className="glass glass-hover" style={{ padding: 22 }}>
                    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: 14, flexWrap: "wrap" }}>
                      <div style={{ flex: 1 }}>
                        <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 6, flexWrap: "wrap" }}>
                          <h3 style={{ fontFamily: "var(--font-headline)", fontWeight: 700, fontSize: "1.05rem", margin: 0 }}>{c.name}</h3>
                          {c.verified && <span className="badge-cyan">✓ Verified</span>}
                          <span className="badge-purple">{c.category}</span>
                        </div>
                        <p style={{ color: "var(--on-surface-variant)", fontSize: "0.875rem", marginBottom: 12 }}>{c.description || c.desc}</p>
                        <div style={{ display: "flex", gap: 16 }}>
                          <div style={{ display: "flex", alignItems: "center", gap: 5 }}>
                            <Users size={12} color="var(--outline)" />
                            <span style={{ fontFamily: "var(--font-data)", fontSize: "0.72rem", color: "var(--on-surface-variant)" }}>{(c.members?.length || 0).toLocaleString()} members</span>
                          </div>
                          <div style={{ display: "flex", alignItems: "center", gap: 5 }}>
                            <span style={{ width: 6, height: 6, borderRadius: "50%", background: "#10b981", boxShadow: "0 0 8px #10b981" }} />
                            <span style={{ fontFamily: "var(--font-data)", fontSize: "0.72rem", color: "#10b981" }}>{c.onlineCount || 0} online</span>
                          </div>
                        </div>
                      </div>
                      <button className="btn-ghost btn-sm">Join</button>
                    </div>
                  </div>
                </Link>
              </motion.div>
            ))
          )}
        </div>
      </div>
    </AppLayout>
  );
}
