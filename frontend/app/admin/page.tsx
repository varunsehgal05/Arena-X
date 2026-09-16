"use client";
import { useRouter } from "next/navigation";
import AppLayout from "@/components/layout/AppLayout";
import { motion, AnimatePresence } from "motion/react";
import { tabContentVariants } from "@/lib/animations";
import {
  ShieldAlert,
  Users,
  Award,
  CheckCircle,
  XCircle,
  RefreshCw,
  Database,
  Trophy,
  Trash2,
  Search,
  CreditCard,
  Send,
  Eye,
  DollarSign,
  MessageSquare,
  Video,
  Shield,
  UserX,
  AlertTriangle,
  FileText,
  Tv,
  Upload,
  Settings,
  Key
} from "lucide-react";
import Link from "next/link";
import { useMemo, useState, useEffect } from "react";
import { formatINR } from "@/lib/config";
import { api } from "@/lib/api";
import { useLiveData } from "@/lib/useLiveData";

import Unauthorized from "@/components/ui/Unauthorized";

export default function AdminPage() {
  const [currentUser, setCurrentUser] = useState<any>(null);
  const [isUnauthorized, setIsUnauthorized] = useState(false);
  const router = useRouter();

  useEffect(() => {
    try {
      const local = localStorage.getItem("user");
      if (local) {
        const user = JSON.parse(local);
        if (user.role !== "admin" && user.role !== "sub_admin" && user.role !== "owner") {
          setIsUnauthorized(true);
        } else {
          setCurrentUser(user);
        }
      } else {
        router.push("/auth");
      }
    } catch (e) {
      router.push("/auth");
    }
  }, [router]);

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
  const { data: pendingTournamentsData, refresh: refreshPendingTournaments } = useLiveData(
    () => api.admin.getPendingTournaments(),
    { interval: 30000 }
  );
  const { data: allClansData, refresh: refreshAllClans } = useLiveData(
    () => api.clans.getAll(),
    { interval: 30000 }
  );
  const { data: paymentsData, refresh: refreshPayments } = useLiveData(
    () => api.admin.getPayments(),
    { interval: 15000 }
  );
  const { data: appliedCreatorsData, refresh: refreshAppliedCreators } = useLiveData(
    () => api.users.getAppliedCreators(),
    { interval: 30000 }
  );
  const { data: violationsData, refresh: refreshViolations } = useLiveData(
    () => api.admin.getViolations(),
    { interval: 20000 }
  );
  const { data: allUsersData, refresh: refreshAllUsers } = useLiveData(
    () => api.admin.getUsers(),
    { interval: 25000 }
  );
  const { data: communityPostsData, refresh: refreshCommunityPosts } = useLiveData(
    () => api.admin.getCommunityPosts(),
    { interval: 30000 }
  );
  const { data: clipsData, refresh: refreshClips } = useLiveData(
    () => api.clips.getAll(),
    { interval: 30000 }
  );
  const { data: auditLogsData, refresh: refreshAuditLogs } = useLiveData(
    () => api.admin.getAuditLogs(),
    { interval: 30000 }
  );

  const tournaments = Array.isArray(tournamentsData) ? tournamentsData : [];
  const pendingTournaments = Array.isArray(pendingTournamentsData) ? pendingTournamentsData : [];
  const allClans = Array.isArray(allClansData) ? allClansData : [];
  const payments = Array.isArray(paymentsData) ? paymentsData : [];
  const appliedCreators = Array.isArray(appliedCreatorsData) ? appliedCreatorsData : [];
  const violations = Array.isArray(violationsData) ? violationsData : [];
  const allUsers = Array.isArray(allUsersData) ? allUsersData : [];
  const communityPosts = Array.isArray(communityPostsData) ? communityPostsData : [];
  const clips = Array.isArray(clipsData) ? clipsData : [];
  const auditLogs = Array.isArray(auditLogsData) ? auditLogsData : [];
  const reports = Array.isArray(reportsData) ? reportsData : [];
  const clans = Array.isArray(clansData) ? clansData : [];

  const handleActionTournament = async (id: string, action: "approve" | "reject") => {
    if (confirm(`Are you sure you want to ${action} this tournament?`)) {
      try {
        await api.admin.actionTournament(id, action);
        refreshPendingTournaments();
        refreshTournaments();
      } catch (err: any) {
        alert(err.message || `Failed to ${action} tournament`);
      }
    }
  };

  const handleApproveCreator = async (userId: string, name: string) => {
    if (confirm(`Approve ${name} as an official content creator?`)) {
      try {
        await api.users.approveCreator(userId);
        alert(`${name} is now an official Content Creator!`);
        refreshAppliedCreators();
        refreshStats();
        refreshAllUsers();
      } catch (err: any) {
        alert(err.message || "Failed to approve creator");
      }
    }
  };

  const handleRejectCreator = async (userId: string, name: string) => {
    if (confirm(`Reject ${name}'s creator application?`)) {
      try {
        await api.users.rejectCreator(userId);
        alert(`Application rejected.`);
        refreshAppliedCreators();
        refreshAllUsers();
      } catch (err: any) {
        alert(err.message || "Failed to reject creator");
      }
    }
  };

  const [activeTab, setActiveTab] = useState<"overview" | "settings" | "requests" | "users" | "content" | "audit">("overview");
  const [contentSubTab, setContentSubTab] = useState<"posts" | "clips">("posts");

  const [userQuery, setUserQuery] = useState("");
  const [searchResults, setSearchResults] = useState<any[]>([]);
  const [banReason, setBanReason] = useState("");
  const [sendMoneyQuery, setSendMoneyQuery] = useState("");
  const [sendMoneyAmount, setSendMoneyAmount] = useState("");
  const [sendMoneyDesc, setSendMoneyDesc] = useState("");
  const [sendMoneyResults, setSendMoneyResults] = useState<any[]>([]);
  const [viewScreenshot, setViewScreenshot] = useState<string | null>(null);
  const [reportQuery, setReportQuery] = useState("");

  const [approvalModalOpen, setApprovalModalOpen] = useState(false);
  const [selectedPayment, setSelectedPayment] = useState<any>(null);
  const [approvalScreenshot, setApprovalScreenshot] = useState("");
  const [approvalNote, setApprovalNote] = useState("");
  const [isApproving, setIsApproving] = useState(false);

  // Debounced User Search (User Warnings & Bans)
  useEffect(() => {
    if (!userQuery.trim() || userQuery.trim().length < 2) {
      if (!userQuery.trim()) setSearchResults([]);
      return;
    }
    const timer = setTimeout(async () => {
      try {
        const res = await api.search.query(userQuery, "user");
        setSearchResults((res || []).filter((item: any) => item.username !== undefined));
      } catch (e) {
        console.error("Debounced user search error:", e);
      }
    }, 300);
    return () => clearTimeout(timer);
  }, [userQuery]);

  // Debounced Send Money Search
  useEffect(() => {
    if (!sendMoneyQuery.trim() || sendMoneyQuery.trim().length < 2) {
      if (!sendMoneyQuery.trim()) setSendMoneyResults([]);
      return;
    }
    const timer = setTimeout(async () => {
      try {
        const res = await api.search.query(sendMoneyQuery, "user");
        setSendMoneyResults((res || []).filter((i: any) => i.username !== undefined));
      } catch (e) {
        console.error("Debounced send money search error:", e);
      }
    }, 300);
    return () => clearTimeout(timer);
  }, [sendMoneyQuery]);

  const platformStats = useMemo(() => {
    const list = [
      { label: "Active Users", val: stats?.activeUsers?.toLocaleString?.() ?? stats?.activeUsers ?? "—", icon: Users, col: "var(--cyan)" },
      { label: "Pending Disputes", val: String(stats?.pendingDisputes ?? "—"), icon: ShieldAlert, col: "var(--purple)" },
      { label: "Clans Registered", val: String(stats?.registeredClans ?? "—"), icon: Award, col: "var(--cyan)" },
      { label: "Pending Payments", val: String(stats?.pendingPayments ?? "—"), icon: CreditCard, col: "#fbbf24" },
    ];
    if (currentUser?.role === "sub_admin") {
      return list.filter(item => item.label !== "Pending Payments");
    }
    return list;
  }, [stats, currentUser]);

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

  const handleEditStats = async (userId: string, name: string) => {
      const eloInput = prompt("GOD MODE: Enter exact ELO to override for " + name);
      if (eloInput === null) return;
      const elo = parseInt(eloInput, 10);
      if (isNaN(elo)) return alert("Invalid ELO number.");
      if (!confirm("Are you sure you want to forcefully overwrite " + name + "'s ELO to " + elo + "?")) return;
      
      try {
        const res = await api.admin.updateStats(userId, { elo });
        if (res.data.success) {
          alert("GOD MODE: " + name + " ELO mutated to " + elo);
          if (document.getElementById("userSearchForm")) {
             document.getElementById("userSearchForm").dispatchEvent(new Event("submit", { cancelable: true, bubbles: true }));
          }
        } else alert(res.data.message);
      } catch(err) { alert(err.message); }
    };
    
    const handleBanToggle = async (userId: string, currentBanned: boolean, name: string) => {
    const actionText = currentBanned ? "unban" : "ban";
    if (confirm(`Are you sure you want to ${actionText} ${name}?`)) {
      try {
        await api.admin.banPlayer(userId, !currentBanned, banReason || undefined);
        alert(`Successfully ${currentBanned ? 'unbanned' : 'banned'} ${name}`);
        setBanReason("");
        if (userQuery.trim()) {
          const res = await api.search.query(userQuery, "user");
          const users = (res || []).filter((item: any) => item.username !== undefined);
          setSearchResults(users);
        }
        refreshStats();
        refreshAllUsers();
      } catch (err: any) {
        alert(err.message || "Failed to toggle ban status");
      }
    }
  };

  const handleRevokeSessions = async (userId: string, name: string) => {
    setConfirmConfig({ isOpen: true, title: 'Revoke Sessions', message: `Are you sure you want to revoke all active sessions for ${name}?`, onConfirm: async () => { setConfirmConfig(null); 
      try {
        await api.admin.revokeSessions(userId);
        alert(`Sessions revoked successfully for ${name}`);
        refreshStats();
        refreshAllUsers(); }}); catch (err: any) {
        alert(err.message || "Failed to revoke sessions");
      }
    }
  };

  const handleDeletePlayer = async (userId: string, name: string) => {
    setConfirmConfig({ isOpen: true, title: 'Delete Account', message: `CRITICAL WARNING: Are you sure you want to completely delete user ${name} and cascade delete all their data? This action is IRREVERSIBLE.`, onConfirm: async () => { setConfirmConfig(null); 
      try {
        await api.admin.deletePlayer(userId);
        alert(`User ${name} has been deleted from the database.`);
        if (userQuery.trim()) {
          setSearchResults(prev => prev.filter(u => u._id !== userId && u.id !== userId)); }});
        refreshStats();
        refreshAllUsers();
      } catch (err: any) {
        alert(err.message || "Failed to delete user");
      }
    }
  };

  const handleClearUserStrikes = async (userId: string, name: string) => {
    setConfirmConfig({ isOpen: true, title: "Clear Strikes", message: `Are you sure you want to clear all warning strikes and safety violations for ${name}?`, onConfirm: async () => { setConfirmConfig(null);
      try {
        await api.admin.clearUserStrikes(userId);
        alert(`Warning strikes cleared for ${name}`);
        if (userQuery.trim()) {
          const res = await api.search.query(userQuery, "user");
          const users = (res || []).filter((item: any) => item.username !== undefined);
          setSearchResults(users);
        }
        refreshViolations();
        refreshAllUsers();
        refreshStats();
      } catch (err: any) {
        alert(err.message || "Failed to clear user strikes");
      }
    }
  };

  const handleClearAllStrikes = async () => {
    if (confirm("CRITICAL: Are you sure you want to clear ALL warning strikes and chat safety violations across the entire Arena-X platform?")) {
      try {
        await api.admin.clearAllStrikes();
        alert("All platform-wide warning strikes and safety violations have been cleared.");
        refreshViolations();
        refreshAllUsers();
        refreshStats();
      } catch (err: any) {
        alert(err.message || "Failed to clear all platform strikes");
      }
    }
  };

  const handleApprovePayment = async (p: any) => {
    setSelectedPayment(p);
    setApprovalNote("");
    setApprovalScreenshot(""); // Keep state variable but repurpose for Payout UTR for withdrawals
    setApprovalModalOpen(true);
  };

  const submitApproval = async () => {
    if (!selectedPayment) return;
    setIsApproving(true);
    try {
      const type = selectedPayment.type;
      const pid = selectedPayment._id || selectedPayment.id;

      if (type === "deposit") {
        await api.admin.approveDeposit(pid, approvalNote);
      } else {
        if (!approvalScreenshot) throw new Error("Payout UTR is required for withdrawals");
        await api.admin.approveWithdrawal(pid, approvalScreenshot, approvalNote);
      }

      alert(`${type} approved!`);
      refreshPayments();
      refreshStats();
      setApprovalModalOpen(false);
    } catch (err: any) {
      alert(err.message);
    } finally {
      setIsApproving(false);
    }
  };

  const handleRejectPayment = async (id: string, type: string) => {
    const note = prompt(`Reason for rejecting this ${type}:`) || "";
    try {
      if (type === "deposit") {
        await api.admin.rejectDeposit(id, note);
      } else {
        await api.admin.rejectWithdrawal(id, note);
      }
      alert(`${type} rejected`);
      refreshPayments();
      refreshStats();
    } catch (err: any) {
      alert(err.message);
    }
  };

  const handleSendMoneySearch = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!sendMoneyQuery.trim()) return;
    try {
      const res = await api.search.query(sendMoneyQuery, "user");
      setSendMoneyResults((res || []).filter((i: any) => i.username !== undefined));
    } catch (err: any) {
      alert(err.message);
    }
  };

  const handleSendMoney = async (userId: string, name: string) => {
    const amt = Number(sendMoneyAmount);
    if (!amt || amt <= 0) {
      alert("Enter a valid amount");
      return;
    }
    if (confirm(`Send ₹${amt} to ${name}?`)) {
      try {
        await api.admin.sendMoney(userId, amt, sendMoneyDesc || undefined);
        alert(`₹${amt} sent to ${name}`);
        setSendMoneyAmount("");
        setSendMoneyDesc("");
        refreshStats();
        refreshAllUsers();
      } catch (err: any) {
        alert(err.message);
      }
    }
  };

  const handleDeletePost = async (postId: string) => {
    if (confirm("Are you sure you want to delete this community post?")) {
      try {
        await api.admin.deleteCommunityPost(postId);
        alert("Community post deleted successfully.");
        refreshCommunityPosts();
      } catch (err: any) {
        alert(err.message || "Failed to delete post");
      }
    }
  };

  const handleDeleteClip = async (clipId: string) => {
    if (confirm("Are you sure you want to delete this video clip?")) {
      try {
        await api.clips.delete(clipId);
        alert("Video clip deleted successfully.");
        refreshClips();
      } catch (err: any) {
        alert(err.message || "Failed to delete clip");
      }
    }
  };

  const handleRefresh = () => {
    refreshStats();
    refreshReports();
    refreshClans();
    refreshTournaments();
    refreshAllClans();
    refreshPayments();
    refreshAppliedCreators();
    refreshViolations();
    refreshAllUsers();
    refreshCommunityPosts();
    refreshClips();
    refreshAuditLogs();
  };

  const labelStyle = {
    fontFamily: "var(--font-headline)",
    fontSize: "0.7rem",
    color: "var(--outline)",
    letterSpacing: "0.08em",
    marginBottom: 6,
    display: "block"
  };

  const inputStyle = {
    width: "100%",
    padding: "10px 14px",
    background: "rgba(0,0,0,0.25)",
    border: "1px solid rgba(255,255,255,0.08)",
    borderRadius: 8,
    color: "#fff",
    fontSize: "0.875rem",
    fontFamily: "var(--font-body)",
    outline: "none",
    transition: "all 0.2s"
  };

  if (isUnauthorized) return <Unauthorized title="Admin Access Required" message="You need administrator privileges to view this page." />;
  if (!currentUser) return null;

  return (
    <AppLayout>
      <div style={{ maxWidth: 1100, paddingBottom: 60 }}>
        {/* Header */}
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 20 }}>
          <div>
            <h1 className="headline-lg" style={{ margin: 0, fontSize: "1.8rem" }}>Admin Dashboard</h1>
            <p style={{ color: "var(--on-surface-variant)", marginTop: 6, fontSize: "0.875rem" }}>
              ARENA X Global administration, safety monitoring, warnings/bans, and moderation console.
            </p>
          </div>
          <button className="btn-ghost btn-sm" onClick={handleRefresh} style={{ display: "flex", alignItems: "center", gap: 6 }}>
            <RefreshCw size={13} className={statsLoading ? "animate-spin" : ""} />
            Refresh Data
          </button>
        </div>

        {/* Tab Buttons */}
        <div style={{ display: "flex", gap: 10, borderBottom: "1px solid rgba(255,255,255,0.08)", marginBottom: 28, paddingBottom: 2 }}>
          {(() => {
            const items = [
              { id: "overview", label: "Overview", icon: Shield },
              { id: "requests", label: "Requests & Payments", icon: CreditCard },
              { id: "users", label: "Users & Violations", icon: Users },
              { id: "content", label: "Content Moderation", icon: FileText },
              { id: "audit", label: "Audit Logs", icon: FileText },
              ...(currentUser?.role === "owner" ? [{ id: "settings", label: "Owner Settings", icon: Settings }] : [])
            ] as const;
            const filtered = currentUser?.role === "sub_admin"
              ? items.filter(item => item.id !== "requests")
              : items;
            return filtered.map(tab => (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: 8,
                  padding: "10px 20px",
                  background: activeTab === tab.id ? "rgba(0,238,252,0.1)" : "transparent",
                  color: activeTab === tab.id ? "var(--cyan-glow)" : "var(--outline)",
                  border: "none",
                  borderBottom: `2px solid ${activeTab === tab.id ? "var(--cyan)" : "transparent"}`,
                  cursor: "pointer",
                  fontSize: "0.8rem",
                  fontWeight: 600,
                  fontFamily: "var(--font-headline)",
                  textTransform: "uppercase",
                  transition: "all 0.2s"
                }}
              >
                <tab.icon size={14} />
                {tab.label}
              </button>
            ));
          })()}
        </div>

        <AnimatePresence mode="wait">
          {/* ==================== OVERVIEW TAB ==================== */}
          {activeTab === "overview" && (
            <motion.div
              key="overview"
              variants={tabContentVariants}
              initial="hidden"
              animate="visible"
              exit="exit"
            >
              {/* Stats Cards */}
              <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(240px, 1fr))", gap: 18, marginBottom: 28 }}>
                {platformStats.map((stat, i) => (
                  <motion.div key={stat.label} initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.05 }} className="glass" style={{ padding: 20 }}>
                    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                      <span style={{ fontFamily: "var(--font-data)", fontSize: "0.65rem", color: "var(--outline)", letterSpacing: "0.1em", textTransform: "uppercase" }}>{stat.label}</span>
                      <stat.icon size={18} color={stat.col} />
                    </div>
                    <div style={{ fontSize: "1.4rem", fontWeight: 800, marginTop: 10, color: "#fff" }}>{stat.val}</div>
                  </motion.div>
                ))}
              </div>

              <div className="admin-grid-layout">
                {/* Disputes & Reports */}
                <div>
                  <div style={{ marginBottom: 16, display: "flex", justifyContent: "space-between", alignItems: "center", gap: 12 }}>
                    <h2 className="headline-md" style={{ fontSize: "1.1rem", margin: 0 }}>Dispute & Toxicity Reports</h2>
                    <input
                      type="text"
                      value={reportQuery}
                      onChange={e => setReportQuery(e.target.value)}
                      placeholder="Filter reports by user or type..."
                      style={{ background: "rgba(255,255,255,0.05)", border: "1px solid rgba(255,255,255,0.1)", borderRadius: 6, padding: "6px 12px", color: "#fff", fontSize: "0.8rem", width: 220 }}
                    />
                  </div>
                  <div className="glass" style={{ overflow: "hidden" }}>
                    {reports.length === 0 && (
                      <div style={{ padding: 24, textAlign: "center", color: "var(--outline)" }}>No reports pending</div>
                    )}
                    {reports
                      .filter((r: any) => {
                        if (!reportQuery.trim()) return true;
                        const q = reportQuery.toLowerCase();
                        return (
                          r.type?.toLowerCase().includes(q) ||
                          r.reported?.name?.toLowerCase().includes(q) ||
                          r.reported?.username?.toLowerCase().includes(q) ||
                          r.description?.toLowerCase().includes(q)
                        );
                      })
                      .map((r: any) => (
                        <div key={r._id || r.id} style={{ padding: "18px 20px", borderBottom: "1px solid rgba(80,66,84,0.2)" }}>
                          <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 8 }}>
                            <span style={{ fontFamily: "var(--font-data)", fontSize: "0.7rem", color: "var(--purple-glow)" }}>{r._id?.toString().slice(-6) || r.id}</span>
                            <span className={`badge-${r.status === "pending" ? "amber" : "green"}`}>{r.status}</span>
                          </div>
                          <div style={{ fontWeight: 600, marginBottom: 4 }}>{r.type} — {r.reported?.name || r.reported?.username || "Unknown"}</div>
                          <div style={{ fontSize: "0.8rem", color: "var(--on-surface-variant)", marginBottom: 12 }}>{r.description}</div>
                          {r.status === "pending" && (
                            <div style={{ display: "flex", gap: 8 }}>
                              <button className="btn-primary btn-sm" onClick={() => resolveReport(r._id || r.id, "resolve")}>
                                <CheckCircle size={12} /> Resolve (Auto-Ban)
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

                {/* Tournaments and Clans Summary */}
                <div>
                  <div style={{ marginBottom: 16 }}>
                    <h2 className="headline-md" style={{ fontSize: "1.1rem" }}>Active Tournaments</h2>
                  </div>
                  <div className="glass" style={{ maxHeight: 220, overflowY: "auto", marginBottom: 24 }}>
                    {tournaments.length === 0 && (
                      <div style={{ padding: 24, textAlign: "center", color: "var(--outline)" }}>No tournaments active</div>
                    )}
                    {tournaments.map((t: any) => (
                      <div key={t._id || t.id} style={{ padding: "12px 16px", borderBottom: "1px solid rgba(80,66,84,0.2)", display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                        <div>
                          <div style={{ fontWeight: 700, fontSize: "0.85rem" }}>{t.title}</div>
                          <div style={{ fontSize: "0.7rem", color: "var(--outline)", marginTop: 2 }}>
                            Fee: {formatINR(t.entryFee)} · {t.teams?.length || 0}/{t.maxTeams} teams
                          </div>
                        </div>
                        <div style={{ display: "flex", gap: 8, alignItems: "center" }}>
                          <Link href={`/tournaments/${t._id || t.id}`} className="btn-ghost btn-sm" style={{ color: "var(--cyan-glow)", padding: "4px 8px", fontSize: "0.7rem", textDecoration: "none", display: "inline-flex", alignItems: "center", gap: 4 }}>
                            <Tv size={13} /> Book Creator
                          </Link>
                          <button className="btn-ghost btn-sm" onClick={() => handleDeleteTournament(t._id || t.id, t.title)} style={{ color: "#ef4444", padding: 6 }}>
                            <Trash2 size={13} />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>

                  <div style={{ marginBottom: 16 }}>
                    <h2 className="headline-md" style={{ fontSize: "1.1rem" }}>All Clans</h2>
                  </div>
                  <div className="glass" style={{ maxHeight: 220, overflowY: "auto" }}>
                    {allClans.length === 0 && (
                      <div style={{ padding: 24, textAlign: "center", color: "var(--outline)" }}>No clans registered</div>
                    )}
                    {allClans.map((c: any) => (
                      <div key={c._id || c.id} style={{ padding: "12px 16px", borderBottom: "1px solid rgba(80,66,84,0.2)", display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                        <div>
                          <div style={{ fontWeight: 700, fontSize: "0.85rem" }}>{c.name} {c.tag}</div>
                          <div style={{ fontSize: "0.7rem", color: "var(--outline)", marginTop: 2 }}>
                            Region: {c.region} · Members: {c.members?.length || 0}
                          </div>
                        </div>
                        <button className="btn-ghost btn-sm" onClick={() => handleDeleteClan(c._id || c.id, c.name)} style={{ color: "#ef4444", padding: 6 }}>
                          <Trash2 size={13} />
                        </button>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </motion.div>
          )}

          {/* ==================== REQUESTS & PAYMENTS TAB ==================== */}
          {activeTab === "requests" && currentUser?.role !== "sub_admin" && (
            <motion.div
              key="requests"
              variants={tabContentVariants}
              initial="hidden"
              animate="visible"
              exit="exit"
              style={{ display: "grid", gridTemplateColumns: "1.2fr 1fr", gap: 24 }}
            >
              {/* Left Column: Payments */}
              <div>
                <div style={{ marginBottom: 16 }}>
                  <h2 className="headline-md" style={{ fontSize: "1.1rem" }}>💳 Deposits & Withdrawals</h2>
                </div>
                <div className="glass" style={{ maxHeight: 550, overflowY: "auto" }}>
                  {payments.length === 0 && <div style={{ padding: 24, textAlign: "center", color: "var(--outline)" }}>No payment requests</div>}
                  {payments.map((p: any) => (
                    <div key={p._id || p.id} style={{ padding: "16px 20px", borderBottom: "1px solid rgba(80,66,84,0.2)" }}>
                      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 8 }}>
                        <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                          <span style={{ fontWeight: 700 }}>{p.user?.name || "User"}</span>
                          <span style={{ color: "var(--outline)", fontSize: "0.8rem" }}>@{p.user?.username}</span>
                          <span style={{ fontFamily: "var(--font-data)", fontSize: "0.65rem", padding: "2px 8px", borderRadius: 4, background: p.type === "deposit" ? "rgba(74,222,128,0.1)" : "rgba(248,113,113,0.1)", color: p.type === "deposit" ? "#4ade80" : "#f87171" }}>{p.type.toUpperCase()}</span>
                        </div>
                        <span style={{ fontFamily: "var(--font-data)", fontWeight: 800, fontSize: "1.1rem", color: p.type === "deposit" ? "#4ade80" : "#f87171" }}>{formatINR(p.amount)}</span>
                      </div>
                      <div style={{ fontSize: "0.75rem", color: "var(--outline)", marginBottom: 8, display: "flex", gap: 16, flexWrap: "wrap" }}>
                        <span>Status: <strong style={{ color: p.status === "approved" ? "#4ade80" : p.status === "rejected" ? "#f87171" : "#fbbf24" }}>{p.status}</strong></span>
                        {p.upiId && <span>UPI: {p.upiId}</span>}
                        {p.bankName && <span>Bank: {p.bankName}</span>}
                        {p.accountNumber && <span>Acc: •••{p.accountNumber.slice(-4)}</span>}
                        {p.upiWithdrawId && <span>Withdraw UPI: {p.upiWithdrawId}</span>}
                        <span>{p.createdAt ? new Date(p.createdAt).toLocaleString("en-IN") : ""}</span>
                      </div>
                      {p.screenshot && (
                        <button className="btn-ghost btn-sm" style={{ marginBottom: 8, fontSize: "0.7rem", padding: "4px 8px" }} onClick={() => setViewScreenshot(p.screenshot)}>
                          <Eye size={12} /> View Screenshot
                        </button>
                      )}
                      {(p.status === "pending" || p.status === "in_review") && (
                        <div style={{ display: "flex", gap: 8 }}>
                          <button className="btn-primary btn-sm" onClick={() => handleApprovePayment(p)}><CheckCircle size={12} /> Approve</button>
                          <button className="btn-ghost btn-sm" onClick={() => handleRejectPayment(p._id || p.id, p.type)}><XCircle size={12} /> Reject</button>
                        </div>
                      )}
                      {p.adminNote && <div style={{ fontSize: "0.75rem", color: "var(--outline)", marginTop: 6 }}>Note: {p.adminNote}</div>}
                    </div>
                  ))}
                </div>
              </div>

              {/* Right Column: Clan/Creator Requests & Send Money */}
              <div style={{ display: "flex", flexDirection: "column", gap: 24 }}>
                {/* Creator Applications */}
                <div>
                  <div style={{ marginBottom: 16 }}>
                    <h2 className="headline-md" style={{ fontSize: "1.1rem" }}>Pending Creator Applications</h2>
                  </div>
                  <div className="glass" style={{ overflow: "hidden" }}>
                    {appliedCreators.length === 0 && (
                      <div style={{ padding: 24, textAlign: "center", color: "var(--outline)" }}>No pending creators</div>
                    )}
                    {appliedCreators.map((u: any) => (
                      <div key={u._id || u.id} style={{ padding: "16px 18px", borderBottom: "1px solid rgba(80,66,84,0.2)" }}>
                        <div style={{ fontWeight: 700, marginBottom: 4 }}>{u.name} (@{u.username})</div>
                        <div style={{ fontSize: "0.75rem", color: "var(--on-surface-variant)", marginBottom: 8 }}>
                          Platform: <span style={{ color: "var(--purple-glow)", fontWeight: 600 }}>{u.creatorPlatformInfo?.platformName}</span> · Link: <a href={u.creatorPlatformInfo?.channelLink} target="_blank" rel="noopener noreferrer" style={{ color: "var(--cyan)", textDecoration: "underline" }}>Channel</a> · Subscribers: {u.creatorPlatformInfo?.subscribers?.toLocaleString()}
                        </div>
                        <div style={{ display: "flex", gap: 8 }}>
                          <button className="btn-primary btn-sm" onClick={() => handleApproveCreator(u._id || u.id, u.name)}><CheckCircle size={12} /> Approve</button>
                          <button className="btn-ghost btn-sm" onClick={() => handleRejectCreator(u._id || u.id, u.name)}><XCircle size={12} /> Reject</button>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Pending Tournaments */}
                <div>
                  <div style={{ marginBottom: 16 }}>
                    <h2 className="headline-md" style={{ fontSize: "1.1rem" }}>Pending Tournaments</h2>
                  </div>
                  <div className="glass" style={{ overflow: "hidden" }}>
                    {pendingTournaments.length === 0 && (
                      <div style={{ padding: 24, textAlign: "center", color: "var(--outline)" }}>No pending tournaments</div>
                    )}
                    {pendingTournaments.map((t: any) => (
                      <div key={t._id || t.id} style={{ padding: "16px 18px", borderBottom: "1px solid rgba(80,66,84,0.2)" }}>
                        <div style={{ fontWeight: 700, marginBottom: 4 }}>{t.title}</div>
                        <div style={{ fontSize: "0.75rem", color: "var(--on-surface-variant)", marginBottom: 12 }}>
                          Host: {t.host?.name || t.host?.username || "Unknown"} · Mode: {t.mode}
                        </div>
                        <div style={{ display: "flex", gap: 8 }}>
                          <button className="btn-primary btn-sm" onClick={() => handleActionTournament(t._id || t.id, "approve")}><CheckCircle size={12} /> Approve</button>
                          <button className="btn-ghost btn-sm" onClick={() => handleActionTournament(t._id || t.id, "reject")}><XCircle size={12} /> Reject</button>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Clan Verifications */}
                <div>
                  <div style={{ marginBottom: 16 }}>
                    <h2 className="headline-md" style={{ fontSize: "1.1rem" }}>Pending Clan Verifications</h2>
                  </div>
                  <div className="glass" style={{ overflow: "hidden" }}>
                    {clans.length === 0 && (
                      <div style={{ padding: 24, textAlign: "center", color: "var(--outline)" }}>No pending clans</div>
                    )}
                    {clans.map((c: any) => (
                      <div key={c._id || c.id} style={{ padding: "16px 18px", borderBottom: "1px solid rgba(80,66,84,0.2)" }}>
                        <div style={{ fontWeight: 700, marginBottom: 4 }}>{c.name} {c.tag}</div>
                        <div style={{ fontSize: "0.75rem", color: "var(--on-surface-variant)", marginBottom: 12 }}>
                          Leader: {c.leader?.name || c.leader?.username || "Unknown"} · {c.members?.length || 0} members
                        </div>
                        <div style={{ display: "flex", gap: 8 }}>
                          <button className="btn-primary btn-sm" onClick={() => verifyClan(c._id || c.id, "approve")}><CheckCircle size={12} /> Approve</button>
                          <button className="btn-ghost btn-sm" onClick={() => verifyClan(c._id || c.id, "reject")}><XCircle size={12} /> Reject</button>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Send Money */}
                <div>
                  <div style={{ marginBottom: 16 }}>
                    <h2 className="headline-md" style={{ fontSize: "1.1rem" }}>💸 Credit User Wallet</h2>
                  </div>
                  <div className="glass" style={{ padding: 20 }}>
                    <form onSubmit={handleSendMoneySearch} style={{ display: "flex", gap: 10, marginBottom: 14 }}>
                      <input type="text" placeholder="Search user to credit..." value={sendMoneyQuery} onChange={e => setSendMoneyQuery(e.target.value)} style={inputStyle} />
                      <button type="submit" className="btn-primary" style={{ padding: "10px 20px" }}>Search</button>
                    </form>
                    {sendMoneyResults.length > 0 && (
                      <div style={{ display: "flex", flexDirection: "column", gap: 10, marginTop: 10 }}>
                        <div style={{ display: "flex", gap: 10 }}>
                          <input type="number" placeholder="Amount (₹)" value={sendMoneyAmount} onChange={e => setSendMoneyAmount(e.target.value)} style={{ ...inputStyle, width: 100 }} />
                          <input type="text" placeholder="Description (e.g. Scrim prize)" value={sendMoneyDesc} onChange={e => setSendMoneyDesc(e.target.value)} style={inputStyle} />
                        </div>
                        {sendMoneyResults.map((u: any) => (
                          <div key={u._id || u.id} style={{ display: "flex", justifyContent: "space-between", alignItems: "center", padding: "10px 14px", borderRadius: 8, background: "rgba(255,255,255,0.02)", border: "1px solid rgba(255,255,255,0.04)" }}>
                            <div><span style={{ fontWeight: 700 }}>{u.name}</span> <span style={{ color: "var(--outline)", fontSize: "0.8rem" }}>@{u.username}</span></div>
                            <button type="button" className="btn-primary btn-sm" onClick={() => handleSendMoney(u._id || u.id, u.name)}><Send size={12} /> Send</button>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              </div>
            </motion.div>
          )}

          {/* ==================== USERS & VIOLATIONS TAB ==================== */}
          {activeTab === "users" && (
            <motion.div
              key="users"
              variants={tabContentVariants}
              initial="hidden"
              animate="visible"
              exit="exit"
              style={{ display: "grid", gridTemplateColumns: "1fr", gap: 28 }}
            >
              {/* Quick Warning / Ban Search */}
              <div className="glass" style={{ padding: 24 }}>
                <h2 className="headline-md" style={{ fontSize: "1.1rem", marginBottom: 16, marginTop: 0 }}>User Warning & Ban Management</h2>
                <form onSubmit={handleUserSearch} style={{ display: "flex", gap: 10, marginBottom: 16 }}>
                  <div style={{ flex: 1, position: "relative" }}>
                    <input type="text" placeholder="Search user to manage..." value={userQuery} onChange={(e) => setUserQuery(e.target.value)} style={{ ...inputStyle, paddingLeft: 36 }} />
                    <Search size={14} style={{ position: "absolute", left: 12, top: "50%", transform: "translateY(-50%)", color: "var(--outline)" }} />
                  </div>
                  <button type="submit" className="btn-primary" style={{ padding: "10px 20px" }}>Search</button>
                </form>
                {searchResults.length > 0 && (
                  <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
                    <input type="text" placeholder="Ban reason (optional)..." value={banReason} onChange={(e) => setBanReason(e.target.value)} style={inputStyle} />
                    {searchResults.map((user: any) => (
                      <div key={user._id || user.id} style={{ display: "flex", justifyContent: "space-between", alignItems: "center", padding: "12px 16px", borderRadius: 8, background: "rgba(255,255,255,0.02)", border: "1px solid rgba(255,255,255,0.04)" }}>
                        <div>
                          <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                            <span style={{ fontWeight: 700, fontSize: "0.9rem" }}>{user.name}</span>
                            <span style={{ color: "var(--outline)", fontSize: "0.8rem" }}>@{user.username}</span>
                            {user.banned && <span style={{ fontSize: "0.6rem", padding: "1px 6px", background: "rgba(239,68,68,0.15)", color: "#f87171", borderRadius: 4 }}>Banned</span>}
                            {user.warnings > 0 && <span style={{ fontSize: "0.6rem", padding: "1px 6px", background: "rgba(251,191,36,0.15)", color: "#fbbf24", borderRadius: 4 }}>Strikes: {user.warnings}/3</span>}
                          </div>
                          {user.banned && user.bannedReason && <div style={{ fontSize: "0.75rem", color: "#f87171", marginTop: 4 }}>Reason: {user.bannedReason}</div>}
                        </div>
                        <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
                          <button onClick={() => handleBanToggle(user._id || user.id, !!user.banned, user.name)} className="btn-ghost btn-sm" style={{ background: user.banned ? "rgba(74,222,128,0.1)" : "rgba(239,68,68,0.1)", color: user.banned ? "#4ade80" : "#ef4444", borderColor: user.banned ? "rgba(74,222,128,0.2)" : "rgba(239,68,68,0.2)", borderWidth: 1, borderStyle: "solid", padding: "6px 12px", borderRadius: 6, fontSize: "0.75rem", fontWeight: 600 }}>{user.banned ? "Unban" : "Ban User"}</button>
                          <button onClick={() => handleClearUserStrikes(user._id || user.id, user.name)} className="btn-ghost btn-sm" style={{ background: "rgba(251,191,36,0.15)", color: "#fbbf24", borderColor: "rgba(251,191,36,0.25)", borderWidth: 1, borderStyle: "solid", padding: "6px 12px", borderRadius: 6, fontSize: "0.75rem", fontWeight: 600 }}>Clear Strikes</button>
                          <button onClick={() => handleRevokeSessions(user._id || user.id, user.name || user.username)} className="btn-ghost btn-sm" style={{ background: "rgba(188,19,254,0.1)", color: "var(--purple-glow)", borderColor: "rgba(188,19,254,0.2)", borderWidth: 1, borderStyle: "solid", padding: "6px 12px", borderRadius: 6, fontSize: "0.75rem", fontWeight: 600 }}>Revoke Sessions</button>
                          <button onClick={() => handleDeletePlayer(user._id || user.id, user.name || user.username)} className="btn-ghost btn-sm" style={{ background: "rgba(239,68,68,0.15)", color: "#ef4444", borderColor: "rgba(239,68,68,0.25)", borderWidth: 1, borderStyle: "solid", padding: "6px 12px", borderRadius: 6, fontSize: "0.75rem", fontWeight: 600 }}>Delete Account</button>
                        <button
                          onClick={() => handleEditStats(u._id, u.name)}
                          style={{
                            background: "rgba(255, 69, 0, 0.15)",
                            color: "#ff4500",
                            border: "1px solid rgba(255, 69, 0, 0.4)",
                            padding: "6px 12px",
                            borderRadius: "4px",
                            cursor: "pointer",
                            fontSize: "12px",
                            fontWeight: "bold"
                          }}
                        >
                          GOD MODE: ELO
                        </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Chat Toxicity Violations Logs */}
              <div>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 16, flexWrap: "wrap", gap: 12 }}>
                  <div>
                    <h2 className="headline-md" style={{ fontSize: "1.1rem", margin: 0 }}>⚠️ Safety & Toxicity Violations Logs</h2>
                    <span style={{ fontSize: "0.75rem", color: "var(--outline)" }}>Auto-bans on 3rd Warning Strike</span>
                  </div>
                  <button onClick={handleClearAllStrikes} className="btn-ghost btn-sm" style={{ background: "rgba(251,191,36,0.15)", color: "#fbbf24", borderColor: "rgba(251,191,36,0.3)", borderWidth: 1, borderStyle: "solid", padding: "8px 16px", borderRadius: 6, fontSize: "0.75rem", fontWeight: 700, display: "flex", alignItems: "center", gap: 6 }}>
                    ✨ Clear All Platform Strikes
                  </button>
                </div>
                <div className="glass" style={{ overflow: "hidden" }}>
                  <table style={{ width: "100%", borderCollapse: "collapse", textAlign: "left", fontSize: "0.8rem" }}>
                    <thead>
                      <tr style={{ background: "rgba(255,255,255,0.02)", borderBottom: "1px solid rgba(255,255,255,0.06)" }}>
                        <th style={{ padding: "12px 16px", color: "var(--outline)" }}>User</th>
                        <th style={{ padding: "12px 16px", color: "var(--outline)" }}>Channel/Context</th>
                        <th style={{ padding: "12px 16px", color: "var(--outline)" }}>Violated Content</th>
                        <th style={{ padding: "12px 16px", color: "var(--outline)", textAlign: "center" }}>Strikes</th>
                        <th style={{ padding: "12px 16px", color: "var(--outline)" }}>Timestamp</th>
                        <th style={{ padding: "12px 16px", color: "var(--outline)" }}>User Status</th>
                      </tr>
                    </thead>
                    <tbody>
                      {violations.length === 0 && (
                        <tr>
                          <td colSpan={6} style={{ padding: 24, textAlign: "center", color: "var(--outline)" }}>No safety violations logged</td>
                        </tr>
                      )}
                      {violations.map((v: any) => (
                        <tr key={v._id || v.id} style={{ borderBottom: "1px solid rgba(255,255,255,0.04)", background: (v.warningNumber || v.warningsCount || 0) >= 3 ? "rgba(239,68,68,0.02)" : "transparent" }}>
                          <td style={{ padding: "14px 16px" }}>
                            <a href={`/profile/${v.user?.username}`} target="_blank" style={{ textDecoration: "none" }}><div style={{ fontWeight: 600, color: "var(--cyan-glow)" }}>{v.user?.name || v.user?.username || "Unknown"}</div></a>
                            <div style={{ color: "var(--outline)", fontSize: "0.75rem" }}>@{v.user?.username || "deleted"}</div>
                          </td>
                          <td style={{ padding: "14px 16px" }}>
                            <span style={{ textTransform: "capitalize", padding: "2px 6px", borderRadius: 4, background: "rgba(255,255,255,0.04)", fontFamily: "var(--font-data)", fontSize: "0.7rem" }}>
                              {v.channelType} {v.groupId ? `(Group)` : ""}
                            </span>
                          </td>
                          <td style={{ padding: "14px 16px", color: "#f87171", maxWidth: 300, wordBreak: "break-all" }}>
                            "{v.messageContent || v.flaggedMessage || 'N/A'}"
                          </td>
                          <td style={{ padding: "14px 16px", textAlign: "center", fontWeight: 700, color: (v.warningNumber || v.warningsCount || 0) >= 3 ? "#ef4444" : "#fbbf24" }}>
                            {v.warningNumber || v.warningsCount || 0} / 3
                          </td>
                          <td style={{ padding: "14px 16px", color: "var(--outline)" }}>
                            {v.createdAt ? new Date(v.createdAt).toLocaleString("en-IN") : "Just now"}
                          </td>
                          <td style={{ padding: "14px 16px" }}>
                            {v.user?.banned ? (
                              <span style={{ color: "#ef4444", fontWeight: 600, display: "flex", alignItems: "center", gap: 4 }}>
                                <UserX size={12} /> Banned
                              </span>
                            ) : (
                              <span style={{ color: "#fbbf24", display: "flex", alignItems: "center", gap: 4 }}>
                                <AlertTriangle size={12} /> Active Warning
                              </span>
                            )}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>

              {/* Quick User List Directory */}
              <div>
                <div style={{ marginBottom: 16 }}>
                  <h2 className="headline-md" style={{ fontSize: "1.1rem" }}>All Platform Users ({allUsers.length})</h2>
                </div>
                <div className="glass" style={{ maxHeight: 350, overflowY: "auto" }}>
                  <table style={{ width: "100%", borderCollapse: "collapse", textAlign: "left", fontSize: "0.8rem" }}>
                    <thead>
                      <tr style={{ background: "rgba(255,255,255,0.02)", borderBottom: "1px solid rgba(255,255,255,0.06)" }}>
                        <th style={{ padding: "10px 16px", color: "var(--outline)" }}>Name</th>
                        <th style={{ padding: "10px 16px", color: "var(--outline)" }}>Username</th>
                        <th style={{ padding: "10px 16px", color: "var(--outline)" }}>Email</th>
                        <th style={{ padding: "10px 16px", color: "var(--outline)" }}>Role</th>
                        <th style={{ padding: "10px 16px", color: "var(--outline)", textAlign: "center" }}>Warnings</th>
                        <th style={{ padding: "10px 16px", color: "var(--outline)" }}>Actions</th>
                      </tr>
                    </thead>
                    <tbody>
                      {allUsers.map((user: any) => (
                        <tr key={user._id || user.id} style={{ borderBottom: "1px solid rgba(255,255,255,0.04)" }}>
                          <td style={{ padding: "10px 16px", fontWeight: 600 }}>{user.name}</td>
                          <td style={{ padding: "10px 16px", color: "var(--outline)" }}>@{user.username}</td>
                          <td style={{ padding: "10px 16px", color: "var(--outline)" }}>{user.email}</td>
                          <td style={{ padding: "10px 16px" }}>
                            <span style={{ textTransform: "capitalize", color: user.role === "admin" ? "var(--cyan-glow)" : "inherit" }}>
                              {user.role}
                            </span>
                          </td>
                          <td style={{ padding: "10px 16px", textAlign: "center", color: user.warnings > 0 ? "#fbbf24" : "inherit" }}>
                            {user.warnings}
                          </td>
                          <td style={{ padding: "10px 16px" }}>
                            <div style={{ display: "flex", gap: 12 }}>
                              <button
                                onClick={() => handleBanToggle(user._id || user.id, !!user.banned, user.name)}
                                style={{
                                  background: "transparent",
                                  border: "none",
                                  color: user.banned ? "#4ade80" : "#ef4444",
                                  cursor: "pointer",
                                  fontWeight: 600
                                }}
                              >
                                {user.banned ? "Unban" : "Ban"}
                              </button>
                              <button
                                onClick={() => handleRevokeSessions(user._id || user.id, user.name || user.username)}
                                style={{
                                  background: "transparent",
                                  border: "none",
                                  color: "var(--purple-glow)",
                                  cursor: "pointer",
                                  fontWeight: 600
                                }}
                              >
                                Revoke
                              </button>
                              <button
                                onClick={() => handleDeletePlayer(user._id || user.id, user.name || user.username)}
                                style={{
                                  background: "transparent",
                                  border: "none",
                                  color: "#ef4444",
                                  cursor: "pointer",
                                  fontWeight: 600
                                }}
                              >
                                Delete
                              </button>
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </motion.div>
          )}

          {/* ==================== CONTENT MODERATION TAB ==================== */}
          {activeTab === "content" && (
            <motion.div
              key="content"
              variants={tabContentVariants}
              initial="hidden"
              animate="visible"
              exit="exit"
            >
              {/* Sub Tabs */}
              <div style={{ display: "flex", gap: 10, marginBottom: 20 }}>
                {(["posts"] as const).map(subTab => (
                  <button
                    key={subTab}
                    onClick={() => setContentSubTab(subTab)}
                    style={{
                      display: "flex",
                      alignItems: "center",
                      gap: 6,
                      padding: "8px 16px",
                      background: contentSubTab === subTab ? "rgba(255,255,255,0.06)" : "transparent",
                      color: contentSubTab === subTab ? "#fff" : "var(--outline)",
                      border: "1px solid rgba(255,255,255,0.08)",
                      borderRadius: 20,
                      cursor: "pointer",
                      fontSize: "0.75rem",
                      fontWeight: 600,
                      fontFamily: "var(--font-headline)",
                      textTransform: "uppercase",
                      transition: "all 0.2s"
                    }}
                  >
                    {subTab === "posts" ? <MessageSquare size={13} /> : <Video size={13} />}
                    Community {subTab}
                  </button>
                ))}
              </div>

              {/* Posts Sub-Tab */}
              {contentSubTab === "posts" && (
                <div>
                  <div style={{ marginBottom: 16 }}>
                    <h2 className="headline-md" style={{ fontSize: "1.1rem" }}>All Community Posts ({communityPosts.length})</h2>
                  </div>
                  <div className="glass" style={{ overflow: "hidden" }}>
                    {communityPosts.length === 0 && (
                      <div style={{ padding: 24, textAlign: "center", color: "var(--outline)" }}>No community posts found</div>
                    )}
                    {communityPosts.map((post: any) => (
                      <div key={post._id || post.id} style={{ padding: "16px 20px", borderBottom: "1px solid rgba(80,66,84,0.2)", display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                        <div>
                          <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 4 }}>
                            <span style={{ fontWeight: 700 }}>{post.author?.name || post.author?.username || "Unknown User"}</span>
                            <span style={{ color: "var(--outline)", fontSize: "0.75rem" }}>@{post.author?.username}</span>
                            <span style={{ fontSize: "0.7rem", padding: "2px 6px", background: "rgba(0,238,252,0.1)", color: "var(--cyan-glow)", borderRadius: 4 }}>
                              {post.community?.name || "Community"}
                            </span>
                          </div>
                          <div style={{ fontSize: "0.85rem", color: "#fff", marginBottom: 6 }}>"{post.text}"</div>
                          <div style={{ fontSize: "0.7rem", color: "var(--outline)" }}>
                            Posted: {post.createdAt ? new Date(post.createdAt).toLocaleString("en-IN") : ""}
                          </div>
                        </div>
                        <button
                          className="btn-ghost"
                          onClick={() => handleDeletePost(post._id || post.id)}
                          style={{ color: "#ef4444", padding: 8, borderRadius: 8 }}
                        >
                          <Trash2 size={15} />
                        </button>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </motion.div>
          )}

          {/* ==================== AUDIT LOGS TAB ==================== */}
          {activeTab === "audit" && (
            <motion.div
              key="audit"
              variants={tabContentVariants}
              initial="hidden"
              animate="visible"
              exit="exit"
            >
              <div style={{ marginBottom: 16, display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                <h2 className="headline-md" style={{ fontSize: "1.1rem", margin: 0 }}>🛡️ Administrative Audit Logs</h2>
                <span style={{ fontSize: "0.75rem", color: "var(--outline)" }}>Chronological log of admin actions</span>
              </div>
              <div className="glass" style={{ overflow: "hidden" }}>
                <table style={{ width: "100%", borderCollapse: "collapse", textAlign: "left", fontSize: "0.8rem" }}>
                  <thead>
                    <tr style={{ background: "rgba(255,255,255,0.02)", borderBottom: "1px solid rgba(255,255,255,0.06)" }}>
                      <th style={{ padding: "12px 16px", color: "var(--outline)" }}>Admin</th>
                      <th style={{ padding: "12px 16px", color: "var(--outline)" }}>Action</th>
                      <th style={{ padding: "12px 16px", color: "var(--outline)" }}>Target Type</th>
                      <th style={{ padding: "12px 16px", color: "var(--outline)" }}>Target ID</th>
                      <th style={{ padding: "12px 16px", color: "var(--outline)" }}>Details</th>
                      <th style={{ padding: "12px 16px", color: "var(--outline)" }}>Timestamp</th>
                    </tr>
                  </thead>
                  <tbody>
                    {auditLogs.length === 0 && (
                      <tr>
                        <td colSpan={6} style={{ padding: 24, textAlign: "center", color: "var(--outline)" }}>No administrative actions logged yet</td>
                      </tr>
                    )}
                    {auditLogs.map((log: any) => (
                      <tr key={log._id || log.id} style={{ borderBottom: "1px solid rgba(255,255,255,0.04)" }}>
                        <td style={{ padding: "14px 16px" }}>
                          <div style={{ fontWeight: 600 }}>{log.admin?.name || "System"}</div>
                          <div style={{ color: "var(--outline)", fontSize: "0.75rem" }}>@{log.admin?.username || "system"}</div>
                        </td>
                        <td style={{ padding: "14px 16px" }}>
                          <span style={{
                            textTransform: "capitalize",
                            padding: "2px 6px",
                            borderRadius: 4,
                            background: log.action.includes("BAN") ? "rgba(239,68,68,0.15)" : log.action.includes("SEND") || log.action.includes("APPROVE") ? "rgba(74,222,128,0.15)" : "rgba(255,255,255,0.04)",
                            color: log.action.includes("BAN") ? "#f87171" : log.action.includes("SEND") || log.action.includes("APPROVE") ? "#4ade80" : "inherit",
                            fontFamily: "var(--font-data)",
                            fontSize: "0.7rem",
                            fontWeight: 600
                          }}>
                            {log.action}
                          </span>
                        </td>
                        <td style={{ padding: "14px 16px", color: "var(--outline)" }}>
                          {log.targetType}
                        </td>
                        <td style={{ padding: "14px 16px", fontFamily: "var(--font-data)", fontSize: "0.75rem", color: "var(--outline)" }}>
                          {log.targetId}
                        </td>
                        <td style={{ padding: "14px 16px", color: "#fff", maxWidth: 250, wordBreak: "break-all" }}>
                          {log.details || "—"}
                        </td>
                        <td style={{ padding: "14px 16px", color: "var(--outline)" }}>
                          {log.createdAt ? new Date(log.createdAt).toLocaleString("en-IN") : "Just now"}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* Screenshot lightbox */}
      {viewScreenshot && (
        <div style={{ position: "fixed", inset: 0, background: "rgba(0,0,0,0.8)", zIndex: 1000, display: "flex", alignItems: "center", justifyContent: "center", cursor: "pointer" }} onClick={() => setViewScreenshot(null)}>
          <img src={viewScreenshot} alt="Payment Screenshot" style={{ maxWidth: "90vw", maxHeight: "90vh", borderRadius: 12, border: "2px solid rgba(188,19,254,0.3)" }} />
        </div>
      )}

      {/* Approval Modal */}
      {approvalModalOpen && selectedPayment && (
        <div style={{ position: "fixed", inset: 0, background: "rgba(0,0,0,0.85)", backdropFilter: "blur(4px)", zIndex: 2000, display: "flex", alignItems: "center", justifyContent: "center" }}>
          <div className="glass" style={{ width: 450, padding: 24, borderRadius: 16 }}>
            <h2 className="headline-md" style={{ marginTop: 0, marginBottom: 8, fontSize: "1.2rem", color: "var(--cyan-glow)" }}>
              Approve {selectedPayment.type.toUpperCase()}
            </h2>
            <p style={{ fontSize: "0.8rem", color: "var(--outline)", marginBottom: 20 }}>
              {selectedPayment.type === "deposit"
                ? "Verify UTR and authorize wallet credit."
                : "Attach transfer UTR to confirm payout completion."}
            </p>

            <div style={{ background: "rgba(0,0,0,0.3)", padding: 14, borderRadius: 8, marginBottom: 20, border: "1px solid rgba(255,255,255,0.05)" }}>
              <div style={{ fontSize: "0.8rem", marginBottom: 6 }}>Amount: <strong style={{ color: selectedPayment.type === "deposit" ? "#4ade80" : "#f87171", fontSize: "1rem" }}>{formatINR(selectedPayment.amount)}</strong></div>
              {selectedPayment.upiId && <div style={{ fontSize: "0.8rem", marginBottom: 4 }}>Payout UPI Target: <strong style={{ color: "#fff" }}>{selectedPayment.upiId}</strong></div>}
              {selectedPayment.utr && <div style={{ fontSize: "0.8rem", marginBottom: 4 }}>User UTR: <strong style={{ color: "#fff" }}>{selectedPayment.utr}</strong></div>}
            </div>

            {selectedPayment.type === "withdrawal" && (
              <div style={{ marginBottom: 16 }}>
                <label style={labelStyle}>Admin Payout UTR / Ref (Required) *</label>
                <input
                  type="text"
                  placeholder="e.g. 319200381665"
                  className="input-field"
                  value={approvalScreenshot}
                  onChange={e => setApprovalScreenshot(e.target.value)}
                  style={{ width: "100%", marginTop: 8 }}
                />
              </div>
            )}


            <label style={labelStyle}>Admin Note (Optional)</label>
            <input
              type="text"
              value={approvalNote}
              onChange={e => setApprovalNote(e.target.value)}
              placeholder="e.g. Processed via Paytm #XXXX"
              style={{ ...inputStyle, marginBottom: 24 }}
            />

            <div style={{ display: "flex", gap: 12, justifyContent: "flex-end" }}>
              <button
                className="btn-ghost"
                onClick={() => setApprovalModalOpen(false)}
                disabled={isApproving}
              >
                Cancel
              </button>
              <button
                className="btn-primary"
                onClick={submitApproval}
                disabled={isApproving || !approvalScreenshot}
              >
                {isApproving ? "Processing..." : "Confirm & Send"}
              </button>
            </div>
          </div>
        </div>
      )}
    </AppLayout>
  );
}

