"use client";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { Bell, Search, Zap, User, LogOut, Menu, BookOpen, Info, ShieldAlert } from "lucide-react";
import { API_BASE } from "@/lib/config";
import { useState, useEffect } from "react";

export default function Topbar({
  hasNewNotification,
  setHasNewNotification,
  onMenuClick
}: {
  hasNewNotification?: boolean,
  setHasNewNotification?: (val: boolean) => void,
  onMenuClick?: () => void
} = {}) {
  const pathname = usePathname();
  const router = useRouter();
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [notifications, setNotifications] = useState<any[]>([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [currentUser, setCurrentUser] = useState<any>(null);

  useEffect(() => {
    if (notifOpen && setHasNewNotification) {
      setHasNewNotification(false);
    }
  }, [notifOpen, setHasNewNotification]);

  const fetchNotifications = () => {
    const token = localStorage.getItem("token");
    if (!token) return;
    fetch(`${API_BASE}/notifications`, {
      headers: { Authorization: `Bearer ${token}` }
    })
      .then(r => r.json())
      .then(data => {
        if (data.success) {
          setNotifications(data.data || []);
          setUnreadCount(data.unreadCount || 0);
        }
      })
      .catch(() => { });
  };

  useEffect(() => {
    fetchNotifications();
  }, [hasNewNotification]);

  const markAllRead = () => {
    const token = localStorage.getItem("token");
    if (!token) return;
    fetch(`${API_BASE}/notifications/read-all`, {
      method: "PATCH",
      headers: { Authorization: `Bearer ${token}` }
    }).then(() => {
      setUnreadCount(0);
      setNotifications(prev => prev.map(n => ({ ...n, read: true })));
    });
  };

  useEffect(() => {
    // Get from localStorage first
    const stored = localStorage.getItem("user");
    if (stored) {
      try { setCurrentUser(JSON.parse(stored)); } catch { }
    }
    // Then fetch fresh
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

  const user = currentUser;
  const displayName = user?.name || user?.username || "Guest";
  const displayAvatar = user?.avatar || `https://api.dicebear.com/7.x/initials/svg?seed=${encodeURIComponent(displayName)}&background=6366F1&color=fff`;
  const displayLevel = user?.level ?? 1;
  const displayXp = user?.xp ?? 0;
  const displayXpNext = user?.xpNext ?? 1000;

  const getTitle = () => {
    const map: Record<string, string> = {
      "/dashboard": "Dashboard",
      "/tournaments": "Tournaments",
      "/scrims": "Scrims",
      "/leaderboard": "Leaderboard",
      "/clans": "Clans",
      "/communities": "Communities",
      "/messages": "Messages",
      "/social": "Following",
      "/achievements": "Achievements",
      "/wallet": "Wallet",
      "/notifications": "Notifications",
      "/settings": "Settings",
      "/profile": "My Profile",
      "/recruit": "Recruitment",
      "/host": "Host Center",
      "/support": "Support",
      "/admin": "Admin Panel",
      "/search": "Search Results",
      "/rules": "Platform Rules",
      "/about": "About Arena-X",
    };
    for (const [key, val] of Object.entries(map)) {
      if (pathname.startsWith(key)) return val;
    }
    return "ARENA X";
  };

  const handleSearchSubmit = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Enter") {
      router.push(`/search?q=${encodeURIComponent(searchQuery)}`);
      setSearchOpen(false);
    }
  };

  const handleLogout = () => {
    localStorage.removeItem("token");
    document.cookie = "access_token=; path=/; expires=Thu, 01 Jan 1970 00:00:00 GMT";
    localStorage.removeItem("user");
    router.push("/auth");
  };

  return (
    <header className="px-6 py-4" style={{
      display: "flex", alignItems: "center", justifyContent: "space-between",
      borderBottom: "1px solid rgba(255, 255, 255, 0.05)",
      background: "rgba(10, 12, 16, 0.65)", backdropFilter: "blur(20px)",
      position: "sticky", top: 0, zIndex: 9999,
    }}>
      <div style={{ display: "flex", alignItems: "center", gap: 16, flex: 1 }}>
        <button
          className="mobile-only-flex"
          onClick={onMenuClick}
          style={{ background: "transparent", border: "none", color: "var(--outline)", cursor: "pointer", padding: "4px" }}
        >
          <Menu size={24} />
        </button>
        <h1 style={{
          fontFamily: "var(--font-headline)",
          fontSize: "1rem",
          fontWeight: 800,
          color: "#fff",
          margin: 0,
          letterSpacing: "0.15em",
          textTransform: "uppercase",
          display: "flex", alignItems: "center", gap: 8
        }}>
          <div style={{ width: 6, height: 16, background: "var(--accent-cyan)", borderRadius: 12 }}></div>
          {getTitle()}
        </h1>
      </div>

      {/* Search Input */}
      <div style={{ position: "relative" }}>
        {searchOpen ? (
          <input
            autoFocus
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            onKeyDown={handleSearchSubmit}
            onBlur={() => setTimeout(() => setSearchOpen(false), 300)}
            placeholder="Search Arena-X..."
            style={{
              background: "rgba(255,255,255,0.03)",
              border: "1px solid rgba(255,255,255,0.1)",
              borderRadius: 8,
              padding: "8px 14px 8px 36px",
              color: "#fff",
              fontFamily: "var(--font-body)",
              fontSize: "0.85rem",
              outline: "none",
              width: 240,
              transition: "all 0.2s",
              boxShadow: "0 0 15px rgba(0,240,255,0.05)",
            }}
          />
        ) : (
          <button
            onClick={() => setSearchOpen(true)}
            onMouseEnter={e => { e.currentTarget.style.background = "rgba(255,255,255,0.08)"; }}
            onMouseLeave={e => { e.currentTarget.style.background = "rgba(255,255,255,0.03)"; }}
            style={{
              background: "rgba(255,255,255,0.03)",
              border: "1px solid rgba(255,255,255,0.08)",
              borderRadius: 8,
              padding: "8px 12px",
              color: "var(--outline)",
              cursor: "pointer",
              display: "flex",
              alignItems: "center",
              gap: 8,
              fontSize: "0.8rem",
              fontFamily: "var(--font-body)",
              transition: "all 0.2s",
            }}
          >
            <Search size={14} color="var(--outline)" />
            <span style={{ opacity: 0.8 }}>Search</span>
            <span style={{ fontFamily: "var(--font-data)", fontSize: "0.65rem", background: "rgba(0,0,0,0.3)", padding: "2px 6px", borderRadius: 4, opacity: 0.6 }}>⌘K</span>
          </button>
        )}
        {searchOpen && (
          <Search size={14} color="var(--outline)" style={{ position: "absolute", left: 12, top: "50%", transform: "translateY(-50%)", pointerEvents: "none" }} />
        )}
      </div>


      {/* Updates & Navigation */}
      <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
        {(user?.role === 'admin' || user?.role === 'sub_admin' || user?.role === 'owner') && (
          <>
            <Link href="/rules" style={{
              textDecoration: "none", color: "var(--on-surface-variant)", fontSize: "0.8rem",
              fontWeight: 600, display: "flex", alignItems: "center", gap: 6,
              padding: "8px 12px", borderRadius: 8,
              transition: "all 0.2s"
            }} onMouseEnter={e => { e.currentTarget.style.color = "#fff"; e.currentTarget.style.background = "rgba(255,255,255,0.05)"; }} onMouseLeave={e => { e.currentTarget.style.color = "var(--on-surface-variant)"; e.currentTarget.style.background = "transparent"; }}>
              <BookOpen size={14} />
              <span className="desktop-only">Rules</span>
            </Link>
            <Link href="/about" style={{
              textDecoration: "none", color: "var(--on-surface-variant)", fontSize: "0.8rem",
              fontWeight: 600, display: "flex", alignItems: "center", gap: 6,
              padding: "8px 12px", borderRadius: 8,
              transition: "all 0.2s"
            }} onMouseEnter={e => { e.currentTarget.style.color = "#fff"; e.currentTarget.style.background = "rgba(255,255,255,0.05)"; }} onMouseLeave={e => { e.currentTarget.style.color = "var(--on-surface-variant)"; e.currentTarget.style.background = "transparent"; }}>
              <Info size={14} />
              <span className="desktop-only">About Us</span>
            </Link>
            <Link href="/updates" style={{
              textDecoration: "none", color: "var(--accent-cyan)", opacity: 0.8, fontSize: "0.8rem",
              fontWeight: 600, display: "flex", alignItems: "center", gap: 6,
              padding: "8px 12px", borderRadius: 8,
              transition: "all 0.2s"
            }} onMouseEnter={e => { e.currentTarget.style.opacity = "1"; e.currentTarget.style.background = "rgba(0,240,255,0.1)"; }} onMouseLeave={e => { e.currentTarget.style.opacity = "0.8"; e.currentTarget.style.background = "transparent"; }}>
              <Zap size={14} />
              <span className="desktop-only">Updates</span>
            </Link>
            <div style={{ width: 1, height: 20, background: "rgba(255,255,255,0.1)", margin: "0 8px" }}></div>
          </>
        )}

        <div style={{ position: "relative" }}>
          <button
            onClick={() => setNotifOpen(!notifOpen)}
            onMouseEnter={e => { e.currentTarget.style.background = "rgba(255,255,255,0.05)"; e.currentTarget.style.color = "#fff"; }}
            onMouseLeave={e => { e.currentTarget.style.background = "transparent"; e.currentTarget.style.color = "var(--outline)"; }}
            style={{
              background: "transparent", border: "none", cursor: "pointer",
              color: "var(--outline)", padding: 8, borderRadius: 8,
              display: "flex", alignItems: "center", transition: "all 0.2s",
            }}>
            <Bell size={18} />
            {unreadCount > 0 && (
              <span style={{
                position: "absolute", top: 2, right: 2,
                width: 14, height: 14, borderRadius: "50%",
                background: "var(--purple)",
                boxShadow: "0 0 6px var(--purple)",
                fontSize: "0.6rem", color: "#fff",
                display: "flex", alignItems: "center", justifyContent: "center",
                fontWeight: 700
              }}>{unreadCount > 9 ? '9+' : unreadCount}</span>
            )}
          </button>

          {notifOpen && (
            <>
              <div onClick={() => setNotifOpen(false)} style={{ position: "fixed", inset: 0, zIndex: 99 }} />
              <div style={{
                position: "absolute", right: 0, top: "calc(100% + 10px)",
                width: 340, maxHeight: 420, overflowY: "auto",
                padding: 12, zIndex: 100, display: "flex", flexDirection: "column", gap: 8,
                background: "rgba(18, 18, 18, 0.95)", backdropFilter: "blur(24px)", border: "1px solid var(--border)",
                borderRadius: "8px", boxShadow: "0 10px 40px rgba(0,0,0,0.6)",
              }}>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 8 }}>
                  <span style={{ fontSize: "0.9rem", fontWeight: 700, color: "var(--on-surface)" }}>Notifications</span>
                  {unreadCount > 0 && (
                    <button onClick={markAllRead} style={{ background: "transparent", border: "none", color: "var(--purple-glow)", fontSize: "0.75rem", cursor: "pointer" }}>Mark all read</button>
                  )}
                </div>

                {notifications.length === 0 ? (
                  <div style={{ textAlign: "center", padding: "24px 0", color: "var(--outline)", fontSize: "0.8rem" }}>No notifications yet.</div>
                ) : (
                  notifications.map(n => {
                    const titleText = n.title || n.subject || n.name || (n.message ? n.message.slice(0, 40) : "Notification");
                    const bodyText = n.body || n.description || n.text || n.message || "";
                    const isStrike = titleText.toLowerCase().includes("strike") || bodyText.toLowerCase().includes("strike") || n.type === "strike";
                    return (
                      <div key={n._id || Math.random()} style={{
                        padding: 12, borderRadius: 8,
                        background: n.read ? "var(--surface-container-low)" : "var(--surface-container-high)",
                        border: "1px solid", borderColor: isStrike ? "var(--destructive)" : (n.read ? "transparent" : "var(--border)"),
                      }}>
                        <div style={{ display: "flex", alignItems: "center", gap: 6, fontSize: "0.85rem", fontWeight: 700, color: isStrike ? "var(--destructive)" : "var(--on-surface)" }}>
                          {isStrike && <ShieldAlert size={14} color="var(--destructive)" />}
                          <span>{titleText}</span>
                        </div>
                        {bodyText && titleText !== bodyText && (
                          <div style={{ fontSize: "0.75rem", color: "var(--on-surface-variant)", marginTop: 4, lineHeight: 1.4 }}>{bodyText}</div>
                        )}
                        <div style={{ fontSize: "0.7rem", color: "var(--outline)", marginTop: 6, display: "flex", justifyContent: "space-between" }}>
                          <span>{new Date(n.createdAt || Date.now()).toLocaleDateString()} {new Date(n.createdAt || Date.now()).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>
                          {isStrike && <span style={{ color: "var(--destructive)", fontWeight: 600 }}>Strike Alert</span>}
                        </div>
                      </div>
                    );
                  })
                )}

                <Link href="/notifications" onClick={() => setNotifOpen(false)} style={{
                  textAlign: "center", fontSize: "0.8rem", color: "var(--purple-glow)", textDecoration: "none", marginTop: 8, display: "block"
                }}>
                  View All Notifications
                </Link>
              </div>
            </>
          )}
        </div>
      </div>

      {/* Avatar with Dropdown */}
      <div style={{ position: "relative" }}>
        <img
          src={displayAvatar}
          alt={displayName}
          onError={(e) => { e.currentTarget.src = `https://ui-avatars.com/api/?name=${encodeURIComponent(displayName)}&background=random`; }}
          onClick={() => setDropdownOpen(!dropdownOpen)}
          style={{ width: 34, height: 34, borderRadius: "20%", cursor: "pointer", display: "block", objectFit: "cover", border: "1px solid rgba(255,255,255,0.15)", transition: "all 0.2s" }}
          onMouseEnter={e => { e.currentTarget.style.borderColor = "var(--accent-cyan)"; e.currentTarget.style.transform = "scale(1.05)"; }}
          onMouseLeave={e => { e.currentTarget.style.borderColor = "rgba(255,255,255,0.15)"; e.currentTarget.style.transform = "scale(1)"; }}
        />

        {dropdownOpen && (
          <>
            <div
              onClick={() => setDropdownOpen(false)}
              style={{ position: "fixed", inset: 0, zIndex: 99 }}
            />
            <div style={{
              position: "absolute",
              right: 0,
              top: "calc(100% + 10px)",
              width: 180,
              padding: 6,
              zIndex: 100,
              display: "flex",
              flexDirection: "column",
              gap: 4,
              background: "rgba(18, 18, 18, 0.95)",
              backdropFilter: "blur(24px)",
              border: "1px solid rgba(255, 255, 255, 0.1)",
              borderRadius: "8px",
              boxShadow: "0 10px 40px rgba(0,0,0,0.6)",
            }}>
              {/* User info header */}
              <div style={{ padding: "6px 12px 10px", borderBottom: "1px solid var(--border)", marginBottom: 4 }}>
                <div style={{ fontSize: "0.8rem", fontWeight: 600, color: "var(--on-surface)" }}>{displayName}</div>
                <div style={{ fontSize: "0.65rem", color: "var(--outline)", fontFamily: "var(--font-data)" }}>
                  {user?.rank || "Player"}
                </div>
              </div>

              <Link
                href="/profile"
                onClick={() => setDropdownOpen(false)}
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: 8,
                  padding: "8px 12px",
                  borderRadius: 6,
                  color: "var(--on-surface)",
                  textDecoration: "none",
                  fontSize: "0.8rem",
                  transition: "background 0.2s",
                }}
                onMouseEnter={e => (e.currentTarget.style.background = "var(--surface-container-high)")}
                onMouseLeave={e => (e.currentTarget.style.background = "transparent")}
              >
                <User size={14} color="var(--purple-glow)" />
                <span>View Profile</span>
              </Link>
              <button
                onClick={handleLogout}
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: 8,
                  width: "100%",
                  textAlign: "left",
                  background: "transparent",
                  border: "none",
                  padding: "8px 12px",
                  borderRadius: 6,
                  color: "var(--destructive)",
                  fontSize: "0.8rem",
                  cursor: "pointer",
                  transition: "background 0.2s",
                }}
                onMouseEnter={e => (e.currentTarget.style.background = "rgba(239, 68, 68, 0.1)")}
                onMouseLeave={e => (e.currentTarget.style.background = "transparent")}
              >
                <LogOut size={14} />
                <span>Logout</span>
              </button>
            </div>
          </>
        )}
      </div>
    </header>
  );
}
