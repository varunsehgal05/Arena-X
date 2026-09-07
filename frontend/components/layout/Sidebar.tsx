"use client";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { motion } from "motion/react";
import {
  Home, Trophy, Swords, Users, MessageSquare, Globe,
  Star, BarChart2, Award, Wallet, Bell, Settings,
  Shield, ChevronRight, Zap, LogOut, AlertTriangle, Lock, Play,
  ShieldAlert, X, Terminal, ClipboardList, Activity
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
      { href: "/notice-board", icon: ClipboardList, label: "Notice Board" },
      { href: "/reports", icon: AlertTriangle, label: "Reports" },
    ],
  },
  {
    label: "Profile",
    items: [
      { href: "/achievements", icon: Award, label: "Achievements" },
      { href: "/requests", icon: Activity, label: "My Requests" },
      { href: "/wallet", icon: Wallet, label: "Wallet" },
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
      try { setCurrentUser(JSON.parse(stored)); } catch { }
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
      .catch(() => { });
  }, []);

  const handleLogout = () => {
    localStorage.removeItem("token");
    document.cookie = "access_token=; path=/; expires=Thu, 01 Jan 1970 00:00:00 GMT";
    localStorage.removeItem("user");
    router.push("/auth");
  };

  const user = currentUser;
  const isAdmin = user?.role === "admin" || user?.role === "sub_admin" || user?.role === "owner";
  const isOwner = user?.role === "owner";
  const displayName = user?.name || user?.username || "Guest";
  const displayTag = user?.tag || "";
  const displayBalance = user?.walletBalance ?? 0;
  const displayAvatar = user?.avatar || `https://api.dicebear.com/7.x/initials/svg?seed=${encodeURIComponent(displayName)}&background=6366F1&color=fff`;

  let allSections = [...NAV_SECTIONS];
  if (isAdmin) allSections.push(ADMIN_SECTION);
  if (isOwner) {
    allSections.push({
      label: "Owner Control",
      items: [
        { href: "/owner", icon: ShieldAlert, label: "Owner Dashboard" },
      ],
    });
  }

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
        <div style={{ padding: "24px 16px 16px", borderBottom: "1px solid var(--border)", display: "flex", justifyContent: "space-between", alignItems: "center" }}>
          <Link href="/" style={{ textDecoration: "none" }} onClick={() => setIsMobileOpen?.(false)}>
            <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
              <div className="sidebar-logo-icon" style={{
                width: 36, height: 36, borderRadius: 8,
                background: "linear-gradient(135deg, var(--purple), var(--cyan))",
                display: "flex", alignItems: "center", justifyContent: "center",
                fontSize: "1.1rem", fontWeight: 900,
                fontFamily: "var(--font-headline)",
                color: "#fff", flexShrink: 0,
                boxShadow: "0 0 15px rgba(99,102,241,0.4)",
              }}>X</div>
              <div>
                <div className="sidebar-logo-text" style={{ fontFamily: "var(--font-headline)", fontWeight: 800, fontSize: "1rem", color: "var(--on-surface)", letterSpacing: "-0.02em" }}>
                  ARENA<span className="sidebar-logo-accent" style={{ color: "var(--purple-glow)" }}>X</span>
                </div>
                <div style={{ fontFamily: "var(--font-data)", fontSize: "0.6rem", color: "var(--outline)", letterSpacing: "0.12em" }}>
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
            margin: "16px 12px",
            padding: "12px",
            background: "var(--surface-container)",
            border: "1px solid var(--border)",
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
                onError={(e) => { e.currentTarget.src = `https://ui-avatars.com/api/?name=${encodeURIComponent(displayName)}&background=random`; }}
                style={{ width: 36, height: 36, borderRadius: "50%", objectFit: "cover" }}
              />
              <span className="dot-live" style={{ position: "absolute", bottom: 0, right: 0 }} />
            </div>
            <div style={{ flex: 1, minWidth: 0 }}>
              <div style={{ fontWeight: 600, fontSize: "0.85rem", color: "var(--on-surface)", whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>
                {displayName}
              </div>
              <div style={{ fontFamily: "var(--font-data)", fontSize: "0.65rem", color: isAdmin ? "#FBBF24" : "var(--purple-glow)" }}>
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
                    <item.icon size={18} />
                    <span style={{ flex: 1 }}>{item.label}</span>
                    {badge && badge > 0 ? (
                      <span style={{
                        background: "var(--purple)",
                        color: "#fff",
                        borderRadius: 99,
                        fontSize: "0.6rem",
                        fontFamily: "var(--font-data)",
                        fontWeight: 600,
                        padding: "2px 6px",
                        minWidth: 20,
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
        <div style={{ padding: "16px 12px 24px", borderTop: "1px solid var(--border)" }}>
          <div style={{
            background: "var(--surface-container-low)",
            border: "1px solid var(--border)",
            borderRadius: 8,
            padding: "10px 14px",
            marginBottom: 12,
            display: "flex", justifyContent: "space-between", alignItems: "center",
          }}>
            <span style={{ fontFamily: "var(--font-data)", fontSize: "0.65rem", color: "var(--outline)" }}>WALLET</span>
            <span style={{ fontFamily: "var(--font-data)", fontSize: "0.85rem", color: "var(--cyan-glow)", fontWeight: 700 }}>
              ₹{displayBalance.toLocaleString()}
            </span>
          </div>
          <button
            onClick={handleLogout}
            style={{
              width: "100%", display: "flex", alignItems: "center", gap: 10,
              padding: "10px 14px", background: "transparent", border: "1px solid transparent",
              color: "var(--outline)", cursor: "pointer", borderRadius: 8,
              fontSize: "0.85rem", fontFamily: "var(--font-body)", fontWeight: 500,
              transition: "all 0.2s",
            }}
            onMouseEnter={e => { e.currentTarget.style.color = "#EF4444"; e.currentTarget.style.background = "var(--surface-container-low)"; }}
            onMouseLeave={e => { e.currentTarget.style.color = "var(--outline)"; e.currentTarget.style.background = "transparent"; }}
          >
            <LogOut size={16} />
            Sign Out
          </button>
        </div>
      </aside>
    </>
  );
}
