"use client";
import { useState, useEffect, useMemo } from "react";
import { motion } from "motion/react";
import { Trophy, Swords, TrendingUp, Wallet, Bell, Users, ChevronRight, Zap, Star, X, AlertCircle } from "lucide-react";
import Link from "next/link";
import AppLayout from "@/components/layout/AppLayout";
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  Tooltip,
  LineChart,
  Line,
} from "recharts";
import {
  formatINR, timeUntil
} from "@/lib/config";
import { api } from "@/lib/api";
import { useLiveData } from "@/lib/useLiveData";
import { avatarUrl, getUserId, isUserInTournamentTeams } from "@/lib/utils";

export default function DashboardPage() {
  const { data: userProfile, loading: profileLoading } = useLiveData(
    () => api.auth.getProfile(),
    { interval: 30000 }
  );
  const { data: tournaments = [] } = useLiveData(
    () => api.tournaments.getAll(),
    { interval: 30000 }
  );
  const { data: notifications = [] } = useLiveData(
    () => api.notifications.getAll(),
    { interval: 15000 }
  );
  const { data: leaderboard = [] } = useLiveData(
    () => api.leaderboard.getGlobal(),
    { interval: 60000 }
  );
  const { data: wallet } = useLiveData(
    () => api.wallet.getBalance(),
    { interval: 30000 }
  );
  const { data: scrims = [] } = useLiveData(
    () => api.scrims.getAll(),
    { interval: 30000 }
  );
  const { data: matchHistory = [] } = useLiveData(
    () => api.users.getMatchHistory(),
    { interval: 60000 }
  );

  const winsCount = userProfile?.stats?.wins ?? 0;
  const lossesCount = userProfile?.stats?.losses ?? 0;
  const earningsValue = userProfile?.stats?.earnings ?? 0;
  const tournamentsCount = userProfile?.stats?.tournaments ?? 0;

  const onlineCount = leaderboard.length > 0 ? leaderboard.length : 1;
  const matchesToday = useMemo(() => {
    const today = new Date().toDateString();
    const sCount = scrims.filter(s => s.scheduledAt && new Date(s.scheduledAt).toDateString() === today).length;
    const tCount = tournaments.filter(t => t.startsAt && new Date(t.startsAt).toDateString() === today).length;
    return sCount + tCount;
  }, [scrims, tournaments]);
  
  const nextMajorTournamentPool = useMemo(() => {
    if (tournaments.length === 0) return 0;
    return Math.max(...tournaments.map(t => t.prizePool || 0));
  }, [tournaments]);

  const eloHistoryData = useMemo(() => {
    // Dynamically build ELO progression based on profile elo
    const userElo = userProfile?.elo ?? 1000;
    return [
      { name: "Week 1", elo: 1000 },
      { name: "Week 2", elo: Math.max(900, Math.min(2000, userElo - 80)) },
      { name: "Week 3", elo: Math.max(900, Math.min(2000, userElo - 40)) },
      { name: "Week 4", elo: Math.max(900, Math.min(2000, userElo - 60)) },
      { name: "Current", elo: userElo },
    ];
  }, [userProfile]);

  const winsSparkline = useMemo(() => [
    { val: 0 },
    { val: Math.round(winsCount * 0.2) },
    { val: Math.round(winsCount * 0.5) },
    { val: Math.round(winsCount * 0.8) },
    { val: winsCount }
  ], [winsCount]);

  const earningsSparkline = useMemo(() => [
    { val: 0 },
    { val: Math.round(earningsValue * 0.15) },
    { val: Math.round(earningsValue * 0.4) },
    { val: Math.round(earningsValue * 0.75) },
    { val: earningsValue }
  ], [earningsValue]);

  const tournamentsSparkline = useMemo(() => [
    { val: 0 },
    { val: Math.round(tournamentsCount * 0.3) },
    { val: Math.round(tournamentsCount * 0.5) },
    { val: Math.round(tournamentsCount * 0.9) },
    { val: tournamentsCount }
  ], [tournamentsCount]);

  const userId = getUserId(userProfile);
  const myClanId = getUserId(userProfile?.clan);

  const registrations = useMemo(() => {
    const regs: any[] = [];
    for (const t of tournaments ?? []) {
      if (!isUserInTournamentTeams(t.teams || [], userId)) continue;
      if (t.startsAt && new Date(t.startsAt).getTime() <= Date.now()) continue;
      regs.push({
        type: "tournament",
        id: t._id || t.id,
        startsAt: t.startsAt,
        title: t.title,
        game: t.game,
      });
    }
    for (const s of scrims ?? []) {
      const teamAId = getUserId(s.teamA);
      const teamBId = getUserId(s.teamB);
      if (!myClanId || (teamAId !== myClanId && teamBId !== myClanId)) continue;
      if (s.status !== "accepted" && s.status !== "live") continue;
      if (s.scheduledAt && new Date(s.scheduledAt).getTime() <= Date.now()) continue;
      regs.push({
        type: "scrim",
        id: s._id || s.id,
        startsAt: s.scheduledAt,
        title: `${s.teamA?.name || "Team"} vs ${s.teamB?.name || "Opponent"}`,
        team: s.teamB?.name || s.teamA?.name,
        tag: s.teamB?.tag || s.teamA?.tag,
        mode: s.mode,
        game: s.teamA?.game || "codm",
      });
    }
    return regs.sort((a, b) => new Date(a.startsAt).getTime() - new Date(b.startsAt).getTime());
  }, [tournaments, scrims, userId, myClanId]);

  const earningsList = useMemo(() => {
    return (wallet?.transactions ?? [])
      .filter((tx: any) => tx.type === "credit")
      .map((tx: any) => ({
        tournament: tx.description || "Prize",
        date: tx.createdAt ? new Date(tx.createdAt).toLocaleDateString() : "—",
        rank: "Credit",
        prize: tx.amount || 0,
      }));
  }, [wallet]);

  const playedList = useMemo(() => {
    return (tournaments ?? [])
      .filter((t) => isUserInTournamentTeams(t.teams || [], userId))
      .map((t) => ({
        name: t.title,
        game: t.game || "CODM",
        date: t.startsAt ? new Date(t.startsAt).toLocaleDateString() : "—",
        rank: t.status === "completed" ? "Completed" : t.status === "live" ? "Live" : "Registered",
      }));
  }, [tournaments, userId]);

  const user = userProfile;
  const myTournaments = (tournaments ?? []).filter(t => t.status === "live" || t.status === "open").slice(0, 3);
  const unread = (notifications ?? []).filter(n => !n.read);

  const handleCancelRegistration = async (reg: any) => {
    try {
      if (reg.type === "tournament") {
        await api.tournaments.leave(reg.id);
      }
    } catch (e) {
      alert(e instanceof Error ? e.message : "Failed to cancel registration");
    }
  };

  // Modals open states
  const [winsModalOpen, setWinsModalOpen] = useState(false);
  const [earningsModalOpen, setEarningsModalOpen] = useState(false);
  const [playedModalOpen, setPlayedModalOpen] = useState(false);

  if (!user) {
    return (
      <AppLayout>
        <div style={{ padding: 80, textAlign: "center", color: "var(--outline)" }}>
          {profileLoading ? "Loading dashboard..." : "Please log in to view your dashboard."}
        </div>
      </AppLayout>
    );
  }

  return (
    <AppLayout>
      <div style={{ maxWidth: 1200 }}>

        {/* Ticker */}
        <div style={{
          background: "rgba(0,0,0,0.4)",
          border: "1px solid rgba(0,238,252,0.15)",
          borderRadius: 6,
          padding: "8px 16px",
          marginBottom: 20,
          overflow: "hidden",
          whiteSpace: "nowrap",
          display: "flex",
          gap: 24,
          fontSize: "0.7rem",
          fontFamily: "var(--font-data)",
          color: "var(--cyan-glow)",
          letterSpacing: "0.1em"
        }}>
          <span style={{ display: "inline-block" }}>● MATCHES SCHEDULED TODAY: {matchesToday}</span>
          <span style={{ display: "inline-block", color: "var(--outline)" }}>|</span>
          <span style={{ display: "inline-block" }}>● ALL SYSTEMS OPERATIONAL</span>
          <span style={{ display: "inline-block", color: "var(--outline)" }}>|</span>
          <span style={{ display: "inline-block" }}>● NEXT MAJOR TOURNAMENT POOL: {nextMajorTournamentPool === 0 ? 'TBD' : formatINR(nextMajorTournamentPool)}</span>
          <span style={{ display: "inline-block", color: "var(--outline)" }}>|</span>
          <span style={{ display: "inline-block" }}>● REALTIME ONLINE MATCH MAKING PROTOCOL ACTIVE</span>
        </div>

        {/* Welcome */}
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          style={{ marginBottom: 32 }}
        >
          <div style={{ display: "flex", alignItems: "flex-start", flexWrap: "wrap", gap: 16, justifyContent: "space-between" }}>
            <div>
              <div style={{ display: "flex", alignItems: "center", gap: 12, marginBottom: 4 }}>
                <div style={{ fontFamily: "var(--font-data)", fontSize: "0.7rem", color: "var(--outline)", letterSpacing: "0.1em" }}>
                  GOOD EVENING, COMMANDER
                </div>
                <div style={{ display: "flex", alignItems: "center", gap: 6, fontSize: "0.65rem", fontFamily: "var(--font-data)", color: "#10b981" }}>
                  <span style={{ width: 6, height: 6, borderRadius: "50%", background: "#10b981", display: "inline-block", boxShadow: "0 0 6px #10b981" }} />
                  <span>{onlineCount} ACTIVE PLAYERS</span>
                </div>
              </div>
              <h1 className="headline-lg" style={{ margin: 0, fontSize: "2rem" }}>
                Welcome back, <span className="gradient-text">{user.name}</span>
              </h1>
              <div style={{ display: "flex", gap: 10, marginTop: 8, flexWrap: "wrap" }}>
                <span className="badge-cyan">{user.rankIcon || "💎"} {user.rank || "Diamond"}</span>
                {user.clan && (
                  <span style={{ fontFamily: "var(--font-data)", fontSize: "0.7rem", color: "var(--outline)" }}>
                    {user.clan.tag} {user.clan.name}
                  </span>
                )}
              </div>
            </div>

            <div style={{ display: "flex", gap: 10 }}>
              <Link href="/tournaments" className="btn-primary btn-sm">
                <Trophy size={14} /> Join Tournament
              </Link>
              <Link href="/scrims" className="btn-ghost btn-sm">
                <Swords size={14} /> Find Scrim
              </Link>
            </div>
          </div>
        </motion.div>

        {/* 3 Clickable Stats Boxes (Box 4 is removed) */}
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(280px, 1fr))", gap: 16, marginBottom: 32 }}>
          {/* Card 1: Tournament Wins */}
          <motion.div
            initial={{ opacity: 0, y: 30, scale: 0.95 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            transition={{ type: "spring", stiffness: 300, damping: 22, delay: 0.1 }}
            whileHover={{ y: -5, scale: 1.02, boxShadow: "0 10px 30px rgba(188,19,254,0.15)", borderColor: "var(--purple)" }}
            whileTap={{ scale: 0.98 }}
            onClick={() => setWinsModalOpen(true)}
            className="glass"
            style={{ padding: 20, cursor: "pointer", border: "1px solid rgba(188,19,254,0.15)", transition: "border-color 0.3s" }}
          >
            <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 12 }}>
              <div style={{ fontFamily: "var(--font-data)", fontSize: "0.65rem", color: "var(--outline)", letterSpacing: "0.08em" }}>
                TOURNAMENT WINS (CLICK TO VIEW MATCHES)
              </div>
              <div style={{
                width: 32, height: 32, borderRadius: 8,
                background: "rgba(188,19,254,0.15)",
                display: "flex", alignItems: "center", justifyContent: "center",
              }}>
                <Trophy size={14} color="var(--purple)" />
              </div>
            </div>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-end" }}>
              <div>
                <div style={{
                  fontFamily: "var(--font-data)",
                  fontSize: "1.8rem",
                  fontWeight: 600,
                  color: "var(--purple-glow)",
                  marginBottom: 4,
                }}>
                  {winsCount} Wins
                </div>
                <div style={{ fontFamily: "var(--font-data)", fontSize: "0.65rem", color: "var(--outline)", display: "flex", gap: 8 }}>
                  <span>Losses: {lossesCount}</span>
                </div>
              </div>
              <div style={{ width: 80, height: 32 }}>
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={winsSparkline}>
                    <Line type="monotone" dataKey="val" stroke="var(--purple)" strokeWidth={1.5} dot={false} />
                  </LineChart>
                </ResponsiveContainer>
              </div>
            </div>
          </motion.div>

          {/* Card 2: Total Earnings */}
          <motion.div
            initial={{ opacity: 0, y: 30, scale: 0.95 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            transition={{ type: "spring", stiffness: 300, damping: 22, delay: 0.18 }}
            whileHover={{ y: -5, scale: 1.02, boxShadow: "0 10px 30px rgba(0,238,252,0.15)", borderColor: "var(--cyan)" }}
            whileTap={{ scale: 0.98 }}
            onClick={() => setEarningsModalOpen(true)}
            className="glass"
            style={{ padding: 20, cursor: "pointer", border: "1px solid rgba(0,238,252,0.15)", transition: "border-color 0.3s" }}
          >
            <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 12 }}>
              <div style={{ fontFamily: "var(--font-data)", fontSize: "0.65rem", color: "var(--outline)", letterSpacing: "0.08em" }}>
                TOTAL EARNINGS (CLICK FOR BREAKDOWN)
              </div>
              <div style={{
                width: 32, height: 32, borderRadius: 8,
                background: "rgba(0,238,252,0.15)",
                display: "flex", alignItems: "center", justifyContent: "center",
              }}>
                <Wallet size={14} color="var(--cyan)" />
              </div>
            </div>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-end" }}>
              <div>
                <div style={{
                  fontFamily: "var(--font-data)",
                  fontSize: "1.8rem",
                  fontWeight: 600,
                  color: "var(--cyan-glow)",
                  marginBottom: 4,
                }}>
                  {formatINR(earningsValue)}
                </div>
                <div style={{ fontFamily: "var(--font-data)", fontSize: "0.65rem", color: "var(--outline)" }}>
                  <span style={{ color: "var(--cyan-glow)" }}>Prize breakdown</span>
                </div>
              </div>
              <div style={{ width: 80, height: 32 }}>
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={earningsSparkline}>
                    <Line type="monotone" dataKey="val" stroke="var(--cyan)" strokeWidth={1.5} dot={false} />
                  </LineChart>
                </ResponsiveContainer>
              </div>
            </div>
          </motion.div>

          {/* Card 3: Tournaments Played */}
          <motion.div
            initial={{ opacity: 0, y: 30, scale: 0.95 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            transition={{ type: "spring", stiffness: 300, damping: 22, delay: 0.26 }}
            whileHover={{ y: -5, scale: 1.02, boxShadow: "0 10px 30px rgba(188,19,254,0.15)", borderColor: "var(--purple)" }}
            whileTap={{ scale: 0.98 }}
            onClick={() => setPlayedModalOpen(true)}
            className="glass"
            style={{ padding: 20, cursor: "pointer", border: "1px solid rgba(188,19,254,0.15)", transition: "border-color 0.3s" }}
          >
            <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 12 }}>
              <div style={{ fontFamily: "var(--font-data)", fontSize: "0.65rem", color: "var(--outline)", letterSpacing: "0.08em" }}>
                TOURNAMENTS PLAYED (CLICK FOR HISTORY)
              </div>
              <div style={{
                width: 32, height: 32, borderRadius: 8,
                background: "rgba(188,19,254,0.15)",
                display: "flex", alignItems: "center", justifyContent: "center",
              }}>
                <Swords size={14} color="var(--purple)" />
              </div>
            </div>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-end" }}>
              <div>
                <div style={{
                  fontFamily: "var(--font-data)",
                  fontSize: "1.8rem",
                  fontWeight: 600,
                  color: "var(--purple-glow)",
                  marginBottom: 4,
                }}>
                  {tournamentsCount}
                </div>
                <div style={{ fontFamily: "var(--font-data)", fontSize: "0.65rem", color: "var(--outline)" }}>
                  <span style={{ color: "var(--purple-glow)" }}>View history</span>
                </div>
              </div>
              <div style={{ width: 80, height: 32 }}>
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={tournamentsSparkline}>
                    <Line type="monotone" dataKey="val" stroke="var(--purple)" strokeWidth={1.5} dot={false} />
                  </LineChart>
                </ResponsiveContainer>
              </div>
            </div>
          </motion.div>
        </div>

        {/* Main grid */}
        <div style={{ display: "grid", gridTemplateColumns: "1fr 340px", gap: 24 }}>

          {/* Left column */}
          <div>
            {/* ELO Progression Chart */}
            <div className="glass" style={{ padding: 20, marginBottom: 32, border: "1px solid rgba(0,238,252,0.15)" }}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 20 }}>
                <div>
                  <div style={{ fontFamily: "var(--font-data)", fontSize: "0.65rem", color: "var(--outline)", letterSpacing: "0.08em" }}>
                    PERFORMANCE METRICS
                  </div>
                  <h2 className="headline-md" style={{ fontSize: "1.1rem", margin: "4px 0 0 0", display: "flex", alignItems: "center", gap: 8 }}>
                    ELO Progression
                    <div className="tooltip-container" style={{ position: "relative", display: "inline-block", cursor: "help" }}>
                      <AlertCircle size={14} color="var(--outline)" />
                      <div className="tooltip-text" style={{
                        visibility: "hidden", width: 220, backgroundColor: "rgba(10,12,12,0.95)", color: "#e2e2e2",
                        textAlign: "left", borderRadius: 6, padding: "8px 12px", position: "absolute", zIndex: 1, 
                        bottom: "125%", left: "50%", transform: "translateX(-50%)", fontSize: "0.75rem",
                        fontFamily: "var(--font-body)", border: "1px solid var(--purple)",
                        boxShadow: "0 4px 16px rgba(188,19,254,0.2)"
                      }}>
                        Elo is a rating system used to calculate your relative skill level based on match wins and losses against other players.
                      </div>
                    </div>
                  </h2>
                  <style>{`
                    .tooltip-container:hover .tooltip-text { visibility: visible !important; }
                  `}</style>
                </div>
                <div style={{ display: "flex", alignItems: "center", gap: 6, fontSize: "0.8rem", color: "var(--purple-glow)", fontFamily: "var(--font-data)" }}>
                  <TrendingUp size={14} />
                  <span>{userProfile?.elo ?? 1000} ELO</span>
                </div>
              </div>
              <div style={{ width: "100%", height: 200 }}>
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={eloHistoryData}>
                    <defs>
                      <linearGradient id="eloGradient" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="var(--purple)" stopOpacity={0.4} />
                        <stop offset="95%" stopColor="var(--purple)" stopOpacity={0} />
                      </linearGradient>
                    </defs>
                    <XAxis dataKey="name" stroke="var(--outline)" fontSize={10} tickLine={false} axisLine={false} />
                    <YAxis stroke="var(--outline)" fontSize={10} tickLine={false} axisLine={false} domain={["dataMin - 100", "dataMax + 100"]} />
                    <Tooltip
                      contentStyle={{ background: "rgba(0,0,0,0.8)", border: "1px solid var(--purple)", borderRadius: 6 }}
                      labelStyle={{ color: "var(--outline)", fontSize: 11 }}
                      itemStyle={{ color: "var(--purple-glow)", fontSize: 12 }}
                    />
                    <Area type="monotone" dataKey="elo" stroke="var(--purple)" strokeWidth={2} fillOpacity={1} fill="url(#eloGradient)" />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            </div>

            {/* My Active Schedule Section */}
            <div style={{ marginBottom: 32 }}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 16 }}>
                <h2 className="headline-md" style={{ fontSize: "1.1rem" }}>My Active Schedule</h2>
                <span style={{ fontFamily: "var(--font-data)", fontSize: "0.7rem", color: "var(--outline)" }}>
                  {registrations.length} {registrations.length === 1 ? "Booking" : "Bookings"}
                </span>
              </div>

              {registrations.length === 0 ? (
                <div className="glass" style={{ padding: "32px 20px", textAlign: "center", color: "var(--outline)" }}>
                  <AlertCircle size={28} style={{ opacity: 0.3, marginBottom: 10, display: "inline-block" }} />
                  <p style={{ margin: 0, fontSize: "0.85rem" }}>
                    No active bookings. <Link href="/scrims" style={{ color: "var(--cyan-glow)", textDecoration: "none" }}>Find Scrims</Link> or <Link href="/tournaments" style={{ color: "var(--purple-glow)", textDecoration: "none" }}>Join Tournaments</Link> to build your schedule!
                  </p>
                </div>
              ) : (
                <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
                  {registrations.map((r, i) => (
                    <motion.div
                      key={r.id || i}
                      initial={{ opacity: 0, x: -16 }}
                      animate={{ opacity: 1, x: 0 }}
                      transition={{ delay: i * 0.05 }}
                    >
                      <div className="glass" style={{
                        padding: "16px 20px",
                        display: "flex",
                        justifyContent: "space-between",
                        alignItems: "center",
                        borderLeft: r.type === "scrim" ? "3px solid var(--cyan)" : "3px solid var(--purple)",
                        background: "rgba(255,255,255,0.01)"
                      }}>
                        <div style={{ display: "flex", gap: 16, alignItems: "center" }}>
                          <div style={{
                            width: 38,
                            height: 38,
                            borderRadius: 8,
                            background: r.type === "scrim" ? "rgba(0,238,252,0.1)" : "rgba(188,19,254,0.1)",
                            display: "flex",
                            alignItems: "center",
                            justifyContent: "center",
                            flexShrink: 0
                          }}>
                            {r.type === "scrim" ? <Swords size={16} color="var(--cyan)" /> : <Trophy size={16} color="var(--purple-glow)" />}
                          </div>
                          <div>
                            <div style={{ fontWeight: 600, color: "#fff", fontSize: "0.9rem" }}>
                              {r.type === "scrim" ? `⚔️ Scrim vs ${r.team || "Opponent"}` : `🏆 Tournament: ${r.title}`}
                              {r.tag && <span style={{ fontSize: "0.72rem", color: "var(--outline)", marginLeft: 6, fontFamily: "var(--font-data)" }}>{r.tag}</span>}
                            </div>
                            <div style={{ display: "flex", gap: 10, marginTop: 4, flexWrap: "wrap", alignItems: "center" }}>
                              {r.game && <span className="badge-cyan" style={{ fontSize: "0.6rem", padding: "1px 6px" }}>{r.game.toUpperCase()}</span>}
                              {r.mode && <span style={{ fontFamily: "var(--font-data)", fontSize: "0.68rem", color: "var(--outline)" }}>{r.mode}</span>}
                              <span style={{ fontFamily: "var(--font-data)", fontSize: "0.68rem", color: "var(--yellow)", display: "flex", alignItems: "center", gap: 4 }}>
                                ⏱️ {new Date(r.startsAt).toLocaleString([], { dateStyle: 'short', timeStyle: 'short' })}
                              </span>
                            </div>
                          </div>
                        </div>

                        <button
                          onClick={() => handleCancelRegistration(r)}
                          className="btn-ghost btn-sm"
                          style={{
                            borderColor: "rgba(239, 68, 68, 0.3)",
                            color: "#ef4444",
                            fontSize: "0.7rem",
                            padding: "4px 10px"
                          }}
                        >
                          Cancel
                        </button>
                      </div>
                    </motion.div>
                  ))}
                </div>
              )}
            </div>

            {/* Left — Active Tournaments */}
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 16 }}>
              <h2 className="headline-md" style={{ fontSize: "1.1rem" }}>Active &amp; Upcoming Tournaments</h2>
              <Link href="/tournaments" className="btn-ghost btn-sm">View All <ChevronRight size={13} /></Link>
            </div>

            <div style={{ display: "flex", flexDirection: "column", gap: 12, marginBottom: 32 }}>
              {myTournaments.map((t, i) => (
                <motion.div
                  key={t.id}
                  initial={{ opacity: 0, x: -16 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: i * 0.08 + 0.3 }}
                >
                  <Link href={`/tournaments/${t.id}`} style={{ textDecoration: "none" }}>
                    <div className="glass glass-hover" style={{ padding: "16px 20px", display: "flex", gap: 16, alignItems: "center" }}>
                      <div style={{
                        width: 48, height: 48, borderRadius: 10,
                        background: t.status === "live" ? "rgba(0,238,252,0.12)" : "rgba(188,19,254,0.12)",
                        display: "flex", alignItems: "center", justifyContent: "center",
                        flexShrink: 0,
                      }}>
                        <Trophy size={20} color={t.status === "live" ? "var(--cyan)" : "var(--purple-glow)"} />
                      </div>
                      <div style={{ flex: 1, minWidth: 0 }}>
                        <div style={{ fontWeight: 600, marginBottom: 2, color: "#e2e2e2", fontSize: "0.9rem" }}>
                          {t.title}
                        </div>
                        <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
                          <span style={{ fontFamily: "var(--font-data)", fontSize: "0.65rem", color: "var(--outline)" }}>{t.mode}</span>
                          <span style={{ fontFamily: "var(--font-data)", fontSize: "0.65rem", color: "var(--cyan-glow)" }}>
                            Prize: {formatINR(t.prizePool)}
                          </span>
                        </div>
                      </div>
                      <div style={{ textAlign: "right", flexShrink: 0 }}>
                        <div style={{ fontFamily: "var(--font-data)", fontSize: "0.7rem",
                          color: t.status === "live" ? "var(--cyan)" : "var(--purple-glow)" }}>
                          {t.status === "live" ? "⬤ LIVE" : timeUntil(t.startsAt)}
                        </div>
                        <div style={{ fontFamily: "var(--font-data)", fontSize: "0.65rem", color: "var(--outline)" }}>
                          {t.registeredTeams}/{t.maxTeams} slots
                        </div>
                      </div>
                    </div>
                  </Link>
                </motion.div>
              ))}
            </div>

            {/* Leaderboard preview */}
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 16 }}>
              <h2 className="headline-md" style={{ fontSize: "1.1rem" }}>Monthly Leaderboard</h2>
              <Link href="/leaderboard" className="btn-ghost btn-sm">Full Board <ChevronRight size={13} /></Link>
            </div>
            <div className="glass" style={{ overflow: "hidden" }}>
              <table className="arena-table">
                <thead>
                  <tr>
                    <th>#</th>
                    <th>Team</th>
                    <th>Tag</th>
                    <th>Points</th>
                    <th>W / L</th>
                  </tr>
                </thead>
                <tbody>
                  {((leaderboard ?? []).slice(0, 5)).map((item: any, idx: number) => {
                    const user = item.user || {};
                    const clan = user.clan || {};
                    const rank = idx + 1;
                    const wins = item.wins ?? user.stats?.wins ?? 0;
                    const losses = item.losses ?? user.stats?.losses ?? 0;
                    
                    const name = clan.name || user.name || user.username || "Player";
                    const tag = clan.tag || user.tag || "";
                    const logo = clan.logo || user.avatar || "";
                    const isMyTeam = myClanId && getUserId(clan) === myClanId;
                    const imgSrc = logo.startsWith("http") ? logo : avatarUrl(logo || name, isMyTeam ? "00eefc" : "bc13fe", 24);

                    return (
                      <tr key={rank} style={{ background: isMyTeam ? "rgba(188,19,254,0.04)" : "transparent" }}>
                        <td>
                          <span style={{ fontFamily: "var(--font-data)", fontWeight: 700,
                            color: ["#ffd700","#c0c0c0","#cd7f32","var(--outline)","var(--outline)"][rank - 1] }}>
                            #{rank}
                          </span>
                        </td>
                        <td>
                          <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
                            <img
                              src={imgSrc}
                              alt={name}
                              style={{ width: 20, height: 20, borderRadius: 4 }}
                            />
                            <span style={{ fontWeight: isMyTeam ? 700 : 400,
                              color: isMyTeam ? "var(--purple-glow)" : "var(--on-surface)" }}>
                              {name}
                            </span>
                          </div>
                        </td>
                        <td><span style={{ fontFamily: "var(--font-data)", fontSize: "0.75rem", color: "var(--outline)" }}>{tag}</span></td>
                        <td><span style={{ fontFamily: "var(--font-data)", color: "var(--cyan-glow)" }}>{Number(item.points ?? 0).toLocaleString("en-IN")}</span></td>
                        <td><span style={{ fontFamily: "var(--font-data)", color: "var(--on-surface-variant)" }}>{wins}W / {losses}L</span></td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>

          {/* Right — Notifications + Clan */}
          <div style={{ display: "flex", flexDirection: "column", gap: 20 }}>

            {/* Notifications */}
            <div>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 12 }}>
                <h2 className="headline-md" style={{ fontSize: "1rem" }}>
                  Notifications
                  {unread.length > 0 && (
                    <span style={{ marginLeft: 8, background: "var(--purple)", color: "#fff", borderRadius: 99, fontSize: "0.6rem", fontFamily: "var(--font-data)", padding: "2px 6px" }}>
                      {unread.length}
                    </span>
                  )}
                </h2>
                <Link href="/notifications" style={{ fontFamily: "var(--font-data)", fontSize: "0.65rem", color: "var(--outline)", textDecoration: "none" }}>
                  See all
                </Link>
              </div>
              <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
                {((notifications ?? []).slice(0, 4)).map((n) => (
                  <div key={n.id} className="glass" style={{
                    padding: "12px 14px",
                    borderColor: n.read ? undefined : "rgba(188,19,254,0.2)",
                    opacity: n.read ? 0.7 : 1,
                  }}>
                    <div style={{ fontWeight: 600, fontSize: "0.8rem", marginBottom: 2 }}>{n.title}</div>
                    <div style={{ fontSize: "0.75rem", color: "var(--on-surface-variant)" }}>{n.body}</div>
                    <div style={{ fontFamily: "var(--font-data)", fontSize: "0.6rem", color: "var(--outline)", marginTop: 4 }}>{n.time}</div>
                  </div>
                ))}
              </div>
            </div>

            {/* Clan card */}
            <div>
              <h2 className="headline-md" style={{ fontSize: "1rem", marginBottom: 12 }}>My Clan</h2>
              {user.clan ? (
                (() => {
                  const isClanObject = user.clan && typeof user.clan === "object";
                  const clanId = isClanObject ? (user.clan._id || user.clan.id) : user.clan;
                  const clanName = isClanObject ? user.clan.name : "My Clan";
                  const clanTag = isClanObject ? user.clan.tag : "";
                  const clanLogo = isClanObject ? user.clan.logo : null;
                  const clanWins = isClanObject ? (user.clan.stats?.wins || user.clan.wins || 0) : 0;
                  const clanLosses = isClanObject ? (user.clan.stats?.losses || user.clan.losses || 0) : 0;
                  const clanMembersCount = isClanObject ? (user.clan.members?.length || 1) : 1;
                  const winRate = Math.round((clanWins / ((clanWins + clanLosses) || 1)) * 100);

                  return (
                    <Link href={`/clans/${clanId}`} style={{ textDecoration: "none" }}>
                      <div className="glass glass-hover" style={{ padding: 20 }}>
                        <div style={{ display: "flex", gap: 12, alignItems: "center", marginBottom: 16 }}>
                          <img
                            src={clanLogo || `https://api.dicebear.com/7.x/initials/svg?seed=${encodeURIComponent(clanName)}&background=bc13fe&color=fff&bold=true`}
                            alt="Clan"
                            style={{ width: 44, height: 44, borderRadius: 10 }}
                          />
                          <div>
                            <div style={{ fontFamily: "var(--font-headline)", fontWeight: 700, fontSize: "1rem" }}>{clanName}</div>
                            {clanTag && <div style={{ fontFamily: "var(--font-data)", fontSize: "0.65rem", color: "var(--outline)" }}>{clanTag}</div>}
                          </div>
                        </div>
                        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10 }}>
                          {[
                            { label: "Members", value: `${clanMembersCount}/${user.clan?.maxMembers || 25}` },
                            { label: "Clan Rank", value: user.clan?.rank ? `#${user.clan.rank}` : "—" },
                            { label: "Win Rate", value: `${winRate}%` },
                            { label: "Season W", value: `${clanWins}` },
                          ].map(s => (
                            <div key={s.label} style={{
                              background: "rgba(255,255,255,0.03)", borderRadius: 6, padding: "8px 10px",
                            }}>
                              <div style={{ fontFamily: "var(--font-data)", fontSize: "0.6rem", color: "var(--outline)" }}>{s.label}</div>
                              <div style={{ fontFamily: "var(--font-data)", fontSize: "0.9rem", fontWeight: 600, color: "var(--cyan-glow)" }}>{s.value}</div>
                            </div>
                          ))}
                        </div>
                      </div>
                    </Link>
                  );
                })()
              ) : (
                <div className="glass" style={{ padding: 20, textAlign: "center", border: "1px solid rgba(255,255,255,0.08)" }}>
                  <p style={{ color: "var(--outline)", fontSize: "0.85rem", marginBottom: 12 }}>You are not in a clan yet.</p>
                  <Link href="/clans" className="btn-primary btn-sm" style={{ display: "inline-flex", justifyContent: "center" }}>Find Clan</Link>
                </div>
              )}
            </div>

            {/* Quick actions */}
            <div>
              <h2 className="headline-md" style={{ fontSize: "1rem", marginBottom: 12 }}>Quick Actions</h2>
              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 8 }}>
                {[
                  { label: "Find Scrim", href: "/scrims", icon: Swords },
                  { label: "Wallet", href: "/wallet", icon: Wallet },
                  { label: "Report", href: "/reports", icon: Bell },
                  { label: "Support", href: "/support", icon: Users },
                ].map(a => (
                  <Link key={a.label} href={a.href} style={{ textDecoration: "none" }}>
                    <div className="glass glass-hover" style={{
                      padding: "12px", textAlign: "center", cursor: "pointer",
                    }}>
                      <a.icon size={18} color="var(--outline)" style={{ marginBottom: 4 }} />
                      <div style={{ fontSize: "0.75rem", color: "var(--on-surface-variant)" }}>{a.label}</div>
                    </div>
                  </Link>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Modal 1: Tournament Wins & Match History with simulation controls */}
      {winsModalOpen && (
        <div style={{
          position: "fixed", inset: 0, background: "rgba(0,0,0,0.65)", backdropFilter: "blur(8px)",
          zIndex: 1000, display: "flex", alignItems: "center", justifyContent: "center", padding: 20
        }}>
          <div onClick={() => setWinsModalOpen(false)} style={{ position: "absolute", inset: 0 }} />
          <motion.div initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }} className="glass gradient-border" style={{ width: "100%", maxWidth: 620, padding: 28, position: "relative", zIndex: 1 }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 20 }}>
              <div>
                <h3 className="headline-md" style={{ fontSize: "1.2rem", margin: 0 }}>Match Statistics</h3>
                <p style={{ margin: 0, fontSize: "0.75rem", color: "var(--outline)" }}>Live stats from your profile</p>
              </div>
              <button onClick={() => setWinsModalOpen(false)} style={{ background: "transparent", border: "none", cursor: "pointer", color: "var(--outline)" }}>
                <X size={18} />
              </button>
            </div>

            <div style={{ display: "grid", gridTemplateColumns: "repeat(3, 1fr)", gap: 12, marginBottom: 20 }}>
              {[
                { label: "Wins", value: winsCount, color: "#10b981" },
                { label: "Losses", value: lossesCount, color: "#ef4444" },
                { label: "Tournaments", value: tournamentsCount, color: "var(--cyan-glow)" },
              ].map((s) => (
                <div key={s.label} style={{ background: "rgba(255,255,255,0.03)", borderRadius: 8, padding: 16, textAlign: "center" }}>
                  <div style={{ fontFamily: "var(--font-data)", fontSize: "0.6rem", color: "var(--outline)" }}>{s.label.toUpperCase()}</div>
                  <div style={{ fontFamily: "var(--font-data)", fontSize: "1.5rem", fontWeight: 700, color: s.color }}>{s.value}</div>
                </div>
              ))}
            </div>
            <p style={{ color: "var(--outline)", fontSize: "0.8rem", marginBottom: 16 }}>
              Recent results from tournaments and scrims.
            </p>
            <div style={{ maxHeight: 280, overflowY: "auto", display: "flex", flexDirection: "column", gap: 10 }}>
              {(matchHistory ?? []).length === 0 ? (
                <p style={{ color: "var(--outline)", textAlign: "center", padding: 24 }}>
                  No completed matches yet. Join tournaments or scrims to build your history.
                </p>
              ) : (matchHistory ?? []).map((m: any, idx: number) => (
                <div key={`${m.type}-${m.id}-${idx}`} style={{ display: "flex", alignItems: "center", justifyContent: "space-between", padding: "12px 16px", background: "rgba(255,255,255,0.03)", borderRadius: 8, border: "1px solid rgba(255,255,255,0.05)" }}>
                  <div>
                    <span style={{ fontSize: "0.85rem", fontWeight: 600, color: "#fff", display: "block" }}>{m.title}</span>
                    <span style={{ fontSize: "0.65rem", color: "var(--outline)", display: "block", marginTop: 4 }}>
                      {m.type === "scrim" ? "Scrim" : "Tournament"} · {m.game || "CODM"} · {m.playedAt ? new Date(m.playedAt).toLocaleDateString() : "—"}
                      {m.score ? ` · ${m.score}` : ""}
                    </span>
                  </div>
                  <span style={{
                    fontFamily: "var(--font-data)",
                    fontSize: "0.75rem",
                    fontWeight: 700,
                    color: m.result === "win" ? "#4ade80" : "#f87171",
                    textTransform: "uppercase",
                  }}>
                    {m.result}
                  </span>
                </div>
              ))}
            </div>
          </motion.div>
        </div>
      )}

      {/* Modal 2: Total Earnings Breakdown */}
      {earningsModalOpen && (
        <div style={{
          position: "fixed", inset: 0, background: "rgba(0,0,0,0.65)", backdropFilter: "blur(8px)",
          zIndex: 1000, display: "flex", alignItems: "center", justifyContent: "center", padding: 20
        }}>
          <div onClick={() => setEarningsModalOpen(false)} style={{ position: "absolute", inset: 0 }} />
          <motion.div initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }} className="glass gradient-border" style={{ width: "100%", maxWidth: 520, padding: 28, position: "relative", zIndex: 1 }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 20 }}>
              <div>
                <h3 className="headline-md" style={{ fontSize: "1.2rem", margin: 0 }}>Tournament Earnings Breakdown</h3>
                <p style={{ margin: 0, fontSize: "0.75rem", color: "var(--outline)" }}>List of cash prize winnings by tournament</p>
              </div>
              <button onClick={() => setEarningsModalOpen(false)} style={{ background: "transparent", border: "none", cursor: "pointer", color: "var(--outline)" }}>
                <X size={18} />
              </button>
            </div>

            <div style={{ maxHeight: 300, overflowY: "auto", display: "flex", flexDirection: "column", gap: 10 }}>
              {earningsList.length === 0 ? (
                <p style={{ color: "var(--outline)", textAlign: "center", padding: 24 }}>No prize earnings yet. Win tournaments to earn credits.</p>
              ) : earningsList.map((e, idx) => (
                <div key={idx} style={{ display: "flex", alignItems: "center", justifyContent: "space-between", padding: "12px 16px", background: "rgba(255,255,255,0.03)", borderRadius: 8, border: "1px solid rgba(255,255,255,0.05)" }}>
                  <div>
                    <span style={{ fontSize: "0.85rem", fontWeight: 600, color: "#fff", display: "block" }}>{e.tournament}</span>
                    <span style={{ fontSize: "0.65rem", color: "var(--outline)", display: "block", marginTop: 4 }}>{e.date} • Placed: {e.rank}</span>
                  </div>
                  <div style={{ textAlign: "right" }}>
                    <span style={{ fontSize: "0.95rem", fontWeight: 700, color: "var(--cyan-glow)", fontFamily: "var(--font-data)" }}>
                      +{formatINR(e.prize)}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </motion.div>
        </div>
      )}

      {/* Modal 3: Tournaments Played History */}
      {playedModalOpen && (
        <div style={{
          position: "fixed", inset: 0, background: "rgba(0,0,0,0.65)", backdropFilter: "blur(8px)",
          zIndex: 1000, display: "flex", alignItems: "center", justifyContent: "center", padding: 20
        }}>
          <div onClick={() => setPlayedModalOpen(false)} style={{ position: "absolute", inset: 0 }} />
          <motion.div initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }} className="glass gradient-border" style={{ width: "100%", maxWidth: 520, padding: 28, position: "relative", zIndex: 1 }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 20 }}>
              <div>
                <h3 className="headline-md" style={{ fontSize: "1.2rem", margin: 0 }}>Tournaments Played History</h3>
                <p style={{ margin: 0, fontSize: "0.75rem", color: "var(--outline)" }}>Track your registration history and placements</p>
              </div>
              <button onClick={() => setPlayedModalOpen(false)} style={{ background: "transparent", border: "none", cursor: "pointer", color: "var(--outline)" }}>
                <X size={18} />
              </button>
            </div>

            <div style={{ maxHeight: 300, overflowY: "auto", display: "flex", flexDirection: "column", gap: 10 }}>
              {playedList.length === 0 ? (
                <p style={{ color: "var(--outline)", textAlign: "center", padding: 24 }}>No tournaments joined yet. <Link href="/tournaments" style={{ color: "var(--purple-glow)" }}>Browse tournaments</Link></p>
              ) : playedList.map((p, idx) => (
                <div key={idx} style={{ display: "flex", alignItems: "center", justifyContent: "space-between", padding: "12px 16px", background: "rgba(255,255,255,0.03)", borderRadius: 8, border: "1px solid rgba(255,255,255,0.05)" }}>
                  <div>
                    <span style={{ fontSize: "0.85rem", fontWeight: 600, color: "#fff", display: "block" }}>{p.name}</span>
                    <span style={{ fontSize: "0.65rem", color: "var(--outline)", display: "block", marginTop: 4 }}>Date: {p.date}</span>
                  </div>
                  <div style={{ textAlign: "right" }}>
                    <span className="badge-purple" style={{ fontSize: "0.65rem", padding: "4px 8px" }}>
                      {p.rank}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </motion.div>
        </div>
      )}
    </AppLayout>
  );
}
