"use client";
import { motion, AnimatePresence } from "motion/react";
import AppLayout from "@/components/layout/AppLayout";
import { Swords, Clock, Users, Zap, Shield, Gamepad2, ChevronRight, X, MessageSquare, AlertTriangle, Calendar, ChevronLeft, ShieldAlert } from "lucide-react";
import { useState, useEffect, useMemo } from "react";
import Link from "next/link";
import { SUPPORTED_GAMES } from "@/lib/config";
import { api } from "@/lib/api";
import { getUserId } from "@/lib/utils";
import { useLiveData } from "@/lib/useLiveData";

function mapScrimToUI(s: any) {
  const team = s.teamA;
  return {
    id: s._id || s.id,
    game: (team?.game || s.mode || "codm").toLowerCase(),
    team: team?.name || "Unknown Team",
    tag: team?.tag || "[???]",
    mode: s.mode || "5v5 MP",
    region: s.region || "IN",
    avgKD: team?.stats?.avgKD || 2.0,
    members: team?.members?.length || 5,
    status: s.status === "pending" ? "seeking" : s.status,
    requestedAt: s.createdAt ? new Date(s.createdAt).toLocaleString() : "Recently",
    scheduledAt: s.scheduledAt,
    leader: team?.leader?.name || "Leader",
    manager: team?.leader?.name || "Manager",
    note: s.note || "",
    createdBy: s.createdBy || team?.leader?.username || "",
    _raw: s,
  };
}

export default function ScrimsPage() {
  const [selectedGame, setSelectedGame] = useState<string | null>(null);
  const [hoveredGame, setHoveredGame] = useState<string | null>(null);
  const [challenged, setChallenged] = useState<string | null>(null);
  const { data: apiScrims = [], refresh: refreshScrims } = useLiveData(
    () => api.scrims.getAll(),
    { interval: 20000 }
  );

  const scrimsFromApi = (apiScrims ?? []).map(mapScrimToUI).filter((s: any) => {
    if (!s.scheduledAt) return true;
    return new Date(s.scheduledAt).getTime() > Date.now();
  });
  const { data: profile } = useLiveData(() => api.auth.getProfile(), { interval: 60000 });
  const user = profile || { name: "Guest", username: "guest" };
  const currentUser = profile?.user ?? profile;
  const myClanId = getUserId(user?.clan);

  const scrims = scrimsFromApi;

  const registrations = useMemo(() => {
    return (apiScrims ?? [])
      .filter((s: any) => {
        const teamAId = getUserId(s.teamA);
        const teamBId = getUserId(s.teamB);
        if (!myClanId) return false;
        if (teamAId !== myClanId && teamBId !== myClanId) return false;
        return s.status === "accepted" || s.status === "live";
      })
      .map((s: any) => mapScrimToUI(s));
  }, [apiScrims, myClanId]);

  const [successScrim, setSuccessScrim] = useState<any | null>(null);
  const [conflictError, setConflictError] = useState<string | null>(null);
  const [activeChat, setActiveChat] = useState<{ scrim: any; target: "IGL" | "Manager"; partnerId?: string } | null>(null);
  const [chatMessages, setChatMessages] = useState<any[]>([]);
  const [newMessage, setNewMessage] = useState("");
  const [searchQuery, setSearchQuery] = useState("");

  const handleChallenge = async (scrim: any) => {
    if (!currentUser?.isEmailVerified) {
      setConflictError("Verification Required: You must verify your email in your Profile before challenging scrims.");
      return;
    }
    const clanId = user?.clan?._id || user?.clan;
    if (!clanId) {
      setConflictError("You need to be in a clan to accept scrims. Join or create a clan first.");
      return;
    }
    if (scrim.createdBy === user.username) {
      setConflictError("You cannot challenge your own scrim request!");
      return;
    }

    try {
      await api.scrims.accept(String(scrim.id), String(clanId));
      setChallenged(scrim.id);
      refreshScrims();
      setSuccessScrim(scrim);
    } catch (e) {
      setConflictError(e instanceof Error ? e.message : "Failed to accept scrim");
    }
  };

  const handleCancelScrim = async (scrimId: string) => {
    try {
      await api.scrims.cancel(scrimId);
      refreshScrims();
    } catch (e) {
      setConflictError(e instanceof Error ? e.message : "Failed to cancel scrim");
    }
  };

  const handleDeleteScrim = async (scrimId: string) => {
    try {
      await api.scrims.delete(scrimId);
      refreshScrims();
    } catch (e) {
      setConflictError(e instanceof Error ? e.message : "Failed to delete scrim request");
    }
  };

  const handleOpenChat = async (scrim: any, target: "IGL" | "Manager") => {
    if (!currentUser?.isEmailVerified) {
      setConflictError("Verification Required: You must verify your email in your Profile before coordinating scrims.");
      return;
    }
    const leaderId = getUserId(scrim._raw?.teamA?.leader);
    if (!leaderId) {
      setConflictError("Cannot open chat — opponent leader not found.");
      return;
    }
    setActiveChat({ scrim, target, partnerId: leaderId });
    try {
      const msgs = await api.messages.getDm(leaderId);
      setChatMessages((msgs || []).map((m: any) => ({
        sender: String(m.sender?._id || m.sender) === String(getUserId(user)) ? "user" : "opponent",
        text: m.content,
        time: new Date(m.createdAt).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
      })));
    } catch {
      setChatMessages([]);
    }
  };

  const handleSendMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newMessage.trim() || !activeChat?.partnerId) return;
    const content = newMessage.trim();
    setNewMessage("");
    setChatMessages((prev) => [...prev, { sender: "user", text: content, time: "Just now" }]);
    try {
      await api.messages.send({ recipientId: activeChat.partnerId, channel: "dm", content });
      const msgs = await api.messages.getDm(activeChat.partnerId);
      setChatMessages((msgs || []).map((m: any) => ({
        sender: String(m.sender?._id || m.sender) === String(getUserId(user)) ? "user" : "opponent",
        text: m.content,
        time: new Date(m.createdAt).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
      })));
    } catch (err) {
      setConflictError(err instanceof Error ? err.message : "Failed to send message");
    }
  };

  // Count scrims per game
  const gameCounts: Record<string, number> = {};
  for (const g of SUPPORTED_GAMES) {
    gameCounts[g.id] = scrims.filter(s =>
      (s.game || "codm").toLowerCase() === g.id.toLowerCase()
    ).length;
  }

  // Filtered scrims for active game + search query
  const filteredScrims = scrims.filter(s => {
    const sGame = (s.game || "codm").toLowerCase();
    const matchesGame = selectedGame && sGame === selectedGame.toLowerCase();
    if (!matchesGame) return false;

    const q = searchQuery.toLowerCase().trim();
    if (!q) return true;
    return (
      s.team.toLowerCase().includes(q) ||
      s.tag.toLowerCase().includes(q) ||
      s.mode.toLowerCase().includes(q) ||
      (s.region && s.region.toLowerCase().includes(q))
    );
  });

  // ─── Scrim Game Selection Page ───
  if (!selectedGame) {
    return (
      <AppLayout>
        <div style={{ maxWidth: 1200 }}>
          {profile && (!currentUser?.isEmailVerified) && (
            <motion.div initial={{ opacity: 0, y: -10 }} animate={{ opacity: 1, y: 0 }} style={{
              background: "rgba(239, 68, 68, 0.08)",
              border: "1px solid rgba(239, 68, 68, 0.25)",
              borderRadius: 8,
              padding: "12px 16px",
              fontSize: "0.8rem",
              color: "#ef4444",
              marginBottom: 20,
              display: "flex",
              alignItems: "center",
              gap: 10,
            }}>
              <ShieldAlert size={16} />
              <div>
                <strong>Verification Required:</strong> You must verify your email in your <Link href="/profile" style={{ color: "var(--cyan)", textDecoration: "underline" }}>Profile</Link> before you can post or challenge scrims.
              </div>
            </motion.div>
          )}

          <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} style={{ marginBottom: 32 }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", flexWrap: "wrap", gap: 16 }}>
              <div>
                <h1 className="headline-lg" style={{ margin: 0, fontSize: "1.8rem" }}>
                  <Gamepad2 size={28} color="var(--cyan-glow)" style={{ marginRight: 10, verticalAlign: "middle" }} />
                  Select Scrim Game
                </h1>
                <p style={{ color: "var(--on-surface-variant)", marginTop: 6, fontSize: "0.875rem" }}>
                  Choose a game to find practice scrimmages, schedule matches, and coordinate with other IGLs.
                </p>
              </div>
              <Link href="/scrims/post" className="btn-primary" style={{ textDecoration: "none" }}>
                <Zap size={16} /> Post Scrim Request
              </Link>
            </div>
          </motion.div>

          {/* Game Cards Wrapping Flex Container */}
          <div style={{ 
            display: "flex", 
            flexWrap: "wrap",
            gap: 20, 
            paddingBottom: "24px",
            paddingTop: "12px"
          }}>
            {SUPPORTED_GAMES.map((game, i) => {
              const count = gameCounts[game.id] || 0;
              const isCodm = game.id === "codm";
              const isHovered = hoveredGame === game.id;
              return (
                <motion.div
                  key={game.id}
                  initial={{ opacity: 0, y: 24 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: i * 0.06 }}
                  onMouseEnter={() => setHoveredGame(game.id)}
                  onMouseLeave={() => setHoveredGame(null)}
                  onClick={() => {
                    if (isCodm) setSelectedGame(game.id);
                  }}
                  whileHover={{ 
                    scale: isCodm ? 1.04 : 1.0, 
                    y: isCodm ? -6 : 0 
                  }}
                  whileTap={{ scale: isCodm ? 0.98 : 1.0 }}
                  style={{ cursor: isCodm ? "pointer" : "not-allowed", flex: "0 0 280px" }}
                >
                  <div className="glass" style={{
                    padding: "36px 24px",
                    textAlign: "center",
                    borderColor: isCodm ? `${game.color}33` : "rgba(255,255,255,0.05)",
                    position: "relative",
                    overflow: "hidden",
                    backgroundImage: `linear-gradient(to bottom, rgba(0, 0, 0, 0.45) 0%, rgba(13, 15, 15, 0.95) 100%), url('/${game.id}_bg.png')`,
                    backgroundSize: "cover",
                    backgroundPosition: "center",
                    borderRadius: "12px",
                    boxShadow: "0 8px 32px 0 rgba(0, 0, 0, 0.4)",
                    filter: (isCodm || isHovered) ? "grayscale(0)" : "grayscale(1)",
                    transition: "border-color 0.3s, filter 0.3s ease",
                  }}>
                    {isCodm && (
                      <div style={{
                        position: "absolute", top: -30, right: -30,
                        width: 100, height: 100,
                        borderRadius: "50%",
                        background: `radial-gradient(circle, ${game.color}20, transparent 70%)`,
                        filter: "blur(20px)",
                        pointerEvents: "none",
                      }} />
                    )}
                    
                    <div style={{ fontSize: "3rem", marginBottom: 14, filter: "drop-shadow(0 0 12px rgba(0,0,0,0.5))" }}>
                      {game.icon}
                    </div>

                    <h3 style={{
                      fontFamily: "var(--font-headline)", fontWeight: 700,
                      fontSize: "1.1rem", color: "#e2e2e2", marginBottom: 4,
                      textShadow: "0 2px 4px rgba(0,0,0,0.6)"
                    }}>
                      {game.shortName}
                    </h3>
                    <p style={{
                      fontSize: "0.72rem", color: "var(--outline)",
                      fontFamily: "var(--font-data)", marginBottom: 16,
                      textShadow: "0 1px 2px rgba(0,0,0,0.6)"
                    }}>
                      {game.name}
                    </p>

                    {isCodm ? (
                      <div style={{
                        display: "inline-flex", alignItems: "center", gap: 6,
                        background: game.bg,
                        border: `1px solid ${game.color}44`,
                        borderRadius: 99,
                        padding: "5px 14px",
                      }}>
                        <Swords size={12} color={game.color} />
                        <span style={{ fontFamily: "var(--font-data)", fontSize: "0.75rem", fontWeight: 700, color: game.color }}>
                          {count} {count === 1 ? "Opponent" : "Opponents"}
                        </span>
                      </div>
                    ) : (
                      <div style={{
                        display: "inline-flex", alignItems: "center", gap: 6,
                        background: "rgba(255,255,255,0.05)",
                        border: `1px solid rgba(255,255,255,0.08)`,
                        borderRadius: 99,
                        padding: "5px 14px",
                      }}>
                        <span style={{ fontFamily: "var(--font-data)", fontSize: "0.75rem", fontWeight: 700, color: "var(--outline)" }}>
                          Coming Soon
                        </span>
                      </div>
                    )}

                    {isCodm && (
                      <div style={{ position: "absolute", bottom: 12, right: 14, color: "var(--outline)", opacity: 0.4 }}>
                        <ChevronRight size={16} />
                      </div>
                    )}
                  </div>
                </motion.div>
              );
            })}
          </div>
        </div>
      </AppLayout>
    );
  }

  // ─── Scrim List Page for Selected Game ───
  const currentGame = SUPPORTED_GAMES.find(g => g.id === selectedGame)!;
  const activeBookings = registrations.filter(r => r.game === selectedGame);

  return (
    <AppLayout>
      <div style={{ maxWidth: 900 }}>
        {/* Header with Back button */}
        <div style={{ marginBottom: 28 }}>
          <button 
            onClick={() => setSelectedGame(null)}
            style={{
              background: "transparent", border: "none", cursor: "pointer", 
              color: "var(--outline)", display: "flex", alignItems: "center", gap: 6,
              fontFamily: "var(--font-data)", fontSize: "0.75rem", padding: 0, marginBottom: 16
            }}
            onMouseEnter={e => e.currentTarget.style.color = "var(--cyan-glow)"}
            onMouseLeave={e => e.currentTarget.style.color = "var(--outline)"}
          >
            <ChevronLeft size={14} /> Back to Games
          </button>

          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", flexWrap: "wrap", gap: 16 }}>
            <div>
              <h1 className="headline-lg" style={{ margin: 0, fontSize: "1.8rem", display: "flex", alignItems: "center", gap: 10 }}>
                <span style={{ fontSize: "1.5rem" }}>{currentGame.icon}</span>
                {currentGame.shortName} Scrim Terminal
              </h1>
              <p style={{ color: "var(--on-surface-variant)", marginTop: 6, fontSize: "0.875rem" }}>
                Find practice matches, coordinate timings, and challenge teams in {currentGame.name}.
              </p>
            </div>
            {profile && (!currentUser?.isEmailVerified) ? (
              <button onClick={() => alert("Verification Required: You must verify your email in your Profile before posting a scrim request.")} className="btn-primary">
                <Zap size={14} /> Post Scrim Request
              </button>
            ) : (
              <Link href="/scrims/post" className="btn-primary" style={{ textDecoration: "none" }}>
                <Zap size={14} /> Post Scrim Request
              </Link>
            )}
          </div>
        </div>

        {/* YOUR ACTIVE BOOKINGS SECTION */}
        {activeBookings.length > 0 && (
          <div style={{ marginBottom: 28 }}>
            <div style={{ fontFamily: "var(--font-data)", fontSize: "0.65rem", color: "var(--yellow)", letterSpacing: "0.1em", marginBottom: 10, fontWeight: 700 }}>
              YOUR ACTIVE SCHEDULED SCRIMS
            </div>
            <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
              {activeBookings.map(b => (
                <div key={b.id} className="glass" style={{ padding: "16px 20px", display: "flex", justifyContent: "space-between", alignItems: "center", borderColor: "rgba(245, 158, 11, 0.25)", background: "rgba(245, 158, 11, 0.02)" }}>
                  <div>
                    <div style={{ fontWeight: 700, fontSize: "0.95rem", color: "#fff", display: "flex", alignItems: "center", gap: 8 }}>
                      ⚔️ Scrim Match vs {b.team || "Opponent"}
                      {b.tag && <span style={{ fontSize: "0.72rem", color: "var(--outline)", fontFamily: "var(--font-data)" }}>{b.tag}</span>}
                    </div>
                    <div style={{ fontFamily: "var(--font-data)", fontSize: "0.75rem", color: "var(--outline)", marginTop: 4, display: "flex", alignItems: "center", gap: 6 }}>
                      <Clock size={12} />
                      Scheduled At: {b.scheduledAt ? new Date(b.scheduledAt).toLocaleString([], { dateStyle: 'short', timeStyle: 'short' }) : "—"}
                    </div>
                  </div>
                  <button 
                    onClick={() => handleCancelScrim(b.id)} 
                    className="btn-ghost btn-sm" 
                    style={{ borderColor: "rgba(239, 68, 68, 0.3)", color: "#ef4444" }}
                  >
                    Cancel Scrim
                  </button>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Search bar */}
        <div style={{ marginBottom: 20 }}>
          <input
            type="text"
            placeholder={`🔍 Search ${currentGame.shortName} scrims by team name, mode, region...`}
            value={searchQuery}
            onChange={e => setSearchQuery(e.target.value)}
            className="input-arena"
            style={{ width: "100%", padding: "12px 16px" }}
          />
        </div>

        <div style={{ fontFamily: "var(--font-data)", fontSize: "0.65rem", color: "var(--outline)", letterSpacing: "0.1em", marginBottom: 14 }}>
          AVAILABLE OPPONENTS — {filteredScrims.length} TEAMS SEEKING MATCHES
        </div>

        {/* Scrims list */}
        <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
          {filteredScrims.length === 0 ? (
            <div className="glass" style={{ padding: "48px 20px", textAlign: "center", color: "var(--outline)" }}>
              <Shield size={36} style={{ opacity: 0.3, marginBottom: 12 }} />
              <p style={{ margin: 0, fontSize: "0.9rem" }}>No active scrim requests found for this game.</p>
            </div>
          ) : (
            filteredScrims.map((s, i) => {
              const isAlreadyBooked = registrations.some(r => r.id === s.id);
              return (
                <motion.div key={s.id} initial={{ opacity: 0, x: -14 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: Math.min(i * 0.05, 0.3) }}>
                  <div className="glass glass-hover" style={{ padding: "20px 24px", display: "flex", gap: 16, alignItems: "center", flexWrap: "wrap" }}>
                    <div style={{ width: 44, height: 44, borderRadius: 10, background: "rgba(0,238,252,0.08)", border: "1px solid rgba(0,238,252,0.15)", display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0 }}>
                      <Shield size={20} color="var(--cyan)" />
                    </div>
                    
                    <div style={{ flex: 1, minWidth: 0 }}>
                      <div style={{ display: "flex", gap: 8, alignItems: "center", flexWrap: "wrap" }}>
                        <span style={{ fontFamily: "var(--font-headline)", fontWeight: 700, fontSize: "1rem" }}>{s.team}</span>
                        <span style={{ fontFamily: "var(--font-data)", fontSize: "0.65rem", color: "var(--outline)" }}>{s.tag}</span>
                        <span className="badge-cyan">{s.mode}</span>
                        <span className="badge-purple">{s.region}</span>
                      </div>
                      <div style={{ display: "flex", gap: 14, marginTop: 6, flexWrap: "wrap" }}>
                        <span style={{ fontFamily: "var(--font-data)", fontSize: "0.7rem", color: "var(--on-surface-variant)" }}>
                          Avg K/D: <span style={{ color: "var(--cyan-glow)" }}>{s.avgKD}</span>
                        </span>
                        <span style={{ fontFamily: "var(--font-data)", fontSize: "0.7rem", color: "var(--on-surface-variant)" }}>
                          <Users size={10} style={{ verticalAlign: "middle", marginRight: 3 }} /> {s.members} players
                        </span>
                        <span style={{ fontFamily: "var(--font-data)", fontSize: "0.7rem", color: "var(--yellow)" }}>
                          <Clock size={10} style={{ verticalAlign: "middle", marginRight: 3 }} /> 
                          Timing: {s.scheduledAt ? new Date(s.scheduledAt).toLocaleString([], { dateStyle: 'short', timeStyle: 'short' }) : s.requestedAt}
                        </span>
                      </div>
                      {s.note && (
                        <div style={{ fontSize: "0.75rem", color: "var(--outline)", marginTop: 6, fontStyle: "italic" }}>
                          Note: "{s.note}"
                        </div>
                      )}

                      {/* Chat coordination options */}
                      <div style={{ display: "flex", gap: 10, marginTop: 12 }}>
                        <button 
                          onClick={() => handleOpenChat(s, "IGL")}
                          style={{
                            background: "transparent", border: "none", cursor: "pointer",
                            color: "var(--cyan)", display: "flex", alignItems: "center", gap: 4,
                            fontSize: "0.72rem", fontFamily: "var(--font-data)", padding: 0
                          }}
                          onMouseEnter={e => e.currentTarget.style.color = "var(--cyan-glow)"}
                          onMouseLeave={e => e.currentTarget.style.color = "var(--cyan)"}
                        >
                          <MessageSquare size={12} /> Chat with IGL ({s.leader})
                        </button>
                        <span style={{ color: "rgba(255,255,255,0.1)", fontSize: "0.72rem" }}>|</span>
                        <button 
                          onClick={() => handleOpenChat(s, "Manager")}
                          style={{
                            background: "transparent", border: "none", cursor: "pointer",
                            color: "var(--purple-glow)", display: "flex", alignItems: "center", gap: 4,
                            fontSize: "0.72rem", fontFamily: "var(--font-data)", padding: 0
                          }}
                          onMouseEnter={e => e.currentTarget.style.color = "#fff"}
                          onMouseLeave={e => e.currentTarget.style.color = "var(--purple-glow)"}
                        >
                          <MessageSquare size={12} /> Chat with Manager ({s.manager})
                        </button>
                      </div>
                    </div>

                    <div>
                      {s.createdBy === user.username ? (
                        <button
                          type="button"
                          onClick={() => handleDeleteScrim(s.id)}
                          className="btn-ghost btn-sm"
                          style={{ flexShrink: 0, borderColor: "var(--red)", color: "var(--red)" }}
                        >
                          Delete Request
                        </button>
                      ) : isAlreadyBooked ? (
                        <button
                          type="button"
                          onClick={() => handleCancelScrim(s.id)}
                          className="btn-ghost btn-sm"
                          style={{ flexShrink: 0, borderColor: "rgba(239, 68, 68, 0.3)", color: "#ef4444" }}
                        >
                          Cancel Booking
                        </button>
                      ) : (
                        <button
                          type="button"
                          onClick={() => handleChallenge(s)}
                          className={challenged === s.id ? "btn-ghost btn-sm" : "btn-primary btn-sm"}
                          style={{ flexShrink: 0 }}
                        >
                          <Swords size={13} />
                          {challenged === s.id ? "Request Sent ✓" : "Challenge"}
                        </button>
                      )}
                    </div>
                  </div>
                </motion.div>
              );
            })
          )}
        </div>
      </div>

      {/* CUSTOM CHALLENGE SUCCESS MODAL */}
      <AnimatePresence>
        {successScrim && (
          <div style={{
            position: "fixed", inset: 0, background: "rgba(0,0,0,0.7)", backdropFilter: "blur(8px)",
            zIndex: 3000, display: "flex", alignItems: "center", justifyContent: "center", padding: 20
          }}>
            <div onClick={() => setSuccessScrim(null)} style={{ position: "absolute", inset: 0 }} />
            <motion.div 
              initial={{ opacity: 0, scale: 0.95 }} 
              animate={{ opacity: 1, scale: 1 }} 
              exit={{ opacity: 0, scale: 0.95 }} 
              className="glass gradient-border" 
              style={{ width: "100%", maxWidth: 440, padding: 32, position: "relative", zIndex: 1, textAlign: "center" }}
            >
              <div style={{
                width: 60, height: 60, borderRadius: "50%", background: "rgba(74,222,128,0.1)",
                border: "2px solid #4ade80", display: "flex", alignItems: "center", justifyContent: "center",
                margin: "0 auto 20px"
              }}>
                <Swords size={28} color="#4ade80" />
              </div>
              
              <h3 className="headline-md" style={{ color: "#4ade80", fontSize: "1.25rem", marginBottom: 12 }}>
                CHALLENGE SENT SUCCESSFULLY!
              </h3>
              
              <p style={{ color: "var(--on-surface-variant)", fontSize: "0.875rem", lineHeight: 1.5, marginBottom: 20 }}>
                A scrim challenge has been dispatched to <span style={{ fontWeight: 700, color: "#fff" }}>{successScrim.team}</span>.
                A scheduled entry has been successfully added to your dashboard schedule.
              </p>

              <div style={{
                background: "rgba(0,0,0,0.15)", borderRadius: 8, padding: "12px 16px", marginBottom: 24,
                textAlign: "left", fontSize: "0.8rem", border: "1px solid rgba(255,255,255,0.05)"
              }}>
                <div style={{ fontFamily: "var(--font-data)", color: "var(--outline)" }}>MATCH DETAILS:</div>
                <div style={{ fontWeight: 600, color: "#fff", marginTop: 4 }}>🎮 {currentGame.name} ({successScrim.mode})</div>
                <div style={{ color: "var(--outline)", marginTop: 2 }}>⏱️ {new Date(successScrim.scheduledAt || Date.now()).toLocaleString([], { dateStyle: 'medium', timeStyle: 'short' })}</div>
              </div>

              <div style={{ display: "flex", gap: 12 }}>
                <button onClick={() => setSuccessScrim(null)} className="btn-primary" style={{ flex: 1, justifyContent: "center" }}>
                  Dismiss
                </button>
                <Link href="/dashboard" className="btn-ghost" style={{ flex: 1, justifyContent: "center", textDecoration: "none" }}>
                  View Dashboard
                </Link>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* CUSTOM CONFLICT ERROR MODAL */}
      <AnimatePresence>
        {conflictError && (
          <div style={{
            position: "fixed", inset: 0, background: "rgba(0,0,0,0.7)", backdropFilter: "blur(8px)",
            zIndex: 3000, display: "flex", alignItems: "center", justifyContent: "center", padding: 20
          }}>
            <div onClick={() => setConflictError(null)} style={{ position: "absolute", inset: 0 }} />
            <motion.div 
              initial={{ opacity: 0, scale: 0.95 }} 
              animate={{ opacity: 1, scale: 1 }} 
              exit={{ opacity: 0, scale: 0.95 }} 
              className="glass" 
              style={{ width: "100%", maxWidth: 440, padding: 32, position: "relative", zIndex: 1, textAlign: "center", borderColor: "rgba(239, 68, 68, 0.3)" }}
            >
              <div style={{
                width: 60, height: 60, borderRadius: "50%", background: "rgba(239,68,68,0.1)",
                border: "2px solid #ef4444", display: "flex", alignItems: "center", justifyContent: "center",
                margin: "0 auto 20px"
              }}>
                <AlertTriangle size={28} color="#ef4444" />
              </div>
              
              <h3 className="headline-md" style={{ color: "#ef4444", fontSize: "1.25rem", marginBottom: 12 }}>
                SCHEDULE BLOCKED
              </h3>
              
              <p style={{ color: "var(--on-surface-variant)", fontSize: "0.875rem", lineHeight: 1.5, marginBottom: 24 }}>
                {conflictError}
              </p>

              <button onClick={() => setConflictError(null)} className="btn-primary" style={{ width: "100%", justifyContent: "center", background: "#ef4444", borderColor: "#ef4444" }}>
                Okay
              </button>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* CHAT COORDINATION DRAWER */}
      <AnimatePresence>
        {activeChat && (
          <div style={{
            position: "fixed", inset: 0, background: "rgba(0,0,0,0.5)", backdropFilter: "blur(4px)",
            zIndex: 2500, display: "flex", justifyContent: "flex-end"
          }}>
            <div onClick={() => setActiveChat(null)} style={{ position: "absolute", inset: 0 }} />
            
            <motion.div
              initial={{ x: "100%" }}
              animate={{ x: 0 }}
              exit={{ x: "100%" }}
              transition={{ type: "spring", damping: 25, stiffness: 200 }}
              className="glass"
              style={{
                width: "100%", maxWidth: 400, height: "100%", display: "flex", flexDirection: "column",
                position: "relative", zIndex: 1, borderLeft: "1px solid rgba(188,19,254,0.15)", background: "#0d0f0f"
              }}
            >
              {/* Drawer Header */}
              <div style={{ padding: "24px 20px", borderBottom: "1px solid rgba(255,255,255,0.06)", display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                <div>
                  <div style={{ fontFamily: "var(--font-data)", fontSize: "0.6rem", color: "var(--cyan)", letterSpacing: "0.1em" }}>
                    COORDINATION CHANNEL
                  </div>
                  <h3 style={{ margin: "4px 0 0", fontSize: "1.1rem", color: "#fff", display: "flex", alignItems: "center", gap: 6 }}>
                    Chat with {activeChat.target === "IGL" ? "IGL" : "Manager"}
                  </h3>
                  <div style={{ fontSize: "0.75rem", color: "var(--outline)", marginTop: 2 }}>
                    Team: {activeChat.scrim.team} {activeChat.scrim.tag}
                  </div>
                </div>
                <button onClick={() => setActiveChat(null)} style={{ background: "transparent", border: "none", cursor: "pointer", color: "var(--outline)", padding: 4 }}>
                  <X size={18} />
                </button>
              </div>

              {/* Chat messages */}
              <div style={{ flex: 1, overflowY: "auto", padding: 20, display: "flex", flexDirection: "column", gap: 14 }}>
                {chatMessages.map((msg, idx) => (
                  <div key={idx} style={{
                    alignSelf: msg.sender === "user" ? "flex-end" : "flex-start",
                    maxWidth: "80%",
                    display: "flex",
                    flexDirection: "column",
                    alignItems: msg.sender === "user" ? "flex-end" : "flex-start"
                  }}>
                    <div style={{
                      background: msg.sender === "user" ? "var(--purple-dim)" : "var(--surface-container)",
                      border: msg.sender === "user" ? "1px solid rgba(188,19,254,0.25)" : "1px solid rgba(255,255,255,0.06)",
                      borderRadius: msg.sender === "user" ? "12px 12px 0 12px" : "12px 12px 12px 0",
                      padding: "10px 14px",
                      color: "#fff",
                      fontSize: "0.85rem",
                      lineHeight: 1.4
                    }}>
                      {msg.text}
                    </div>
                    <span style={{ fontSize: "0.62rem", color: "var(--outline)", marginTop: 4, fontFamily: "var(--font-data)" }}>
                      {msg.sender === "user" ? "You" : (activeChat.target === "IGL" ? activeChat.scrim.leader : activeChat.scrim.manager)} · {msg.time}
                    </span>
                  </div>
                ))}
              </div>

              {/* Chat Input */}
              <form onSubmit={handleSendMessage} style={{ padding: 20, borderTop: "1px solid rgba(255,255,255,0.06)", background: "rgba(0,0,0,0.2)" }}>
                <div style={{ display: "flex", gap: 10 }}>
                  <input
                    type="text"
                    value={newMessage}
                    onChange={e => setNewMessage(e.target.value)}
                    placeholder={`Type message to ${activeChat.target}...`}
                    className="input-arena"
                    style={{ flex: 1, fontSize: "0.85rem", padding: "10px 14px" }}
                  />
                  <button type="submit" className="btn-primary" style={{ padding: "10px 16px" }}>
                    Send
                  </button>
                </div>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </AppLayout>
  );
}
