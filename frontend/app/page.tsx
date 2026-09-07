"use client";
import { motion } from "motion/react";
import Link from "next/link";
import { Trophy, Shield, Target, Crosshair, BarChart2, Search, Bell, ArrowRight, Zap, PlayCircle, Star } from "lucide-react";
import { formatINR } from "@/lib/config";
import { useLiveData } from "@/lib/useLiveData";
import { api } from "@/lib/api";
import { staggerContainerVariants, staggerItemVariants, pageVariants } from "@/lib/animations";
import dynamic from "next/dynamic";
import Image from "next/image";
import { toast } from "sonner";
import { EmptyState } from "@/components/ui/empty-state";

// Dynamically import the 3D scene to prevent SSR issues with WebGL
const Hero3DScene = dynamic(() => import("@/components/3d/Hero3DScene"), { ssr: false });

const BENTO_FEATURES = [
  { icon: Trophy, label: "ELITE TOURNAMENTS", desc: "Join daily, weekly, and seasonal tournaments across all major titles. Automate your match reporting and claim your share of massive prize pools.", span: "col-span-1 md:col-span-2", iconSize: 48 },
  { icon: Target, label: "PRO SCRIMS", desc: "Practice like the pros. Join high-tier scrim rooms with elite matchmaking to sharpen your team synergy.", span: "col-span-1 md:col-span-1", iconSize: 24 },
  { icon: PlayCircle, label: "CREATOR HUB", desc: "Stream, create, and grow. Get exclusive tools to monetize your content and reach a dedicated gaming audience.", span: "col-span-1 md:col-span-1", iconSize: 24 },
  { icon: Shield, label: "CLAN WARFARE", desc: "Build your legacy. Create a clan, recruit members, and climb the global clan leaderboard together.", span: "col-span-1 md:col-span-1", iconSize: 24 },
  { icon: BarChart2, label: "GLOBAL RANKINGS", desc: "Your skills, verified. Our advanced MMR system tracks your performance across all tournaments.", span: "col-span-1 md:col-span-1", iconSize: 24 },
];

export default function HomePage() {
  const { data: tournamentsData } = useLiveData(() => api.tournaments.getAll(), { interval: 30000 });
  const { data: clansData } = useLiveData(() => api.clans.getAll(), { interval: 60000 });
  const { data: userProfile } = useLiveData(() => api.auth.getProfile(), { interval: 60000 });

  const listTournaments = tournamentsData ?? [];
  const listClans = clansData ?? [];

  const totalPrizePool = listTournaments.reduce((acc: number, t: any) => acc + (t.prizePool || 0), 0);

  const statsList = [
    { val: userProfile ? "1" : "0", label: "ACTIVE PLAYERS" },
    { val: `₹${totalPrizePool.toLocaleString()}`, label: "PRIZE POOL PAID" },
    { val: `${listTournaments.length}`, label: "TOURNAMENTS" },
    { val: `${listClans.length}`, label: "ELITE CLANS" },
  ];

  return (
    <motion.div initial="hidden" animate="visible" variants={pageVariants} style={{ background: "var(--surface-base)", minHeight: "100vh" }}>

      {/* ── NAVBAR ── */}
      <nav style={{
        position: "sticky", top: 0, zIndex: 100,
        background: "rgba(11, 14, 20, 0.9)", backdropFilter: "blur(12px)",
        borderBottom: "1px solid var(--surface-container)",
        height: 72, display: "flex", alignItems: "center",
        padding: "0 4vw", gap: 32,
      }}>
        <Link href="/" style={{ textDecoration: "none", display: "flex", alignItems: "center", gap: 12 }}>
          <Image src="/logo.png" alt="ARENAX" width={120} height={32} style={{ objectFit: "contain", mixBlendMode: "screen", filter: "brightness(1.2)" }} priority />
        </Link>
        <div style={{ flex: 1, display: "flex", gap: 32, marginLeft: 24 }} className="hidden lg:flex">
          {["TOURNAMENTS", "CLANS", "CREATORS", "RANKINGS"].map(l => (
            <Link key={l} href={`/${l.toLowerCase()}`} style={{ fontFamily: "var(--font-headline)", fontSize: "0.8rem", fontWeight: 700, color: "var(--on-surface-variant)", textDecoration: "none", textTransform: "uppercase" }}>
              {l}
            </Link>
          ))}
        </div>
        <div style={{ display: "flex", gap: 20, alignItems: "center" }}>
          <Search size={18} color="var(--on-surface-variant)" style={{ cursor: "pointer" }} />
          <Bell size={18} color="var(--on-surface-variant)" style={{ cursor: "pointer" }} />
          {userProfile ? (
            <Link href="/dashboard" className="btn-ghost" style={{ fontSize: "0.8rem", padding: "8px 16px" }}>Dashboard</Link>
          ) : (
            <>
              <Link href="/auth" style={{ fontFamily: "var(--font-headline)", fontSize: "0.8rem", fontWeight: 700, color: "var(--on-surface-variant)", textDecoration: "none", textTransform: "uppercase" }}>LOG IN</Link>
              <Link href="/auth" className="btn-primary" style={{ padding: "8px 24px", fontSize: "0.8rem", borderRadius: 4 }}>JOIN FREE</Link>
            </>
          )}
        </div>
      </nav>

      {/* ── HERO ── */}
      <section style={{ position: "relative", padding: "100px 4vw", overflow: "hidden", borderBottom: "1px solid var(--surface-container-low)" }}>

        {/* 3D Background */}
        <Hero3DScene />

        {/* 21st.dev style subtle ambient glowing orb */}
        <div className="absolute top-1/2 left-1/2 -translate-y-1/2 -translate-x-1/2 w-[60vw] max-w-[800px] h-[600px] bg-[var(--accent-cyan)]/20 blur-[150px] rounded-full pointer-events-none z-0 mix-blend-screen"></div>

        <div style={{ position: "relative", zIndex: 1, maxWidth: 860, margin: "0 auto", textAlign: "center" }}>

          <motion.div variants={staggerItemVariants} style={{ display: "flex", justifyContent: "center", gap: 12, marginBottom: 32, flexWrap: "wrap" }}>
            <span style={{ background: "rgba(0,229,255,0.15)", color: "var(--accent-cyan)", padding: "4px 12px", borderRadius: 2, fontSize: "0.65rem", fontWeight: 800, fontFamily: "var(--font-data)", letterSpacing: "0.05em" }}>
              <span className="dot-live" style={{ background: "var(--accent-cyan)" }} /> SYSTEM STATUS ONLINE
            </span>
            <span style={{ color: "var(--on-surface-variant)", fontSize: "0.65rem", fontWeight: 800, fontFamily: "var(--font-data)", letterSpacing: "0.05em", padding: "4px 0" }}>
              <Zap size={10} style={{ display: "inline", marginBottom: 2 }} /> ARENA API → [OK]
            </span>
            <span style={{ color: "var(--on-surface-variant)", fontSize: "0.65rem", fontWeight: 800, fontFamily: "var(--font-data)", letterSpacing: "0.05em", padding: "4px 0" }}>
              <Zap size={10} style={{ display: "inline", marginBottom: 2 }} /> MAIN SERVER → [UP]
            </span>
          </motion.div>

          <motion.h1 variants={staggerItemVariants} style={{ fontFamily: "var(--font-headline)", fontSize: "clamp(3.5rem, 8vw, 6rem)", fontWeight: 900, lineHeight: 1, letterSpacing: "-0.02em", color: "var(--accent-white)", marginBottom: 24, textTransform: "uppercase" }}>
            COMPETE. CONNECT.<br />
            <span style={{ color: "var(--accent-cyan)" }}>BUILD YOUR LEGACY.</span>
          </motion.h1>

          <motion.p variants={staggerItemVariants} style={{ color: "var(--on-surface)", fontSize: "1.1rem", lineHeight: 1.6, maxWidth: 640, margin: "0 auto 48px", fontWeight: 500 }}>
            The ultimate platform for competitive gaming. Join professional tournaments, climb the global ranks, and secure your place in the hall of fame.
          </motion.p>

          <motion.div variants={staggerItemVariants} style={{ display: "flex", justifyContent: "center", gap: 16 }}>
            <Link href="/auth" className="btn-primary" style={{ padding: "16px 32px", fontSize: "1rem", borderRadius: 4 }}>
              <Zap size={16} /> START COMPETING
            </Link>
            <Link href="/tournaments" className="btn-cyan" style={{ padding: "16px 32px", fontSize: "1rem", borderRadius: 4, color: "var(--accent-white)", borderColor: "var(--outline)" }}>
              VIEW TOURNAMENTS <ArrowRight size={16} />
            </Link>
          </motion.div>
        </div>
      </section>

      {/* ── STATS BAR ── */}
      <section style={{ padding: "40px 4vw", borderBottom: "1px solid var(--surface-container-low)" }}>
        <div style={{ display: "flex", justifyContent: "space-between", flexWrap: "wrap", gap: 32, maxWidth: 1200, margin: "0 auto" }}>
          {statsList.map((s, i) => (
            <div key={s.label} style={{ flex: 1, minWidth: 200, borderLeft: i > 0 ? "1px solid var(--surface-container)" : "none", paddingLeft: i > 0 ? 32 : 0 }}>
              <div style={{ fontFamily: "var(--font-headline)", fontSize: "0.7rem", fontWeight: 800, color: "var(--on-surface-variant)", letterSpacing: "0.05em", marginBottom: 8 }}>{s.label}</div>
              <div style={{ fontFamily: "var(--font-headline)", fontSize: "2.5rem", fontWeight: 900, color: "var(--accent-white)", letterSpacing: "-0.02em" }}>{s.val}</div>
            </div>
          ))}
        </div>
      </section>

      {/* ── TRENDING TOURNAMENTS ── */}
      <section style={{ padding: "80px 4vw", maxWidth: 1200, margin: "0 auto" }}>
        <div style={{ display: "flex", alignItems: "center", gap: 12, marginBottom: 8 }}>
          <div style={{ height: 2, width: 24, background: "var(--accent-cyan)" }} />
          <span style={{ color: "var(--accent-cyan)", fontFamily: "var(--font-headline)", fontSize: "0.7rem", fontWeight: 800, letterSpacing: "0.1em" }}>HOT RIGHT NOW</span>
        </div>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "end", marginBottom: 32 }}>
          <h2 className="headline-lg" style={{ fontSize: "2.5rem" }}>TRENDING TOURNAMENTS</h2>
          <Link href="/tournaments" style={{ color: "var(--on-surface-variant)", textDecoration: "none", fontSize: "0.8rem", fontWeight: 700, fontFamily: "var(--font-headline)", textTransform: "uppercase", display: "flex", alignItems: "center", gap: 4 }}>
            VIEW ALL <ArrowRight size={14} />
          </Link>
        </div>

        {listTournaments.length === 0 ? (
          <EmptyState title="NO LIVE TOURNAMENTS" description="There are currently no active tournaments scheduled right now." />
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            {listTournaments.slice(0, 3).map((t: any, i: number) => (
              <div key={t._id || i} className="glass-panel" style={{ padding: 24, borderRadius: 8, display: "flex", flexDirection: "column", justifyContent: "space-between", minHeight: 180 }}>
                <div style={{ display: "flex", justifyContent: "space-between" }}>
                  <span style={{ color: "var(--on-surface-variant)", fontSize: "0.65rem", fontWeight: 800, fontFamily: "var(--font-data)", textTransform: "uppercase" }}>{t.game || 'CROSSPLAY'}</span>
                  <span style={{ color: "var(--accent-cyan)", fontSize: "0.65rem", fontWeight: 800, fontFamily: "var(--font-data)" }}>{t.status === 'live' ? 'LIVE' : 'UPCOMING'}</span>
                </div>
                <div style={{ marginTop: 16, marginBottom: 24 }}>
                  <h4 style={{ fontFamily: "var(--font-headline)", fontSize: "1.2rem", fontWeight: 800, color: "var(--accent-white)", textTransform: "uppercase" }}>{t.name}</h4>
                  <div style={{ color: "var(--on-surface-variant)", fontSize: "0.8rem", margin: "4px 0" }}>{t.format || 'Standard'} Mode</div>
                </div>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "end" }}>
                  <div>
                    <div style={{ fontSize: "0.6rem", color: "var(--on-surface-variant)", fontFamily: "var(--font-data)", fontWeight: 700 }}>PRIZE POOL</div>
                    <div style={{ fontSize: "1rem", color: "var(--accent-cyan)", fontFamily: "var(--font-headline)", fontWeight: 900 }}>₹{t.prizePool?.toLocaleString() || 0}</div>
                  </div>
                  <button className="btn-primary" style={{ padding: "6px 16px", fontSize: "0.7rem", borderRadius: 4 }} onClick={() => toast.success(`Registered for ${t.name}!`)}>JOIN</button>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* ── TOP CLANS & ELITE TEAMS ── */}
      <section style={{ padding: "40px 4vw", maxWidth: 1200, margin: "0 auto" }}>
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-16">
          {/* Top Clans List */}
          <div>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 24 }}>
              <h2 className="headline-lg" style={{ fontSize: "1.5rem" }}>TOP CLANS</h2>
              <Link href="/clans" style={{ color: "var(--accent-cyan)", textDecoration: "none", fontSize: "0.7rem", fontWeight: 800, fontFamily: "var(--font-headline)", textTransform: "uppercase" }}>VIEW ALL</Link>
            </div>
            {listClans.length === 0 ? (
              <EmptyState title="NO CLANS FOUND" description="Be the first to step into the arena and create a clan." />
            ) : (
              <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
                {listClans.slice(0, 3).map((clan: any, i: number) => (
                  <div key={clan._id || i} className="glass-panel" style={{ padding: "16px 24px", display: "flex", alignItems: "center", gap: 16, borderRadius: 4 }}>
                    <span style={{ fontFamily: "var(--font-data)", fontSize: "0.8rem", fontWeight: 800, color: "var(--accent-cyan)" }}>0{i + 1}</span>
                    <div style={{ flex: 1 }}>
                      <div style={{ fontFamily: "var(--font-headline)", fontSize: "0.9rem", fontWeight: 800, color: "var(--accent-white)", textTransform: "uppercase" }}>{clan.name}</div>
                      <div style={{ fontSize: "0.65rem", color: "var(--on-surface-variant)", fontFamily: "var(--font-data)" }}>MEMBERS: {clan.members?.length || 1}</div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Elite Teams Grid */}
          <div>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 24 }}>
              <h2 className="headline-lg" style={{ fontSize: "1.5rem" }}>ELITE TEAMS</h2>
              <Link href="/leaderboard" style={{ color: "var(--accent-cyan)", textDecoration: "none", fontSize: "0.7rem", fontWeight: 800, fontFamily: "var(--font-headline)", textTransform: "uppercase" }}>FULL BOARD</Link>
            </div>
            {listClans.length === 0 ? (
              <EmptyState title="NO TEAMS REGISTERED" description="There are no elite teams competing yet." />
            ) : (
              <div className="grid grid-cols-2 gap-4">
                {listClans.slice(0, 2).map((team: any, i: number) => (
                  <div key={`team-${i}`} className="glass-panel" style={{ padding: 32, borderRadius: 4, display: "flex", flexDirection: "column", alignItems: "center", textAlign: "center" }}>
                    <div style={{ fontFamily: "var(--font-headline)", fontSize: "1rem", fontWeight: 800, color: "var(--accent-white)", textTransform: "uppercase" }}>{team.name}</div>
                    <Link
                      href={`/clans/${team._id || ''}`}
                      className="btn-ghost"
                      style={{ fontSize: "0.65rem", padding: "6px 16px", border: "1px solid var(--outline-variant)", borderRadius: 2, marginTop: 16, textDecoration: "none", display: "inline-block" }}
                    >
                      VIEW ROSTER
                    </Link>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </section>

      {/* ── BENTO GRID ── */}
      <section style={{ padding: "100px 4vw 140px", maxWidth: 1200, margin: "0 auto", textAlign: "center" }}>
        <div style={{ display: "inline-block", background: "rgba(0,229,255,0.1)", border: "1px solid var(--accent-cyan)", padding: "4px 12px", borderRadius: 2, marginBottom: 24 }}>
          <span style={{ color: "var(--accent-cyan)", fontSize: "0.65rem", fontWeight: 800, fontFamily: "var(--font-data)", letterSpacing: "0.1em" }}>
            <Zap size={10} style={{ display: "inline", marginBottom: 2 }} /> ALL-IN-ONE PLATFORM
          </span>
        </div>
        <h2 className="headline-lg" style={{ fontSize: "3rem", marginBottom: 16 }}>EVERYTHING IN ONE ARENA</h2>
        <p style={{ color: "var(--on-surface-variant)", fontSize: "1rem", maxWidth: 600, margin: "0 auto 64px", lineHeight: 1.6 }}>
          The ultimate esports ecosystem designed for competitors, by competitors. From grassroots to global glory.
        </p>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 text-left">
          {BENTO_FEATURES.map((f, i) => (
            <div key={f.label} className={`glass-panel ${f.span}`} style={{ padding: 40, borderRadius: 8, position: "relative", display: "flex", flexDirection: "column", justifyContent: "flex-end", minHeight: i === 0 ? 320 : 220 }}>
              {i === 0 && (
                <div style={{ position: "absolute", top: 40, right: 40, opacity: 0.1 }}>
                  <f.icon size={120} color="var(--accent-cyan)" />
                </div>
              )}
              {i !== 0 && (
                <div style={{ marginBottom: 24 }}>
                  <div style={{ width: 40, height: 40, background: "var(--surface-container)", display: "flex", alignItems: "center", justifyContent: "center", borderRadius: 4 }}>
                    <f.icon size={18} color="var(--accent-white)" />
                  </div>
                </div>
              )}
              <h3 style={{ fontFamily: "var(--font-headline)", fontSize: i === 0 ? "1.5rem" : "1.1rem", fontWeight: 800, color: "var(--accent-white)", marginBottom: 12 }}>{f.label}</h3>
              <p style={{ color: "var(--on-surface-variant)", fontSize: "0.9rem", lineHeight: 1.6, maxWidth: i === 0 ? "60%" : "100%" }}>{f.desc}</p>
              {i === 0 && (
                <div style={{ marginTop: 24 }}>
                  <span style={{ color: "var(--accent-cyan)", fontSize: "0.75rem", fontWeight: 800, fontFamily: "var(--font-headline)", display: "flex", alignItems: "center", gap: 4 }}>
                    DISCOVER EVENTS <ArrowRight size={14} />
                  </span>
                </div>
              )}
            </div>
          ))}
        </div>

        <div style={{ marginTop: 64, display: "flex", justifyContent: "center", gap: 16 }}>
          <button className="btn-cyan" style={{ padding: "16px 32px", fontSize: "0.9rem", borderRadius: 4, color: "var(--accent-white)", borderColor: "var(--outline)" }}>CREATE TOURNAMENT</button>
          <button className="btn-primary" style={{ padding: "16px 32px", fontSize: "0.9rem", borderRadius: 4 }}>REGISTER TEAM</button>
        </div>
      </section>

      {/* ── FOOTER ── */}
      <footer style={{ borderTop: "1px solid var(--surface-container-low)", padding: "40px 4vw", display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 24 }}>
        <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
          <Image src="/logo.png" alt="ARENAX" width={120} height={32} style={{ objectFit: "contain" }} />
          <span style={{ fontSize: "0.6rem", color: "var(--outline)", fontFamily: "var(--font-data)" }}>© 2026 ARENAX INDUSTRIAL SYSTEMS. ALL RIGHTS RESERVED.</span>
        </div>
        <div style={{ display: "flex", gap: 24, alignItems: "center", flexWrap: "wrap" }}>
          {[
            { label: "TERMS", href: "/legal/terms" },
            { label: "PRIVACY", href: "/legal/privacy" },
            { label: "REFUNDS", href: "/legal/refund" },
            { label: "CONTACT", href: "/legal/contact" },
            { label: "API", href: "/api" }
          ].map(l => (
            <Link key={l.label} href={l.href} style={{ fontFamily: "var(--font-headline)", fontSize: "0.65rem", fontWeight: 800, color: "var(--on-surface-variant)", textDecoration: "none" }}>{l.label}</Link>
          ))}
          <a href="mailto:arenaxgamingworld@gmail.com" style={{ fontFamily: "var(--font-headline)", fontSize: "0.65rem", fontWeight: 800, color: "var(--accent-cyan)", textDecoration: "none" }}>
            SUPPORT (arenaxgamingworld@gmail.com)
          </a>
        </div>
      </footer>

    </motion.div>
  );
}
