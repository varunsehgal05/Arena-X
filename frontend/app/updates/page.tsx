"use client";
import AppLayout from "@/components/layout/AppLayout";
import { motion } from "motion/react";
import { Info, Terminal, Zap, Star } from "lucide-react";

export default function UpdatesPage() {
  const updates = [
    {
      version: "v1.1.0",
      date: "July 2026",
      title: "System Stabilization & Security Update",
      icon: <Zap size={20} color="var(--cyan)" />,
      changes: [
        "Migrated to strict Email OTP verification.",
        "Added strict password and email constraints to prevent emoji exploits.",
        "Server-side route protection added for /admin endpoints.",
        "Responsive Mobile Sidebar added for better experience on small screens.",
        "Added explanations for ELO metrics.",
      ],
    },
    {
      version: "v1.0.5",
      date: "Earlier",
      title: "Social Features Overhaul",
      icon: <Star size={20} color="var(--purple)" />,
      changes: [
        "Friends system fixed: You can now follow/unfollow and request chats.",
        "Call system revamped to prevent unauthorized calling without accepted chat requests.",
        "Profile picture uploads and cropping system implemented.",
      ],
    }
  ];

  return (
    <AppLayout>
      <div style={{ maxWidth: 800, margin: "0 auto" }}>
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          style={{ marginBottom: 40 }}
        >
          <div style={{ display: "flex", alignItems: "center", gap: 12, marginBottom: 8 }}>
            <Terminal size={24} color="var(--cyan)" />
            <h1 className="headline-lg" style={{ margin: 0, fontSize: "2.2rem" }}>
              ARENA X <span className="gradient-text">CHANGELOG</span>
            </h1>
          </div>
          <p style={{ color: "var(--outline)", fontSize: "0.9rem" }}>
            Stay up to date with the latest features, bug fixes, and security patches deployed to the Arena.
          </p>
        </motion.div>

        <div style={{ display: "flex", flexDirection: "column", gap: 24 }}>
          {updates.map((update, i) => (
            <motion.div
              key={update.version}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: i * 0.1 }}
              className="glass"
              style={{
                padding: "24px 28px",
                borderLeft: i === 0 ? "4px solid var(--cyan)" : "4px solid var(--purple)",
              }}
            >
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: 16 }}>
                <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
                  <div style={{
                    width: 40, height: 40, borderRadius: 10,
                    background: i === 0 ? "rgba(0,238,252,0.1)" : "rgba(188,19,254,0.1)",
                    display: "flex", alignItems: "center", justifyContent: "center"
                  }}>
                    {update.icon}
                  </div>
                  <div>
                    <h3 className="headline-md" style={{ fontSize: "1.2rem", margin: 0, color: "#fff" }}>
                      {update.title}
                    </h3>
                    <div style={{ fontFamily: "var(--font-data)", fontSize: "0.75rem", color: "var(--outline)", marginTop: 4 }}>
                      <span style={{ color: i === 0 ? "var(--cyan-glow)" : "var(--purple-glow)", fontWeight: 600 }}>{update.version}</span> • {update.date}
                    </div>
                  </div>
                </div>
              </div>

              <ul style={{ listStyle: "none", padding: 0, margin: 0, display: "flex", flexDirection: "column", gap: 10 }}>
                {update.changes.map((change, idx) => (
                  <li key={idx} style={{ display: "flex", alignItems: "flex-start", gap: 10, fontSize: "0.9rem", color: "#d4c0d7" }}>
                    <Info size={16} color="var(--outline)" style={{ marginTop: 2, flexShrink: 0 }} />
                    <span style={{ lineHeight: 1.5 }}>{change}</span>
                  </li>
                ))}
              </ul>
            </motion.div>
          ))}
        </div>
      </div>
    </AppLayout>
  );
}
