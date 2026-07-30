"use client";
import { motion, AnimatePresence } from "motion/react";
import AppLayout from "@/components/layout/AppLayout";
import { MONTHLY_REWARDS, LEADERBOARD_POINTS_SYSTEM, formatINR } from "@/lib/config";
import { api } from "@/lib/api";
import { useLiveData } from "@/lib/useLiveData";
import { avatarUrl, daysUntilMonthEnd, getUserId } from "@/lib/utils";
import { Trophy, TrendingUp, TrendingDown, Minus, ChevronDown, ChevronUp, Users, Flame, Calendar, Crosshair, Zap } from "lucide-react";
import { useState } from "react";

export default function LeaderboardPage() {
  const [selectedGame, setSelectedGame] = useState<string>("CODM");
  const [expandedTeam, setExpandedTeam] = useState<number | null>(null);
  const { data: profile } = useLiveData(() => api.auth.getProfile(), { interval: 60000 });
  const { data: leaderboardData, loading, error } = useLiveData(
    () => api.leaderboard.getGlobal(),
    { interval: 30000 }
  );
  const myClanId = getUserId(profile?.clan);
  const leaderboard = (leaderboardData ?? []).map((item: any, idx: number) => {
    const user = item.user || {};
    const clan = user.clan || {};
    const rank = idx + 1;
    const wins = item.wins ?? user.stats?.wins ?? 0;
    const losses = item.losses ?? user.stats?.losses ?? 0;
    
    const name = clan.name || user.name || user.username || "Player";
    const tag = clan.tag || user.tag || "";
    const logo = clan.logo || user.avatar || "";
    const isMyTeam = myClanId && getUserId(clan) === myClanId;

    return {
      rank,
      name,
      tag,
      logo,
      isMyTeam,
      points: item.points ?? 0,
      wins,
      losses,
      game: item.game || user.primaryGame || "CODM",
      change: item.change || "+0",
      founded: clan.createdAt || user.createdAt || new Date().toISOString(),
      winStreak: clan.stats?.wins ? Math.max(0, Math.min(5, Math.floor(clan.stats.wins / 10))) : 0,
      avgKD: user.kd || 0,
      players: clan.members || []
    };
  });

  const toggleExpand = (rank: number) => {
    setExpandedTeam(prev => prev === rank ? null : rank);
  };

  const filteredLeaderboard = leaderboard.filter((p: any) => p.game === selectedGame);

  return (
    <AppLayout>
      <div style={{ maxWidth: 900 }}>
        <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} style={{ marginBottom: 20 }}>
          <h1 className="headline-lg" style={{ margin: 0, fontSize: "1.8rem" }}>
            Monthly Leaderboard
          </h1>
          <p style={{ color: "var(--on-surface-variant)", marginTop: 6, fontSize: "0.875rem" }}>
            Resets in <span style={{ color: "var(--purple-glow)", fontFamily: "var(--font-data)" }}>{daysUntilMonthEnd()}</span> · ELO/MMR system · Anti-farming active
          </p>
        </motion.div>

        {/* Reward cards */}
        <div style={{ display: "flex", gap: 12, marginBottom: 24, flexWrap: "wrap" }}>
          {MONTHLY_REWARDS.map((r, i) => (
            <div key={r.place} className="glass" style={{
              padding: "14px 18px",
              display: "flex", alignItems: "center", gap: 10,
              border: `1px solid ${["rgba(255,215,0,0.2)","rgba(192,192,192,0.15)","rgba(205,127,50,0.15)","rgba(255,255,255,0.05)","rgba(255,255,255,0.05)"][i]}`,
            }}>
              <span style={{ fontSize: "1.2rem" }}>{"🥇🥈🥉🏅🏅"[i]}</span>
              <div>
                <div style={{ fontFamily: "var(--font-data)", fontSize: "0.6rem", color: "var(--outline)" }}>#{r.place} PRIZE</div>
                <div style={{ fontFamily: "var(--font-data)", fontSize: "1rem", fontWeight: 700, color: "var(--cyan-glow)" }}>{formatINR(r.prize)}</div>
              </div>
            </div>
          ))}
        </div>

        {/* Game Selector Tabs */}
        <div style={{ display: "flex", gap: 8, flexWrap: "wrap", marginBottom: 24 }}>
          {["CODM", "BGMI", "Free Fire", "Valorant"].map((g) => (
            <button
              key={g}
              onClick={() => { setSelectedGame(g); setExpandedTeam(null); }}
              style={{
                padding: "6px 16px",
                borderRadius: 99,
                border: selectedGame === g ? "1px solid var(--purple)" : "1px solid rgba(255,255,255,0.08)",
                background: selectedGame === g ? "rgba(188,19,254,0.15)" : "transparent",
                color: selectedGame === g ? "var(--purple-glow)" : "var(--outline)",
                fontFamily: "var(--font-data)",
                fontSize: "0.75rem",
                fontWeight: 600,
                cursor: "pointer",
                transition: "all 0.2s",
                letterSpacing: "0.04em",
              }}
            >
              {g}
            </button>
          ))}
        </div>

        {/* Points System Panel */}
        <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.1 }}>
          <div className="glass" style={{ padding: "16px 20px", marginBottom: 24, borderColor: "rgba(188,19,254,0.15)" }}>
            <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 12 }}>
              <Zap size={16} color="var(--purple-glow)" />
              <span style={{ fontFamily: "var(--font-data)", fontSize: "0.7rem", color: "var(--purple-glow)", letterSpacing: "0.08em", fontWeight: 600 }}>
                POINTS SYSTEM
              </span>
            </div>
            <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
              {LEADERBOARD_POINTS_SYSTEM.map(p => (
                <div key={p.action} style={{
                  background: "rgba(255,255,255,0.03)",
                  border: "1px solid rgba(255,255,255,0.06)",
                  borderRadius: 8,
                  padding: "8px 14px",
                  display: "flex", alignItems: "center", gap: 8,
                  flex: "1 1 auto", minWidth: 150,
                }}>
                  <span style={{
                    fontFamily: "var(--font-data)", fontSize: "0.95rem",
                    fontWeight: 800, color: p.color,
                  }}>
                    +{p.points}
                  </span>
                  <span style={{ fontSize: "0.75rem", color: "var(--on-surface-variant)" }}>
                    {p.action}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </motion.div>

        {/* Table */}
        <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.2 }}>
          <div className="glass" style={{ overflow: "hidden" }}>
            <table className="arena-table" style={{ width: "100%" }}>
              <thead>
                <tr>
                  <th style={{ width: 80 }}>RANK</th>
                  <th>TEAM / CLAN</th>
                  <th>TAG</th>
                  <th>POINTS</th>
                  <th>WINS</th>
                  <th>LOSSES</th>
                  <th>WIN RATE</th>
                  <th>CHANGE</th>
                  <th style={{ width: 40 }}></th>
                </tr>
              </thead>
              <tbody>
                {filteredLeaderboard.map((p: any, i) => {
                  const isMyTeam = p.isMyTeam;
                  const winRate = p.wins + p.losses > 0 ? ((p.wins / (p.wins + p.losses)) * 100).toFixed(1) + "%" : "0.0%";
                  const isExpanded = expandedTeam === p.rank;
                  
                  const getRankDisplay = (rank: number) => {
                    if (rank === 1) {
                      return (
                        <span style={{
                          fontFamily: "var(--font-data)", fontSize: "0.8rem", fontWeight: 900,
                          color: "#ffd700", textShadow: "0 0 10px rgba(255,215,0,0.6)",
                          background: "rgba(255,215,0,0.1)", padding: "3px 8px",
                          borderRadius: 4, border: "1px solid rgba(255,215,0,0.3)"
                        }}>#1</span>
                      );
                    }
                    if (rank === 2) {
                      return (
                        <span style={{
                          fontFamily: "var(--font-data)", fontSize: "0.8rem", fontWeight: 800,
                          color: "#e2e2e2", textShadow: "0 0 8px rgba(226,226,226,0.5)",
                          background: "rgba(226,226,226,0.08)", padding: "3px 8px",
                          borderRadius: 4, border: "1px solid rgba(226,226,226,0.2)"
                        }}>#2</span>
                      );
                    }
                    if (rank === 3) {
                      return (
                        <span style={{
                          fontFamily: "var(--font-data)", fontSize: "0.8rem", fontWeight: 800,
                          color: "#cd7f32", textShadow: "0 0 8px rgba(205,127,50,0.5)",
                          background: "rgba(205,127,50,0.08)", padding: "3px 8px",
                          borderRadius: 4, border: "1px solid rgba(205,127,50,0.2)"
                        }}>#3</span>
                      );
                    }
                    return (
                      <span style={{ fontFamily: "var(--font-data)", fontSize: "0.8rem", color: "var(--outline)", fontWeight: 700, padding: "3px 8px" }}>
                        #{rank}
                      </span>
                    );
                  };

                  return (
                    <motion.tr
                      key={p.rank}
                      layout="position"
                      initial={{ opacity: 0, y: 15 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ type: "spring", stiffness: 350, damping: 25, delay: Math.min(i * 0.04, 0.3) }}
                      whileHover={{ 
                        backgroundColor: isMyTeam ? "rgba(188,19,254,0.08)" : "rgba(255,255,255,0.02)",
                        transition: { duration: 0.1 }
                      }}
                      style={{
                        background: isMyTeam ? "rgba(188,19,254,0.05)" : isExpanded ? "rgba(0,238,252,0.02)" : "transparent",
                        cursor: "pointer",
                      }}
                      onClick={() => toggleExpand(p.rank)}
                    >
                      <td>
                        <div style={{ display: "flex", alignItems: "center", height: 32 }}>
                          {getRankDisplay(p.rank)}
                        </div>
                      </td>
                      <td>
                        <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                          <img
                            src={p.logo && p.logo.startsWith("http") ? p.logo : avatarUrl(p.logo || p.name, isMyTeam ? "00eefc" : "bc13fe", 32)}
                            alt={p.name}
                            style={{ width: 28, height: 28, borderRadius: 6 }}
                          />
                          <span style={{ fontWeight: isMyTeam ? 700 : 400, color: isMyTeam ? "var(--purple-glow)" : "var(--on-surface)" }}>
                            {p.name} {isMyTeam && <span style={{ fontFamily: "var(--font-data)", fontSize: "0.6rem", color: "var(--outline)" }}>(your team)</span>}
                          </span>
                        </div>
                      </td>
                      <td><span style={{ fontFamily: "var(--font-data)", fontSize: "0.75rem", color: "var(--outline)" }}>{p.tag}</span></td>
                      <td>
                        <span style={{ fontFamily: "var(--font-data)", fontWeight: 600, color: "var(--cyan-glow)" }}>
                          {Number(p.points).toLocaleString("en-IN")}
                        </span>
                      </td>
                      <td><span style={{ fontFamily: "var(--font-data)", color: "var(--on-surface-variant)" }}>{p.wins}</span></td>
                      <td><span style={{ fontFamily: "var(--font-data)", color: "var(--on-surface-variant)" }}>{p.losses}</span></td>
                      <td><span style={{ fontFamily: "var(--font-data)", color: "var(--cyan-glow)" }}>{winRate}</span></td>
                      <td>
                        <div style={{ display: "flex", alignItems: "center", gap: 4 }}>
                          {p.change.startsWith("+") ? (
                            <TrendingUp size={12} color="#4ade80" />
                          ) : p.change.startsWith("-") ? (
                            <TrendingDown size={12} color="#f87171" />
                          ) : (
                            <Minus size={12} color="var(--outline)" />
                          )}
                          <span style={{
                            fontFamily: "var(--font-data)", fontSize: "0.75rem",
                            color: p.change.startsWith("+") ? "#4ade80" : p.change.startsWith("-") ? "#f87171" : "var(--outline)",
                          }}>{p.change}</span>
                        </div>
                      </td>
                      <td>
                        <motion.div
                          animate={{ rotate: isExpanded ? 180 : 0 }}
                          transition={{ duration: 0.2 }}
                        >
                          <ChevronDown size={14} color={isExpanded ? "var(--cyan)" : "var(--outline)"} />
                        </motion.div>
                      </td>
                    </motion.tr>
                  );
                })}
              </tbody>
            </table>

            {/* Expanded team panels (rendered outside the table for proper layout) */}
            {filteredLeaderboard.map((p: any) => {
              const isExpanded = expandedTeam === p.rank;
              if (!isExpanded) return null;

              const totalGames = p.wins + p.losses;
              const winRate = totalGames > 0 ? ((p.wins / totalGames) * 100).toFixed(1) : "0.0";

              return (
                <AnimatePresence key={`exp-${p.rank}`}>
                  <motion.div
                    initial={{ opacity: 0, height: 0 }}
                    animate={{ opacity: 1, height: "auto" }}
                    exit={{ opacity: 0, height: 0 }}
                    style={{
                      overflow: "hidden",
                      borderTop: "1px solid rgba(0,238,252,0.1)",
                      background: "rgba(0,238,252,0.02)",
                    }}
                  >
                    <div style={{ padding: "18px 24px" }}>
                      {/* Team stats row */}
                      <div style={{ display: "flex", gap: 16, flexWrap: "wrap", marginBottom: 16 }}>
                        <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
                          <Crosshair size={13} color="var(--cyan)" />
                          <span style={{ fontFamily: "var(--font-data)", fontSize: "0.7rem", color: "var(--outline)" }}>AVG K/D:</span>
                          <span style={{ fontFamily: "var(--font-data)", fontSize: "0.8rem", fontWeight: 700, color: "var(--cyan-glow)" }}>{p.avgKD}</span>
                        </div>
                        <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
                          <Flame size={13} color="#f87171" />
                          <span style={{ fontFamily: "var(--font-data)", fontSize: "0.7rem", color: "var(--outline)" }}>WIN STREAK:</span>
                          <span style={{ fontFamily: "var(--font-data)", fontSize: "0.8rem", fontWeight: 700, color: p.winStreak > 0 ? "#4ade80" : "var(--outline)" }}>{p.winStreak}</span>
                        </div>
                        <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
                          <Trophy size={13} color="#ffd700" />
                          <span style={{ fontFamily: "var(--font-data)", fontSize: "0.7rem", color: "var(--outline)" }}>TOTAL GAMES:</span>
                          <span style={{ fontFamily: "var(--font-data)", fontSize: "0.8rem", fontWeight: 700, color: "var(--on-surface-variant)" }}>{totalGames}</span>
                        </div>
                        <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
                          <Calendar size={13} color="var(--purple-glow)" />
                          <span style={{ fontFamily: "var(--font-data)", fontSize: "0.7rem", color: "var(--outline)" }}>FOUNDED:</span>
                          <span style={{ fontFamily: "var(--font-data)", fontSize: "0.8rem", fontWeight: 600, color: "var(--on-surface-variant)" }}>
                            {new Date(p.founded).toLocaleDateString("en-IN", { month: "short", year: "numeric" })}
                          </span>
                        </div>
                      </div>

                      {/* Players list */}
                      <div style={{ display: "flex", alignItems: "center", gap: 6, marginBottom: 10 }}>
                        <Users size={13} color="var(--purple-glow)" />
                        <span style={{ fontFamily: "var(--font-data)", fontSize: "0.65rem", color: "var(--purple-glow)", letterSpacing: "0.08em" }}>
                          ROSTER ({p.players?.length || 0} PLAYERS)
                        </span>
                      </div>
                      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(200px, 1fr))", gap: 8 }}>
                        {(p.players || []).map((player: any, pi: number) => (
                          <div key={pi} style={{
                            display: "flex", alignItems: "center", gap: 10,
                            background: "rgba(255,255,255,0.03)",
                            border: "1px solid rgba(255,255,255,0.06)",
                            borderRadius: 8,
                            padding: "8px 12px",
                          }}>
                            <img
                              src={`https://api.dicebear.com/7.x/initials/svg?seed=${encodeURIComponent(player.name)}&background=282a2b&color=e2e2e2&size=28&bold=true`}
                              alt={player.name}
                              style={{ width: 24, height: 24, borderRadius: 6 }}
                            />
                            <div style={{ flex: 1, minWidth: 0 }}>
                              <div style={{ fontSize: "0.8rem", fontWeight: 600, color: "var(--on-surface)" }}>
                                {player.name}
                                <span style={{ fontFamily: "var(--font-data)", fontSize: "0.6rem", color: "var(--outline)", marginLeft: 4 }}>{player.tag}</span>
                              </div>
                              <div style={{ display: "flex", gap: 8 }}>
                                <span style={{ fontFamily: "var(--font-data)", fontSize: "0.6rem", color: player.role === "Leader" ? "var(--purple-glow)" : "var(--outline)" }}>
                                  {player.role}
                                </span>
                                <span style={{ fontFamily: "var(--font-data)", fontSize: "0.6rem", color: "var(--cyan-glow)" }}>
                                  K/D: {player.kd}
                                </span>
                              </div>
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  </motion.div>
                </AnimatePresence>
              );
            })}
          </div>
        </motion.div>

        {/* Anti-farming note */}
        <div className="glass" style={{ marginTop: 20, padding: "14px 20px", borderColor: "rgba(0,238,252,0.12)" }}>
          <div style={{ display: "flex", gap: 10, alignItems: "flex-start" }}>
            <span style={{ color: "var(--cyan)" }}>ℹ</span>
            <div>
              <div style={{ fontFamily: "var(--font-data)", fontSize: "0.7rem", color: "var(--cyan-glow)", letterSpacing: "0.06em", marginBottom: 3 }}>
                ANTI-FARMING SYSTEM ACTIVE
              </div>
              <p style={{ fontSize: "0.8rem", color: "var(--on-surface-variant)", lineHeight: 1.5, margin: 0 }}>
                Max 2 games/day and 5 games/week against the same team for ELO points. Beating higher-ranked teams gives bonus points.
              </p>
            </div>
          </div>
        </div>
      </div>
    </AppLayout>
  );
}
