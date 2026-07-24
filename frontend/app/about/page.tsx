"use client";
import { motion } from "motion/react";
import AppLayout from "@/components/layout/AppLayout";
import { Globe, Users, Trophy, Shield, Zap } from "lucide-react";

export default function AboutUsPage() {
  return (
    <AppLayout>
      <div style={{ maxWidth: 800, margin: "0 auto", paddingBottom: 60 }}>
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.4 }}>
          <div style={{ textAlign: "center", marginBottom: 40 }}>
            <h1 className="headline-lg" style={{ color: "var(--purple-glow)", fontSize: "2.5rem", marginBottom: 12 }}>About ARENA-X</h1>
            <p style={{ color: "var(--on-surface-variant)", fontSize: "1.1rem", lineHeight: 1.6 }}>
              The premier destination for competitive esports, community building, and tournament management.
            </p>
          </div>

          <div className="glass" style={{ padding: 32, marginBottom: 24 }}>
            <h2 className="headline-md" style={{ marginBottom: 16, display: "flex", alignItems: "center", gap: 10 }}>
              <Globe color="var(--cyan)" /> Our Mission
            </h2>
            <p style={{ color: "var(--outline)", lineHeight: 1.8, fontSize: "0.95rem" }}>
              At Arena-X, we believe that competitive gaming should be accessible, professional, and rewarding for players of all skill levels. 
              Our platform was built to bridge the gap between amateur players and professional esports by providing world-class tournament infrastructure, 
              advanced anti-cheat measures, and seamless community engagement tools.
            </p>
          </div>

          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 24, marginBottom: 24 }}>
            <div className="glass" style={{ padding: 24 }}>
              <Trophy size={32} color="#ffd700" style={{ marginBottom: 16 }} />
              <h3 className="headline-sm" style={{ marginBottom: 12 }}>Competitive Integrity</h3>
              <p style={{ color: "var(--outline)", fontSize: "0.85rem", lineHeight: 1.6 }}>
                Fair play is our top priority. We use strict verification, Elo matchmaking, and dedicated moderation to ensure every match is played fairly.
              </p>
            </div>
            
            <div className="glass" style={{ padding: 24 }}>
              <Users size={32} color="var(--purple-glow)" style={{ marginBottom: 16 }} />
              <h3 className="headline-sm" style={{ marginBottom: 12 }}>Community First</h3>
              <p style={{ color: "var(--outline)", fontSize: "0.85rem", lineHeight: 1.6 }}>
                Form clans, recruit the best players, and build lasting friendships in our dedicated social hubs and team management systems.
              </p>
            </div>

            <div className="glass" style={{ padding: 24 }}>
              <Shield size={32} color="var(--cyan)" style={{ marginBottom: 16 }} />
              <h3 className="headline-sm" style={{ marginBottom: 12 }}>Secure & Safe</h3>
              <p style={{ color: "var(--outline)", fontSize: "0.85rem", lineHeight: 1.6 }}>
                Advanced content filters and moderation tools protect our community from toxicity, harassment, and inappropriate content.
              </p>
            </div>

            <div className="glass" style={{ padding: 24 }}>
              <Zap size={32} color="#f59e0b" style={{ marginBottom: 16 }} />
              <h3 className="headline-sm" style={{ marginBottom: 12 }}>Next-Gen Tech</h3>
              <p style={{ color: "var(--outline)", fontSize: "0.85rem", lineHeight: 1.6 }}>
                Experience lightning-fast live brackets, real-time chat, and automated tournament payouts driven by cutting-edge web technologies.
              </p>
            </div>
          </div>
          
          <div className="glass" style={{ padding: 32, textAlign: "center", border: "1px solid rgba(188,19,254,0.3)" }}>
            <h2 className="headline-md" style={{ marginBottom: 16, color: "var(--purple-glow)" }}>Join the Arena</h2>
            <p style={{ color: "var(--outline)", fontSize: "0.95rem", marginBottom: 24 }}>
              Whether you're looking to form an unstoppable clan or dominate the leaderboards as a solo player, your journey starts here.
            </p>
            <a href="/tournaments" className="btn-primary" style={{ display: "inline-block", textDecoration: "none" }}>
              Explore Tournaments
            </a>
          </div>
        </motion.div>
      </div>
    </AppLayout>
  );
}
