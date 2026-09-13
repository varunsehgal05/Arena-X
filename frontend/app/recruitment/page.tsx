"use client";
import { motion, AnimatePresence } from "motion/react";
import AppLayout from "@/components/layout/AppLayout";
import { Search, UserPlus, Filter, Check, Clock, User, Award, ShieldAlert, CheckCircle, Tag, Plus, Send, Gamepad2 } from "lucide-react";
import { useState, useMemo } from "react";
import { api } from "@/lib/api";
import { useLiveData } from "@/lib/useLiveData";

interface PlayerCard {
  id: string;
  name: string;
  avatar: string;
  role: string;
  kd: number;
  wins: number;
  activeHours: string;
  bio: string;
  discord: string;
  playstyle: string;
  game?: string;
  hasClan?: boolean;
}

export default function RecruitmentPage() {
  const { data: userProfile } = useLiveData(() => api.auth.getProfile(), { interval: 60000 });
  const [activeTab, setActiveTab] = useState<"find" | "post">("find");
  const { data: apiPlayers, refresh } = useLiveData(
    () => api.recruitment.getAll(),
    { interval: 30000 }
  );

  const players: PlayerCard[] = useMemo(() => (apiPlayers ?? [])
    .filter((p: any) => p.name && p.name.toLowerCase() !== "unknown")
    .map((p: any) => ({
      id: p.id || p._id,
      name: p.name,
      avatar: p.avatar,
      role: p.role,
      kd: p.kd || 0,
      wins: p.wins || 0,
      activeHours: p.availability || "Flexible",
      bio: p.bio || "",
      discord: p.discord || "",
      playstyle: p.playstyle || "Aggressive",
      game: p.game,
      hasClan: p.hasClan || (p.user?.clanMemberships && p.user?.clanMemberships?.length > 0) || false,
    })), [apiPlayers]);

  // Search & filters
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedRole, setSelectedRole] = useState("All");
  const [minKD, setMinKD] = useState("0");
  const [selectedGame, setSelectedGame] = useState("All");

  // User input profile form
  const [formName, setFormName] = useState("");
  const [formRole, setFormRole] = useState("Sniper");
  const [formKD, setFormKD] = useState("");
  const [formWins, setFormWins] = useState("");
  const [formActiveHours, setFormActiveHours] = useState("");
  const [formPlaystyle, setFormPlaystyle] = useState("Aggressive");
  const [formBio, setFormBio] = useState("");
  const [formDiscord, setFormDiscord] = useState("");
  const [formGame, setFormGame] = useState("CODM");

  // Track sent invites
  const [sentInvites, setSentInvites] = useState<Record<string, boolean>>({});

  // Toast alert
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  const triggerToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 3000);
  };

  const handlePostProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formRole || !formKD) {
      triggerToast("Please fill in all required fields.");
      return;
    }

    try {
      await api.recruitment.create({
        game: formGame,
        role: formRole,
        rank: formRole,
        kd: parseFloat(formKD) || 0,
        availability: formActiveHours || "Flexible",
        bio: formBio || "No description provided.",
      });
      refresh();
      setFormName("");
      setFormKD("");
      setFormWins("");
      setFormActiveHours("");
      setFormBio("");
      setFormDiscord("");
      setFormGame("CODM");
      triggerToast("Recruitment profile posted successfully!");
      setActiveTab("find");
    } catch {
      triggerToast("Failed to post profile. Please log in and try again.");
    }
  };

  const handleInvite = async (id: string, name: string) => {
    try {
      await api.recruitment.invite(id);
      setSentInvites(prev => ({ ...prev, [id]: true }));
      triggerToast(`Team invitation sent to ${name}!`);
    } catch (e) {
      triggerToast(e instanceof Error ? e.message : "Failed to send invitation.");
    }
  };

  const isLeaderOrVice = userProfile?.clan && (
    userProfile?.role === "clan_leader" ||
    (userProfile?.clan?.viceLeaders || []).includes(userProfile?._id || userProfile?.id)
  );

  // Filter players
  const filteredPlayers = players.filter(p => {
    const matchesSearch = p.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      (p.bio || "").toLowerCase().includes(searchQuery.toLowerCase()) ||
      (p.discord || "").toLowerCase().includes(searchQuery.toLowerCase());
    const matchesRole = selectedRole === "All" || p.role.toLowerCase().includes(selectedRole.toLowerCase());
    const matchesKD = p.kd >= parseFloat(minKD);
    const matchesGame = selectedGame === "All" || (p.game || "CODM") === selectedGame;
    return matchesSearch && matchesRole && matchesKD && matchesGame;
  });

  return (
    <AppLayout>
      <div style={{ maxWidth: 960 }}>
        {/* Banner */}
        <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} style={{ marginBottom: 32 }}>
          <h1 className="headline-lg" style={{ margin: 0, fontSize: "1.8rem" }}>
            Player Recruitment Hub
          </h1>
          <p style={{ color: "var(--on-surface-variant)", marginTop: 6, fontSize: "0.875rem" }}>
            Find elite players for your team, or publish your stats to let clan leaders find you.
          </p>
        </motion.div>

        {/* Action toast */}
        <AnimatePresence>
          {toastMessage && (
            <motion.div
              initial={{ opacity: 0, y: -20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -20 }}
              style={{
                position: "fixed",
                top: 24,
                right: 24,
                zIndex: 9999,
                background: "rgba(188, 19, 254, 0.95)",
                border: "1px solid #bc13fe",
                borderRadius: 8,
                padding: "12px 20px",
                color: "#fff",
                fontWeight: 600,
                fontSize: "0.85rem",
                boxShadow: "0 0 20px rgba(188,19,254,0.4)"
              }}
            >
              {toastMessage}
            </motion.div>
          )}
        </AnimatePresence>

        {/* Tab Controls */}
        <div style={{ display: "flex", gap: 12, marginBottom: 28, borderBottom: "1px solid rgba(255,255,255,0.06)", paddingBottom: 16 }}>
          <button
            onClick={() => setActiveTab("find")}
            style={{
              padding: "10px 20px",
              fontFamily: "var(--font-headline)",
              fontSize: "0.85rem",
              fontWeight: 700,
              letterSpacing: "0.05em",
              background: activeTab === "find" ? "rgba(0,238,252,0.08)" : "transparent",
              border: `1px solid ${activeTab === "find" ? "var(--cyan)" : "transparent"}`,
              borderRadius: 6,
              color: activeTab === "find" ? "var(--cyan-glow)" : "var(--outline)",
              cursor: "pointer",
              transition: "all 0.2s"
            }}
          >
            FIND PLAYERS
          </button>
          <button
            onClick={() => setActiveTab("post")}
            style={{
              padding: "10px 20px",
              fontFamily: "var(--font-headline)",
              fontSize: "0.85rem",
              fontWeight: 700,
              letterSpacing: "0.05em",
              background: activeTab === "post" ? "rgba(188,19,254,0.08)" : "transparent",
              border: `1px solid ${activeTab === "post" ? "var(--purple-glow)" : "transparent"}`,
              borderRadius: 6,
              color: activeTab === "post" ? "var(--purple-glow)" : "var(--outline)",
              cursor: "pointer",
              transition: "all 0.2s"
            }}
          >
            <Plus size={14} style={{ marginRight: 6, verticalAlign: "middle", display: "inline" }} />
            POST MY INFO
          </button>
        </div>

        {/* Main Panel */}
        {activeTab === "find" ? (
          <div>
            {/* Search & Filter bar */}
            <div className="glass" style={{ padding: "16px 20px", marginBottom: 24, display: "flex", flexWrap: "wrap", gap: 16, alignItems: "center" }}>
              {/* Search input */}
              <div style={{ flex: 1, minWidth: 220, position: "relative" }}>
                <Search size={16} color="var(--outline)" style={{ position: "absolute", left: 12, top: "50%", transform: "translateY(-50%)" }} />
                <input
                  type="text"
                  placeholder="Search player, bio, or Discord tag..."
                  value={searchQuery}
                  onChange={e => setSearchQuery(e.target.value)}
                  style={{
                    width: "100%",
                    padding: "9px 12px 9px 38px",
                    background: "rgba(255,255,255,0.03)",
                    border: "1px solid rgba(255,255,255,0.08)",
                    borderRadius: 6,
                    color: "#fff",
                    fontFamily: "var(--font-body)",
                    fontSize: "0.85rem",
                    outline: "none"
                  }}
                />
              </div>

              {/* Game filter */}
              <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                <Gamepad2 size={14} color="var(--outline)" />
                <span style={{ fontSize: "0.75rem", fontFamily: "var(--font-data)", color: "var(--outline)" }}>GAME:</span>
                <select
                  value={selectedGame}
                  onChange={e => setSelectedGame(e.target.value)}
                  style={{
                    background: "#121314",
                    border: "1px solid rgba(255,255,255,0.08)",
                    borderRadius: 6,
                    padding: "8px 12px",
                    color: "#fff",
                    fontFamily: "var(--font-body)",
                    fontSize: "0.85rem",
                    outline: "none",
                    cursor: "pointer"
                  }}
                >
                  <option value="All">All Games</option>
                  <option value="CODM">CODM</option>
                  <option value="Valorant">Valorant</option>
                  <option value="BGMI">BGMI</option>
                  <option value="Free Fire">Free Fire</option>
                </select>
              </div>

              {/* Role filter */}
              <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                <Filter size={14} color="var(--outline)" />
                <span style={{ fontSize: "0.75rem", fontFamily: "var(--font-data)", color: "var(--outline)" }}>ROLE:</span>
                <select
                  value={selectedRole}
                  onChange={e => setSelectedRole(e.target.value)}
                  style={{
                    background: "#121314",
                    border: "1px solid rgba(255,255,255,0.08)",
                    borderRadius: 6,
                    padding: "8px 12px",
                    color: "#fff",
                    fontFamily: "var(--font-body)",
                    fontSize: "0.8rem",
                    outline: "none",
                    cursor: "pointer"
                  }}
                >
                  <option value="All">All Roles</option>
                  <option value="Sniper">Sniper</option>
                  <option value="Slayer">Slayer</option>
                  <option value="IGL">IGL</option>
                  <option value="Support">Support</option>
                </select>
              </div>

              {/* Min KD filter */}
              <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                <span style={{ fontSize: "0.75rem", fontFamily: "var(--font-data)", color: "var(--outline)" }}>MIN K/D:</span>
                <select
                  value={minKD}
                  onChange={e => setMinKD(e.target.value)}
                  style={{
                    background: "#121314",
                    border: "1px solid rgba(255,255,255,0.08)",
                    borderRadius: 6,
                    padding: "8px 12px",
                    color: "#fff",
                    fontFamily: "var(--font-body)",
                    fontSize: "0.8rem",
                    outline: "none",
                    cursor: "pointer"
                  }}
                >
                  <option value="0">Any K/D</option>
                  <option value="2.0">2.0+ K/D</option>
                  <option value="3.0">3.0+ K/D</option>
                  <option value="4.0">4.0+ K/D</option>
                </select>
              </div>
            </div>

            {/* Players Grid */}
            {filteredPlayers.length === 0 ? (
              <div className="glass" style={{ padding: "48px", textAlign: "center", borderColor: "rgba(255,255,255,0.04)" }}>
                <ShieldAlert size={36} color="var(--outline)" style={{ marginBottom: 12 }} />
                <p style={{ color: "var(--outline)", fontSize: "0.9rem", margin: 0 }}>No players found matching your filter criteria.</p>
              </div>
            ) : (
              <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(290px, 1fr))", gap: 20 }}>
                {filteredPlayers.map((player) => (
                  <motion.div
                    key={player.id}
                    layout
                    initial={{ opacity: 0, scale: 0.95 }}
                    animate={{ opacity: 1, scale: 1 }}
                    className="glass glass-hover"
                    style={{
                      padding: "20px 24px",
                      position: "relative",
                      display: "flex",
                      flexDirection: "column",
                      justifyContent: "space-between",
                      borderColor: sentInvites[player.id] ? "rgba(0,238,252,0.2)" : "rgba(255,255,255,0.06)"
                    }}
                  >
                    <div>
                      {/* Top Row: Avatar & Basic Stats */}
                      <div style={{ display: "flex", gap: 14, alignItems: "center", marginBottom: 16 }}>
                        <img src={player.avatar || `https://api.dicebear.com/7.x/initials/svg?seed=${encodeURIComponent(player.name || 'User')}&background=bc13fe&color=fff`} alt={player.name} style={{ width: 48, height: 48, borderRadius: 8 }} />
                        <div style={{ minWidth: 0, flex: 1 }}>
                          <h3 style={{ fontSize: "1rem", fontWeight: 700, margin: 0, color: "#fff", display: "flex", alignItems: "center", gap: 6 }}>
                            {player.name}
                          </h3>
                          <div style={{ display: "flex", gap: 8, alignItems: "center", marginTop: 4, flexWrap: "wrap" }}>
                            <span style={{ fontFamily: "var(--font-data)", fontSize: "0.65rem", color: "var(--cyan-glow)", letterSpacing: "0.05em" }}>
                              {player.role.toUpperCase()}
                            </span>
                            <span style={{
                              fontFamily: "var(--font-data)",
                              fontSize: "0.6rem",
                              fontWeight: 750,
                              background: (player.game || "CODM") === "CODM" ? "rgba(188,19,254,0.15)" :
                                (player.game || "CODM") === "Valorant" ? "rgba(255,70,85,0.15)" :
                                  (player.game || "CODM") === "BGMI" ? "rgba(245,197,24,0.15)" :
                                    "rgba(255,111,0,0.15)",
                              color: (player.game || "CODM") === "CODM" ? "#bc13fe" :
                                (player.game || "CODM") === "Valorant" ? "#ff4655" :
                                  (player.game || "CODM") === "BGMI" ? "#f5c518" :
                                    "#ff6f00",
                              padding: "1px 6px",
                              borderRadius: 4,
                              textTransform: "uppercase"
                            }}>
                              {player.game || "CODM"}
                            </span>
                          </div>
                        </div>
                      </div>

                      {/* Stat Grid */}
                      <div style={{ display: "grid", gridTemplateColumns: "repeat(3, 1fr)", gap: 8, background: "rgba(255,255,255,0.02)", padding: "10px 12px", borderRadius: 6, marginBottom: 16 }}>
                        <div style={{ textAlign: "center" }}>
                          <div style={{ fontSize: "0.6rem", color: "var(--outline)", fontFamily: "var(--font-data)" }}>K/D RATIO</div>
                          <div style={{ fontSize: "0.9rem", fontWeight: 700, color: "#fff", fontFamily: "var(--font-data)", marginTop: 2 }}>{player.kd.toFixed(2)}</div>
                        </div>
                        <div style={{ textAlign: "center", borderLeft: "1px solid rgba(255,255,255,0.06)", borderRight: "1px solid rgba(255,255,255,0.06)" }}>
                          <div style={{ fontSize: "0.6rem", color: "var(--outline)", fontFamily: "var(--font-data)" }}>MATCH WINS</div>
                          <div style={{ fontSize: "0.9rem", fontWeight: 700, color: "#fff", fontFamily: "var(--font-data)", marginTop: 2 }}>{player.wins}</div>
                        </div>
                        <div style={{ textAlign: "center" }}>
                          <div style={{ fontSize: "0.6rem", color: "var(--outline)", fontFamily: "var(--font-data)" }}>PLAYSTYLE</div>
                          <div style={{ fontSize: "0.8rem", fontWeight: 600, color: "var(--purple-glow)", fontFamily: "var(--font-data)", marginTop: 4, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>{player.playstyle}</div>
                        </div>
                      </div>

                      {/* Bio */}
                      <p style={{ fontSize: "0.825rem", color: "var(--on-surface-variant)", lineHeight: 1.5, margin: "0 0 16px 0", minHeight: 48 }}>
                        {player.bio}
                      </p>

                      {/* Active hours & Discord */}
                      <div style={{ display: "flex", flexDirection: "column", gap: 6, marginBottom: 20 }}>
                        <div style={{ display: "flex", alignItems: "center", gap: 6, fontSize: "0.75rem", color: "var(--outline)" }}>
                          <Clock size={12} />
                          <span>Active: <span style={{ color: "#e2e2e2", fontFamily: "var(--font-data)" }}>{player.activeHours}</span></span>
                        </div>
                        <div style={{ display: "flex", alignItems: "center", gap: 6, fontSize: "0.75rem", color: "var(--outline)" }}>
                          <Tag size={12} />
                          <span>Contact: <span style={{ color: "#e2e2e2", fontFamily: "var(--font-data)" }}>{player.discord}</span></span>
                        </div>
                      </div>
                    </div>

                    {/* Invite Button */}
                    <button
                      disabled={sentInvites[player.id] || player.hasClan || !isLeaderOrVice}
                      onClick={() => handleInvite(player.id, player.name)}
                      title={!isLeaderOrVice ? "You must be a Clan Leader or Vice-Leader to invite players" : undefined}
                      style={{
                        width: "100%",
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "center",
                        gap: 6,
                        padding: "9px 12px",
                        background: sentInvites[player.id] ? "rgba(0,238,252,0.04)" : player.hasClan || !isLeaderOrVice ? "rgba(255,255,255,0.05)" : "rgba(188,19,254,0.08)",
                        border: `1px solid ${sentInvites[player.id] ? "rgba(0,238,252,0.3)" : player.hasClan || !isLeaderOrVice ? "rgba(255,255,255,0.1)" : "rgba(188,19,254,0.2)"}`,
                        borderRadius: 6,
                        color: sentInvites[player.id] ? "var(--cyan)" : player.hasClan || !isLeaderOrVice ? "var(--outline)" : "#fff",
                        fontFamily: "var(--font-headline)",
                        fontSize: "0.75rem",
                        fontWeight: 700,
                        cursor: sentInvites[player.id] || player.hasClan || !isLeaderOrVice ? "not-allowed" : "pointer",
                        transition: "all 0.2s"
                      }}
                      className={sentInvites[player.id] || player.hasClan || !isLeaderOrVice ? "" : "glass-hover"}
                    >
                      {sentInvites[player.id] ? (
                        <>
                          <Check size={12} />
                          INVITE SENT
                        </>
                      ) : player.hasClan ? (
                        <>
                          <ShieldAlert size={12} />
                          ALREADY IN CLAN
                        </>
                      ) : !isLeaderOrVice ? (
                        <>
                          <ShieldAlert size={12} />
                          MEMBER ONLY
                        </>
                      ) : (
                        <>
                          <UserPlus size={12} />
                          INVITE TO TEAM
                        </>
                      )}
                    </button>
                  </motion.div>
                ))}
              </div>
            )}
          </div>
        ) : (
          /* Post Profile Tab Form */
          <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} className="glass" style={{ padding: "28px 32px" }}>
            <h2 className="headline-md" style={{ fontSize: "1.2rem", marginBottom: 12, display: "flex", alignItems: "center", gap: 8 }}>
              <Award size={18} color="var(--purple-glow)" /> Publish Recruitment Profile
            </h2>
            <p style={{ color: "var(--outline)", fontSize: "0.85rem", marginBottom: 24 }}>
              Fill out your details to display your profile card on the Find Players directory. Other players can search, review your stats, and invite you to join their teams.
            </p>

            <form onSubmit={handlePostProfile}>
              <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))", gap: 20, marginBottom: 20 }}>
                {/* Name */}
                <div>
                  <label style={{ display: "block", fontSize: "0.7rem", fontFamily: "var(--font-data)", color: "var(--outline)", marginBottom: 8 }}>PLAYER NAME (REQUIRED)</label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. ZeroX"
                    value={formName}
                    onChange={e => setFormName(e.target.value)}
                    style={{
                      width: "100%",
                      padding: "10px 14px",
                      background: "rgba(255,255,255,0.03)",
                      border: "1px solid rgba(255,255,255,0.08)",
                      borderRadius: 6,
                      color: "#fff",
                      fontFamily: "var(--font-body)",
                      fontSize: "0.85rem",
                      outline: "none"
                    }}
                  />
                </div>

                {/* Discord handle */}
                <div>
                  <label style={{ display: "block", fontSize: "0.7rem", fontFamily: "var(--font-data)", color: "var(--outline)", marginBottom: 8 }}>DISCORD TAG / ID (REQUIRED)</label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. zerox#1234"
                    value={formDiscord}
                    onChange={e => setFormDiscord(e.target.value)}
                    style={{
                      width: "100%",
                      padding: "10px 14px",
                      background: "rgba(255,255,255,0.03)",
                      border: "1px solid rgba(255,255,255,0.08)",
                      borderRadius: 6,
                      color: "#fff",
                      fontFamily: "var(--font-body)",
                      fontSize: "0.85rem",
                      outline: "none"
                    }}
                  />
                </div>
              </div>

              <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(180px, 1fr))", gap: 20, marginBottom: 20 }}>
                {/* Specialty */}
                <div>
                  <label style={{ display: "block", fontSize: "0.7rem", fontFamily: "var(--font-data)", color: "var(--outline)", marginBottom: 8 }}>ROLE SPECIALTY</label>
                  <select
                    value={formRole}
                    onChange={e => setFormRole(e.target.value)}
                    style={{
                      width: "100%",
                      padding: "10px 14px",
                      background: "#121314",
                      border: "1px solid rgba(255,255,255,0.08)",
                      borderRadius: 6,
                      color: "#fff",
                      fontFamily: "var(--font-body)",
                      fontSize: "0.85rem",
                      outline: "none",
                      cursor: "pointer"
                    }}
                  >
                    <option value="Sniper">Sniper</option>
                    <option value="Slayer">Slayer</option>
                    <option value="IGL (In-Game Leader)">IGL</option>
                    <option value="Support">Support</option>
                    <option value="Flex / All-Rounder">Flex / All-Rounder</option>
                  </select>
                </div>

                {/* KD ratio */}
                <div>
                  <label style={{ display: "block", fontSize: "0.7rem", fontFamily: "var(--font-data)", color: "var(--outline)", marginBottom: 8 }}>AVERAGE K/D RATIO (REQUIRED)</label>
                  <input
                    type="number"
                    step="0.01"
                    min="0"
                    required
                    placeholder="e.g. 3.42"
                    value={formKD}
                    onChange={e => setFormKD(e.target.value)}
                    style={{
                      width: "100%",
                      padding: "10px 14px",
                      background: "rgba(255,255,255,0.03)",
                      border: "1px solid rgba(255,255,255,0.08)",
                      borderRadius: 6,
                      color: "#fff",
                      fontFamily: "var(--font-body)",
                      fontSize: "0.85rem",
                      outline: "none"
                    }}
                  />
                </div>

                {/* Wins */}
                <div>
                  <label style={{ display: "block", fontSize: "0.7rem", fontFamily: "var(--font-data)", color: "var(--outline)", marginBottom: 8 }}>TOTAL MATCH WINS</label>
                  <input
                    type="number"
                    min="0"
                    placeholder="e.g. 250"
                    value={formWins}
                    onChange={e => setFormWins(e.target.value)}
                    style={{
                      width: "100%",
                      padding: "10px 14px",
                      background: "rgba(255,255,255,0.03)",
                      border: "1px solid rgba(255,255,255,0.08)",
                      borderRadius: 6,
                      color: "#fff",
                      fontFamily: "var(--font-body)",
                      fontSize: "0.85rem",
                      outline: "none"
                    }}
                  />
                </div>
              </div>

              <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))", gap: 20, marginBottom: 20 }}>
                {/* Active hours */}
                <div>
                  <label style={{ display: "block", fontSize: "0.7rem", fontFamily: "var(--font-data)", color: "var(--outline)", marginBottom: 8 }}>ACTIVE PLAYING HOURS</label>
                  <input
                    type="text"
                    placeholder="e.g. 19:00 - 22:00 IST"
                    value={formActiveHours}
                    onChange={e => setFormActiveHours(e.target.value)}
                    style={{
                      width: "100%",
                      padding: "10px 14px",
                      background: "rgba(255,255,255,0.03)",
                      border: "1px solid rgba(255,255,255,0.08)",
                      borderRadius: 6,
                      color: "#fff",
                      fontFamily: "var(--font-body)",
                      fontSize: "0.85rem",
                      outline: "none"
                    }}
                  />
                </div>

                {/* Playstyle */}
                <div>
                  <label style={{ display: "block", fontSize: "0.7rem", fontFamily: "var(--font-data)", color: "var(--outline)", marginBottom: 8 }}>PLAYSTYLE</label>
                  <select
                    value={formPlaystyle}
                    onChange={e => setFormPlaystyle(e.target.value)}
                    style={{
                      width: "100%",
                      padding: "10px 14px",
                      background: "#121314",
                      border: "1px solid rgba(255,255,255,0.08)",
                      borderRadius: 6,
                      color: "#fff",
                      fontFamily: "var(--font-body)",
                      fontSize: "0.85rem",
                      outline: "none",
                      cursor: "pointer"
                    }}
                  >
                    <option value="Aggressive">Aggressive</option>
                    <option value="Tactical / Objective">Tactical / Objective</option>
                    <option value="Passive / Anchor">Passive / Anchor</option>
                    <option value="Slayer / Roaming">Slayer / Roaming</option>
                  </select>
                </div>

                {/* Game Select */}
                <div>
                  <label style={{ display: "block", fontSize: "0.7rem", fontFamily: "var(--font-data)", color: "var(--outline)", marginBottom: 8 }}>GAME (REQUIRED)</label>
                  <select
                    value={formGame}
                    onChange={e => setFormGame(e.target.value)}
                    style={{
                      width: "100%",
                      padding: "10px 14px",
                      background: "#121314",
                      border: "1px solid rgba(255,255,255,0.08)",
                      borderRadius: 6,
                      color: "#fff",
                      fontFamily: "var(--font-body)",
                      fontSize: "0.85rem",
                      outline: "none",
                      cursor: "pointer"
                    }}
                  >
                    <option value="CODM">CODM</option>
                    <option value="Valorant">Valorant</option>
                    <option value="BGMI">BGMI</option>
                    <option value="Free Fire">Free Fire</option>
                  </select>
                </div>
              </div>

              {/* Bio description */}
              <div style={{ marginBottom: 24 }}>
                <label style={{ display: "block", fontSize: "0.7rem", fontFamily: "var(--font-data)", color: "var(--outline)", marginBottom: 8 }}>SHORT BIO / DESCRIPTION</label>
                <textarea
                  rows={4}
                  placeholder="Share details about your roles, tournament experience, what kind of team you're looking for, or any other achievements..."
                  value={formBio}
                  onChange={e => setFormBio(e.target.value)}
                  style={{
                    width: "100%",
                    padding: "10px 14px",
                    background: "rgba(255,255,255,0.03)",
                    border: "1px solid rgba(255,255,255,0.08)",
                    borderRadius: 6,
                    color: "#fff",
                    fontFamily: "var(--font-body)",
                    fontSize: "0.85rem",
                    outline: "none",
                    resize: "vertical"
                  }}
                />
              </div>

              {/* Action Buttons */}
              <div style={{ display: "flex", justifyContent: "flex-end", gap: 12 }}>
                <button
                  type="button"
                  onClick={() => setActiveTab("find")}
                  style={{
                    padding: "10px 20px",
                    background: "transparent",
                    border: "1px solid rgba(255,255,255,0.1)",
                    borderRadius: 6,
                    color: "var(--outline)",
                    fontFamily: "var(--font-headline)",
                    fontSize: "0.75rem",
                    fontWeight: 700,
                    cursor: "pointer",
                    transition: "all 0.2s"
                  }}
                  className="glass-hover"
                >
                  CANCEL
                </button>
                <button
                  type="submit"
                  style={{
                    padding: "10px 24px",
                    background: "var(--purple)",
                    border: "1px solid var(--purple-glow)",
                    borderRadius: 6,
                    color: "#fff",
                    fontFamily: "var(--font-headline)",
                    fontSize: "0.75rem",
                    fontWeight: 700,
                    cursor: "pointer",
                    boxShadow: "0 0 15px rgba(188,19,254,0.4)",
                    transition: "all 0.2s",
                    display: "flex",
                    alignItems: "center",
                    gap: 6
                  }}
                  className="glass-hover"
                >
                  <Send size={12} /> SUBMIT PROFILE
                </button>
              </div>
            </form>
          </motion.div>
        )}
      </div>
    </AppLayout>
  );
}
