"use client";
import AppLayout from "@/components/layout/AppLayout";
import { motion } from "motion/react";
import { Settings, Bell, Shield, Palette, User, LogOut, ChevronRight } from "lucide-react";
import { api } from "@/lib/api";
import { useLiveData } from "@/lib/useLiveData";

const SECTIONS = [
  { icon: User, label: "Account", items: ["Edit Profile", "Change Password", "Linked Accounts", "CODM UID Settings"] },
  { icon: Bell, label: "Notifications", items: ["Push Notifications", "Email Alerts", "Tournament Reminders", "DM Notifications"] },
  { icon: Shield, label: "Privacy", items: ["Profile Visibility", "DM Requests", "Block List", "Report History"] },
  { icon: Palette, label: "Appearance", items: ["Theme (Dark Only)", "Language", "Region"] },
];

export default function SettingsPage() {
  const { data: user } = useLiveData(() => api.auth.getProfile(), { interval: 60000 });
  const displayName = user?.name || "Guest";
  const displayTag = user?.tag || "";
  const displayRegion = user?.region || "IN";
  const displayRank = user?.codm?.rank || "Unranked";
  const displayAvatar = user?.avatar || `https://ui-avatars.com/api/?name=${encodeURIComponent(displayName)}&background=bc13fe&color=fff`;

  return (
    <AppLayout>
      <div style={{ maxWidth: 700 }}>
        <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} style={{ marginBottom: 28 }}>
          <h1 className="headline-lg" style={{ margin: 0, fontSize: "1.8rem" }}>Settings</h1>
        </motion.div>

        {/* User card */}
        <div className="glass" style={{ padding: 20, marginBottom: 24, display: "flex", gap: 14, alignItems: "center" }}>
          <img src={displayAvatar} alt={displayName} style={{ width: 52, height: 52, borderRadius: "50%" }} className="avatar-ring-purple" />
          <div>
            <div style={{ fontWeight: 700, fontSize: "1rem" }}>{displayName}</div>
            <div style={{ fontFamily: "var(--font-data)", fontSize: "0.7rem", color: "var(--outline)" }}>{displayTag} · {displayRegion}</div>
          </div>
          <div style={{ marginLeft: "auto" }}>
            <span className="badge-purple">{displayRank}</span>
          </div>
        </div>

        {SECTIONS.map((section, si) => (
          <motion.div key={section.label} initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: si * 0.08 }} style={{ marginBottom: 20 }}>
            <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 10 }}>
              <section.icon size={14} color="var(--outline)" />
              <span className="label-caps">{section.label}</span>
            </div>
            <div className="glass" style={{ overflow: "hidden" }}>
              {section.items.map((item, ii) => (
                <div key={item} style={{
                  display: "flex", justifyContent: "space-between", alignItems: "center",
                  padding: "14px 18px",
                  borderBottom: ii < section.items.length - 1 ? "1px solid rgba(80,66,84,0.2)" : "none",
                  cursor: "pointer", transition: "background 0.2s",
                }}
                  onMouseEnter={e => (e.currentTarget.style.background = "rgba(188,19,254,0.04)")}
                  onMouseLeave={e => (e.currentTarget.style.background = "transparent")}
                >
                  <span style={{ fontSize: "0.875rem", color: "var(--on-surface)" }}>{item}</span>
                  <ChevronRight size={14} color="var(--outline)" />
                </div>
              ))}
            </div>
          </motion.div>
        ))}

        <div className="glass" style={{ padding: "14px 18px", cursor: "pointer", display: "flex", alignItems: "center", gap: 10, color: "#f87171" }}>
          <LogOut size={16} />
          <span style={{ fontWeight: 500 }}>Sign Out</span>
        </div>
      </div>
    </AppLayout>
  );
}
