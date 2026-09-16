"use client";
import { motion } from "motion/react";
import { Trophy, Search, ChevronRight, ChevronLeft, Zap, Clock, ShieldAlert, Gamepad2 } from "lucide-react";
import Link from "next/link";
import { useState, useEffect } from "react";
import AppLayout from "@/components/layout/AppLayout";
import { SUPPORTED_GAMES, formatINR } from "@/lib/config";
import { api } from "@/lib/api";
import { useLiveData } from "@/lib/useLiveData";
import { staggerContainerVariants, staggerItemVariants } from "@/lib/animations";

const MODES = ["All", "Hardpoint", "SND", "Control", "TDM", "Domination", "BR Squad"];
const STATUS_FILTERS = ["All", "Live", "Open", "Upcoming", "Pending"];

function LobbyCountdown({ startsAt }: { startsAt: string }) {
  const [timeLeft, setTimeLeft] = useState("");

  useEffect(() => {
    const calculateTime = () => {
      const difference = new Date(startsAt).getTime() - Date.now();
      if (difference <= 0) {
        setTimeLeft("Lobby Open");
        return;
      }
      const hrs = Math.floor(difference / 3600000);
      const mins = Math.floor((difference % 3600000) / 60000);
      const secs = Math.floor((difference % 60000) / 1000);

      if (hrs > 24) {
        // More than 24 hours, return custom short countdown or date
        const days = Math.floor(hrs / 24);
        setTimeLeft(`${days}d ${hrs % 24}h`);
      } else {
        setTimeLeft(`${hrs.toString().padStart(2, "0")}:${mins.toString().padStart(2, "0")}:${secs.toString().padStart(2, "0")}`);
      }
    };

    calculateTime();
    const interval = setInterval(calculateTime, 1000);
    return () => clearInterval(interval);
  }, [startsAt]);

  return <span style={{ fontFamily: "var(--font-data)" }}>{timeLeft}</span>;
}

export default function TournamentsPage() {
  const [selectedGame, setSelectedGame] = useState<string | null>(null);
  const [hoveredGame, setHoveredGame] = useState<string | null>(null);
  const [mode, setMode] = useState("All");
  const [status, setStatus] = useState("All");
  const [search, setSearch] = useState("");
  const [now, setNow] = useState(Date.now());
  const [isMounted, setIsMounted] = useState(false);

  const { data: apiTournaments } = useLiveData(
    () => api.tournaments.getAll(),
    { interval: 30000 }
  );

  const tournaments = apiTournaments ?? [];

  useEffect(() => {
    setIsMounted(true);
    const interval = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(interval);
  }, []);

  // Count tournaments per game
  const gameCounts: Record<string, number> = {};
  for (const g of SUPPORTED_GAMES) {
    gameCounts[g.shortName] = tournaments.filter(t =>
      (t.game || "CODM").toLowerCase() === g.shortName.toLowerCase() ||
      (t.game || "CODM").toLowerCase() === g.id.toLowerCase() ||
      (t.game || "CODM").toLowerCase() === g.name.toLowerCase()
    ).length;
  }

  // Filtered tournaments based on selected game + mode + status + search
  const filtered = tournaments.filter(t => {
    if (selectedGame) {
      const game = SUPPORTED_GAMES.find(g => g.id === selectedGame);
      if (game) {
        const tGame = (t.game || "CODM").toLowerCase();
        const match = tGame === game.shortName.toLowerCase() || tGame === game.id || tGame === game.name.toLowerCase();
        if (!match) return false;
      }
    }
    const matchMode = mode === "All" || (t.mode || "").toLowerCase().includes(mode.toLowerCase());
    const matchStatus = status === "All" || (t.status || "").toLowerCase() === status.toLowerCase();
    const matchSearch = (t.title || "").toLowerCase().includes(search.toLowerCase());
    return matchMode && matchStatus && matchSearch;
  });

  const getVerificationCountdown = (createdAt: number) => {
    const duration = 24 * 60 * 60 * 1000;
    const elapsed = now - createdAt;
    const remaining = duration - elapsed;
    if (remaining <= 0) return "Approved";
    const hrs = Math.floor(remaining / 3600000);
    const mins = Math.floor((remaining % 3600000) / 60000);
    const secs = Math.floor((remaining % 60000) / 1000);
    return `${hrs.toString().padStart(2, '0')}:${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
  };

  // ─── Game Selection Screen ───
  if (!selectedGame) {
    return (
      <AppLayout>
        <div style={{ maxWidth: 1200 }}>
          <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} style={{ marginBottom: 32 }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", flexWrap: "wrap", gap: 16 }}>
              <div>
                <h1 className="headline-lg" style={{ margin: 0, fontSize: "1.8rem" }}>
                  <Gamepad2 size={28} color="var(--purple-glow)" style={{ marginRight: 10, verticalAlign: "middle" }} />
                  Select Your Game
                </h1>
                <p style={{ color: "var(--on-surface-variant)", marginTop: 6, fontSize: "0.875rem" }}>
                  Choose a game to browse tournaments, compete, and climb the ranks.
                </p>
              </div>
              <Link href="/tournaments/create" className="btn-primary">
                <Zap size={16} /> Host Tournament
              </Link>
            </div>
          </motion.div>

          {/* Game Cards Wrapping Flex Container */}
          <div style={{
            display: "flex",
            flexWrap: "wrap",
            gap: 20,
            paddingBottom: "24px",
            paddingTop: "12px"
          }}>
            {SUPPORTED_GAMES.map((game, i) => {
              const count = gameCounts[game.shortName] || 0;
              const isHovered = hoveredGame === game.id;
              const isActive = (game as any).status === "active";
              return (
                <motion.div
                  key={game.id}
                  initial={{ opacity: 0, y: 30, scale: 0.95 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  transition={{ type: "spring", stiffness: 350, damping: 25, delay: i * 0.05 }}
                  onMouseEnter={() => setHoveredGame(game.id)}
                  onMouseLeave={() => setHoveredGame(null)}
                  onClick={() => { if (isActive) setSelectedGame(game.id); }}
                  whileHover={{
                    scale: isActive ? 1.05 : 1.0,
                    y: isActive ? -8 : 0,
                    boxShadow: isActive ? `0 12px 40px 0 ${game.color}25` : "none"
                  }}
                  whileTap={{ scale: isActive ? 0.98 : 1.0 }}
                  style={{ cursor: isActive ? "pointer" : "not-allowed", flex: "0 0 280px", scrollSnapAlign: "start", opacity: isActive ? 1 : 0.6 }}
                >
                  <div className="glass-card group" style={{
                    padding: "36px 24px",
                    textAlign: "center",
                    borderColor: `${game.color}33`,
                    position: "relative",
                    overflow: "hidden",
                    backgroundImage: `linear-gradient(to bottom, rgba(0, 0, 0, 0.45) 0%, rgba(13, 15, 15, 0.95) 100%), url('/${game.id}_bg.png')`,
                    backgroundSize: "cover",
                    backgroundPosition: "center",
                    borderRadius: "12px",
                    filter: isHovered ? "grayscale(0)" : "grayscale(0.7)",
                    transition: "all 0.3s ease",
                  }}>
                    {/* Glow background */}
                    <div style={{
                      position: "absolute", top: -30, right: -30,
                      width: 100, height: 100,
                      borderRadius: "50%",
                      background: `radial-gradient(circle, ${game.color}20, transparent 70%)`,
                      filter: "blur(20px)",
                      pointerEvents: "none",
                    }} />

                    {/* Icon */}
                    <div style={{
                      fontSize: "3rem", marginBottom: 14,
                      filter: "drop-shadow(0 0 12px rgba(0,0,0,0.5))",
                    }}>
                      {game.icon}
                    </div>

                    {/* Name */}
                    <h3 style={{
                      fontFamily: "var(--font-headline)", fontWeight: 700,
                      fontSize: "1.1rem", color: "#e2e2e2",
                      marginBottom: 4,
                      textShadow: "0 2px 4px rgba(0,0,0,0.6)"
                    }}>
                      {game.shortName}
                    </h3>
                    <p style={{
                      fontSize: "0.72rem", color: "var(--outline)",
                      fontFamily: "var(--font-data)", marginBottom: 16,
                      textShadow: "0 1px 2px rgba(0,0,0,0.6)"
                    }}>
                      {game.name}
                    </p>

                    {isActive ? (
                      <div style={{
                        display: "inline-flex", alignItems: "center", gap: 6,
                        background: game.bg,
                        border: `1px solid ${game.color}44`,
                        borderRadius: 99,
                        padding: "5px 14px",
                      }}>
                        <Trophy size={12} color={game.color} />
                        <span style={{
                          fontFamily: "var(--font-data)", fontSize: "0.75rem",
                          fontWeight: 700, color: game.color,
                        }}>
                          {count} {count === 1 ? "Tournament" : "Tournaments"}
                        </span>
                      </div>
                    ) : (
                      <div style={{
                        display: "inline-flex", alignItems: "center", gap: 6,
                        background: "rgba(255,255,255,0.05)",
                        border: `1px solid rgba(255,255,255,0.08)`,
                        borderRadius: 99,
                        padding: "5px 14px",
                      }}>
                        <span style={{ fontFamily: "var(--font-data)", fontSize: "0.75rem", fontWeight: 700, color: "var(--outline)" }}>
                          Coming Soon
                        </span>
                      </div>
                    )}

                    {/* Arrow */}
                    {isActive && (
                      <div style={{
                        position: "absolute", bottom: 12, right: 14,
                        color: "var(--outline)", opacity: 0.4,
                      }}>
                        <ChevronRight size={16} />
                      </div>
                    )}
                  </div>
                </motion.div>
              );
            })}
          </div>
        </div>
      </AppLayout>
    );
  }

  // ─── Tournament List for Selected Game ───
  const currentGame = SUPPORTED_GAMES.find(g => g.id === selectedGame)!;

  return (
    <AppLayout>
      <div style={{ maxWidth: 1200 }}>
        {/* Header with breadcrumb */}
        <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} style={{ marginBottom: 28 }}>
          {/* Breadcrumb */}
          <button
            onClick={() => { setSelectedGame(null); setMode("All"); setStatus("All"); setSearch(""); }}
            style={{
              display: "inline-flex", alignItems: "center", gap: 6,
              background: "rgba(255,255,255,0.04)",
              border: "1px solid rgba(255,255,255,0.08)",
              borderRadius: 6,
              padding: "5px 12px",
              color: "var(--outline)",
              fontFamily: "var(--font-data)",
              fontSize: "0.7rem",
              cursor: "pointer",
              marginBottom: 16,
              transition: "all 0.2s",
            }}
            onMouseOver={e => { (e.target as HTMLElement).style.borderColor = `${currentGame.color}66`; (e.target as HTMLElement).style.color = currentGame.color; }}
            onMouseOut={e => { (e.target as HTMLElement).style.borderColor = "rgba(255,255,255,0.08)"; (e.target as HTMLElement).style.color = "var(--outline)"; }}
          >
            <ChevronLeft size={12} /> ALL GAMES
          </button>

          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", flexWrap: "wrap", gap: 16 }}>
            <div>
              <h1 className="headline-lg" style={{ margin: 0, fontSize: "1.8rem", display: "flex", alignItems: "center", gap: 12 }}>
                <span style={{ fontSize: "1.6rem" }}>{currentGame.icon}</span>
                <span>{currentGame.shortName} <span style={{ color: "var(--purple-glow)" }}>Tournaments</span></span>
              </h1>
              <p style={{ color: "var(--on-surface-variant)", marginTop: 6, fontSize: "0.875rem" }}>
                {filtered.filter(t => t.status === "live").length} live ·{" "}
                {filtered.filter(t => t.status === "open").length} open ·{" "}
                {filtered.filter(t => t.status === "pending").length} verification pending
              </p>
            </div>
            <Link href="/tournaments/create" className="btn-primary">
              <Zap size={16} /> Host Tournament
            </Link>
          </div>
        </motion.div>

        {/* Search + Filters */}
        <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.1 }} style={{ marginBottom: 28 }}>
          <div style={{ display: "flex", gap: 12, flexWrap: "wrap", marginBottom: 14 }}>
            <div style={{ position: "relative", flex: 1, minWidth: 200 }}>
              <Search size={14} style={{ position: "absolute", left: 12, top: "50%", transform: "translateY(-50%)", color: "var(--outline)" }} />
              <input
                value={search}
                onChange={e => setSearch(e.target.value)}
                placeholder="Search tournaments..."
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
          </div>

          {/* Mode tabs */}
          <div style={{ display: "flex", gap: 8, flexWrap: "wrap", marginBottom: 10 }}>
            <span style={{ fontFamily: "var(--font-data)", fontSize: "0.65rem", color: "var(--outline)", alignSelf: "center", letterSpacing: "0.08em" }}>MODE:</span>
            {MODES.map(m => (
              <button key={m} onClick={() => setMode(m)} style={{
                padding: "4px 14px",
                borderRadius: 99,
                border: mode === m ? "1px solid var(--purple)" : "1px solid rgba(255,255,255,0.08)",
                background: mode === m ? "rgba(188,19,254,0.15)" : "transparent",
                color: mode === m ? "var(--purple-glow)" : "var(--outline)",
                fontFamily: "var(--font-data)",
                fontSize: "0.7rem",
                fontWeight: 600,
                cursor: "pointer",
                transition: "all 0.2s",
                letterSpacing: "0.04em",
              }}>{m}</button>
            ))}
          </div>
          <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
            <span style={{ fontFamily: "var(--font-data)", fontSize: "0.65rem", color: "var(--outline)", alignSelf: "center", letterSpacing: "0.08em" }}>STATUS:</span>
            {STATUS_FILTERS.map(s => (
              <button key={s} onClick={() => setStatus(s)} style={{
                padding: "4px 14px",
                borderRadius: 99,
                border: status === s ? "1px solid var(--cyan)" : "1px solid rgba(255,255,255,0.08)",
                background: status === s ? "rgba(0,238,252,0.1)" : "transparent",
                color: status === s ? "var(--cyan-glow)" : "var(--outline)",
                fontFamily: "var(--font-data)",
                fontSize: "0.7rem",
                fontWeight: 600,
                cursor: "pointer",
                transition: "all 0.2s",
                letterSpacing: "0.04em",
              }}>{s}</button>
            ))}
          </div>
        </motion.div>

        {/* Results count */}
        <div style={{ marginBottom: 16, display: "flex", justifyContent: "space-between", alignItems: "center" }}>
          <span style={{ fontFamily: "var(--font-data)", fontSize: "0.7rem", color: "var(--outline)" }}>
            {filtered.length} TOURNAMENT{filtered.length !== 1 ? "S" : ""} FOUND
          </span>
        </div>

        {/* Cards grid */}
        {filtered.length === 0 ? (
          <div className="glass-card" style={{ padding: "48px 20px", textAlign: "center", color: "var(--outline)" }}>
            <Trophy size={48} style={{ opacity: 0.2, marginBottom: 14 }} />
            <p style={{ margin: 0, fontSize: "0.95rem" }}>No tournaments found matching these filters.</p>
          </div>
        ) : (
          <motion.div
            variants={staggerContainerVariants}
            initial="hidden"
            animate="visible"
            style={{ display: "flex", flexDirection: "column", gap: 16 }}
          >
            {filtered.map((t) => (
              <motion.div
                key={t.id}
                variants={staggerItemVariants}
                whileHover={{ y: -4, transition: { duration: 0.15 } }}
              >
                <Link href={`/tournaments/${t.id}`} style={{ textDecoration: "none" }}>
                  <div className="glass-card group" style={{
                    padding: "16px 20px",
                    cursor: "pointer",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "space-between",
                    gap: 20,
                    flexWrap: "wrap"
                  }}>
                    {/* Left Section: Info */}
                    <div style={{ flex: "2 1 300px" }}>
                      <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 8 }}>
                        <span className={(t.status || "open") === "live" ? "badge-cyan" : (t.status || "open") === "open" ? "badge-success" : "badge-purple"} style={{
                          borderColor: t.status === "pending" ? "#f59e0b" : undefined,
                          color: t.status === "pending" ? "#fbbf24" : undefined,
                          background: t.status === "pending" ? "rgba(245, 158, 11, 0.08)" : undefined,
                          fontSize: "0.6rem"
                        }}>
                          {t.status === "live" && <span className="dot-live" style={{ width: 6, height: 6 }} />}
                          {t.status === "pending" ? "PENDING REVIEW" : (t.status || "open").toUpperCase()}
                        </span>
                        <span style={{ fontFamily: "var(--font-data)", fontSize: "0.65rem", color: "var(--outline)", background: "rgba(255,255,255,0.04)", padding: "2px 8px", borderRadius: 4 }}>
                          {t.game || "CODM"} · {t.mode || "Battle Royale"}
                        </span>
                      </div>
                      <h3 style={{ fontFamily: "var(--font-headline)", fontWeight: 700, fontSize: "1.05rem", color: "#e2e2e2", margin: "0 0 8px 0" }}>
                        {t.title || "Arena-X Tournament"}
                      </h3>
                      <div style={{ display: "flex", alignItems: "center", gap: 12, flexWrap: "wrap" }}>
                        <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
                          <img src={t.host?.avatar || `https://api.dicebear.com/7.x/initials/svg?seed=${encodeURIComponent(t.host?.name || 'ArenaX')}&background=bc13fe&color=fff`} alt={t.host?.name || "Host"} style={{ width: 16, height: 16, borderRadius: "50%" }} />
                          <span style={{ fontSize: "0.75rem", color: "var(--on-surface-variant)" }}>
                            Hosted by: {t.host?.name || "ArenaX Admin"} {t.host?.verified && <span style={{ color: "var(--cyan)" }}>✓</span>}
                          </span>
                        </div>
                        <span style={{ color: "rgba(255,255,255,0.15)" }}>|</span>
                        <div style={{ display: "flex", alignItems: "center", gap: 4 }}>
                          <Clock size={11} color="var(--outline)" />
                          <span style={{ fontFamily: "var(--font-data)", fontSize: "0.65rem", color: t.status === "live" ? "var(--cyan)" : "var(--outline)" }}>
                            {!isMounted ? "..." : t.status === "live" ? "LIVE" : t.status === "pending" ? "CONFIRMING" : <LobbyCountdown startsAt={t.startsAt} />}
                          </span>
                        </div>
                        {((t.tags as any) || []).length > 0 && (
                          <>
                            <span style={{ color: "rgba(255,255,255,0.15)" }}>|</span>
                            <div style={{ display: "flex", gap: 4 }}>
                              {((t.tags as any) || []).map((tag: any) => (
                                <span key={tag} style={{
                                  fontFamily: "var(--font-data)", fontSize: "0.6rem",
                                  background: "rgba(255,255,255,0.04)", color: "var(--outline)",
                                  padding: "2px 6px", borderRadius: 4,
                                }}>#{tag}</span>
                              ))}
                            </div>
                          </>
                        )}
                      </div>
                      {t.status === "pending" && (
                        <div style={{
                          background: "rgba(245,158,11,0.06)", border: "1px solid rgba(245,158,11,0.15)",
                          borderRadius: 6, padding: "4px 8px", display: "inline-flex", alignItems: "center", gap: 6, marginTop: 8
                        }}>
                          <ShieldAlert size={12} color="#fbbf24" style={{ flexShrink: 0 }} />
                          <span style={{ fontSize: "0.7rem", color: "#fbbf24", fontFamily: "var(--font-data)" }}>
                            CREATING IN: <strong>{!isMounted ? "..." : getVerificationCountdown(t.createdAt)}</strong>
                          </span>
                        </div>
                      )}
                    </div>

                    {/* Middle Section: Progress and Slots */}
                    <div style={{ flex: "1 1 180px", minWidth: 150 }}>
                      <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 6, fontFamily: "var(--font-data)", fontSize: "0.65rem", color: "var(--outline)" }}>
                        <span>SLOTS FILLED</span>
                        <span style={{ color: "var(--on-surface)" }}>{(t.teams?.length || t.registeredTeamsCount || 0)}/{t.maxTeams}</span>
                      </div>
                      <div className="progress-cyber" style={{ height: 6 }}>
                        <div className="progress-cyber-fill" style={{ width: `${((t.teams?.length || t.registeredTeamsCount || 0) / t.maxTeams) * 100}%` }} />
                      </div>
                    </div>

                    {/* Right Section: Stats & Points */}
                    <div style={{ display: "flex", gap: 8, alignItems: "center", flexWrap: "wrap" }}>
                      {/* Points block */}
                      <div style={{ background: "rgba(188,19,254,0.06)", border: "1px solid rgba(188,19,254,0.15)", borderRadius: 6, padding: "6px 10px", textAlign: "center", minWidth: 95 }}>
                        <div style={{ fontFamily: "var(--font-data)", fontSize: "0.55rem", color: "var(--purple-glow)", letterSpacing: "0.08em" }}>POINTS</div>
                        <div style={{ fontFamily: "var(--font-data)", fontSize: "0.8rem", fontWeight: 700, color: "#fff" }}>
                          +100 <span style={{ fontSize: "0.6rem", color: "var(--outline)", fontWeight: 400 }}>Win</span>
                        </div>
                        <div style={{ fontFamily: "var(--font-data)", fontSize: "0.65rem", color: "var(--outline)" }}>
                          +15 <span style={{ fontSize: "0.55rem" }}>Part.</span>
                        </div>
                      </div>

                      {/* Prize pool */}
                      <div style={{ background: "rgba(0,238,252,0.04)", border: "1px solid rgba(0,238,252,0.1)", borderRadius: 6, padding: "6px 10px", textAlign: "center", minWidth: 90 }}>
                        <div style={{ fontFamily: "var(--font-data)", fontSize: "0.55rem", color: "var(--cyan-glow)", letterSpacing: "0.08em" }}>PRIZE POOL</div>
                        <div style={{ fontFamily: "var(--font-data)", fontSize: "0.85rem", fontWeight: 600, color: "var(--cyan-glow)" }}>{formatINR(t.prizePool)}</div>
                      </div>

                      {/* Entry Fee */}
                      <div style={{ background: "rgba(255,255,255,0.02)", border: "1px solid rgba(255,255,255,0.05)", borderRadius: 6, padding: "6px 10px", textAlign: "center", minWidth: 80 }}>
                        <div style={{ fontFamily: "var(--font-data)", fontSize: "0.55rem", color: "var(--outline)", letterSpacing: "0.08em" }}>ENTRY FEE</div>
                        <div style={{ fontFamily: "var(--font-data)", fontSize: "0.85rem", fontWeight: 600, color: t.entryFee === 0 ? "#4ade80" : "var(--outline)" }}>
                          {t.entryFee === 0 ? "FREE" : formatINR(t.entryFee)}
                        </div>
                      </div>
                    </div>
                  </div>
                </Link>
              </motion.div>
            ))}
          </motion.div>
        )}
      </div>
    </AppLayout>
  );
}
