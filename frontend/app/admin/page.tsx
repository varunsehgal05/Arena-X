"use client";
import AppLayout from "@/components/layout/AppLayout";
import { motion } from "motion/react";
import { ShieldAlert, Users, Award, CheckCircle, XCircle, RefreshCw, Database, Trophy, Trash2, Search } from "lucide-react";
import { useMemo, useState } from "react";
import { formatINR } from "@/lib/config";
import { api } from "@/lib/api";
import { useLiveData } from "@/lib/useLiveData";

export default function AdminPage() {
  const { data: stats, loading: statsLoading, refresh: refreshStats } = useLiveData(
    () => api.admin.getStats(),
    { interval: 30000 }
  );
  const { data: reportsData, refresh: refreshReports } = useLiveData(
    () => api.admin.getReports(),
    { interval: 30000 }
  );
  const { data: clansData, refresh: refreshClans } = useLiveData(
    () => api.admin.getPendingClans(),
    { interval: 30000 }
  );
  const { data: tournamentsData, refresh: refreshTournaments } = useLiveData(
    () => api.tournaments.getAll(),
    { interval: 30000 }
  );
  const { data: allClansData, refresh: refreshAllClans } = useLiveData(
    () => api.clans.getAll(),
    { interval: 30000 }
  );

  const tournaments = tournamentsData ?? [];
  const allClans = allClansData ?? [];

  const [userQuery, setUserQuery] = useState("");
  const [searchResults, setSearchResults] = useState<any[]>([]);
  const [banReason, setBanReason] = useState("");

  const reports = reportsData ?? [];
  const clans = clansData ?? [];

  const platformStats = useMemo(() => [
    { label: "Active Users", val: stats?.activeUsers?.toLocaleString?.() ?? stats?.activeUsers ?? "—", icon: Users, col: "var(--cyan)" },
    { label: "Pending Disputes", val: String(stats?.pendingDisputes ?? "—"), icon: ShieldAlert, col: "var(--purple)" },
    { label: "Clans Registered", val: String(stats?.registeredClans ?? "—"), icon: Award, col: "var(--cyan)" },
    { label: "Database Connection", val: stats?.database ?? "—", icon: Database, col: "#4ade80" },
  ], [stats]);

  const resolveReport = async (id: string, action: string) => {
    await api.admin.resolveReport(id, action);
    refreshReports();
  };

  const verifyClan = async (id: string, action: string) => {
    await api.admin.verifyClan(id, action);
    refreshClans();
    refreshStats();
    refreshAllClans();
  };

  const handleDeleteTournament = async (id: string, title: string) => {
    if (confirm(`Are you sure you want to delete the tournament "${title}"? All entry fees will be refunded.`)) {
      try {
        await api.admin.deleteTournament(id);
        alert("Tournament deleted successfully");
        refreshTournaments();
        refreshStats();
      } catch (err: any) {
        alert(err.message || "Failed to delete tournament");
      }
    }
  };

  const handleDeleteClan = async (id: string, name: string) => {
    if (confirm(`Are you sure you want to disband the clan "${name}"?`)) {
      try {
        await api.admin.deleteClan(id);
        alert("Clan deleted successfully");
        refreshAllClans();
        refreshClans();
        refreshStats();
      } catch (err: any) {
        alert(err.message || "Failed to delete clan");
      }
    }
  };

  const handleUserSearch = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!userQuery.trim()) return;
    try {
      const res = await api.search.query(userQuery, "user");
      const users = (res || []).filter((item: any) => item.username !== undefined);
      setSearchResults(users);
    } catch (err: any) {
      alert("Failed to search users: " + err.message);
    }
  };

  const handleBanToggle = async (userId: string, currentBanned: boolean, name: string) => {
    const actionText = currentBanned ? "unban" : "ban";
    if (confirm(`Are you sure you want to ${actionText} ${name}?`)) {
      try {
        await api.admin.banPlayer(userId, !currentBanned, banReason || undefined);
        alert(`Successfully ${currentBanned ? 'unbanned' : 'banned'} ${name}`);
        setBanReason("");
        const res = await api.search.query(userQuery, "user");
        const users = (res || []).filter((item: any) => item.username !== undefined);
        setSearchResults(users);
        refreshStats();
      } catch (err: any) {
        alert(err.message || "Failed to toggle ban status");
      }
    }
  };

  const handleRefresh = () => {
    refreshStats();
    refreshReports();
    refreshClans();
    refreshTournaments();
    refreshAllClans();
  };

  return (
    <AppLayout>
      <div style={{ maxWidth: 1100 }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 28 }}>
          <div>
            <h1 className="headline-lg" style={{ margin: 0, fontSize: "1.8rem" }}>Admin Dashboard</h1>
            <p style={{ color: "var(--on-surface-variant)", marginTop: 6, fontSize: "0.875rem" }}>
              ARENA X Global administration, role moderation, and verification system.
            </p>
          </div>
          <button className="btn-ghost btn-sm" onClick={handleRefresh} style={{ display: "flex", alignItems: "center", gap: 6 }}>
            <RefreshCw size={13} className={statsLoading ? "animate-spin" : ""} />
            Refresh Data
          </button>
        </div>

        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(240px, 1fr))", gap: 18, marginBottom: 28 }}>
          {platformStats.map((stat, i) => (
            <motion.div key={stat.label} initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.05 }} className="glass" style={{ padding: 20 }}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                <span style={{ fontFamily: "var(--font-data)", fontSize: "0.65rem", color: "var(--outline)", letterSpacing: "0.1em", textTransform: "uppercase" }}>{stat.label}</span>
                <stat.icon size={18} color={stat.col} />
              </div>
              <div style={{ fontSize: "1.3rem", fontWeight: 800, marginTop: 10, color: "#fff" }}>{stat.val}</div>
            </motion.div>
          ))}
        </div>

        <div style={{ display: "grid", gridTemplateColumns: "1.3fr 1fr", gap: 24 }}>
          <div>
            <div style={{ marginBottom: 16 }}>
              <h2 className="headline-md" style={{ fontSize: "1.1rem" }}>Dispute & Toxicity Reports</h2>
            </div>
            <div className="glass" style={{ overflow: "hidden" }}>
              {reports.length === 0 && (
                <div style={{ padding: 24, textAlign: "center", color: "var(--outline)" }}>No reports pending</div>
              )}
              {reports.map((r: any) => (
                <div key={r._id || r.id} style={{ padding: "18px 20px", borderBottom: "1px solid rgba(80,66,84,0.2)" }}>
                  <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 8 }}>
                    <span style={{ fontFamily: "var(--font-data)", fontSize: "0.7rem", color: "var(--purple-glow)" }}>{r._id?.toString().slice(-6) || r.id}</span>
                    <span className={`badge-${r.status === "pending" ? "amber" : "green"}`}>{r.status}</span>
                  </div>
                  <div style={{ fontWeight: 600, marginBottom: 4 }}>{r.type} — {r.reported?.name || "Unknown"}</div>
                  <div style={{ fontSize: "0.8rem", color: "var(--on-surface-variant)", marginBottom: 12 }}>{r.description}</div>
                  {r.status === "pending" && (
                    <div style={{ display: "flex", gap: 8 }}>
                      <button className="btn-primary btn-sm" onClick={() => resolveReport(r._id || r.id, "resolve")}>
                        <CheckCircle size={12} /> Resolve
                      </button>
                      <button className="btn-ghost btn-sm" onClick={() => resolveReport(r._id || r.id, "dismiss")}>
                        <XCircle size={12} /> Dismiss
                      </button>
                    </div>
                  )}
                </div>
              ))}
            </div>
          </div>

          <div>
            <div style={{ marginBottom: 16 }}>
              <h2 className="headline-md" style={{ fontSize: "1.1rem" }}>Pending Clan Verifications</h2>
            </div>
            <div className="glass" style={{ overflow: "hidden" }}>
              {clans.length === 0 && (
                <div style={{ padding: 24, textAlign: "center", color: "var(--outline)" }}>No pending clans</div>
              )}
              {clans.map((c: any) => (
                <div key={c._id || c.id} style={{ padding: "18px 20px", borderBottom: "1px solid rgba(80,66,84,0.2)" }}>
                  <div style={{ fontWeight: 700, marginBottom: 4 }}>{c.name} {c.tag}</div>
                  <div style={{ fontSize: "0.8rem", color: "var(--on-surface-variant)", marginBottom: 12 }}>
                    Leader: {c.leader?.name || "Unknown"} · {c.members?.length || 0} members
                  </div>
                  <div style={{ display: "flex", gap: 8 }}>
                    <button className="btn-primary btn-sm" onClick={() => verifyClan(c._id || c.id, "approve")}>
                      <CheckCircle size={12} /> Approve
                    </button>
                    <button className="btn-ghost btn-sm" onClick={() => verifyClan(c._id || c.id, "reject")}>
                      <XCircle size={12} /> Reject
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Manage Tournaments & Clans */}
        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 24, marginTop: 28 }}>
          <div>
            <div style={{ marginBottom: 16 }}>
              <h2 className="headline-md" style={{ fontSize: "1.1rem" }}>Active Tournaments</h2>
            </div>
            <div className="glass" style={{ maxHeight: 300, overflowY: "auto" }}>
              {tournaments.length === 0 && (
                <div style={{ padding: 24, textAlign: "center", color: "var(--outline)" }}>No tournaments active</div>
              )}
              {tournaments.map((t: any) => (
                <div key={t._id || t.id} style={{ padding: "14px 18px", borderBottom: "1px solid rgba(80,66,84,0.2)", display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                  <div>
                    <div style={{ fontWeight: 700, fontSize: "0.9rem" }}>{t.title}</div>
                    <div style={{ fontSize: "0.75rem", color: "var(--outline)", marginTop: 4 }}>
                      Fee: {formatINR(t.entryFee)} · {t.teams?.length || 0}/{t.maxTeams} teams
                    </div>
                  </div>
                  <button className="btn-ghost btn-sm" onClick={() => handleDeleteTournament(t._id || t.id, t.title)} style={{ color: "#ef4444", padding: 6 }}>
                    <Trash2 size={14} />
                  </button>
                </div>
              ))}
            </div>
          </div>

          <div>
            <div style={{ marginBottom: 16 }}>
              <h2 className="headline-md" style={{ fontSize: "1.1rem" }}>All Clans</h2>
            </div>
            <div className="glass" style={{ maxHeight: 300, overflowY: "auto" }}>
              {allClans.length === 0 && (
                <div style={{ padding: 24, textAlign: "center", color: "var(--outline)" }}>No clans registered</div>
              )}
              {allClans.map((c: any) => (
                <div key={c._id || c.id} style={{ padding: "14px 18px", borderBottom: "1px solid rgba(80,66,84,0.2)", display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                  <div>
                    <div style={{ fontWeight: 700, fontSize: "0.9rem" }}>{c.name} {c.tag}</div>
                    <div style={{ fontSize: "0.75rem", color: "var(--outline)", marginTop: 4 }}>
                      Region: {c.region} · Members: {c.members?.length || 0}
                    </div>
                  </div>
                  <button className="btn-ghost btn-sm" onClick={() => handleDeleteClan(c._id || c.id, c.name)} style={{ color: "#ef4444", padding: 6 }}>
                    <Trash2 size={14} />
                  </button>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* User Moderation (Ban / Unban) */}
        <div style={{ marginTop: 28, marginBottom: 40 }}>
          <div style={{ marginBottom: 16 }}>
            <h2 className="headline-md" style={{ fontSize: "1.1rem" }}>User Moderation & Banning</h2>
          </div>
          <div className="glass" style={{ padding: 24 }}>
            <form onSubmit={handleUserSearch} style={{ display: "flex", gap: 10, marginBottom: 20 }}>
              <div style={{ flex: 1, position: "relative" }}>
                <input
                  type="text"
                  placeholder="Search user by username or name..."
                  value={userQuery}
                  onChange={(e) => setUserQuery(e.target.value)}
                  style={{
                    width: "100%", padding: "10px 14px 10px 36px", borderRadius: 8,
                    background: "rgba(0,0,0,0.25)", border: "1px solid rgba(255,255,255,0.08)",
                    color: "#fff", fontSize: "0.875rem"
                  }}
                />
                <Search size={14} style={{ position: "absolute", left: 12, top: "50%", transform: "translateY(-50%)", color: "var(--outline)" }} />
              </div>
              <button type="submit" className="btn-primary" style={{ padding: "10px 20px" }}>
                Search
              </button>
            </form>

            {searchResults.length > 0 && (
              <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
                <div style={{ display: "flex", gap: 10, alignItems: "center", marginBottom: 6 }}>
                  <input
                    type="text"
                    placeholder="Ban reason (optional)..."
                    value={banReason}
                    onChange={(e) => setBanReason(e.target.value)}
                    style={{
                      flex: 1, padding: "8px 12px", borderRadius: 6,
                      background: "rgba(0,0,0,0.15)", border: "1px solid rgba(255,255,255,0.06)",
                      color: "#fff", fontSize: "0.8rem"
                    }}
                  />
                </div>
                <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
                  {searchResults.map((user: any) => (
                    <div key={user._id || user.id} style={{
                      display: "flex", justifyContent: "space-between", alignItems: "center",
                      padding: "12px 16px", borderRadius: 8, background: "rgba(255,255,255,0.02)",
                      border: "1px solid rgba(255,255,255,0.04)"
                    }}>
                      <div>
                        <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                          <span style={{ fontWeight: 700, fontSize: "0.9rem" }}>{user.name}</span>
                          <span style={{ color: "var(--outline)", fontSize: "0.8rem" }}>@{user.username}</span>
                          {user.banned && <span className="badge-red" style={{ fontSize: "0.6rem", padding: "1px 6px" }}>Banned</span>}
                        </div>
                        {user.banned && user.bannedReason && (
                          <div style={{ fontSize: "0.75rem", color: "#f87171", marginTop: 4 }}>
                            Reason: {user.bannedReason}
                          </div>
                        )}
                      </div>
                      <button
                        onClick={() => handleBanToggle(user._id || user.id, !!user.banned, user.name)}
                        className="btn-ghost btn-sm"
                        style={{
                          background: user.banned ? "rgba(74,222,128,0.1)" : "rgba(239,68,68,0.1)",
                          color: user.banned ? "#4ade80" : "#ef4444",
                          borderColor: user.banned ? "rgba(74,222,128,0.2)" : "rgba(239,68,68,0.2)",
                          borderWidth: 1, borderStyle: "solid",
                          padding: "6px 12px", borderRadius: 6, fontSize: "0.75rem", fontWeight: 600
                        }}
                      >
                        {user.banned ? "Unban" : "Ban User"}
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            )}
            {searchResults.length === 0 && userQuery.trim() && (
              <div style={{ padding: 12, textAlign: "center", color: "var(--outline)", fontSize: "0.8rem" }}>
                No players found.
              </div>
            )}
          </div>
        </div>
      </div>
    </AppLayout>
  );
}
