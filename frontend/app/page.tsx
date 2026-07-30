"use client";
import { motion } from "motion/react";
import Link from "next/link";
import { Trophy, Swords, Shield, Star, ChevronRight, Zap, Users, BarChart2 } from "lucide-react";
import { formatINR, timeUntil } from "@/lib/config";
import { useLiveData } from "@/lib/useLiveData";
import { api } from "@/lib/api";
import {
  staggerContainerVariants,
  staggerItemVariants,
  cardHover,
  cardTap,
  pageVariants,
  fadeUpVariants
} from "@/lib/animations";

const FEATURES = [
  { icon: Trophy, label: "Tournaments", desc: "Join MP, BR & 1v1 with real cash prizes.", col: "var(--purple)" },
  { icon: Swords, label: "Scrims", desc: "Challenge teams, track ELO, climb ranks.", col: "var(--cyan)" },
  { icon: Shield, label: "Clans", desc: "Build squads, recruit players, dominate.", col: "var(--purple)" },
  { icon: Star, label: "Creators", desc: "Follow top CODM creators, join cups.", col: "var(--cyan)" },
  { icon: BarChart2, label: "Rankings", desc: "Global & monthly ELO leaderboards.", col: "var(--purple)" },
  { icon: Users, label: "Community", desc: "Discuss, share highlights, grow.", col: "var(--cyan)" },
];

export default function HomePage() {
  const { data: tournamentsData } = useLiveData(() => api.tournaments.getAll(), { interval: 30000 });
  const { data: clansData } = useLiveData(() => api.clans.getAll(), { interval: 60000 });
  const { data: leaderboardData } = useLiveData(() => api.leaderboard.getGlobal(), { interval: 60000 });
  const { data: userProfile } = useLiveData(() => api.auth.getProfile(), { interval: 60000 });

  const listTournaments = tournamentsData ?? [];
  const listClans = clansData ?? [];
  const listLeaderboard = leaderboardData ?? [];

  const totalPrizePool = formatINR(listTournaments.reduce((acc, t) => acc + (t.prizePool || 0), 0));

  const statsList = [
    { val: listLeaderboard.length > 0 ? `${listLeaderboard.length}` : "—", label: "Active Players" },
    { val: totalPrizePool, label: "Prize Pool Paid" },
    { val: `${listTournaments.length}`, label: "Tournaments" },
    { val: `${listClans.length}`, label: "Clans" },
  ];

  const tickerItems = [
    ...listTournaments.filter((t) => t.status === "open" || t.status === "live").slice(0, 4).map(
      (t) => `🏆 ${t.title?.toUpperCase()} — ${formatINR(t.prizePool || 0)} POOL — ${t.status === "live" ? "LIVE NOW" : "REGISTERING"}`
    ),
    ...listClans.slice(0, 2).map((c) => `🛡️ ${c.name?.toUpperCase()} — ${c.tag || "RECRUITING"}`),
  ];
  const ticker = tickerItems.length > 0 ? tickerItems : ["🎮 JOIN ARENA X — COMPETE FOR REAL PRIZES"];

  const getPlayerName = (p: any) => p.user?.name || p.name;
  const getPlayerTag = (p: any) => p.user?.username ? `@${p.user.username}` : p.tag;
  const getPlayerAvatar = (p: any) => {
    if (p.user?.avatar) return p.user.avatar;
    if (p.logo && p.logo.length > 2 && p.logo.startsWith("http")) return p.logo;
    return `https://api.dicebear.com/7.x/initials/svg?seed=${encodeURIComponent(getPlayerName(p))}&background=282a2b&color=fff&size=36&bold=true`;
  };

  return (
    <motion.div
      initial="hidden"
      animate="visible"
      variants={pageVariants}
      style={{ background: "var(--surface-base)", minHeight: "100vh" }}
    >

      {/* ── Navbar ── */}
      <nav style={{
        position: "sticky", top: 0, zIndex: 100,
        background: "rgba(18,20,20,0.85)", backdropFilter: "blur(20px)",
        borderBottom: "1px solid rgba(188,19,254,0.1)",
        height: 64, display: "flex", alignItems: "center",
        padding: "0 var(--margin-desktop)", gap: 24,
      }}>
        <Link href="/" style={{ textDecoration: "none", display: "flex", alignItems: "center", gap: 10 }}>
          <motion.div
            whileHover={{ rotate: 15, scale: 1.05 }}
            whileTap={{ scale: 0.95 }}
            style={{
              width: 38, height: 38, borderRadius: 8,
              background: "linear-gradient(135deg,#bc13fe,#00eefc)",
              display: "flex", alignItems: "center", justifyContent: "center",
              fontFamily: "var(--font-headline)", fontWeight: 900, fontSize: "1.2rem", color: "#fff",
              boxShadow: "0 0 20px rgba(188,19,254,0.6)",
            }}
          >
            X
          </motion.div>
          <span style={{ fontFamily: "var(--font-headline)", fontWeight: 900, fontSize: "1.1rem", color: "#e2e2e2" }}>
            ARENA<span style={{ color: "var(--purple-glow)" }}>X</span>
          </span>
        </Link>
        <div style={{ flex: 1 }} />
        {["Tournaments", "Clans", "Creators", "Rankings"].map(l => (
          <Link key={l} href={`/${l.toLowerCase()}`} style={{
            color: "var(--on-surface-variant)", textDecoration: "none",
            fontSize: "0.875rem", fontWeight: 500, padding: "6px 12px", borderRadius: 6, transition: "color 0.2s",
          }}>{l}</Link>
        ))}
        <div style={{ display: "flex", gap: 10 }}>
          {userProfile ? (
            <Link href="/dashboard" className="btn-primary btn-sm"><Trophy size={13} /> Dashboard</Link>
          ) : (
            <>
              <Link href="/auth" className="btn-ghost btn-sm">Log In</Link>
              <Link href="/auth" className="btn-primary btn-sm"><Zap size={13} /> Join Free</Link>
            </>
          )}
        </div>
      </nav>

      {/* ── Ticker ── */}
      <div style={{ background: "rgba(188,19,254,0.07)", borderBottom: "1px solid rgba(188,19,254,0.1)", padding: "7px 0", overflow: "hidden" }}>
        <div className="ticker-wrap">
          <div className="ticker-inner">
            {[...ticker, ...ticker].map((t, i) => (
              <span key={i} style={{ marginRight: 56, fontFamily: "var(--font-data)", fontSize: "0.7rem", color: "var(--on-surface-variant)", letterSpacing: "0.05em" }}>{t}</span>
            ))}
          </div>
        </div>
      </div>

      {/* ── Hero ── */}
      <section style={{ position: "relative", padding: "100px var(--margin-desktop) 80px", overflow: "hidden" }}>
        {/* BG Animations */}
        <div style={{ position: "absolute", inset: 0, zIndex: 0 }}>
          {/* Cyber Grid */}
          <div style={{
            position: "absolute", inset: 0,
            backgroundImage: "linear-gradient(rgba(188,19,254,0.05) 1px,transparent 1px),linear-gradient(90deg,rgba(188,19,254,0.05) 1px,transparent 1px)",
            backgroundSize: "60px 60px",
          }} />
          {/* Aurora blobs */}
          <div style={{ position: "absolute", top: "-20%", left: "-10%", width: "70vw", height: "55vh", borderRadius: "50%", background: "radial-gradient(ellipse,rgba(188,19,254,0.18) 0%,transparent 70%)", filter: "blur(80px)", animation: "auroraFloat1 12s ease-in-out infinite" }} />
          <div style={{ position: "absolute", top: "5%", right: "-10%", width: "50vw", height: "55vh", borderRadius: "50%", background: "radial-gradient(ellipse,rgba(0,238,252,0.1) 0%,transparent 70%)", filter: "blur(80px)", animation: "auroraFloat2 16s ease-in-out infinite" }} />
          {/* Particles */}
          {[...Array(16)].map((_, i) => (
            <div key={i} style={{
              position: "absolute",
              left: `${(i * 6.3) % 100}%`,
              top: `${(i * 11.7) % 100}%`,
              width: i % 3 === 0 ? 3 : 2,
              height: i % 3 === 0 ? 3 : 2,
              borderRadius: "50%",
              background: i % 2 === 0 ? "var(--purple)" : "var(--cyan)",
              boxShadow: `0 0 ${i % 2 === 0 ? 8 : 6}px ${i % 2 === 0 ? "var(--purple)" : "var(--cyan)"}`,
              animation: `particleDrift ${7 + (i % 5)}s linear infinite`,
              animationDelay: `${(i * 0.4) % 6}s`,
            }} />
          ))}
        </div>

        <div style={{ position: "relative", zIndex: 1, maxWidth: 820 }}>
          <motion.div variants={staggerContainerVariants} initial="hidden" animate="visible">
            <motion.div variants={staggerItemVariants}>
              <div style={{ display: "flex", gap: 8, marginBottom: 24 }}>
                <span className="badge-cyan"><span className="dot-live" /> Live Platform</span>
                <span className="badge-purple">CODM Season 7</span>
              </div>
            </motion.div>

            <motion.h1 className="headline-xl" variants={staggerItemVariants} style={{ marginBottom: 24 }}>
              Compete. Connect.<br /><span className="gradient-text">Build Your Legacy.</span>
            </motion.h1>

            <motion.p variants={staggerItemVariants} style={{ color: "var(--on-surface-variant)", fontSize: "1.1rem", lineHeight: 1.7, maxWidth: 560, marginBottom: 40 }}>
              The ultimate platform for competitive gaming. Join tournaments, climb the ranks, and build your legacy.
            </motion.p>

            <motion.div variants={staggerItemVariants} style={{ display: "flex", gap: 14, flexWrap: "wrap", marginBottom: 64 }}>
              <Link href="/auth" className="btn-primary" style={{ fontSize: "1rem", padding: "14px 32px" }}>
                <Zap size={18} /> Start Competing
              </Link>
              <Link href="/tournaments" className="btn-ghost" style={{ fontSize: "1rem", padding: "14px 32px" }}>
                View Tournaments <ChevronRight size={16} />
              </Link>
            </motion.div>

            {/* Stats */}
            <motion.div variants={staggerContainerVariants} style={{ display: "flex", gap: 48, flexWrap: "wrap" }}>
              {statsList.map(s => (
                <motion.div
                  key={s.label}
                  variants={staggerItemVariants}
                  whileHover={{ scale: 1.05, y: -2 }}
                  style={{ cursor: "default" }}
                >
                  <div style={{ fontFamily: "var(--font-headline)", fontSize: "2rem", fontWeight: 900, color: "var(--purple-glow)" }}>{s.val}</div>
                  <div style={{ fontFamily: "var(--font-data)", fontSize: "0.65rem", color: "var(--outline)", letterSpacing: "0.1em" }}>{s.label}</div>
                </motion.div>
              ))}
            </motion.div>
          </motion.div>
        </div>
      </section>

      {/* ── Trending Tournaments ── */}
      <section style={{ padding: "64px var(--margin-desktop)" }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 28 }}>
          <div>
            <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
              <span className="dot-live" />
              <h2 className="headline-md">Trending Tournaments</h2>
            </div>
            <p style={{ color: "var(--outline)", fontSize: "0.8rem", marginTop: 4 }}>
              {listTournaments.filter(t => t.status === "live").length} live · {listTournaments.filter(t => t.status === "open").length} open
            </p>
          </div>
          <Link href="/tournaments" className="btn-ghost btn-sm">View All <ChevronRight size={13} /></Link>
        </div>

        <motion.div
          variants={staggerContainerVariants}
          initial="hidden"
          whileInView="visible"
          viewport={{ once: true, amount: 0.15 }}
          className="grid-cards"
        >
          {listTournaments.slice(0, 6).map((t) => (
            <motion.div
              key={t.id || t._id}
              variants={staggerItemVariants}
              whileHover={cardHover}
              whileTap={cardTap}
            >
              <Link href={`/tournaments/${t.id || t._id}`} style={{ textDecoration: "none" }}>
                <div className="glass glass-hover" style={{ padding: 22, height: "100%" }}>
                  <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 12 }}>
                    <span className={t.status === "live" ? "badge-cyan" : t.status === "open" ? "badge-success" : "badge-purple"}>
                      {t.status === "live" && <span className="dot-live" style={{ width: 6, height: 6 }} />}
                      {t.status.toUpperCase()}
                    </span>
                    <span style={{ fontFamily: "var(--font-data)", fontSize: "0.65rem", color: "var(--outline)", background: "rgba(255,255,255,0.04)", padding: "2px 8px", borderRadius: 4 }}>{t.mode}</span>
                  </div>
                  <h3 style={{ fontFamily: "var(--font-headline)", fontWeight: 700, fontSize: "0.95rem", color: "#e2e2e2", marginBottom: 14 }}>{t.title}</h3>
                  <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: 8, marginBottom: 14 }}>
                    {[
                      { label: "PRIZE", val: formatINR(t.prizePool), col: "var(--cyan-glow)" },
                      { label: "ENTRY", val: t.entryFee === 0 ? "FREE" : formatINR(t.entryFee), col: t.entryFee === 0 ? "#4ade80" : "var(--purple-glow)" },
                      { label: "SLOTS", val: `${t.registeredTeams || t.teams?.length || 0}/${t.maxTeams}`, col: "var(--on-surface-variant)" },
                    ].map(s => (
                      <div key={s.label} style={{ background: "rgba(255,255,255,0.03)", borderRadius: 6, padding: "6px 8px" }}>
                        <div style={{ fontFamily: "var(--font-data)", fontSize: "0.55rem", color: "var(--outline)", letterSpacing: "0.1em" }}>{s.label}</div>
                        <div style={{ fontFamily: "var(--font-data)", fontSize: "0.85rem", fontWeight: 700, color: s.col }}>{s.val}</div>
                      </div>
                    ))}
                  </div>
                  <div className="progress-cyber" style={{ marginBottom: 12 }}>
                    <div className="progress-cyber-fill" style={{ width: `${((t.registeredTeams || t.teams?.length || 0) / t.maxTeams) * 100}%` }} />
                  </div>
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                    <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
                      <img src={t.host?.avatar || `https://api.dicebear.com/7.x/initials/svg?seed=${encodeURIComponent(t.host?.name || 'ArenaX')}&background=bc13fe&color=fff`} alt={t.host?.name} style={{ width: 16, height: 16, borderRadius: "50%" }} />
                      <span style={{ fontSize: "0.75rem", color: "var(--on-surface-variant)" }}>{t.host?.name || "ArenaX"}</span>
                    </div>
                    <span style={{ fontFamily: "var(--font-data)", fontSize: "0.65rem", color: t.status === "live" ? "var(--cyan)" : "var(--outline)" }}>
                      {t.status === "live" ? "⬤ LIVE" : timeUntil(t.startsAt)}
                    </span>
                  </div>
                </div>
              </Link>
            </motion.div>
          ))}
        </motion.div>
      </section>

      {/* ── Top Clans + Top Players ── */}
      <section style={{ padding: "64px var(--margin-desktop)", background: "var(--surface-container-low)" }}>
        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 40 }}>
          {/* Clans */}
          <div>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 20 }}>
              <h2 className="headline-md">Top Clans</h2>
              <Link href="/clans" className="btn-ghost btn-sm">View All</Link>
            </div>
            <motion.div
              variants={staggerContainerVariants}
              initial="hidden"
              whileInView="visible"
              viewport={{ once: true, amount: 0.15 }}
              style={{ display: "flex", flexDirection: "column", gap: 10 }}
            >
              {listClans.slice(0, 4).map((c, i) => (
                <motion.div
                  key={c.id || c._id}
                  variants={staggerItemVariants}
                  whileHover={cardHover}
                  whileTap={cardTap}
                >
                  <Link href={`/clans/${c.id || c._id}`} style={{ textDecoration: "none" }}>
                    <div className="glass glass-hover" style={{ padding: "14px 18px", display: "flex", gap: 14, alignItems: "center" }}>
                      <span style={{ fontFamily: "var(--font-data)", fontWeight: 700, fontSize: "1rem", color: ["#ffd700","#c0c0c0","#cd7f32","var(--outline)"][i], width: 24 }}>#{i + 1}</span>
                      <img src={c.logo || `https://api.dicebear.com/7.x/initials/svg?seed=${encodeURIComponent(c.name || 'Clan')}&background=bc13fe&color=fff`} alt={c.name} style={{ width: 36, height: 36, borderRadius: 8, objectFit: "cover" }} />
                      <div style={{ flex: 1 }}>
                        <div style={{ fontWeight: 700, fontSize: "0.9rem" }}>{c.name}</div>
                        <div style={{ fontFamily: "var(--font-data)", fontSize: "0.65rem", color: "var(--outline)" }}>{(Array.isArray(c.members) ? c.members.length : Number(c.members || 0))}/{c.maxMembers} members</div>
                      </div>
                      <div style={{ fontFamily: "var(--font-data)", fontSize: "0.75rem", color: "var(--cyan-glow)" }}>
                        {Math.round((c.wins / ((c.wins + c.losses) || 1)) * 100)}% WR
                      </div>
                    </div>
                  </Link>
                </motion.div>
              ))}
            </motion.div>
          </div>

          {/* Teams */}
          <div>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 20 }}>
              <h2 className="headline-md">Top Teams</h2>
              <Link href="/leaderboard" className="btn-ghost btn-sm">Full Board</Link>
            </div>
            <motion.div
              variants={staggerContainerVariants}
              initial="hidden"
              whileInView="visible"
              viewport={{ once: true, amount: 0.15 }}
              style={{ display: "flex", flexDirection: "column", gap: 10 }}
            >
              {listLeaderboard.slice(0, 4).map((p, i) => (
                <motion.div
                  key={p.id || p._id || i}
                  variants={staggerItemVariants}
                  whileHover={cardHover}
                  whileTap={cardTap}
                >
                  <div className="glass glass-hover" style={{ padding: "14px 18px", display: "flex", gap: 14, alignItems: "center" }}>
                    <span style={{ fontFamily: "var(--font-data)", fontWeight: 700, fontSize: "0.85rem", color: ["#ffd700","#c0c0c0","#cd7f32","var(--outline)"][i], width: 24 }}>
                      #{p.rank || (i + 1)}
                    </span>
                    <img src={getPlayerAvatar(p)} alt={getPlayerName(p)} style={{ width: 36, height: 36, borderRadius: 6, objectFit: "cover" }} />
                    <div style={{ flex: 1 }}>
                      <div style={{ fontWeight: 700, fontSize: "0.9rem" }}>{getPlayerName(p)}</div>
                      <div style={{ fontFamily: "var(--font-data)", fontSize: "0.65rem", color: "var(--outline)" }}>{getPlayerTag(p)}</div>
                    </div>
                    <div style={{ fontFamily: "var(--font-data)", fontSize: "0.85rem", color: "var(--purple-glow)", fontWeight: 700 }}>
                      {p.points.toLocaleString()} AP
                    </div>
                  </div>
                </motion.div>
              ))}
            </motion.div>
          </div>
        </div>
      </section>

      {/* ── Features ── */}
      <section style={{ padding: "80px var(--margin-desktop)" }}>
        <div style={{ textAlign: "center", marginBottom: 56 }}>
          <h2 className="headline-lg">Everything in One Arena</h2>
          <p style={{ color: "var(--on-surface-variant)", marginTop: 12, maxWidth: 480, margin: "12px auto 0", fontSize: "1rem" }}>
            Tournament + Scrims + Social + Esports Hub — all in one.
          </p>
        </div>
        <motion.div
          variants={staggerContainerVariants}
          initial="hidden"
          whileInView="visible"
          viewport={{ once: true, amount: 0.1 }}
          style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(260px, 1fr))", gap: 20 }}
        >
          {FEATURES.map((f) => (
            <motion.div
              key={f.label}
              variants={staggerItemVariants}
              whileHover={cardHover}
              whileTap={cardTap}
              className="glass glass-hover"
              style={{ padding: 28 }}
            >
              <div style={{ width: 48, height: 48, borderRadius: 12, background: `${f.col}18`, border: `1px solid ${f.col}30`, display: "flex", alignItems: "center", justifyContent: "center", marginBottom: 18 }}>
                <f.icon size={22} color={f.col} />
              </div>
              <h3 className="headline-md" style={{ fontSize: "1rem", marginBottom: 8 }}>{f.label}</h3>
              <p style={{ color: "var(--on-surface-variant)", fontSize: "0.875rem", lineHeight: 1.6 }}>{f.desc}</p>
            </motion.div>
          ))}
        </motion.div>
      </section>

      {/* ── Rewards CTA ── */}
      <section style={{ padding: "80px var(--margin-desktop)", position: "relative", overflow: "hidden" }}>
        <div style={{ position: "absolute", inset: 0, background: "radial-gradient(ellipse 80% 60% at 50% 50%, rgba(188,19,254,0.15) 0%, transparent 70%)" }} />
        <motion.div
          initial={{ opacity: 0, y: 30 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
          style={{ position: "relative", zIndex: 1, textAlign: "center", maxWidth: 640, margin: "0 auto" }}
        >
          <div className="badge-purple" style={{ marginBottom: 20, display: "inline-flex" }}>Unlock Elite Loot & Prize Pools</div>
          <h2 className="headline-lg" style={{ marginBottom: 16 }}>
            Join the <span className="gradient-text">Elite</span> Gaming Community
          </h2>
          <p style={{ color: "var(--on-surface-variant)", fontSize: "1rem", lineHeight: 1.7, marginBottom: 40 }}>
            Compete in weekly tournaments to earn Arena Points. Trade them for exclusive weapon skins, limited edition loot boxes, or cold hard cash.
          </p>
          <motion.div whileHover={{ scale: 1.03 }} whileTap={{ scale: 0.98 }} style={{ display: "inline-block" }}>
            <Link href="/auth" className="btn-primary" style={{ fontSize: "1rem", padding: "16px 40px" }}>
              <Zap size={20} /> Create Free Account
            </Link>
          </motion.div>
        </motion.div>
      </section>

      {/* ── Footer ── */}
      <footer style={{ borderTop: "1px solid rgba(188,19,254,0.08)", padding: "40px var(--margin-desktop)" }}>
        <div style={{ display: "flex", justifyContent: "space-between", flexWrap: "wrap", gap: 32 }}>
          <div>
            <div style={{ fontFamily: "var(--font-headline)", fontWeight: 900, fontSize: "1.2rem", marginBottom: 8 }}>
              ARENA<span style={{ color: "var(--purple-glow)" }}>X</span>
            </div>
            <p style={{ color: "var(--outline)", fontSize: "0.8rem", maxWidth: 280 }}>The world's leading platform for competitive gaming and esports tournament management.</p>
          </div>
          {[
            { title: "Platform", links: ["Tournaments", "Leaderboards", "Clans", "Creators"] },
            { title: "Community", links: ["Support", "Brand Kit"] },
            { title: "Legal", links: ["Terms of Service", "Privacy Policy", "Tournament Rules"] },
          ].map(col => (
            <div key={col.title}>
              <div style={{ fontFamily: "var(--font-data)", fontSize: "0.65rem", color: "var(--outline)", letterSpacing: "0.12em", textTransform: "uppercase", marginBottom: 12 }}>{col.title}</div>
              {col.links.map(l => {
                const href = l === "Tournament Rules" ? "/rules" :
                             l === "Tournaments" ? "/tournaments" :
                             l === "Clans" ? "/clans" :
                             l === "Leaderboards" ? "/leaderboard" :
                             l === "Support" ? "/support" :
                             l === "Brand Kit" ? "/brand-kit" :
                             l === "Terms of Service" ? "/legal/terms" :
                             l === "Privacy Policy" ? "/legal/privacy" : "#";
                return (
                  <div key={l} style={{ marginBottom: 8 }}>
                    <Link href={href} style={{ color: "var(--on-surface-variant)", textDecoration: "none", fontSize: "0.875rem", transition: "color 0.2s" }}>{l}</Link>
                  </div>
                );
              })}
            </div>
          ))}
        </div>
        <div style={{ borderTop: "1px solid rgba(80,66,84,0.3)", marginTop: 40, paddingTop: 24, display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 8 }}>
          <span style={{ fontFamily: "var(--font-data)", fontSize: "0.65rem", color: "var(--outline)" }}>© 2026 ARENA X GLOBAL. ALL RIGHTS RESERVED.</span>
          <div style={{ display: "flex", gap: 20 }}>
            {["Privacy Policy", "Terms of Service", "Tournament Rules", "Brand Kit"].map(l => {
              const href = l === "Tournament Rules" ? "/rules" :
                           l === "Terms of Service" ? "/legal/terms" :
                           l === "Privacy Policy" ? "/legal/privacy" :
                           l === "Brand Kit" ? "/brand-kit" : "#";
              return (
                <Link key={l} href={href} style={{ fontFamily: "var(--font-data)", fontSize: "0.65rem", color: "var(--outline)", textDecoration: "none" }}>{l}</Link>
              );
            })}
          </div>
        </div>
      </footer>
    </motion.div>
  );
}
