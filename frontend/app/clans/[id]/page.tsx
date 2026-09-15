"use client";
import { motion, AnimatePresence } from "motion/react";
import AppLayout from "@/components/layout/AppLayout";
import { Shield, Users, Trophy, Star, Swords, ChevronRight, UserPlus, MessageSquare, Crown, ShieldAlert, Calendar, Award, Zap } from "lucide-react";
import { useParams } from "next/navigation";
import Link from "next/link";
import { api } from "@/lib/api";
import { useLiveData } from "@/lib/useLiveData";
import { useState } from "react";
import {
  staggerContainerVariants,
  staggerItemVariants,
  cardHover,
  cardTap,
  pageVariants,
  fadeUpVariants
} from "@/lib/animations";
import ClanChatRoom from "@/components/ClanChatRoom";


import { DndContext, useDraggable, useDroppable } from "@dnd-kit/core";

function DraggablePlayer({ member }: { member: any }) {
  const { attributes, listeners, setNodeRef, transform, isDragging } = useDraggable({
    id: member._id || member.id,
  });

  const style: React.CSSProperties = {
    transform: transform ? `translate3d(${transform.x}px, ${transform.y}px, 0)` : undefined,
    zIndex: isDragging ? 999 : undefined,
    opacity: isDragging ? 0.6 : 1,
    cursor: "grab",
    padding: "8px 12px",
    borderRadius: 6,
    background: "rgba(255, 255, 255, 0.04)",
    border: "1px solid rgba(188,19,254,0.15)",
    display: "flex",
    alignItems: "center",
    gap: 8,
    touchAction: "none",
    userSelect: "none"
  };

  const mName = member.name || member.username || "User";

  return (
    <div ref={setNodeRef} style={style} {...listeners} {...attributes}>
      <img src={member.avatar || `https://api.dicebear.com/7.x/initials/svg?seed=${encodeURIComponent(mName)}&background=bc13fe&color=fff`} alt={mName} style={{ width: 20, height: 20, borderRadius: "50%" }} />
      <span style={{ fontSize: "0.8rem", color: "#fff" }}>{mName}</span>
    </div>
  );
}

function DroppableSlot({ index, player, onRemove, allMembers }: { index: number, player: any, onRemove: () => void, allMembers: any[] }) {
  const { isOver, setNodeRef } = useDroppable({
    id: `slot-${index}`,
  });

  const member = player ? allMembers.find(m => String(m._id || m.id) === String(player)) : null;

  return (
    <div
      ref={setNodeRef}
      style={{
        padding: "10px 14px",
        borderRadius: 8,
        minHeight: 48,
        background: isOver ? "rgba(0,238,252,0.12)" : "rgba(0,0,0,0.2)",
        border: isOver ? "1px dashed var(--cyan)" : "1px dashed rgba(255,255,255,0.12)",
        display: "flex",
        alignItems: "center",
        justifyContent: "space-between",
        gap: 10,
        transition: "all 0.2s"
      }}
    >
      {member ? (
        <>
          <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
            <span style={{ fontFamily: "var(--font-data)", fontSize: "0.75rem", color: "var(--cyan-glow)" }}>#{index + 1}</span>
            <img src={member.avatar || `https://api.dicebear.com/7.x/initials/svg?seed=${encodeURIComponent(member.name || 'User')}&background=bc13fe&color=fff`} style={{ width: 20, height: 20, borderRadius: "50%" }} />
            <span style={{ fontSize: "0.8rem", color: "#fff" }}>{member.name || member.username}</span>
          </div>
          <button type="button" onClick={onRemove} style={{ background: "transparent", border: "none", color: "#f87171", cursor: "pointer", fontSize: "1rem", lineHeight: 1 }}>×</button>
        </>
      ) : (
        <span style={{ fontSize: "0.75rem", color: "var(--outline)", fontFamily: "var(--font-data)" }}>
          Slot {index + 1}: Drag Player Here
        </span>
      )}
    </div>
  );
}

export default function ClanDetailPage() {
  const params = useParams();
  const { data: clan, loading, error, refresh: refreshClan } = useLiveData(
    () => {
      const clanId = Array.isArray(params.id) ? params.id[0] : params.id;
      if (!clanId) return Promise.resolve(null);
      return api.clans.getDetails(clanId);
    },
    { interval: 30000 }
  );

  const { data: userProfile } = useLiveData(
    () => api.auth.getProfile(),
    { interval: 30000 }
  );

  const [activeTab, setActiveTab] = useState<"overview" | "lineups" | "history" | "logs" | "chat">("overview");
  const [activeLineup, setActiveLineup] = useState(0);

  // Lineup and vice-leader management states
  const [showLineupModal, setShowLineupModal] = useState(false);
  const [editingLineupId, setEditingLineupId] = useState<string | null>(null);
  const [lineupName, setLineupName] = useState("");
  const [selectedPlayers, setSelectedPlayers] = useState<(string | null)[]>([null, null, null]);
  const [submittingLineup, setSubmittingLineup] = useState(false);

  const currentUser = userProfile?.user ?? userProfile;
  const currentUserId = currentUser?._id || currentUser?.id;
  const currentUserClanId = currentUser?.clan?._id || currentUser?.clan;

  const isLeader = clan?.leader?._id?.toString() === currentUserId?.toString() || clan?.leader?.toString() === currentUserId?.toString() || (currentUser?.role === 'clan_leader' && currentUserClanId?.toString() === clan?._id?.toString());
  const isMember = (clan?.members || []).some((m: any) => (m._id?.toString() || m.id?.toString() || m.toString()) === currentUserId?.toString());

  const handleTransfer = async (memberId: string, name: string) => {
    if (confirm(`Are you sure you want to transfer clan leadership to ${name}? This will demote you to a normal player.`)) {
      try {
        await api.clans.transferLeadership(clan._id || clan.id, memberId);
        alert(`Successfully transferred leadership to ${name}`);
        window.location.reload();
      } catch (err: any) {
        alert(err.message || "Failed to transfer leadership");
      }
    }
  };

  const handleKick = async (memberId: string, name: string) => {
    if (confirm(`Are you sure you want to kick ${name} from the clan?`)) {
      try {
        await api.clans.kickMember(clan._id || clan.id, memberId);
        alert(`Successfully kicked ${name}`);
        window.location.reload();
      } catch (err: any) {
        alert(err.message || "Failed to kick member");
      }
    }
  };

  const handleDisband = async () => {
    if (confirm("Are you absolutely sure you want to disband this clan? This action is permanent and cannot be undone.")) {
      try {
        await api.clans.disband(clan._id || clan.id);
        alert("Clan disbanded successfully");
        window.location.href = "/clans";
      } catch (err: any) {
        alert(err.message || "Failed to disband clan");
      }
    }
  };

  const handleLeave = async () => {
    if (isLeader) {
      if (clan.members.length > 1) {
        alert("As the clan leader, you cannot leave the clan. You must transfer leadership to another member first.");
        return;
      }
      if (confirm("You are the only member. Leaving the clan will disband it. Do you want to proceed?")) {
        try {
          await api.clans.leave(clan._id || clan.id);
          alert("Successfully left and disbanded the clan");
          window.location.href = "/clans";
        } catch (err: any) {
          alert(err.message || "Failed to leave clan");
        }
      }
    } else {
      if (confirm("Are you sure you want to leave this clan? A 24-hour join cooldown applies for voluntary leaves.")) {
        try {
          await api.clans.leave(clan._id || clan.id);
          alert("Successfully left the clan. Note: You cannot join another clan for 24 hours.");
          window.location.href = "/clans";
        } catch (err: any) {
          alert(err.message || "Failed to leave clan");
        }
      }
    }
  };

  const handleDelegateVice = async (memberId: string, name: string) => {
    if ((clan.viceLeaders || []).length >= 2) {
      alert("A clan can have at most 2 Vice-Leaders.");
      return;
    }
    try {
      await api.clans.delegateVice(clan._id || clan.id, memberId);
      alert(`Successfully promoted ${name} to Vice-Leader (2/2 max)`);
      window.location.reload();
    } catch (err: any) {
      alert(err.message || "Failed to delegate Vice-Leader");
    }
  };

  const handleRevokeVice = async (memberId: string, name: string) => {
    try {
      await api.clans.revokeVice(clan._id || clan.id, memberId);
      alert(`Successfully demoted ${name} from Vice-Leader`);
      window.location.reload();
    } catch (err: any) {
      alert(err.message || "Failed to revoke Vice-Leader");
    }
  };

  const autoSaveLineup = async (name: string, playersList: (string | null)[]) => {
    const finalPlayers = playersList.filter(Boolean) as string[];
    if (!name.trim()) return;
    try {
      await api.clans.createOrUpdateLineup(clan._id || clan.id, name.trim(), finalPlayers);
      refreshClan();
    } catch (err: any) {
      console.error("Auto-save lineup failed:", err);
    }
  };

  const handleSlotChange = (newSelected: (string | null)[]) => {
    setSelectedPlayers(newSelected);
    if (lineupName.trim()) {
      autoSaveLineup(lineupName.trim(), newSelected);
    }
  };

  const handleDragEnd = (event: any) => {
    const { active, over } = event;
    if (!over) return;

    const playerId = String(active.id);
    const slotId = String(over.id);
    const slotIndex = parseInt(slotId.replace("slot-", ""), 10);

    const newSelected = [...selectedPlayers];
    const existingIndex = newSelected.indexOf(playerId);
    if (existingIndex !== -1) {
      newSelected[existingIndex] = null;
    }
    newSelected[slotIndex] = playerId;
    handleSlotChange(newSelected);
  };

  const handleRemoveSlot = (index: number) => {
    const newSelected = [...selectedPlayers];
    newSelected[index] = null;
    handleSlotChange(newSelected);
  };

  const handleSaveLineup = async () => {
    if (!lineupName.trim()) return alert("Please enter a lineup name");
    const finalPlayers = selectedPlayers.filter(Boolean) as string[];
    if (finalPlayers.length === 0) return alert("Please select at least one player");
    setSubmittingLineup(true);
    try {
      await api.clans.createOrUpdateLineup(clan._id || clan.id, lineupName.trim(), finalPlayers);
      alert("Lineup saved successfully!");
      setShowLineupModal(false);
      setLineupName("");
      setSelectedPlayers([null, null, null]);
      setEditingLineupId(null);
      refreshClan();
    } catch (err: any) {
      alert(err.message || "Failed to save lineup");
    }
    setSubmittingLineup(false);
  };

  const handleDeleteLineup = async (lineupId: string) => {
    if (confirm("Are you sure you want to delete this lineup?")) {
      try {
        await api.clans.deleteLineup(clan._id || clan.id, lineupId);
        alert("Lineup deleted successfully");
        window.location.reload();
      } catch (err: any) {
        alert(err.message || "Failed to delete lineup");
      }
    }
  };

  const isViceLeader = (clan?.viceLeaders || []).some((v: any) => 
    (v._id?.toString() || v.toString()) === currentUserId?.toString()
  );
  const isLeaderOrVice = isLeader || isViceLeader;

  const handleJoin = async () => {
    if (!currentUser?.isEmailVerified) {
      alert("Verification Required: You must verify your email in your Profile before joining a clan.");
      return;
    }
    try {
      await api.clans.join(clan._id || clan.id);
      alert("Joined clan successfully!");
      window.location.reload();
    } catch (err: any) {
      alert(err.message || "Failed to join clan");
    }
  };

  if (error) {
    return (
      <AppLayout>
        <div style={{ padding: 80, textAlign: "center" }}>
          <h2 className="headline-md" style={{ color: "#ef4444", marginBottom: 16 }}>Clan Not Found</h2>
          <p style={{ color: "var(--outline)", marginBottom: 24, fontSize: "0.95rem" }}>{error}</p>
          <Link href="/clans" className="btn-primary" style={{ display: "inline-flex" }}>
            Back to Clans
          </Link>
        </div>
      </AppLayout>
    );
  }

  if (loading || !clan) {
    return (
      <AppLayout>
        <div style={{ display: "flex", justifyContent: "center", padding: 80 }}>
          <div className="animate-spin" style={{ width: 32, height: 32, border: "3px solid var(--purple)", borderTopColor: "transparent", borderRadius: "50%" }} />
        </div>
      </AppLayout>
    );
  }

  const wins = clan.stats?.wins ?? clan.wins ?? 0;
  const losses = clan.stats?.losses ?? clan.losses ?? 0;
  const winRate = Math.round((wins / ((wins + losses) || 1)) * 100);

  const members = Array.isArray(clan.members) ? clan.members : [];
  const additionalMembers = 0;

  return (
    <AppLayout>
      <div style={{ maxWidth: 1000 }}>
        {/* Breadcrumb */}
        <div style={{ fontFamily: "var(--font-data)", fontSize: "0.7rem", color: "var(--outline)", marginBottom: 20, display: "flex", alignItems: "center", gap: 8 }}>
          <Link href="/clans" style={{ color: "var(--outline)", textDecoration: "none" }}>Clans</Link>
          <ChevronRight size={12} />
          <span style={{ color: "var(--on-surface-variant)" }}>{clan.name}</span>
        </div>

        {clan.disbanded && (
          <div style={{
            display: "flex", gap: 10, alignItems: "center", background: "rgba(239,68,68,0.08)",
            border: "1px solid rgba(239,68,68,0.2)", borderRadius: 8, padding: "12px 16px", marginBottom: 20,
            color: "#ef4444", fontSize: "0.95rem", fontWeight: 600
          }}>
            <ShieldAlert size={18} />
            <span>⚠️ THIS TEAM HAS BEEN DISBANDED</span>
          </div>
        )}

        <div className="responsive-sidebar-grid">
          {/* Main */}
          <div>
            {/* Hero */}
            <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }}>
              <div className="glass gradient-border" style={{ padding: 32, marginBottom: 20, position: "relative", overflow: "hidden" }}>
                <div className="bg-radial-purple" style={{ position: "absolute", inset: 0 }} />
                <div style={{ position: "relative", zIndex: 1, display: "flex", gap: 20, alignItems: "flex-start" }}>
                  <div style={{ width: 80, height: 80, borderRadius: 16, overflow: "hidden", flexShrink: 0, boxShadow: "0 0 20px rgba(188,19,254,0.4)" }}>
                    <img src={clan.logo || `https://api.dicebear.com/7.x/initials/svg?seed=${encodeURIComponent(clan.name || 'Clan')}&background=bc13fe&color=fff`} alt={clan.name} style={{ width: "100%", height: "100%", objectFit: "cover" }} />
                  </div>
                  <div style={{ flex: 1 }}>
                    <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 6, flexWrap: "wrap" }}>
                      <h1 className="headline-lg" style={{ margin: 0, fontSize: "1.6rem" }}>{clan.name}</h1>
                      <span style={{ fontFamily: "var(--font-data)", fontSize: "0.8rem", color: "var(--outline)" }}>{clan.tag}</span>
                      {clan.verified && <span className="badge-cyan">✓ Verified</span>}
                      {clan.recruiting && <span className="badge-success">Recruiting</span>}
                      <span className="badge-purple">{clan.game || "CODM"}</span>
       {(isLeader || isViceLeader) && clan.inviteCode && (
         <span style={{ fontFamily: "var(--font-data)", fontSize: "0.75rem", background: "rgba(188,19,254,0.1)", border: "1px solid rgba(188,19,254,0.3)", padding: "2px 8px", borderRadius: 4, color: "var(--purple-glow)", display: "inline-flex", alignItems: "center", gap: 6 }}>
           <Zap size={12} /> Invite Code: <strong style={{color:"#fff", letterSpacing:"1px"}}>{clan.inviteCode}</strong>
         </span>
       )}
    </div>
                    <p style={{ color: "var(--on-surface-variant)", fontSize: "0.9rem", marginBottom: 12 }}>{clan.description}</p>
                    <div style={{ display: "flex", gap: 16, flexWrap: "wrap" }}>
                      <span style={{ fontFamily: "var(--font-data)", fontSize: "0.7rem", color: "var(--outline)" }}>📍 {clan.region}</span>
                      <span style={{ fontFamily: "var(--font-data)", fontSize: "0.7rem", color: "var(--purple-glow)" }}>👑 {clan.leader?.name || clan.leader?.username || "Leader"}</span>
                    </div>
                  </div>
                </div>
              </div>
            </motion.div>

            {/* Tabs Selector Navigation */}
            <div style={{ display: "flex", borderBottom: "1px solid rgba(255,255,255,0.06)", gap: 12, marginBottom: 20 }}>
              {[
                { id: "overview", label: "Overview" },
                { id: "lineups", label: `Lineups (${(clan.lineups || []).length})` },
                { id: "history", label: "History & Achievements" },
                { id: "logs", label: "Clan Logs" },
                ...(isMember ? [{ id: "chat", label: "Clan Chat" }] : [])
              ].map(t => (
                <button
                  key={t.id}
                  onClick={() => setActiveTab(t.id as any)}
                  style={{
                    background: "transparent",
                    border: "none",
                    padding: "10px 16px",
                    color: activeTab === t.id ? "var(--purple-glow)" : "var(--outline)",
                    fontSize: "0.85rem",
                    fontWeight: 600,
                    fontFamily: "var(--font-headline)",
                    borderBottom: activeTab === t.id ? "2px solid var(--purple)" : "2px solid transparent",
                    cursor: "pointer",
                    transition: "all 0.2s"
                  }}
                >
                  {t.label}
                </button>
              ))}
            </div>

            {/* TAB CONTENTS */}
            <AnimatePresence mode="wait">
              {activeTab === "overview" && (
                <motion.div
                  key="overview"
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -10 }}
                  transition={{ duration: 0.15 }}
                >
                  {/* Stats Cards */}
                  <div className="responsive-grid-3" style={{ marginBottom: 20 }}>
                    {[
                      { label: "WINS", value: wins, color: "#4ade80" },
                      { label: "LOSSES", value: losses, color: "#f87171" },
                      { label: "WIN RATE", value: `${winRate}%`, color: "var(--cyan-glow)" },
                      { label: "RANK", value: `#${clan.rank || 1}`, color: "var(--purple-glow)" },
                      { label: "MEMBERS", value: `${(Array.isArray(clan.members) ? clan.members.length : 0)}/${clan.maxMembers || 25}`, color: "var(--on-surface)" },
                    ].map((s) => (
                      <div key={s.label} className="glass" style={{ padding: "14px 16px" }}>
                        <div style={{ fontFamily: "var(--font-data)", fontSize: "0.6rem", color: "var(--outline)", letterSpacing: "0.08em", marginBottom: 6 }}>{s.label}</div>
                        <div style={{ fontFamily: "var(--font-data)", fontSize: "1.2rem", fontWeight: 700, color: s.color }}>{s.value}</div>
                      </div>
                    ))}
                  </div>

                  {/* Tournament Statistics */}
                  <div className="glass" style={{ padding: 24, marginBottom: 20 }}>
                    <h2 className="headline-md" style={{ fontSize: "1.1rem", marginBottom: 16, color: "var(--cyan-glow)", display: "flex", alignItems: "center", gap: 8 }}>
                      <Trophy size={18} color="var(--cyan)" /> Tournament Statistics
                    </h2>

                    <div className="responsive-grid-2" style={{ marginBottom: 20 }}>
                      <div style={{ background: "rgba(255,255,255,0.02)", padding: 16, borderRadius: 8, border: "1px solid rgba(255,255,255,0.04)" }}>
                        <span style={{ fontFamily: "var(--font-data)", fontSize: "0.65rem", color: "var(--outline)", letterSpacing: "0.08em" }}>TOTAL PARTICIPATIONS</span>
                        <div style={{ fontFamily: "var(--font-headline)", fontSize: "1.8rem", fontWeight: 800, color: "#fff", marginTop: 4 }}>
                          {clan.participations ?? 12}
                        </div>
                      </div>
                      <div style={{ background: "rgba(255,255,255,0.02)", padding: 16, borderRadius: 8, border: "1px solid rgba(255,255,255,0.04)" }}>
                        <span style={{ fontFamily: "var(--font-data)", fontSize: "0.65rem", color: "var(--outline)", letterSpacing: "0.08em" }}>TOURNAMENTS WON</span>
                        <div style={{ fontFamily: "var(--font-headline)", fontSize: "1.8rem", fontWeight: 800, color: "#ffd700", marginTop: 4 }}>
                          {(clan.tournamentsWon || []).length}
                        </div>
                      </div>
                    </div>

                    {(clan.tournamentsWon || []).length > 0 && (
                      <div>
                        <div style={{ fontFamily: "var(--font-data)", fontSize: "0.7rem", color: "var(--outline)", letterSpacing: "0.08em", marginBottom: 10 }}>CHAMPIONSHIP RECORD</div>
                        <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
                          {(clan.tournamentsWon || []).map((tTitle: string, index: number) => (
                            <div key={index} style={{
                              display: "flex", alignItems: "center", gap: 10, padding: "10px 14px",
                              borderRadius: 6, background: "rgba(255,215,0,0.04)", border: "1px solid rgba(255,215,0,0.12)"
                            }}>
                              <Trophy size={14} color="#ffd700" />
                              <span style={{ fontSize: "0.825rem", color: "#ffd700", fontFamily: "var(--font-data)" }}>🏆 {tTitle}</span>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>

                  {/* General Members */}
                  <div>
                    <h2 className="headline-md" style={{ fontSize: "1.1rem", marginBottom: 14 }}>Roster Members</h2>
                    <motion.div
                      variants={staggerContainerVariants}
                      initial="hidden"
                      animate="visible"
                      className="glass"
                      style={{ overflow: "hidden" }}
                    >
                       {members.map((m: any, i: number) => {
                        const isMemberLeader = m.id === clan.leader?.id || m._id?.toString() === clan.leader?._id?.toString() || m._id?.toString() === clan.leader?.toString();
                        const isMemberVice = (clan.viceLeaders || []).some((v: any) => 
                          (v._id?.toString() || v.toString()) === m._id?.toString() || 
                          (v._id?.toString() || v.toString()) === m.id?.toString()
                        );
                        const showMemberActions = isLeader && !isMemberLeader;
                        return (
                          <motion.div
                            key={m.id || m._id}
                            variants={staggerItemVariants}
                            whileHover={{ background: "rgba(255,255,255,0.02)", x: 4 }}
                            style={{
                              display: "flex", alignItems: "center", gap: 12, padding: "14px 18px",
                              borderBottom: i < members.length - 1 ? "1px solid rgba(80,66,84,0.2)" : "none",
                              transition: "background 0.2s"
                            }}
                          >
                            <img src={m.avatar || `https://api.dicebear.com/7.x/initials/svg?seed=${encodeURIComponent(m.name || 'User')}&background=bc13fe&color=fff`} alt={m.name} style={{ width: 36, height: 36, borderRadius: "50%" }} />
                            <div style={{ flex: 1 }}>
                              <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                                <span style={{ fontWeight: 600, fontSize: "0.9rem" }}>{m.name}</span>
                                {isMemberLeader && <Crown size={12} color="#ffd700" />}
                                {isMemberVice && <span className="badge-cyan" style={{ fontSize: "0.6rem", display: "inline-flex", alignItems: "center", gap: 3 }}><Shield size={10} /> Vice</span>}
                                {m.verified && <span style={{ color: "var(--cyan)", fontSize: "0.75rem" }}>✓</span>}
                              </div>
                              <div style={{ fontFamily: "var(--font-data)", fontSize: "0.65rem", color: "var(--outline)" }}>
                                {m.codm?.rank || m.rank || "CODM Member"} · K/D: {m.stats?.kd || m.kd || "1.5"}
                              </div>
                            </div>
                            <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                              <div style={{ fontFamily: "var(--font-data)", fontSize: "0.7rem", color: "var(--on-surface-variant)", marginRight: 10 }}>
                                {m.stats?.wins || m.wins || 0}W
                              </div>
                              {showMemberActions && (
                                <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
                                  {isMemberVice ? (
                                    <button
                                      onClick={() => handleRevokeVice(m._id || m.id, m.name)}
                                      className="btn-ghost btn-sm"
                                      style={{ padding: "4px 8px", fontSize: "0.65rem", color: "#f87171" }}
                                    >
                                      Demote Vice
                                    </button>
                                  ) : (
                                    <button
                                      onClick={() => handleDelegateVice(m._id || m.id, m.name)}
                                      className="btn-ghost btn-sm"
                                      style={{ padding: "4px 8px", fontSize: "0.65rem", color: "var(--cyan-glow)" }}
                                    >
                                      Make Vice
                                    </button>
                                  )}
                                  <button
                                    onClick={() => handleTransfer(m._id || m.id, m.name)}
                                    className="btn-ghost btn-sm"
                                    style={{ padding: "4px 8px", fontSize: "0.65rem", color: "#ffd700", display: "flex", alignItems: "center", gap: 4 }}
                                  >
                                    <Crown size={10} /> Leader
                                  </button>
                                  <button
                                    onClick={() => handleKick(m._id || m.id, m.name)}
                                    className="btn-ghost btn-sm"
                                    style={{ padding: "4px 8px", fontSize: "0.65rem", color: "#ef4444", display: "flex", alignItems: "center", gap: 4 }}
                                  >
                                    Kick
                                  </button>
                                </div>
                              )}
                            </div>
                          </motion.div>
                        );
                      })}
                    </motion.div>
                  </div>
                </motion.div>
              )}

              {activeTab === "lineups" && (
                <motion.div
                  key="lineups"
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -10 }}
                  transition={{ duration: 0.15 }}
                >
                  <div className="glass" style={{ padding: 24, marginBottom: 20 }}>
                    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 16 }}>
                      <div>
                        <h2 className="headline-md" style={{ fontSize: "1.1rem", margin: 0, color: "var(--purple-glow)" }}>
                          Lineups & Teams
                        </h2>
                        <p style={{ margin: "4px 0 0", fontSize: "0.75rem", color: "var(--outline)" }}>
                          Lineups registered to participate in official tournaments
                        </p>
                      </div>
                      <div style={{ display: "flex", gap: 10, alignItems: "center" }}>
                        {isLeaderOrVice && (clan.lineups || []).length < 3 && (
                          <button
                            onClick={() => {
                              setEditingLineupId(null);
                              setLineupName("");
                              setSelectedPlayers([null, null, null]);
                              setShowLineupModal(true);
                            }}
                            className="btn-primary btn-sm"
                            style={{ display: "flex", alignItems: "center", gap: 4 }}
                          >
                            + Create Lineup
                          </button>
                        )}
                        <span className="badge-purple">Max 3 Lineups</span>
                      </div>
                    </div>

                    {/* Roster lineup tabs */}
                    <div style={{ display: "flex", gap: 10, marginBottom: 20, background: "rgba(0,0,0,0.15)", padding: 4, borderRadius: 8 }}>
                      {(clan.lineups || []).length > 0 ? (
                        (clan.lineups || []).map((lineup: any, index: number) => (
                          <button
                            key={index}
                            onClick={() => { setActiveLineup(index); }}
                            style={{
                              flex: 1,
                              padding: "10px 8px",
                              border: "none",
                              background: activeLineup === index ? "rgba(188,19,254,0.15)" : "transparent",
                              borderBottom: activeLineup === index ? "2px solid var(--purple)" : "2px solid transparent",
                              color: activeLineup === index ? "var(--purple-glow)" : "var(--outline)",
                              cursor: "pointer",
                              borderRadius: 6,
                              fontSize: "0.75rem",
                              fontWeight: 600,
                              fontFamily: "var(--font-headline)"
                            }}
                          >
                            {lineup.name}
                          </button>
                        ))
                      ) : (
                        <div style={{ width: "100%", padding: 14, textAlign: "center", color: "var(--outline)", fontSize: "0.75rem" }}>
                          No lineups formed yet.
                        </div>
                      )}
                    </div>

                    {/* Active lineup detail roster grid */}
                    {(clan.lineups || []).length > 0 && clan.lineups[activeLineup] && (
                      <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
                        <div style={{
                          display: "flex", justifyContent: "space-between", alignItems: "center",
                          fontFamily: "var(--font-data)", fontSize: "0.7rem", color: "var(--outline)",
                          letterSpacing: "0.06em", borderBottom: "1px solid rgba(255,255,255,0.06)", paddingBottom: 8,
                          marginBottom: 4, flexWrap: "wrap", gap: 8
                        }}>
                          <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                            <span>ACTIVE ROSTER: {clan.lineups[activeLineup].name.toUpperCase()}</span>
                            {clan.lineups[activeLineup].lockedForTournament && (
                              <span className="badge-error" style={{ background: "rgba(239,68,68,0.15)", color: "#ef4444", border: "1px solid rgba(239,68,68,0.3)", padding: "2px 8px" }}>
                                🔒 Locked (In Active Tournament)
                              </span>
                            )}
                          </div>
                          {isLeaderOrVice && !clan.lineups[activeLineup].lockedForTournament && (
                            <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
                              {isLeader && (
                                <button
                                  onClick={async () => {
                                    const current = clan.lineups[activeLineup];
                                    const newName = prompt("Enter new name for lineup:", current.name);
                                    if (newName && newName.trim() && newName !== current.name) {
                                      try {
                                        await api.clans.renameLineup(clan._id || clan.id, current._id || current.id, newName.trim());
                                        alert("Lineup renamed successfully!");
                                        refreshClan();
                                      } catch (err: any) {
                                        alert(err.message || "Failed to rename lineup");
                                      }
                                    }
                                  }}
                                  className="btn-ghost btn-sm"
                                  style={{ padding: "4px 8px", fontSize: "0.65rem", color: "var(--purple-glow)" }}
                                >
                                  Rename
                                </button>
                              )}
                              <button
                                onClick={async () => {
                                  const current = clan.lineups[activeLineup];
                                  const currentMemberIds = (current.players || []).map((p: any) => String(p._id || p.id || p));
                                  const availableMembers = members.filter((m: any) => !currentMemberIds.includes(String(m._id || m.id)));
                                  if (availableMembers.length === 0) {
                                    alert("All clan members are already in this lineup!");
                                    return;
                                  }
                                  const names = availableMembers.map((m: any, idx: number) => `${idx + 1}. ${m.name || m.username}`).join("\n");
                                  const choice = prompt(`Select member number to add to lineup "${current.name}":\n\n${names}`);
                                  if (choice) {
                                    const idx = parseInt(choice, 10) - 1;
                                    const target = availableMembers[idx];
                                    if (target) {
                                      try {
                                        await api.clans.addLineupPlayer(clan._id || clan.id, current._id || current.id, target._id || target.id);
                                        alert(`Added ${target.name} to lineup!`);
                                        window.location.reload();
                                      } catch (err: any) {
                                        alert(err.message || "Failed to add player to lineup");
                                      }
                                    } else {
                                      alert("Invalid choice.");
                                    }
                                  }
                                }}
                                className="btn-ghost btn-sm"
                                style={{ padding: "4px 8px", fontSize: "0.65rem", color: "#4ade80" }}
                              >
                                + Add Player
                              </button>
                              <button
                                onClick={() => {
                                  const current = clan.lineups[activeLineup];
                                  setEditingLineupId(current._id || current.id);
                                  setLineupName(current.name);
                                  const playersList = (current.players || []).map((p: any) => String(p._id || p.id || p));
                                  setSelectedPlayers([
                                    playersList[0] || null,
                                    playersList[1] || null,
                                    playersList[2] || null,
                                  ]);
                                  setShowLineupModal(true);
                                }}
                                className="btn-ghost btn-sm"
                                style={{ padding: "4px 8px", fontSize: "0.65rem", color: "var(--cyan-glow)" }}
                              >
                                Edit Players
                              </button>
                              <button
                                onClick={() => handleDeleteLineup(clan.lineups[activeLineup]._id || clan.lineups[activeLineup].id)}
                                className="btn-ghost btn-sm"
                                style={{ padding: "4px 8px", fontSize: "0.65rem", color: "#f87171" }}
                              >
                                Delete
                              </button>
                            </div>
                          )}
                        </div>

                        <div style={{ display: "grid", gridTemplateColumns: "1fr", gap: 10 }}>
                          {(clan.lineups[activeLineup].players || []).map((player: any, idx: number) => {
                            if (!player) return null;
                            const pName = player.name || player.username || "Unknown Player";
                            const pRank = player.codm?.rank || player.rank || "CODM Member";
                            const pKd = player.stats?.kd || player.kd || "1.5";
                            return (
                              <div key={idx} style={{
                                display: "flex", alignItems: "center", gap: 14, padding: "12px 16px",
                                borderRadius: 8, background: "rgba(255,255,255,0.02)", border: "1px solid rgba(255,255,255,0.04)",
                                justifyContent: "space-between"
                              }}>
                                <div style={{ display: "flex", alignItems: "center", gap: 14 }}>
                                  <img src={player.avatar || `https://api.dicebear.com/7.x/initials/svg?seed=${encodeURIComponent(pName)}&background=bc13fe&color=fff`} alt={pName} style={{ width: 40, height: 40, borderRadius: "50%", border: "1.5px solid var(--purple)" }} />
                                  <div>
                                    <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                                      <span style={{ fontWeight: 700, fontSize: "0.875rem", color: "#fff" }}>{pName}</span>
                                      <span className="badge-purple" style={{ fontSize: "0.6rem", padding: "1px 6px" }}>{pRank}</span>
                                    </div>
                                    <div style={{ fontFamily: "var(--font-data)", fontSize: "0.65rem", color: "var(--outline)", marginTop: 2 }}>
                                      K/D: {pKd}
                                    </div>
                                  </div>
                                </div>
                                {isLeaderOrVice && !clan.lineups[activeLineup].lockedForTournament && (
                                  <button
                                    onClick={async () => {
                                      if (confirm(`Remove ${pName} from lineup "${clan.lineups[activeLineup].name}"?`)) {
                                        try {
                                          await api.clans.removeLineupPlayer(clan._id || clan.id, clan.lineups[activeLineup]._id || clan.lineups[activeLineup].id, player._id || player.id);
                                          alert(`Removed ${pName} from lineup`);
                                          window.location.reload();
                                        } catch (err: any) {
                                          alert(err.message || "Failed to remove player");
                                        }
                                      }
                                    }}
                                    className="btn-ghost btn-sm"
                                    style={{ padding: "4px 8px", fontSize: "0.65rem", color: "#ef4444" }}
                                  >
                                    Remove
                                  </button>
                                )}
                              </div>
                            );
                          })}
                        </div>
                      </div>
                    )}
                  </div>
                </motion.div>
              )}

              {activeTab === "history" && (
                <motion.div
                  key="history"
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -10 }}
                  transition={{ duration: 0.15 }}
                >
                  {/* Milestones timeline */}
                  <div className="glass" style={{ padding: 24, marginBottom: 20 }}>
                    <h2 className="headline-md" style={{ fontSize: "1.1rem", marginBottom: 20, color: "var(--purple-glow)", display: "flex", alignItems: "center", gap: 8 }}>
                      <Calendar size={18} color="var(--purple)" /> Clan History Timeline
                    </h2>

                    <div style={{ display: "flex", flexDirection: "column", gap: 20, position: "relative", paddingLeft: 20 }}>
                      {/* Timeline vertical line */}
                      <div style={{
                        position: "absolute", left: 4, top: 8, bottom: 8, width: 2,
                        background: "linear-gradient(to bottom, var(--purple), var(--cyan))", opacity: 0.3
                      }} />

                      {(clan.history || []).map((milestone: any, index: number) => (
                        <div key={index} style={{ position: "relative" }}>
                          {/* Timeline dot */}
                          <div style={{
                            position: "absolute", left: -20, top: 4, width: 10, height: 10,
                            borderRadius: "50%", background: "var(--cyan)", border: "2px solid var(--background)",
                            boxShadow: "0 0 8px var(--cyan)"
                          }} />

                          <div>
                            <span style={{
                              fontFamily: "var(--font-data)", fontSize: "0.7rem", fontWeight: 700,
                              color: "var(--cyan)", background: "rgba(0,238,252,0.08)",
                              padding: "2px 8px", borderRadius: 4
                            }}>{milestone.date}</span>
                            <p style={{ margin: "6px 0 0", fontSize: "0.85rem", color: "var(--on-surface)", lineHeight: 1.5 }}>
                              {milestone.event}
                            </p>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* Achievements badges */}
                  {clan.achievements.length > 0 && (
                    <div className="glass" style={{ padding: 24 }}>
                      <h2 className="headline-md" style={{ fontSize: "1.1rem", marginBottom: 16, color: "#ffd700", display: "flex", alignItems: "center", gap: 8 }}>
                        <Award size={18} color="#ffd700" /> Roster Achievements
                      </h2>
                      <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
                        {clan.achievements.map((a: any) => (
                          <div key={a} className="glass gradient-border" style={{ padding: "12px 18px", display: "flex", alignItems: "center", gap: 8, borderColor: "rgba(255,215,0,0.25)" }}>
                            <Trophy size={16} color="#ffd700" />
                            <span style={{ fontFamily: "var(--font-data)", fontSize: "0.8rem", color: "#ffd700", fontWeight: 600 }}>{a}</span>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </motion.div>
              )}

              {activeTab === "logs" && (
                <motion.div
                  key="logs"
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -10 }}
                  transition={{ duration: 0.15 }}
                >
                  <div className="glass" style={{ padding: 24, marginBottom: 20 }}>
                    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 16 }}>
                      <div>
                        <h2 className="headline-md" style={{ fontSize: "1.1rem", margin: 0, color: "var(--cyan-glow)", display: "flex", alignItems: "center", gap: 8 }}>
                          <ShieldAlert size={18} color="var(--cyan)" /> Clan Audit Logs
                        </h2>
                        <p style={{ margin: "4px 0 0", fontSize: "0.75rem", color: "var(--outline)" }}>
                          Track member joins, voluntary leaves (with 24h lock), kicks (no 24h lock), lineup changes, and leadership roles.
                        </p>
                      </div>
                    </div>

                    {(clan.auditLogs && clan.auditLogs.length > 0) ? (
                      <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
                        {[...clan.auditLogs].reverse().map((log: any, idx: number) => {
                          const actionColors: Record<string, string> = {
                            join: "#4ade80",
                            leave: "#f87171",
                            kick: "#ef4444",
                            invite: "var(--cyan)",
                            lineup_create: "var(--purple-glow)",
                            lineup_rename: "var(--purple)",
                            lineup_add_player: "#60a5fa",
                            lineup_remove_player: "#fb7185",
                            role_change: "#ffd700",
                            other: "var(--outline)"
                          };
                          const color = actionColors[log.action] || "#fff";
                          return (
                            <div key={idx} style={{
                              padding: "12px 16px", borderRadius: 8, background: "rgba(255,255,255,0.02)",
                              border: "1px solid rgba(255,255,255,0.05)", display: "flex", alignItems: "center", justifyContent: "space-between", gap: 12
                            }}>
                              <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
                                <span style={{
                                  fontFamily: "var(--font-data)", fontSize: "0.7rem", fontWeight: 700,
                                  color, background: `${color}15`, padding: "4px 8px", borderRadius: 4, textTransform: "uppercase"
                                }}>
                                  {log.action ? log.action.replace(/_/g, " ") : "activity"}
                                </span>
                                <div>
                                  <div style={{ fontSize: "0.85rem", color: "#fff", fontWeight: 600 }}>
                                    {log.details || log.action}
                                  </div>
                                  <div style={{ fontFamily: "var(--font-data)", fontSize: "0.7rem", color: "var(--outline)", marginTop: 2 }}>
                                    Actor: <strong style={{ color: "var(--on-surface-variant)" }}>{log.actorName || "Member"}</strong>
                                    {log.targetName && <span> → Target: <strong style={{ color: "var(--on-surface-variant)" }}>{log.targetName}</strong></span>}
                                  </div>
                                </div>
                              </div>
                              <div style={{ fontFamily: "var(--font-data)", fontSize: "0.7rem", color: "var(--outline)", whiteSpace: "nowrap" }}>
                                {log.timestamp ? new Date(log.timestamp).toLocaleString() : "Recently"}
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    ) : (
                      <div style={{ textAlign: "center", padding: 40, color: "var(--outline)", fontSize: "0.85rem" }}>
                        No logs recorded yet. Recent clan activities will appear here.
                      </div>
                    )}
                  </div>
                </motion.div>
              )}

              {activeTab === "chat" && (
                <motion.div
                  key="chat"
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -10 }}
                  transition={{ duration: 0.15 }}
                >
                  <ClanChatRoom clanId={clan._id || clan.id} currentUserId={currentUserId} />
                </motion.div>
              )}
            </AnimatePresence>
          </div>

          {/* Sidebar */}
          <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
            {/* Join / Actions */}
            <div className="glass" style={{ padding: 24 }}>
              <div style={{ fontFamily: "var(--font-data)", fontSize: "0.65rem", color: "var(--outline)", marginBottom: 12, letterSpacing: "0.08em" }}>ACTIONS</div>
              {clan.disbanded ? (
                <div className="glass" style={{ padding: "12px 16px", textAlign: "center", borderColor: "rgba(239,68,68,0.2)", color: "#ef4444", fontSize: "0.8rem", marginBottom: 10 }}>
                  🔒 Team Disbanded
                </div>
              ) : isLeader ? (
                <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
                  <button className="btn-primary" style={{ width: "100%", justifyContent: "center", background: "#ef4444", borderColor: "#ef4444" }} onClick={handleDisband}>
                    Disband Clan
                  </button>
                  <button className="btn-ghost" style={{ width: "100%", justifyContent: "center" }} onClick={handleLeave}>
                    Quit Clan
                  </button>
                </div>
              ) : isMember ? (
                <button className="btn-ghost" style={{ width: "100%", justifyContent: "center", color: "#ef4444" }} onClick={handleLeave}>
                  Leave Clan
                </button>
              ) : currentUserClanId ? (
                <div className="glass" style={{ padding: "12px 16px", textAlign: "center", color: "var(--outline)", fontSize: "0.8rem", marginBottom: 10 }}>
                  In another clan
                </div>
              ) : currentUser && (!currentUser.isEmailVerified) ? (
                <div style={{
                  background: "rgba(239, 68, 68, 0.08)",
                  border: "1px solid rgba(239, 68, 68, 0.25)",
                  borderRadius: 8,
                  padding: "10px 12px",
                  fontSize: "0.75rem",
                  color: "#ef4444",
                  marginBottom: 10,
                  display: "flex",
                  alignItems: "flex-start",
                  gap: 8,
                }}>
                  <ShieldAlert size={14} style={{ marginTop: 2, flexShrink: 0 }} />
                  <div>
                    <strong>Verification Required:</strong> Verify your email in your <Link href="/profile" style={{ color: "var(--cyan)", textDecoration: "underline" }}>Profile</Link> to join clans.
                  </div>
                </div>
              ) : clan.recruiting ? (
                <button className="btn-primary" style={{ width: "100%", justifyContent: "center", marginBottom: 10 }} onClick={handleJoin}>
                  <UserPlus size={16} /> Join Clan
                </button>
              ) : (
                <div className="glass" style={{ padding: "12px 16px", textAlign: "center", color: "var(--outline)", fontSize: "0.8rem", marginBottom: 10 }}>
                  🔒 Not recruiting
                </div>
              )}
              {!isLeader && (
                <button className="btn-ghost" style={{ width: "100%", justifyContent: "center", marginTop: 10 }}>
                  <MessageSquare size={14} /> Message Leader
                </button>
              )}
            </div>

            {/* Requirements */}
            <div className="glass" style={{ padding: 24 }}>
              <div style={{ fontFamily: "var(--font-data)", fontSize: "0.65rem", color: "var(--outline)", marginBottom: 14, letterSpacing: "0.08em" }}>REQUIREMENTS</div>
              <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
                <div>
                  <div style={{ fontFamily: "var(--font-data)", fontSize: "0.6rem", color: "var(--outline)" }}>MIN RANK</div>
                  <div style={{ fontFamily: "var(--font-data)", fontSize: "1rem", fontWeight: 700, color: "var(--purple-glow)" }}>{clan.requirements?.minRank || clan.minRank || "Any"}</div>
                </div>
                <div>
                  <div style={{ fontFamily: "var(--font-data)", fontSize: "0.65rem", color: "var(--outline)" }}>MIN K/D</div>
                  <div style={{ fontFamily: "var(--font-data)", fontSize: "1rem", fontWeight: 700, color: "var(--cyan-glow)" }}>{clan.requirements?.minKD || clan.minKD || 0}</div>
                </div>
              </div>
            </div>

            {/* Region */}
            <div className="glass" style={{ padding: 20 }}>
              <div style={{ fontFamily: "var(--font-data)", fontSize: "0.65rem", color: "var(--outline)", marginBottom: 8 }}>REGION</div>
              <div style={{ fontFamily: "var(--font-data)", fontSize: "1.2rem", fontWeight: 700, color: "var(--on-surface)" }}>📍 {clan.region}</div>
            </div>
          </div>
        </div>
        {/* Create/Edit Lineup Modal */}
        <AnimatePresence>
          {showLineupModal && (
            <>
              <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={() => setShowLineupModal(false)} style={{ position: "fixed", inset: 0, background: "rgba(0,0,0,0.6)", zIndex: 200 }} />
              <motion.div initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.95 }} style={{
                position: "fixed", top: "50%", left: "50%", transform: "translate(-50%, -50%)",
                width: 680, background: "#14161a", border: "1px solid rgba(188,19,254,0.3)",
                borderRadius: 14, padding: 24, zIndex: 201, boxShadow: "0 20px 60px rgba(0,0,0,0.8)",
                maxHeight: "90vh", overflowY: "auto"
              }}>
                <h3 style={{ margin: "0 0 16px", color: "#fff", fontFamily: "var(--font-headline)" }}>
                  {editingLineupId ? "Edit Lineup" : "Create New Lineup"}
                </h3>

                <div style={{ marginBottom: 16 }}>
                  <label style={{ display: "block", fontSize: "0.75rem", color: "var(--outline)", marginBottom: 6 }}>LINEUP NAME</label>
                  <input
                    value={lineupName}
                    onChange={e => setLineupName(e.target.value)}
                    placeholder="e.g. Main Roster, Alpha Team"
                    style={{ width: "100%", background: "var(--surface-dim)", border: "1px solid rgba(255,255,255,0.08)", borderRadius: 8, padding: 10, color: "#fff", outline: "none", boxSizing: "border-box" }}
                  />
                </div>

                <DndContext onDragEnd={handleDragEnd}>
                  <div style={{ display: "flex", gap: 20, marginBottom: 24 }}>
                    {/* Left side: Available members pool */}
                    <div style={{ flex: 1 }}>
                      <label style={{ display: "block", fontSize: "0.7rem", color: "var(--outline)", marginBottom: 8, fontFamily: "var(--font-data)", letterSpacing: "0.08em" }}>
                        AVAILABLE MEMBERS
                      </label>
                      <div style={{
                        maxHeight: 280, overflowY: "auto", display: "flex", flexDirection: "column", gap: 8,
                        padding: 10, background: "rgba(0,0,0,0.2)", borderRadius: 8, border: "1px solid rgba(255,255,255,0.04)", minHeight: 200
                      }}>
                        {members.filter((m: any) => !selectedPlayers.includes(m._id || m.id)).length === 0 ? (
                          <div style={{ fontSize: "0.75rem", color: "var(--outline)", textAlign: "center", padding: 20 }}>
                            No members available
                          </div>
                        ) : (
                          members.filter((m: any) => !selectedPlayers.includes(m._id || m.id)).map((m: any) => (
                            <DraggablePlayer key={m._id || m.id} member={m} />
                          ))
                        )}
                      </div>
                    </div>

                    {/* Right side: 5 Active Slots */}
                    <div style={{ flex: 1 }}>
                      <label style={{ display: "block", fontSize: "0.7rem", color: "var(--outline)", marginBottom: 8, fontFamily: "var(--font-data)", letterSpacing: "0.08em" }}>
                        ACTIVE SLOTS (MAX 5 PLAYERS)
                      </label>
                      <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
                        {[0, 1, 2, 3, 4].map((idx) => (
                          <DroppableSlot
                            key={idx}
                            index={idx}
                            player={selectedPlayers[idx]}
                            onRemove={() => handleRemoveSlot(idx)}
                            allMembers={members}
                          />
                        ))}
                      </div>
                    </div>
                  </div>
                </DndContext>

                <div style={{ display: "flex", gap: 10, justifyContent: "flex-end" }}>
                  <button onClick={() => setShowLineupModal(false)} className="btn-ghost btn-sm">Cancel</button>
                  <button onClick={handleSaveLineup} disabled={submittingLineup || !lineupName || selectedPlayers.filter(Boolean).length === 0} className="btn-primary btn-sm">
                    {submittingLineup ? "Saving..." : "Save Lineup"}
                  </button>
                </div>
              </motion.div>
            </>
          )}
        </AnimatePresence>
      </div>
    </AppLayout>
  );
}
