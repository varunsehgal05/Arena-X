"use client";
import { useState, Suspense, useEffect } from "react";
import { useSearchParams } from "next/navigation";
import AppLayout from "@/components/layout/AppLayout";
import { Search, Shield, User, Star, Gamepad2, ChevronRight, Trophy } from "lucide-react";
import Link from "next/link";
import { motion } from "motion/react";
import { api } from "@/lib/api";

function SearchContent() {
  const searchParams = useSearchParams();
  const initialQuery = searchParams.get("q") || "";
  
  const [query, setQuery] = useState(initialQuery);
  const [activeTab, setActiveTab] = useState<"all" | "clan" | "people" | "pro" | "creator">("all");
  const [results, setResults] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);

  // Sync state when URL query parameter updates
  useEffect(() => {
    setQuery(initialQuery);
  }, [initialQuery]);

  useEffect(() => {
    if (!query.trim()) {
      setResults([]);
      return;
    }
    const timer = setTimeout(async () => {
      setLoading(true);
      try {
        const data = await api.search.query(query, activeTab);
        setResults(data || []);
      } catch {
        setResults([]);
      } finally {
        setLoading(false);
      }
    }, 300);
    return () => clearTimeout(timer);
  }, [query, activeTab]);

  const filteredResults = results;

  return (
    <div style={{ maxWidth: 900 }}>
      {/* Search Input Bar */}
      <div style={{ position: "relative", marginBottom: 24 }}>
        <input
          value={query}
          onChange={e => setQuery(e.target.value)}
          placeholder="Search clans, players, pro players, content creators..."
          style={{
            width: "100%",
            background: "var(--surface-dim)",
            border: "1px solid rgba(188,19,254,0.2)",
            borderRadius: 12,
            padding: "14px 16px 14px 48px",
            color: "#fff",
            fontFamily: "var(--font-body)",
            fontSize: "0.95rem",
            outline: "none",
            boxShadow: "inset 0 2px 4px rgba(0,0,0,0.4)"
          }}
        />
        <Search size={18} color="var(--outline)" style={{ position: "absolute", left: 16, top: "50%", transform: "translateY(-50%)" }} />
      </div>

      {/* Filter Slotting Tabs */}
      <div style={{ display: "flex", gap: 10, marginBottom: 24, overflowX: "auto", paddingBottom: 6 }}>
        {[
          { id: "all", label: "All Results", icon: Gamepad2 },
          { id: "clan", label: "Clans", icon: Shield },
          { id: "people", label: "People / Players", icon: User },
          { id: "pro", label: "Pro Players", icon: Trophy },
          { id: "creator", label: "Content Creators", icon: Star }
        ].map(tab => {
          const Icon = tab.icon;
          const active = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id as any)}
              style={{
                display: "flex",
                alignItems: "center",
                gap: 8,
                padding: "8px 16px",
                background: active ? "var(--purple)" : "var(--surface-dim)",
                border: active ? "1px solid var(--purple-glow)" : "1px solid rgba(255,255,255,0.06)",
                borderRadius: 20,
                color: active ? "#fff" : "var(--outline)",
                cursor: "pointer",
                fontFamily: "var(--font-data)",
                fontSize: "0.75rem",
                transition: "all 0.2s",
                whiteSpace: "nowrap"
              }}
            >
              <Icon size={14} />
              <span>{tab.label}</span>
            </button>
          );
        })}
      </div>

      {/* Results Listing */}
      <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
        {filteredResults.length > 0 ? (
          filteredResults.filter(item => ["clan", "people", "pro", "creator", "tournament"].includes(item.type)).map((item, idx) => (
            <motion.div
              key={item.id}
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: idx * 0.05 }}
              className="glass gradient-border glass-hover"
              style={{ padding: 18 }}
            >
              {item.type === "clan" && (
                <div style={{ display: "flex", alignItems: "center", gap: 16 }}>
                  <img src={(item as any).logo || `https://api.dicebear.com/7.x/initials/svg?seed=${encodeURIComponent(item.name || 'Clan')}&background=bc13fe&color=fff`} alt={item.name} style={{ width: 48, height: 48, borderRadius: 8, objectFit: "cover" }} />
                  <div style={{ flex: 1 }}>
                    <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                      <span className="badge-purple">CLAN</span>
                      <h4 style={{ margin: 0, fontSize: "1rem", fontWeight: 700, color: "#fff" }}>{item.name}</h4>
                      <span style={{ fontFamily: "var(--font-data)", fontSize: "0.75rem", color: "var(--outline)" }}>{item.tag}</span>
                    </div>
                    <div style={{ display: "flex", gap: 16, marginTop: 4, fontFamily: "var(--font-data)", fontSize: "0.7rem", color: "var(--outline)" }}>
                      <span>Members: {(item as any).members}</span>
                      <span>Rank: {(item as any).rank}</span>
                      <span>Win Rate: {(item as any).winRate}</span>
                    </div>
                  </div>
                  <Link href={`/clans/${item.id}`} className="btn-ghost btn-sm" style={{ display: "flex", alignItems: "center", gap: 4 }}>
                    View Clan <ChevronRight size={14} />
                  </Link>
                </div>
              )}

              {item.type === "people" && (
                <div style={{ display: "flex", alignItems: "center", gap: 16 }}>
                  <img src={(item as any).avatar || `https://api.dicebear.com/7.x/initials/svg?seed=${encodeURIComponent(item.name || 'User')}&background=bc13fe&color=fff`} alt={item.name} style={{ width: 48, height: 48, borderRadius: "50%", objectFit: "cover" }} />
                  <div style={{ flex: 1 }}>
                    <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                      <span className="badge-cyan">PLAYER</span>
                      <h4 style={{ margin: 0, fontSize: "1rem", fontWeight: 700, color: "#fff" }}>{item.name}</h4>
                      <span style={{ fontFamily: "var(--font-data)", fontSize: "0.75rem", color: "var(--outline)" }}>{item.tag}</span>
                    </div>
                    <div style={{ display: "flex", gap: 16, marginTop: 4, fontFamily: "var(--font-data)", fontSize: "0.7rem", color: "var(--outline)" }}>
                      <span>Rank: {(item as any).rankIcon} {(item as any).rank}</span>
                      <span>Role: {(item as any).role}</span>
                    </div>
                  </div>
                  <Link href={`/profile?id=${item.id}`} className="btn-ghost btn-sm" style={{ display: "flex", alignItems: "center", gap: 4 }}>
                    View Profile <ChevronRight size={14} />
                  </Link>
                </div>
              )}

              {item.type === "pro" && (
                <div style={{ display: "flex", alignItems: "center", gap: 16 }}>
                  <img src={(item as any).avatar || `https://api.dicebear.com/7.x/initials/svg?seed=${encodeURIComponent(item.name || 'User')}&background=bc13fe&color=fff`} alt={item.name} style={{ width: 48, height: 48, borderRadius: "50%", objectFit: "cover", border: "2px solid #ffd700" }} />
                  <div style={{ flex: 1 }}>
                    <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                      <span style={{ background: "rgba(255,215,0,0.12)", border: "1px solid rgba(255,215,0,0.3)", color: "#ffd700", padding: "2px 8px", borderRadius: 4, fontSize: "0.6rem", fontWeight: 700 }}>PRO</span>
                      <h4 style={{ margin: 0, fontSize: "1rem", fontWeight: 700, color: "#fff" }}>{item.name}</h4>
                      <span style={{ fontFamily: "var(--font-data)", fontSize: "0.75rem", color: "var(--outline)" }}>{item.tag}</span>
                    </div>
                    <div style={{ display: "flex", gap: 16, marginTop: 4, fontFamily: "var(--font-data)", fontSize: "0.7rem", color: "var(--outline)" }}>
                      <span>Rank: {(item as any).rankIcon} {(item as any).rank}</span>
                      <span>Role: {(item as any).role}</span>
                    </div>
                  </div>
                  <Link href={`/profile?id=${item.id}`} className="btn-ghost btn-sm" style={{ display: "flex", alignItems: "center", gap: 4 }}>
                    View Profile <ChevronRight size={14} />
                  </Link>
                </div>
              )}

              {item.type === "creator" && (
                <div style={{ display: "flex", alignItems: "center", gap: 16 }}>
                  <img src={(item as any).avatar || `https://api.dicebear.com/7.x/initials/svg?seed=${encodeURIComponent(item.name || 'User')}&background=bc13fe&color=fff`} alt={item.name} style={{ width: 48, height: 48, borderRadius: "50%", objectFit: "cover" }} />
                  <div style={{ flex: 1 }}>
                    <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                      <span style={{ background: "rgba(145,70,255,0.12)", border: "1px solid rgba(145,70,255,0.3)", color: "#9146ff", padding: "2px 8px", borderRadius: 4, fontSize: "0.6rem", fontWeight: 700 }}>CREATOR</span>
                      <h4 style={{ margin: 0, fontSize: "1rem", fontWeight: 700, color: "#fff" }}>{item.name}</h4>
                    </div>
                    <div style={{ display: "flex", gap: 16, marginTop: 4, fontFamily: "var(--font-data)", fontSize: "0.7rem", color: "var(--outline)" }}>
                      <span>Platform: {(item as any).platform}</span>
                      <span>Followers: {(item as any).subscribers}</span>
                      <span>Games: {(item as any).game}</span>
                    </div>
                  </div>
                  <a href="#" className="btn-ghost btn-sm" style={{ display: "flex", alignItems: "center", gap: 4 }}>
                    Follow Creator <ChevronRight size={14} />
                  </a>
                </div>
              )}

              {item.type === "tournament" && (
                <div style={{ display: "flex", alignItems: "center", gap: 16 }}>
                  <img src={(item as any).logo || `https://api.dicebear.com/7.x/initials/svg?seed=T`} alt={item.name} style={{ width: 48, height: 48, borderRadius: "8px", objectFit: "cover" }} />
                  <div style={{ flex: 1 }}>
                    <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                      <span style={{ background: "rgba(255,215,0,0.12)", border: "1px solid rgba(255,215,0,0.3)", color: "#ffd700", padding: "2px 8px", borderRadius: 4, fontSize: "0.6rem", fontWeight: 700 }}>TOURNAMENT</span>
                      <h4 style={{ margin: 0, fontSize: "1rem", fontWeight: 700, color: "#fff" }}>{item.name}</h4>
                    </div>
                    <div style={{ display: "flex", gap: 16, marginTop: 4, fontFamily: "var(--font-data)", fontSize: "0.7rem", color: "var(--outline)" }}>
                      <span>Game: {(item as any).game}</span>
                      <span>Status: {(item as any).status}</span>
                      <span>Prize: ${(item as any).prizePool}</span>
                    </div>
                  </div>
                  <Link href={`/tournaments/${item.id}`} className="btn-ghost btn-sm" style={{ display: "flex", alignItems: "center", gap: 4 }}>
                    View <ChevronRight size={14} />
                  </Link>
                </div>
              )}
            </motion.div>
          ))
        ) : (
          <div className="glass" style={{ padding: "48px 20px", textAlign: "center", border: "1px dashed rgba(255,255,255,0.08)" }}>
            <Gamepad2 size={32} color="var(--outline)" style={{ marginBottom: 12, opacity: 0.5 }} />
            <h4 style={{ margin: 0, fontSize: "1rem", color: "#e2e2e2" }}>No Results Found</h4>
            <p style={{ margin: "6px 0 0", fontSize: "0.8rem", color: "var(--outline)" }}>Try checking spelling or search for another term.</p>
          </div>
        )}
      </div>
    </div>
  );
}

export default function SearchPage() {
  return (
    <AppLayout>
      <Suspense fallback={
        <div style={{ display: "flex", alignItems: "center", justifyContent: "center", minHeight: "60vh" }}>
          <div className="animate-spin" style={{ width: 32, height: 32, borderRadius: "50%", border: "3px solid rgba(188,19,254,0.1)", borderTopColor: "var(--purple)" }} />
        </div>
      }>
        <SearchContent />
      </Suspense>
    </AppLayout>
  );
}
