"use client";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { motion } from "motion/react";
import {
  Home, Trophy, Swords, Users, MessageSquare, Globe,
  Star, BarChart2, Award, Wallet, Bell, Settings,
  Shield, ChevronRight, Zap, LogOut, AlertTriangle, Lock, Play,
  ShieldAlert, X, Terminal
} from "lucide-react";
import { api } from "@/lib/api";
import { useLiveData } from "@/lib/useLiveData";
import { API_BASE } from "@/lib/config";
import { useState, useEffect } from "react";

const NAV_SECTIONS = [
  {
    label: "Main",
    items: [
      { href: "/dashboard", icon: Home, label: "Dashboard" },
      { href: "/tournaments", icon: Trophy, label: "Tournaments" },
      { href: "/scrims", icon: Swords, label: "Scrims" },
      { href: "/leaderboard", icon: BarChart2, label: "Leaderboard" },
      { href: "/updates", icon: Terminal, label: "Updates" },
    ],
  },
  {
    label: "Social",
    items: [
      { href: "/clans", icon: Shield, label: "Clans" },
      { href: "/communities", icon: Globe, label: "Communities" },
      { href: "/clips", icon: Play, label: "Clips" },
      { href: "/messages", icon: MessageSquare, label: "Messages", badge: 0 },
      { href: "/recruitment", icon: Users, label: "Recruitment" },
      { href: "/reports", icon: AlertTriangle, label: "Reports" },
    ],
  },
  {
    label: "Profile",
    items: [
      { href: "/achievements", icon: Award, label: "Achievements" },
      { href: "/wallet", icon: Wallet, label: "Wallet" },
      { href: "/rules", icon: ShieldAlert, label: "Rules" },
      { href: "/settings", icon: Settings, label: "Settings" },
    ],
  },
];

const ADMIN_SECTION = {
  label: "Admin Panel",
  items: [
    { href: "/admin", icon: Lock, label: "Admin Console" },
  ],
};

export default function Sidebar({ isMobileOpen, setIsMobileOpen }: { isMobileOpen?: boolean, setIsMobileOpen?: (val: boolean) => void } = {}) {
  const pathname = usePathname();
  const router = useRouter();
  const [currentUser, setCurrentUser] = useState<any>(null);
  const { data: notifications = [] } = useLiveData(
    () => api.notifications.getAll(),
    { interval: 20000, enabled: !!currentUser }
  );
  const { data: messagePartners = [] } = useLiveData(
    () => api.messages.getChannels(),
    { interval: 20000, enabled: !!currentUser }
  );

  const unreadNotifications = (notifications ?? []).filter((n: any) => !n.read).length;
  const pendingRequests = (messagePartners ?? []).filter((p: any) => p.isRequest && !p.isIgnored).length;

  useEffect(() => {
    // Try getting user from localStorage first (fast)
    const stored = localStorage.getItem("user");
    if (stored) {
      try { setCurrentUser(JSON.parse(stored)); } catch {}
    }

    // Then fetch fresh profile from backend
    const token = localStorage.getItem("token");
    if (!token) return;

    fetch(`${API_BASE}/auth/me`, {
      headers: { Authorization: `Bearer ${token}` }
    })
      .then(r => r.json())
      .then(data => {
        if (data.success && data.user) {
          setCurrentUser(data.user);
          localStorage.setItem("user", JSON.stringify(data.user));
        }
      })
      .catch(() => {});
  }, []);

  const handleLogout = () => {
    localStorage.removeItem("token");
    document.cookie = "access_token=; path=/; expires=Thu, 01 Jan 1970 00:00:00 GMT";
    localStorage.removeItem("user");
    router.push("/auth");
  };

  const user = currentUser;
  const isAdmin = user?.role === "admin" || user?.role === "sub_admin";
  const displayName = user?.name || user?.username || "Guest";
  const displayTag = user?.tag || "";
  const displayBalance = user?.walletBalance ?? 0;
  const displayAvatar = user?.avatar || `https://ui-avatars.com/api/?name=${encodeURIComponent(displayName)}&background=bc13fe&color=fff`;

  const allSections = isAdmin ? [...NAV_SECTIONS, ADMIN_SECTION] : NAV_SECTIONS;

  return (
    <>
      {isMobileOpen && (
        <div 
          onClick={() => setIsMobileOpen?.(false)} 
          style={{ position: "fixed", inset: 0, background: "rgba(0,0,0,0.6)", zIndex: 9998, backdropFilter: "blur(4px)" }}
        />
      )}
      <aside className={`arena-sidebar ${isMobileOpen ? "mobile-open" : ""}`}>
        {/* Logo */}
        <div style={{ padding: "20px 16px 16px", borderBottom: "1px solid rgba(188,19,254,0.1)", display: "flex", justifyContent: "space-between", alignItems: "center" }}>
          <Link href="/" style={{ textDecoration: "none" }} onClick={() => setIsMobileOpen?.(false)}>
            <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
            <div style={{
              width: 36, height: 36, borderRadius: 8,
              background: "linear-gradient(135deg, #bc13fe, #00eefc)",
              display: "flex", alignItems: "center", justifyContent: "center",
              fontSize: "1.1rem", fontWeight: 900,
              fontFamily: "var(--font-headline)",
              color: "#fff", flexShrink: 0,
              boxShadow: "0 0 15px rgba(188,19,254,0.5)",
            }}>X</div>
            <div>
              <div style={{ fontFamily: "var(--font-headline)", fontWeight: 800, fontSize: "1rem", color: "#e2e2e2", letterSpacing: "-0.02em" }}>
                ARENA<span style={{ color: "var(--purple-glow)" }}>X</span>
              </div>
              <div style={{ fontFamily: "var(--font-data)", fontSize: "0.6rem", color: "var(--cyan)", letterSpacing: "0.12em" }}>
                ESPORTS HUB
              </div>
            </div>
          </div>
          </Link>
          {isMobileOpen && (
            <button 
              onClick={() => setIsMobileOpen?.(false)}
              style={{ background: "transparent", border: "none", color: "var(--outline)", cursor: "pointer", padding: "4px" }}
            >
              <X size={20} />
            </button>
          )}
        </div>

      {/* User quick card */}
      <Link href="/profile" style={{ textDecoration: "none" }} onClick={() => setIsMobileOpen?.(false)}>
        <div style={{
          margin: "12px 10px",
          padding: "10px 12px",
          background: "rgba(188,19,254,0.06)",
          border: "1px solid rgba(188,19,254,0.12)",
          borderRadius: 10,
          display: "flex", alignItems: "center", gap: 10,
          cursor: "pointer", transition: "all 0.2s",
        }}
          className="glass-hover"
        >
          <div style={{ position: "relative" }}>
            <img
              src={displayAvatar}
              alt={displayName}
              style={{ width: 36, height: 36, borderRadius: "50%", objectFit: "cover" }}
            />
            <span className="dot-live" style={{ position: "absolute", bottom: 0, right: 0 }} />
          </div>
          <div style={{ flex: 1, minWidth: 0 }}>
            <div style={{ fontWeight: 600, fontSize: "0.85rem", color: "#e2e2e2", whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>
              {displayName}
            </div>
            <div style={{ fontFamily: "var(--font-data)", fontSize: "0.65rem", color: isAdmin ? "#ffd700" : "var(--purple-glow)" }}>
              {isAdmin ? "👑 Admin" : displayTag}
            </div>
          </div>
          <ChevronRight size={14} color="var(--outline)" />
        </div>
      </Link>

      {/* Navigation */}
      <nav style={{ flex: 1, padding: "0 8px", overflowY: "auto" }}>
        {allSections.map((section) => (
          <div key={section.label}>
            <div className="section-label">{section.label}</div>
            {section.items.map((item) => {
              const active = pathname === item.href || (item.href !== "/dashboard" && pathname.startsWith(item.href));
              const badge =
                item.href === "/notifications" ? unreadNotifications :
                item.href === "/messages" ? pendingRequests :
                (item as any).badge || 0;
              return (
                <Link key={item.href} href={item.href} className={`nav-link${active ? " active" : ""}`} onClick={() => setIsMobileOpen?.(false)}>
                  <item.icon size={16} />
                  <span style={{ flex: 1 }}>{item.label}</span>
                  {badge && badge > 0 ? (
                    <span style={{
                      background: "var(--purple)",
                      color: "#fff",
                      borderRadius: 99,
                      fontSize: "0.6rem",
                      fontFamily: "var(--font-data)",
                      fontWeight: 600,
                      padding: "1px 6px",
                      minWidth: 18,
                      textAlign: "center",
                    }}>{badge}</span>
                  ) : null}
                </Link>
              );
            })}
          </div>
        ))}
      </nav>

      {/* Bottom: Wallet + Logout */}
      <div style={{ padding: "12px 10px 20px", borderTop: "1px solid rgba(188,19,254,0.08)" }}>
        <div style={{
          background: "rgba(0,238,252,0.06)",
          border: "1px solid rgba(0,238,252,0.12)",
          borderRadius: 8,
          padding: "8px 12px",
          marginBottom: 8,
          display: "flex", justifyContent: "space-between", alignItems: "center",
        }}>
          <span style={{ fontFamily: "var(--font-data)", fontSize: "0.65rem", color: "var(--outline)" }}>WALLET</span>
          <span style={{ fontFamily: "var(--font-data)", fontSize: "0.85rem", color: "var(--cyan-glow)", fontWeight: 600 }}>
            ₹{displayBalance.toLocaleString()}
          </span>
        </div>
        <button
          onClick={handleLogout}
          style={{
            width: "100%", display: "flex", alignItems: "center", gap: 8,
            padding: "8px 12px", background: "transparent", border: "none",
            color: "var(--outline)", cursor: "pointer", borderRadius: 8,
            fontSize: "0.85rem", fontFamily: "var(--font-body)", fontWeight: 500,
            transition: "color 0.2s",
          }}
          onMouseEnter={e => (e.currentTarget.style.color = "#f87171")}
          onMouseLeave={e => (e.currentTarget.style.color = "var(--outline)")}
        >
          <LogOut size={14} />
          Sign Out
        </button>
      </div>
    </aside>
    </>
  );
}
