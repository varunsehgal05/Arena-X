"use client";
import { motion } from "motion/react";
import AppLayout from "@/components/layout/AppLayout";
import { api } from "@/lib/api";
import { useLiveData } from "@/lib/useLiveData";
import { Trophy, Swords, Shield, Star, Clock, Target } from "lucide-react";

const ACHIEVEMENTS = [
  { id: "first_blood", icon: "🩸", title: "First Blood", desc: "Win your first tournament", earned: true, date: "Feb 2024", rarity: "Common" },
  { id: "tournament_winner", icon: "🏆", title: "Tournament Winner", desc: "Win a paid tournament", earned: true, date: "Mar 2024", rarity: "Rare" },
  { id: "clan_founder", icon: "🛡️", title: "Clan Founder", desc: "Create and get your clan verified", earned: true, date: "Apr 2024", rarity: "Epic" },
  { id: "veteran", icon: "⚔️", title: "Veteran", desc: "Play 100+ matches on the platform", earned: true, date: "May 2024", rarity: "Rare" },
  { id: "top5", icon: "🥇", title: "Monthly Top 5", desc: "Finish in top 5 on the monthly leaderboard", earned: false, date: null, rarity: "Epic" },
  { id: "pro", icon: "💎", title: "Pro League", desc: "Qualify for the Pro League", earned: false, date: null, rarity: "Legendary" },
  { id: "10k", icon: "💰", title: "10K Earner", desc: "Earn ₹10,000+ on the platform", earned: false, date: null, rarity: "Epic" },
  { id: "creator_cup", icon: "🎮", title: "Creator Cup Winner", desc: "Win a Creator Cup tournament", earned: false, date: null, rarity: "Rare" },
];

const RARITY_COLORS: Record<string, string> = {
  Common: "var(--outline)",
  Rare: "var(--cyan)",
  Epic: "var(--purple-glow)",
  Legendary: "#ffd700",
};

export default function AchievementsPage() {
  const { data: user } = useLiveData(() => api.auth.getProfile(), { interval: 60000 });
  const userAchievements: string[] = user?.achievements || [];

  const achievementsWithStatus = ACHIEVEMENTS.map(a => ({
    ...a,
    earned: userAchievements.includes(a.id),
  }));

  const earned = achievementsWithStatus.filter(a => a.earned);
  return (
    <AppLayout>
      <div style={{ maxWidth: 900 }}>
        <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} style={{ marginBottom: 28 }}>
          <h1 className="headline-lg" style={{ margin: 0, fontSize: "1.8rem" }}>Achievements</h1>
          <p style={{ color: "var(--on-surface-variant)", marginTop: 6, fontSize: "0.875rem" }}>
            {earned.length}/{ACHIEVEMENTS.length} unlocked
          </p>
        </motion.div>

        {/* Progress */}
        <div className="glass" style={{ padding: "20px 24px", marginBottom: 28, display: "flex", alignItems: "center", gap: 20 }}>
          <div style={{ fontFamily: "var(--font-headline)", fontSize: "2.5rem", fontWeight: 800, color: "var(--purple-glow)" }}>
            {earned.length}/{ACHIEVEMENTS.length}
          </div>
          <div style={{ flex: 1 }}>
            <div style={{ fontFamily: "var(--font-data)", fontSize: "0.65rem", color: "var(--outline)", letterSpacing: "0.08em", marginBottom: 8 }}>
              ACHIEVEMENTS UNLOCKED
            </div>
            <div className="progress-cyber">
              <div className="progress-cyber-fill" style={{ width: `${(earned.length / ACHIEVEMENTS.length) * 100}%` }} />
            </div>
          </div>
        </div>

        {/* Grid */}
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(260px, 1fr))", gap: 16 }}>
          {achievementsWithStatus.map((a, i) => (
            <motion.div
              key={a.id}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: i * 0.06 }}
              className="glass glass-hover"
              style={{
                padding: 22,
                opacity: a.earned ? 1 : 0.45,
                filter: a.earned ? "none" : "grayscale(0.5)",
                position: "relative",
                overflow: "hidden",
              }}
            >
              {a.earned && (
                <div style={{
                  position: "absolute", top: 10, right: 10,
                  width: 8, height: 8, borderRadius: "50%",
                  background: "#4ade80",
                  boxShadow: "0 0 8px #4ade80",
                }} />
              )}
              <div style={{ fontSize: "2.2rem", marginBottom: 12 }}>{a.icon}</div>
              <div style={{ fontFamily: "var(--font-headline)", fontWeight: 700, fontSize: "1rem", marginBottom: 4 }}>{a.title}</div>
              <div style={{ fontSize: "0.8rem", color: "var(--on-surface-variant)", marginBottom: 12 }}>{a.desc}</div>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                <span style={{
                  fontFamily: "var(--font-data)", fontSize: "0.65rem", fontWeight: 600,
                  color: RARITY_COLORS[a.rarity],
                  letterSpacing: "0.06em",
                }}>{a.rarity.toUpperCase()}</span>
                {a.date && (
                  <span style={{ fontFamily: "var(--font-data)", fontSize: "0.6rem", color: "var(--outline)" }}>
                    {a.date}
                  </span>
                )}
              </div>
            </motion.div>
          ))}
        </div>
      </div>
    </AppLayout>
  );
}
