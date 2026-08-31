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

  const totalPrizePool = listTournaments.reduce((acc, t) => acc + (t.prizePool || 0), 0) + 1200000;

  const statsList = [
    { val: "42,891", label: "ACTIVE PLAYERS" },
    { val: `₹1.2M`, label: "PRIZE POOL PAID" },
    { val: `1,402`, label: "TOURNAMENTS" },
    { val: `648`, label: "ELITE CLANS" },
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
          <Image src="/logo.png" alt="ARENAX" width={120} height={32} style={{ objectFit: "contain" }} priority />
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

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Main Huge Card */}
          <div className="col-span-1 lg:col-span-2 glass-panel" style={{ borderRadius: 8, overflow: "hidden", position: "relative", minHeight: 400 }}>
            <div style={{ position: "absolute", inset: 0, backgroundImage: "url('https://images.unsplash.com/photo-1542751371-adc38448a05e?q=80&w=2070&auto=format&fit=crop')", backgroundSize: "cover", backgroundPosition: "center", opacity: 0.5 }} />
            <div style={{ position: "absolute", inset: 0, background: "linear-gradient(to top, rgba(11,14,20,1) 0%, rgba(11,14,20,0) 100%)" }} />
            <div style={{ position: "absolute", inset: 0, padding: 32, display: "flex", flexDirection: "column", justifyContent: "space-between" }}>
              <div style={{ display: "flex", gap: 8 }}>
                <span style={{ background: "var(--accent-cyan)", color: "var(--accent-black)", padding: "4px 8px", borderRadius: 4, fontSize: "0.6rem", fontWeight: 800, fontFamily: "var(--font-data)" }}>• LIVE</span>
                <span style={{ background: "var(--surface-dim)", border: "1px solid var(--outline-variant)", color: "var(--on-surface)", padding: "4px 8px", borderRadius: 4, fontSize: "0.6rem", fontWeight: 800, fontFamily: "var(--font-data)" }}>PC / CONSOLE</span>
              </div>
              <div>
                <h3 style={{ fontFamily: "var(--font-headline)", fontSize: "2rem", fontWeight: 900, color: "var(--accent-white)", marginBottom: 16 }}>APEX LEGENDS GLOBAL SERIES: WINTER SPLIT</h3>
                <div style={{ display: "flex", gap: 32, marginBottom: 24 }}>
                  <div>
                    <div style={{ fontSize: "0.65rem", color: "var(--on-surface-variant)", fontFamily: "var(--font-data)", fontWeight: 700 }}>PRIZE POOL</div>
                    <div style={{ fontSize: "1.2rem", color: "var(--accent-cyan)", fontFamily: "var(--font-headline)", fontWeight: 900 }}>₹5,00,000</div>
                  </div>
                  <div>
                    <div style={{ fontSize: "0.65rem", color: "var(--on-surface-variant)", fontFamily: "var(--font-data)", fontWeight: 700 }}>ENTRIES</div>
                    <div style={{ fontSize: "1.2rem", color: "var(--accent-white)", fontFamily: "var(--font-headline)", fontWeight: 900 }}>128/256</div>
                  </div>
                </div>
                <button
                  className="btn-primary"
                  style={{ width: "100%", borderRadius: 4 }}
                  onClick={() => toast.success("Successfully registered for Apex Legends: Winter Split!")}
                >
                  JOIN TOURNAMENT
                </button>
              </div>
            </div>
          </div>

          {/* Stacked Side Cards */}
          <div className="col-span-1 flex flex-col gap-6">
            <div className="glass-panel" style={{ padding: 24, borderRadius: 8, flex: 1, display: "flex", flexDirection: "column", justifyContent: "space-between" }}>
              <div style={{ display: "flex", justifyContent: "space-between" }}>
                <span style={{ color: "var(--on-surface-variant)", fontSize: "0.65rem", fontWeight: 800, fontFamily: "var(--font-data)" }}>MOBILE</span>
                <span style={{ color: "var(--accent-cyan)", fontSize: "0.65rem", fontWeight: 800, fontFamily: "var(--font-data)" }}>STARTING IN 2H</span>
              </div>
              <div style={{ marginTop: 16, marginBottom: 24 }}>
                <h4 style={{ fontFamily: "var(--font-headline)", fontSize: "1.2rem", fontWeight: 800, color: "var(--accent-white)" }}>BGMI PRO SCRIMS</h4>
                <div style={{ color: "var(--on-surface-variant)", fontSize: "0.8rem", marginTop: 4 }}>Squad Mode • Miramar</div>
              </div>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "end" }}>
                <div>
                  <div style={{ fontSize: "0.6rem", color: "var(--on-surface-variant)", fontFamily: "var(--font-data)", fontWeight: 700 }}>PRIZE POOL</div>
                  <div style={{ fontSize: "1rem", color: "var(--accent-cyan)", fontFamily: "var(--font-headline)", fontWeight: 900 }}>₹25,000</div>
                </div>
                <div style={{ width: 32, height: 32, border: "1px solid var(--outline-variant)", display: "flex", alignItems: "center", justifyContent: "center", borderRadius: 4, cursor: "pointer" }}><ArrowRight size={14} color="var(--accent-cyan)" /></div>
              </div>
            </div>

            <div className="glass-panel" style={{ padding: 24, borderRadius: 8, flex: 1, display: "flex", flexDirection: "column", justifyContent: "space-between" }}>
              <div style={{ display: "flex", justifyContent: "space-between" }}>
                <span style={{ color: "var(--on-surface-variant)", fontSize: "0.65rem", fontWeight: 800, fontFamily: "var(--font-data)" }}>PC</span>
                <span style={{ color: "var(--on-surface-variant)", fontSize: "0.65rem", fontWeight: 800, fontFamily: "var(--font-data)" }}>TOMORROW</span>
              </div>
              <div style={{ marginTop: 16, marginBottom: 24 }}>
                <h4 style={{ fontFamily: "var(--font-headline)", fontSize: "1.2rem", fontWeight: 800, color: "var(--accent-white)" }}>VALORANT CHALLENGERS</h4>
                <div style={{ color: "var(--on-surface-variant)", fontSize: "0.8rem", marginTop: 4 }}>5v5 • Competitive</div>
              </div>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "end" }}>
                <div>
                  <div style={{ fontSize: "0.6rem", color: "var(--on-surface-variant)", fontFamily: "var(--font-data)", fontWeight: 700 }}>PRIZE POOL</div>
                  <div style={{ fontSize: "1rem", color: "var(--accent-cyan)", fontFamily: "var(--font-headline)", fontWeight: 900 }}>₹1,00,000</div>
                </div>
                <div style={{ width: 32, height: 32, border: "1px solid var(--outline-variant)", display: "flex", alignItems: "center", justifyContent: "center", borderRadius: 4, cursor: "pointer" }}><ArrowRight size={14} color="var(--accent-cyan)" /></div>
              </div>
            </div>
          </div>
        </div>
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
            <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
              {["NEON WOLVES", "SHADOW OPS", "CYBER DRAGONS"].map((clan, i) => (
                <div key={clan} className="glass-panel" style={{ padding: "16px 24px", display: "flex", alignItems: "center", gap: 16, borderRadius: 4 }}>
                  <span style={{ fontFamily: "var(--font-data)", fontSize: "0.8rem", fontWeight: 800, color: "var(--accent-cyan)" }}>0{i + 1}</span>
                  <div style={{ width: 32, height: 32, background: "var(--surface-container)", borderRadius: 4 }} />
                  <div style={{ flex: 1 }}>
                    <div style={{ fontFamily: "var(--font-headline)", fontSize: "0.9rem", fontWeight: 800, color: "var(--accent-white)" }}>{clan}</div>
                    <div style={{ fontSize: "0.65rem", color: "var(--on-surface-variant)", fontFamily: "var(--font-data)" }}>{i === 0 ? "GLOBAL ELITE" : i === 1 ? "MASTER DIVISION" : "DIAMOND I"}</div>
                  </div>
                  <div style={{ textAlign: "right" }}>
                    <div style={{ fontFamily: "var(--font-headline)", fontSize: "1rem", fontWeight: 800, color: "var(--accent-white)" }}>{12450 - (i * 600)}</div>
                    <div style={{ fontSize: "0.6rem", color: "var(--accent-cyan)", fontFamily: "var(--font-data)", fontWeight: 800 }}>CLAN XP</div>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Elite Teams Grid */}
          <div>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 24 }}>
              <h2 className="headline-lg" style={{ fontSize: "1.5rem" }}>ELITE TEAMS</h2>
              <Link href="/leaderboard" style={{ color: "var(--accent-cyan)", textDecoration: "none", fontSize: "0.7rem", fontWeight: 800, fontFamily: "var(--font-headline)", textTransform: "uppercase" }}>FULL BOARD</Link>
            </div>
            <div className="grid grid-cols-2 gap-4">
              {["TEAM PHOENIX", "MIDNIGHT RAVENS"].map((team) => (
                <div key={team} className="glass-panel" style={{ padding: 32, borderRadius: 4, display: "flex", flexDirection: "column", alignItems: "center", textAlign: "center" }}>
                  <div style={{ width: 48, height: 48, background: "var(--surface-container)", border: "1px solid var(--accent-cyan)", marginBottom: 16, borderRadius: 4 }} />
                  <div style={{ fontFamily: "var(--font-headline)", fontSize: "1rem", fontWeight: 800, color: "var(--accent-white)" }}>{team}</div>
                  <div style={{ fontSize: "0.7rem", color: "var(--accent-cyan)", fontFamily: "var(--font-data)", fontWeight: 800, marginTop: 4, marginBottom: 16 }}>68% Win Rate</div>
                  <button
                    className="btn-ghost"
                    style={{ fontSize: "0.65rem", padding: "6px 16px", border: "1px solid var(--outline-variant)", borderRadius: 2 }}
                    onClick={() => toast.error("System Error: Roster data is temporarily unavailable.")}
                  >
                    VIEW ROSTER
                  </button>
                </div>
              ))}
            </div>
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
          {["TERMS", "PRIVACY", "API"].map(l => (
            <Link key={l} href={`/${l.toLowerCase()}`} style={{ fontFamily: "var(--font-headline)", fontSize: "0.65rem", fontWeight: 800, color: "var(--on-surface-variant)", textDecoration: "none" }}>{l}</Link>
          ))}
          <a href="mailto:support@arenax.gg" style={{ fontFamily: "var(--font-headline)", fontSize: "0.65rem", fontWeight: 800, color: "var(--accent-cyan)", textDecoration: "none" }}>
            SUPPORT (support@arenax.gg)
          </a>
        </div>
      </footer>

    </motion.div>
  );
}
