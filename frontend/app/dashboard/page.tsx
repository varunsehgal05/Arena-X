"use client";
export const dynamic = "force-dynamic";
import { useState, useEffect, useMemo } from "react";
import { useRouter } from "next/navigation";
import { motion, AnimatePresence } from "motion/react";
import { Trophy, Swords, TrendingUp, Wallet, Bell, Users, ChevronRight, Zap, Star, X, AlertCircle, Command, Keyboard, Calendar, IndianRupee, Server, Clock, Shield, BellRing, Flag, Headset } from "lucide-react";
import Link from "next/link";
import { useHotkeys } from "@/lib/useHotkeys";
import AppLayout from "@/components/layout/AppLayout";
import VirtualizedLeaderboard from "@/components/VirtualizedLeaderboard";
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
  const router = useRouter();
  const [helpModalOpen, setHelpModalOpen] = useState(false);
  const [winsModalOpen, setWinsModalOpen] = useState(false);
  const [earningsModalOpen, setEarningsModalOpen] = useState(false);
  const [playedModalOpen, setPlayedModalOpen] = useState(false);
  const { data: userProfile, loading: profileLoading } = useLiveData(
    () => api.auth.getProfile(),
    { interval: 30000 }
  );
  const user = userProfile || {};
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
    const userElo = userProfile?.elo ?? 1000;
    if (!userProfile?.stats?.tournaments && !userProfile?.stats?.wins && !userProfile?.stats?.losses) {
      return [
        { name: "Initial", elo: userElo },
        { name: "Current", elo: userElo },
      ];
    }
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

  // Keyboard shortcuts system
  useHotkeys({
    "t": () => {
      router.push("/tournaments");
    },
    "c": () => {
      router.push("/clans");
    },
    "/": (e) => {
      if (!(e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement)) {
        e.preventDefault();
        router.push("/search");
      }
    },
    "?": () => {
      setHelpModalOpen(true);
    },
  }, !!userProfile);

  const handleCancelRegistration = async (r: any) => {
    if (confirm(`Abort booking for ${r.title}?`)) {
      try {
        if (r.type === "scrim") {
          await api.scrims.decline(r.id);
        } else {
          await api.tournaments.leave(r.id);
        }
      } catch (err: any) {
        alert(err.message || "Failed to abort booking");
      }
    }
  };

  const unread = useMemo(() => (notifications ?? []).filter((n: any) => !n.read), [notifications]);

  const earningsList = useMemo(() => {
    return (userProfile?.earningsBreakdown || []).map((e: any) => ({
      tournament: e.title || "Tournament Prize",
      prize: e.prize || 0,
      date: new Date(e.date || Date.now()).toLocaleDateString(),
    }));
  }, [userProfile]);

  const playedList = useMemo(() => {
    return (tournaments || []).filter((t: any) => isUserInTournamentTeams(t.teams || [], userId)).map((t: any) => ({
      name: t.title,
      game: t.game,
      rank: t.status === "live" ? "Live" : "Completed",
      date: new Date(t.startsAt || Date.now()).toLocaleDateString(),
    }));
  }, [tournaments, userId]);

  return (
    <AppLayout>
      <div style={{ maxWidth: 1440, margin: "0 auto", padding: "0 24px" }}>

        {/* Ticker Banner */}
        <div className="flex items-center gap-4 mb-8">
          <motion.span
            initial={{ opacity: 0, x: -20 }} animate={{ opacity: 1, x: 0 }}
            className="bg-primary-container/20 border border-primary-container/50 text-primary-container shadow-[0_0_15px_rgba(92,221,165,0.3)] text-[10px] font-bold px-3 py-1 uppercase tracking-widest rounded-full"
          >
            &gt; SYSTEM_STATUS: ONLINE
          </motion.span>
          <div className="flex items-center gap-6 overflow-hidden mt-1 opacity-80">
            <div className="flex items-center gap-2 text-on-surface text-[10px] font-bold uppercase tracking-widest hidden md:flex">
              <Calendar size={14} className="text-primary-container animate-pulse" />
              <span>MATCHES SCHEDULED: {matchesToday}</span>
            </div>
            <div className="flex items-center gap-2 text-on-surface text-[10px] font-bold uppercase tracking-widest">
              <IndianRupee size={14} className="text-primary-container" />
              <span>NEXT MAJOR POOL: {nextMajorTournamentPool === 0 ? 'TBD' : formatINR(nextMajorTournamentPool)}</span>
            </div>
            <div className="flex items-center gap-2 text-on-surface text-[10px] font-bold uppercase tracking-widest hidden md:flex">
              <Server size={14} className="text-primary-container" />
              <span>REALTIME MATCHMAKING</span>
            </div>
          </div>
        </div>

        {/* Welcome Section */}
        <motion.div
          initial={{ opacity: 0, y: 16, filter: "blur(10px)" }}
          animate={{ opacity: 1, y: 0, filter: "blur(0px)" }}
          transition={{ duration: 0.8, ease: "easeOut" }}
          className="mb-10 relative"
        >
          {/* 21st.dev style subtle ambient glowing orb */}
          <div className="absolute top-1/2 left-[10%] -translate-y-1/2 w-[50vw] max-w-[600px] h-[300px] bg-primary-container/15 blur-[120px] rounded-full pointer-events-none -z-10 mix-blend-screen"></div>

          <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-6 relative z-10">
            <div>
              <div className="flex items-center gap-4 mb-2">
                <div className="text-on-surface font-label-md text-[10px] uppercase tracking-widest">
                  GOOD EVENING, COMMANDER
                </div>
                <div className="flex items-center gap-2 text-[10px] font-bold uppercase tracking-widest text-primary-container">
                  <span className="w-2 h-2 rounded-full bg-primary-container animate-pulse"></span>
                  {onlineCount} ACTIVE PLAYERS
                </div>
              </div>
              <h1 className="font-display-xl text-headline-lg uppercase text-white m-0 leading-none">
                Welcome back, <span className="text-gradient">{user.name}</span>
              </h1>
              <div className="flex gap-4 mt-4">
                <span className="border border-primary-container text-primary-container px-3 py-1 text-xs font-bold uppercase tracking-widest flex items-center gap-2">
                  {user.rankIcon || "💎"} {user.rank || "Diamond"}
                </span>
                {user.clan && (
                  <span className="border border-white/20 text-white px-3 py-1 text-xs font-bold uppercase tracking-widest">
                    {user.clan.tag} {user.clan.name}
                  </span>
                )}
              </div>
            </div>
            <div className="flex gap-4">
              <Link href="/tournaments" className="btn-primary font-bold px-6 py-3 uppercase tracking-widest text-sm flex items-center gap-2">
                <Trophy size={16} /> Join Tournament
              </Link>
              <Link href="/scrims" className="btn-secondary font-bold px-6 py-3 uppercase tracking-widest text-sm flex items-center gap-2">
                <Swords size={16} /> Find Scrim
              </Link>
            </div>
          </div>
        </motion.div>

        {/* Stats Grid */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-12">
          {/* Wins */}
          <motion.div
            initial={{ opacity: 0, y: 30 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 }}
            onClick={() => setWinsModalOpen(true)}
            className="glass-card p-6 cursor-pointer group flex flex-col justify-between h-[160px]"
          >
            <div className="flex justify-between items-start">
              <div className="text-on-surface font-label-md text-[10px] uppercase tracking-widest">Tournament Wins</div>
              <Trophy size={16} className="text-primary-container opacity-50 group-hover:opacity-100 transition-opacity" />
            </div>
            <div className="flex justify-between items-end">
              <div>
                <div className="font-stats-number text-[40px] text-white leading-none mb-1">{winsCount}</div>
                <div className="text-xs text-on-surface uppercase tracking-widest">Losses: {lossesCount}</div>
              </div>
              <div className="w-24 h-12">
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={winsSparkline}>
                    <Line type="monotone" dataKey="val" stroke="#5cdda5" strokeWidth={2} dot={false} />
                  </LineChart>
                </ResponsiveContainer>
              </div>
            </div>
          </motion.div>

          {/* Earnings */}
          <motion.div
            initial={{ opacity: 0, y: 30 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.2 }}
            onClick={() => setEarningsModalOpen(true)}
            className="glass-card p-6 cursor-pointer group flex flex-col justify-between h-[160px]"
          >
            <div className="flex justify-between items-start">
              <div className="text-on-surface font-label-md text-[10px] uppercase tracking-widest">Total Earnings</div>
              <Wallet size={16} className="text-primary-container opacity-50 group-hover:opacity-100 transition-opacity" />
            </div>
            <div className="flex justify-between items-end">
              <div>
                <div className="font-stats-number text-[40px] text-primary-container leading-none mb-1">{formatINR(earningsValue)}</div>
                <div className="text-xs text-on-surface uppercase tracking-widest">Prize Breakdown</div>
              </div>
              <div className="w-24 h-12">
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={earningsSparkline}>
                    <Line type="monotone" dataKey="val" stroke="#5cdda5" strokeWidth={2} dot={false} />
                  </LineChart>
                </ResponsiveContainer>
              </div>
            </div>
          </motion.div>

          {/* Tournaments */}
          <motion.div
            initial={{ opacity: 0, y: 30 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.3 }}
            onClick={() => setPlayedModalOpen(true)}
            className="glass-card p-6 cursor-pointer group flex flex-col justify-between h-[160px]"
          >
            <div className="flex justify-between items-start">
              <div className="text-on-surface font-label-md text-[10px] uppercase tracking-widest">Tournaments Played</div>
              <Swords size={16} className="text-primary-container opacity-50 group-hover:opacity-100 transition-opacity" />
            </div>
            <div className="flex justify-between items-end">
              <div>
                <div className="font-stats-number text-[40px] text-white leading-none mb-1">{tournamentsCount}</div>
                <div className="text-xs text-on-surface uppercase tracking-widest">View History</div>
              </div>
              <div className="w-24 h-12">
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={tournamentsSparkline}>
                    <Line type="monotone" dataKey="val" stroke="#5cdda5" strokeWidth={2} dot={false} />
                  </LineChart>
                </ResponsiveContainer>
              </div>
            </div>
          </motion.div>
        </div>

        {/* Main Grid: Left Column (Charts, Schedules, Tournaments) + Right Column (Notifications, Clan) */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">

          {/* Left Column */}
          <div className="lg:col-span-8 flex flex-col gap-12">

            {/* ELO Chart */}
            <section>
              <div className="flex justify-between items-end mb-6">
                <div>
                  <div className="flex items-center gap-2 text-primary-container font-label-md mb-2 uppercase tracking-widest">
                    <span className="w-6 h-[2px] bg-primary-container"></span>
                    PERFORMANCE METRICS
                  </div>
                  <h2 className="font-headline-lg text-[24px] uppercase flex items-center gap-2 m-0">
                    ELO Progression
                  </h2>
                </div>
                <div className="flex items-center gap-2 font-bold text-primary-container uppercase tracking-widest text-sm">
                  <TrendingUp size={16} /> {userProfile?.elo ?? 1000} ELO
                </div>
              </div>
              <div className="glass-card p-6 h-[280px]">
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={eloHistoryData}>
                    <defs>
                      <linearGradient id="eloGradient" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="#5cdda5" stopOpacity={0.3} />
                        <stop offset="95%" stopColor="#5cdda5" stopOpacity={0} />
                      </linearGradient>
                    </defs>
                    <XAxis dataKey="name" stroke="var(--color-on-surface-variant)" fontSize={10} tickLine={false} axisLine={false} />
                    <YAxis stroke="var(--color-on-surface-variant)" fontSize={10} tickLine={false} axisLine={false} domain={["dataMin - 100", "dataMax + 100"]} />
                    <Tooltip
                      contentStyle={{ background: "#121212", border: "1px solid rgba(255,255,255,0.1)", borderRadius: 0 }}
                      labelStyle={{ color: "var(--color-on-surface)", fontSize: 11, textTransform: "uppercase" }}
                      itemStyle={{ color: "#5cdda5", fontSize: 14, fontWeight: "bold" }}
                    />
                    <Area type="monotone" dataKey="elo" stroke="#5cdda5" strokeWidth={2} fillOpacity={1} fill="url(#eloGradient)" />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            </section>

            {/* Active Schedule */}
            <section>
              <div className="flex justify-between items-end mb-6">
                <div>
                  <h2 className="font-headline-lg text-[24px] uppercase m-0">My Active Schedule</h2>
                </div>
                <span className="text-on-surface font-label-md text-xs uppercase tracking-widest">
                  {registrations.length} Bookings
                </span>
              </div>

              {registrations.length === 0 ? (
                <div className="glass-card p-12 text-center text-on-surface-variant">
                  <AlertCircle size={32} className="mx-auto mb-4 opacity-50" />
                  <p className="uppercase tracking-widest text-sm mb-4">No active bookings found.</p>
                  <div className="flex justify-center gap-4">
                    <Link href="/scrims" className="text-primary-container hover:underline">Find Scrims</Link>
                    <span className="opacity-30">|</span>
                    <Link href="/tournaments" className="text-white hover:underline">Join Tournaments</Link>
                  </div>
                </div>
              ) : (
                <div className="flex flex-col gap-4">
                  {registrations.map((r, i) => (
                    <motion.div key={r.id || i} initial={{ opacity: 0, x: -16 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: i * 0.05 }}>
                      <div className="bg-surface-container border border-white/20 hover:border-primary-container transition-colors p-5 flex justify-between items-center group">
                        <div className="flex items-center gap-6">
                          <div className="w-12 h-12 bg-black border border-white/20 flex items-center justify-center text-white shrink-0 group-hover:border-primary-container transition-colors">
                            {r.type === "scrim" ? <Swords size={20} className="text-primary-container" /> : <Trophy size={20} className="text-white" />}
                          </div>
                          <div>
                            <div className="font-bold uppercase text-lg mb-1 text-white flex items-center gap-2">
                              {r.type === "scrim" ? `SCRIM VS ${r.team || "OPPONENT"}` : `${r.title}`}
                              {r.tag && <span className="text-xs text-on-surface border border-white/20 px-2 py-0.5 ml-2">{r.tag}</span>}
                            </div>
                            <div className="flex gap-4 text-xs font-bold uppercase tracking-widest text-on-surface">
                              {r.game && <span className="text-primary-container">{r.game}</span>}
                              {r.mode && <span>{r.mode}</span>}
                              <span className="flex items-center gap-1"><Clock size={14} className="opacity-70" /> {new Date(r.startsAt).toLocaleString([], { dateStyle: 'short', timeStyle: 'short' })}</span>
                            </div>
                          </div>
                        </div>
                        <button onClick={() => handleCancelRegistration(r)} className="border border-red-500/30 text-red-500 hover:bg-red-500 hover:text-black transition-colors px-4 py-2 text-[10px] font-bold uppercase tracking-widest">
                          Abort
                        </button>
                      </div>
                    </motion.div>
                  ))}
                </div>
              )}
            </section>

            {/* Active & Upcoming Tournaments */}
            <section>
              <div className="flex justify-between items-end mb-6">
                <div>
                  <h2 className="font-headline-lg text-[24px] uppercase m-0">Live &amp; Upcoming Events</h2>
                </div>
                <Link href="/tournaments" className="flex items-center gap-1 text-primary-container hover:text-white transition-colors font-bold uppercase tracking-widest text-xs">
                  View All <ChevronRight size={14} />
                </Link>
              </div>

              <div className="flex flex-col gap-4">
                {(tournaments ?? []).slice(0, 5).map((t: any, i: number) => (
                  <motion.div key={t.id || t._id || i} initial={{ opacity: 0, x: -16 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: i * 0.08 }}>
                    <Link href={`/tournaments/${t.id}`}>
                      <div className="bg-surface-container border border-white/20 hover:border-primary-container transition-colors p-5 flex justify-between items-center group">
                        <div className="flex items-center gap-6">
                          <div className="w-12 h-12 bg-black border border-white/20 flex items-center justify-center text-white shrink-0 group-hover:border-primary-container transition-colors relative">
                            {t.status === 'live' && <span className="absolute -top-1 -right-1 w-3 h-3 bg-red-500 rounded-full animate-pulse border-2 border-black"></span>}
                            <Trophy size={20} className={t.status === 'live' ? 'text-primary-container' : 'text-white'} />
                          </div>
                          <div>
                            <div className="font-bold uppercase text-lg mb-1 text-white">{t.title}</div>
                            <div className="flex gap-4 text-xs font-bold uppercase tracking-widest text-on-surface">
                              <span>{t.mode}</span>
                              <span className="text-primary-container">POOL: {formatINR(t.prizePool)}</span>
                            </div>
                          </div>
                        </div>
                        <div className="text-right">
                          <div className={`font-bold uppercase tracking-widest text-sm mb-1 ${t.status === 'live' ? 'text-primary-container' : 'text-white'}`}>
                            {t.status === "live" ? "LIVE NOW" : timeUntil(t.startsAt)}
                          </div>
                          <div className="text-[10px] text-on-surface uppercase tracking-widest">
                            {t.registeredTeams}/{t.maxTeams} ENROLLED
                          </div>
                        </div>
                      </div>
                    </Link>
                  </motion.div>
                ))}
              </div>
            </section>

            {/* Leaderboard */}
            <section>
              <div className="flex justify-between items-end mb-6">
                <div>
                  <h2 className="font-headline-lg text-[24px] uppercase m-0">Global Top 5</h2>
                </div>
                <Link href="/leaderboard" className="flex items-center gap-1 text-primary-container hover:text-white transition-colors font-bold uppercase tracking-widest text-xs">
                  Full Board <ChevronRight size={14} />
                </Link>
              </div>
              <VirtualizedLeaderboard
                leaderboard={leaderboard}
                myClanId={myClanId}
                getUserId={getUserId}
                avatarUrl={avatarUrl}
                maxRows={5}
              />
            </section>

          </div>

          {/* Right Column */}
          <div className="lg:col-span-4 flex flex-col gap-12">

            {/* My Clan */}
            <section>
              <h2 className="font-headline-lg text-[20px] uppercase mb-6 flex items-center gap-2">
                <Shield className="text-primary-container" size={24} />
                Active Clan
              </h2>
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
                    <Link href={`/clans/${clanId}`}>
                      <div className="bg-surface-container border border-white/20 hover:border-primary-container transition-colors p-6 group">
                        <div className="flex items-center gap-4 mb-6 pb-6 border-b border-white/10">
                          <div className="w-16 h-16 bg-black border border-white/20 overflow-hidden group-hover:border-primary-container transition-colors">
                            <img src={clanLogo || `https://api.dicebear.com/7.x/initials/svg?seed=${encodeURIComponent(clanName)}&background=121212&color=5cdda5&bold=true`} alt="Clan" className="w-full h-full object-cover" />
                          </div>
                          <div>
                            <div className="font-bold uppercase text-xl text-white">{clanName}</div>
                            {clanTag && <div className="text-xs text-on-surface uppercase tracking-widest">{clanTag} | Global Elite</div>}
                          </div>
                        </div>
                        <div className="grid grid-cols-2 gap-4">
                          {[
                            { label: "Roster", value: `${clanMembersCount}/${user.clan?.maxMembers || 25}` },
                            { label: "Global Rank", value: user.clan?.rank ? `#${user.clan.rank}` : "UNRANKED" },
                            { label: "Win Rate", value: `${winRate}%` },
                            { label: "Season Wins", value: `${clanWins}` },
                          ].map(s => (
                            <div key={s.label} className="bg-black/30 border border-white/5 p-3">
                              <div className="text-[9px] uppercase tracking-widest text-on-surface mb-1">{s.label}</div>
                              <div className="font-stats-number text-lg text-primary-container">{s.value}</div>
                            </div>
                          ))}
                        </div>
                      </div>
                    </Link>
                  );
                })()
              ) : (
                <div className="glass-card p-8 text-center">
                  <p className="text-sm uppercase tracking-widest text-on-surface mb-6">You are not deployed with a clan.</p>
                  <Link href="/clans" className="btn-primary w-full block py-3 text-center font-bold uppercase tracking-widest text-sm">Find a Clan</Link>
                </div>
              )}
            </section>

            {/* Notifications */}
            <section>
              <div className="flex justify-between items-end mb-6">
                <h2 className="font-headline-lg text-[20px] uppercase flex items-center gap-2 m-0">
                  <BellRing className="text-primary-container" size={24} />
                  Alerts
                  {unread.length > 0 && (
                    <span className="bg-primary-container text-black px-2 py-0.5 text-[10px] font-bold rounded-sm animate-pulse">
                      {unread.length} NEW
                    </span>
                  )}
                </h2>
                <Link href="/notifications" className="text-xs font-bold uppercase tracking-widest text-on-surface hover:text-white transition-colors">
                  All
                </Link>
              </div>
              <div className="flex flex-col gap-3">
                {((notifications ?? []).slice(0, 4)).map((n) => (
                  <div key={n.id} className={`bg-surface-container border p-4 transition-colors ${n.read ? 'border-white/10 opacity-70' : 'border-primary-container'}`}>
                    <div className={`font-bold text-sm uppercase mb-1 ${n.read ? 'text-white' : 'text-primary-container'}`}>{n.title}</div>
                    <div className="text-xs text-on-surface mb-3 leading-relaxed">{n.body}</div>
                    <div className="text-[9px] font-bold uppercase tracking-widest text-on-surface-variant flex items-center gap-1 mt-1">
                      <Clock size={12} /> {n.time}
                    </div>
                  </div>
                ))}
              </div>
            </section>

            {/* Quick Actions (21st.dev style Cards) */}
            <section>
              <h2 className="font-headline-lg text-[20px] uppercase mb-6 flex items-center gap-2">
                <Zap className="text-primary-container" size={24} />
                Quick Launch
              </h2>
              <div className="grid grid-cols-2 gap-3">
                {[
                  { label: "Find Scrim", href: "/scrims", Icon: Swords },
                  { label: "Wallet", href: "/wallet", Icon: Wallet },
                  { label: "Report", href: "/reports", Icon: Flag },
                  { label: "Support", href: "/support", Icon: Headset },
                ].map((a, i) => (
                  <Link key={a.label} href={a.href}>
                    <motion.div
                      initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.1 }}
                      className="bg-black/40 backdrop-blur-md border border-white/5 hover:border-primary-container/40 p-5 text-center group h-[110px] flex flex-col justify-center items-center rounded-2xl relative overflow-hidden transition-all duration-300 transform hover:-translate-y-1 hover:shadow-[0_8px_30px_rgba(92,221,165,0.15)]"
                    >
                      {/* React.bits style hover glow spotlight */}
                      <div className="absolute inset-0 bg-gradient-to-br from-primary-container/0 to-primary-container/5 opacity-0 group-hover:opacity-100 transition-opacity duration-300"></div>
                      <a.Icon size={24} className="text-on-surface group-hover:text-primary-container mb-3 transition-colors relative z-10" />
                      <div className="text-[10px] font-bold uppercase tracking-widest text-white group-hover:text-primary-container transition-colors relative z-10">
                        {a.label}
                      </div>
                    </motion.div>
                  </Link>
                ))}
              </div>
            </section>

          </div>
        </div>
      </div>

      {/* Modals */}
      <AnimatePresence>
        {winsModalOpen && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="fixed inset-0 bg-black/80 backdrop-blur-sm z-[100] flex items-center justify-center p-4">
            <div className="absolute inset-0" onClick={() => setWinsModalOpen(false)}></div>
            <motion.div initial={{ scale: 0.95 }} animate={{ scale: 1 }} exit={{ scale: 0.95 }} className="bg-surface-card border-t-2 border-primary-container w-full max-w-2xl relative z-10">
              <div className="flex justify-between items-center p-6 border-b border-white/10">
                <div>
                  <h3 className="font-headline-lg text-[24px] uppercase text-white m-0">Combat Record</h3>
                  <div className="text-[10px] uppercase tracking-widest text-primary-container">Live Intelligence</div>
                </div>
                <button onClick={() => setWinsModalOpen(false)} className="text-on-surface hover:text-white transition-colors"><X size={20} /></button>
              </div>
              <div className="p-6">
                <div className="grid grid-cols-3 gap-4 mb-6">
                  <div className="bg-black/30 border border-white/10 p-4 text-center">
                    <div className="text-[10px] uppercase tracking-widest text-on-surface mb-2">Victories</div>
                    <div className="font-stats-number text-2xl text-primary-container">{winsCount}</div>
                  </div>
                  <div className="bg-black/30 border border-white/10 p-4 text-center">
                    <div className="text-[10px] uppercase tracking-widest text-on-surface mb-2">Defeats</div>
                    <div className="font-stats-number text-2xl text-red-500">{lossesCount}</div>
                  </div>
                  <div className="bg-black/30 border border-white/10 p-4 text-center">
                    <div className="text-[10px] uppercase tracking-widest text-on-surface mb-2">Deployments</div>
                    <div className="font-stats-number text-2xl text-white">{tournamentsCount}</div>
                  </div>
                </div>
                <div className="max-h-[300px] overflow-y-auto pr-2">
                  <table className="w-full text-left text-sm">
                    <thead className="bg-black/50 border-b border-white/10 uppercase tracking-widest text-[10px] text-on-surface">
                      <tr>
                        <th className="p-3">Mission</th>
                        <th className="p-3">Sector</th>
                        <th className="p-3">Outcome</th>
                      </tr>
                    </thead>
                    <tbody>
                      {matchHistory.length === 0 ? (
                        <tr><td colSpan={3} className="p-4 text-center text-on-surface-variant text-xs uppercase">No combat data found</td></tr>
                      ) : (
                        matchHistory.map((m: any, idx: number) => (
                          <tr key={idx} className="border-b border-white/5">
                            <td className="p-3 font-bold uppercase text-white text-xs">{m.name}</td>
                            <td className="p-3 text-[10px] uppercase tracking-widest text-on-surface">{m.game || 'CODM'}</td>
                            <td className="p-3 text-xs font-bold uppercase">
                              {m.result === 'Win' ? <span className="text-primary-container">VICTORY</span> : <span className="text-red-500">DEFEAT</span>}
                            </td>
                          </tr>
                        ))
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
            </motion.div>
          </motion.div>
        )}

        {earningsModalOpen && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="fixed inset-0 bg-black/80 backdrop-blur-sm z-[100] flex items-center justify-center p-4">
            <div className="absolute inset-0" onClick={() => setEarningsModalOpen(false)}></div>
            <motion.div initial={{ scale: 0.95 }} animate={{ scale: 1 }} exit={{ scale: 0.95 }} className="bg-surface-card border-t-2 border-primary-container w-full max-w-2xl relative z-10">
              <div className="flex justify-between items-center p-6 border-b border-white/10">
                <div>
                  <h3 className="font-headline-lg text-[24px] uppercase text-white m-0">Financial Ledger</h3>
                  <div className="text-[10px] uppercase tracking-widest text-primary-container">Prize Acquisitions</div>
                </div>
                <button onClick={() => setEarningsModalOpen(false)} className="text-on-surface hover:text-white transition-colors"><X size={20} /></button>
              </div>
              <div className="p-6">
                <div className="bg-black/30 border border-white/10 p-6 text-center mb-6">
                  <div className="text-[10px] uppercase tracking-widest text-on-surface mb-2">Total Yield</div>
                  <div className="font-stats-number text-4xl text-primary-container">{formatINR(earningsValue)}</div>
                </div>
                <div className="max-h-[300px] overflow-y-auto pr-2">
                  <table className="w-full text-left text-sm">
                    <thead className="bg-black/50 border-b border-white/10 uppercase tracking-widest text-[10px] text-on-surface">
                      <tr>
                        <th className="p-3">Source</th>
                        <th className="p-3">Date</th>
                        <th className="p-3 text-right">Yield</th>
                      </tr>
                    </thead>
                    <tbody>
                      {earningsList.length === 0 ? (
                        <tr><td colSpan={3} className="p-4 text-center text-on-surface-variant text-xs uppercase">No transaction data found</td></tr>
                      ) : (
                        earningsList.map((e: any, idx: number) => (
                          <tr key={idx} className="border-b border-white/5">
                            <td className="p-3 font-bold uppercase text-white text-xs">{e.tournament}</td>
                            <td className="p-3 text-[10px] uppercase tracking-widest text-on-surface">{e.date}</td>
                            <td className="p-3 text-right font-stats-number text-sm text-primary-container">+{formatINR(e.prize)}</td>
                          </tr>
                        ))
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
            </motion.div>
          </motion.div>
        )}

        {playedModalOpen && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="fixed inset-0 bg-black/80 backdrop-blur-sm z-[100] flex items-center justify-center p-4">
            <div className="absolute inset-0" onClick={() => setPlayedModalOpen(false)}></div>
            <motion.div initial={{ scale: 0.95 }} animate={{ scale: 1 }} exit={{ scale: 0.95 }} className="bg-surface-card border-t-2 border-primary-container w-full max-w-2xl relative z-10">
              <div className="flex justify-between items-center p-6 border-b border-white/10">
                <div>
                  <h3 className="font-headline-lg text-[24px] uppercase text-white m-0">Deployment Log</h3>
                  <div className="text-[10px] uppercase tracking-widest text-primary-container">Tournament History</div>
                </div>
                <button onClick={() => setPlayedModalOpen(false)} className="text-on-surface hover:text-white transition-colors"><X size={20} /></button>
              </div>
              <div className="p-6">
                <div className="max-h-[400px] overflow-y-auto pr-2">
                  <table className="w-full text-left text-sm">
                    <thead className="bg-black/50 border-b border-white/10 uppercase tracking-widest text-[10px] text-on-surface">
                      <tr>
                        <th className="p-3">Mission</th>
                        <th className="p-3">Sector</th>
                        <th className="p-3">Status</th>
                        <th className="p-3">Timestamp</th>
                      </tr>
                    </thead>
                    <tbody>
                      {playedList.length === 0 ? (
                        <tr><td colSpan={4} className="p-4 text-center text-on-surface-variant text-xs uppercase">No deployment data found</td></tr>
                      ) : (
                        playedList.map((p: any, idx: number) => (
                          <tr key={idx} className="border-b border-white/5">
                            <td className="p-3 font-bold uppercase text-white text-xs">{p.name}</td>
                            <td className="p-3 text-[10px] uppercase tracking-widest text-on-surface">{p.game}</td>
                            <td className="p-3 text-xs font-bold uppercase">
                              <span className={p.rank === 'Live' ? 'text-primary-container' : 'text-on-surface-variant'}>{p.rank}</span>
                            </td>
                            <td className="p-3 text-[10px] uppercase tracking-widest text-on-surface">{p.date}</td>
                          </tr>
                        ))
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Help Modal */}
      <AnimatePresence>
        {helpModalOpen && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="fixed inset-0 bg-black/80 backdrop-blur-sm z-[100] flex items-center justify-center p-4">
            <div className="absolute inset-0" onClick={() => setHelpModalOpen(false)}></div>
            <motion.div initial={{ scale: 0.95 }} animate={{ scale: 1 }} exit={{ scale: 0.95 }} className="bg-surface-card border-t-2 border-primary-container w-full max-w-2xl relative z-10">
              <div className="flex justify-between items-center p-6 border-b border-white/10">
                <div>
                  <h3 className="font-headline-lg text-[24px] uppercase text-white m-0">Keyboard Shortcuts</h3>
                  <div className="text-[10px] uppercase tracking-widest text-primary-container">Quick Reference</div>
                </div>
                <button onClick={() => setHelpModalOpen(false)} className="text-on-surface hover:text-white transition-colors"><X size={20} /></button>
              </div>
              <div className="p-6">
                <div className="space-y-4 text-sm">
                  <div className="flex items-center gap-3">
                    <span className="w-8 h-8 bg-primary-container flex items-center justify-center rounded-full text-white">
                      T
                    </span>
                    <span>Go to Tournaments</span>
                  </div>
                  <div className="flex items-center gap-3">
                    <span className="w-8 h-8 bg-primary-container flex items-center justify-center rounded-full text-white">
                      C
                    </span>
                    <span>Go to Clans</span>
                  </div>
                  <div className="flex items-center gap-3">
                    <span className="w-8 h-8 bg-primary-container flex items-center justify-center rounded-full text-white">
                      /
                    </span>
                    <span>Search</span>
                  </div>
                  <div className="flex items-center gap-3">
                    <span className="w-8 h-8 bg-primary-container flex items-center justify-center rounded-full text-white">
                      ?
                    </span>
                    <span>Show this help</span>
                  </div>
                </div>
                <div className="mt-6 text-center">
                  <button
                    onClick={() => setHelpModalOpen(false)}
                    className="btn-primary w-full py-2 text-xs font-bold uppercase tracking-widest"
                  >
                    Close
                  </button>
                </div>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </AppLayout>
  );
}
