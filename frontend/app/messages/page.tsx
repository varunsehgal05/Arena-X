"use client";
import AppLayout from "@/components/layout/AppLayout";
import { motion, AnimatePresence } from "motion/react";
import { MessageSquare, Send, Search, Plus, X, Users, Shield, Loader2 } from "lucide-react";
import { api } from "@/lib/api";
import { useState, useEffect, useRef, useCallback } from "react";

function getMe(): any {
  if (typeof window === "undefined") return null;
  try { return JSON.parse(localStorage.getItem("user") || "null"); } catch { return null; }
}

function timeAgo(dateStr: string) {
  const diff = Date.now() - new Date(dateStr).getTime();
  const m = Math.floor(diff / 60000);
  if (m < 1) return "now";
  if (m < 60) return `${m}m`;
  const h = Math.floor(m / 60);
  if (h < 24) return `${h}h`;
  return `${Math.floor(h / 24)}d`;
}

export default function MessagesPage() {
  const me = getMe();

  // Conversations (DM partners)
  const [partners, setPartners] = useState<any[]>([]);
  const [activePartner, setActivePartner] = useState<any>(null);
  const [chatTab, setChatTab] = useState<"all" | "requests">("all");

  // Messages in the active DM
  const [messages, setMessages] = useState<any[]>([]);
  const [msgInput, setMsgInput] = useState("");
  const [sendingMsg, setSendingMsg] = useState(false);

  // New chat search
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [searchResults, setSearchResults] = useState<any[]>([]);
  const [searchLoading, setSearchLoading] = useState(false);

  // Loading states
  const [partnersLoading, setPartnersLoading] = useState(true);
  const [msgsLoading, setMsgsLoading] = useState(false);

  const messagesEndRef = useRef<HTMLDivElement>(null);
  const pollingRef = useRef<ReturnType<typeof setInterval> | null>(null);

  // ─── Fetch DM partners ────────────────────────────────────────────────────
  const fetchPartners = useCallback(async () => {
    try {
      const data = await api.messages.getChannels();
      setPartners(Array.isArray(data) ? data : []);
    } catch {}
    setPartnersLoading(false);
  }, []);

  const fetchMessages = useCallback(async (partnerId: string) => {
    if (!partnerId) return;
    try {
      const data = await api.messages.getDm(partnerId);
      setMessages(Array.isArray(data) ? data : []);
    } catch {}
    setMsgsLoading(false);
  }, []);

  // ─── Initial load ─────────────────────────────────────────────────────────
  useEffect(() => {
    fetchPartners();
  }, [fetchPartners]);

  // Sync activePartner properties when partners state updates
  useEffect(() => {
    if (activePartner) {
      const match = partners.find(p => p._id === activePartner._id);
      if (match) {
        if (
          match.isAccepted !== activePartner.isAccepted ||
          match.isIgnored !== activePartner.isIgnored ||
          match.isBlocked !== activePartner.isBlocked ||
          match.isRequest !== activePartner.isRequest
        ) {
          setActivePartner(match);
        }
      }
    }
  }, [partners, activePartner]);

  // ─── Accept, Hide, Block, Delete handlers ─────────────────────────────────
  const handleAcceptChat = async (partnerId: string) => {
    try {
      await api.messages.accept(partnerId);
      setPartners(prev =>
        prev.map(p => (p._id === partnerId ? { ...p, isAccepted: true, isRequest: false, isIgnored: false } : p))
      );
      setActivePartner((prev: any) => prev?._id === partnerId ? { ...prev, isAccepted: true, isRequest: false, isIgnored: false } : prev);
      fetchMessages(partnerId);
      fetchPartners();
    } catch {}
  };

  const handleHideChat = async (partnerId: string) => {
    try {
      await api.messages.hide(partnerId);
      setPartners(prev =>
        prev.map(p => (p._id === partnerId ? { ...p, isAccepted: false, isRequest: false, isIgnored: true } : p))
      );
      setActivePartner(null);
      fetchPartners();
    } catch {}
  };

  const handleBlockUser = async (partnerId: string) => {
    try {
      const data = await api.messages.block(partnerId);
      setPartners(prev =>
        prev.map(p => (p._id === partnerId ? { ...p, isBlocked: data.isBlocked } : p))
      );
      setActivePartner((prev: any) => prev?._id === partnerId ? { ...prev, isBlocked: data.isBlocked } : prev);
      fetchPartners();
    } catch {}
  };

  const handleDeleteConversation = async (partnerId: string) => {
    if (!confirm("Are you sure you want to delete all messages in this conversation? This cannot be undone.")) return;
    try {
      await api.messages.deleteConversation(partnerId);
      setPartners(prev => prev.filter(p => p._id !== partnerId));
      setMessages([]);
      setActivePartner(null);
      fetchPartners();
    } catch {}
  };

  // ─── When active partner changes, load messages + start polling ───────────
  useEffect(() => {
    if (!activePartner) return;
    setMsgsLoading(true);
    fetchMessages(activePartner._id);

    // Poll every 3 seconds for new messages
    if (pollingRef.current) clearInterval(pollingRef.current);
    pollingRef.current = setInterval(() => {
      fetchMessages(activePartner._id);
      fetchPartners();
    }, 3000);

    return () => {
      if (pollingRef.current) clearInterval(pollingRef.current);
    };
  }, [activePartner, fetchMessages, fetchPartners]);

  // ─── Scroll to bottom on new messages ────────────────────────────────────
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  // ─── Send a message ───────────────────────────────────────────────────────
  const sendMessage = async () => {
    if (!msgInput.trim() || !activePartner || sendingMsg) return;
    const content = msgInput.trim();
    setMsgInput("");
    setSendingMsg(true);

    // Optimistic update
    const tempMsg = {
      _id: `temp-${Date.now()}`,
      sender: { _id: me?._id || me?.id, name: me?.name, avatar: me?.avatar },
      content,
      createdAt: new Date().toISOString(),
      _optimistic: true,
    };
    setMessages(prev => [...prev, tempMsg]);

    try {
      await api.messages.send({
        recipientId: activePartner._id,
        channel: "dm",
        content,
      });
      // Fetch latest
      await fetchMessages(activePartner._id);
      // Ensure partner appears in sidebar
      setPartners(prev => {
        if (prev.find(p => p._id === activePartner._id)) return prev;
        return [activePartner, ...prev];
      });
    } catch {}
    setSendingMsg(false);
  };

  // ─── Search users ─────────────────────────────────────────────────────────
  useEffect(() => {
    if (!searchQuery.trim()) { setSearchResults([]); return; }
    setSearchLoading(true);
    const t = setTimeout(async () => {
      try {
        const data = await api.users.search(searchQuery, 10);
        const meId = me?._id || me?.id;
        setSearchResults((Array.isArray(data) ? data : []).filter((u: any) => u._id !== meId));
      } catch {}
      setSearchLoading(false);
    }, 300);
    return () => clearTimeout(t);
  }, [searchQuery]);

  const startChatWith = (user: any) => {
    setActivePartner(user);
    setSearchOpen(false);
    setSearchQuery("");
    setSearchResults([]);
    // Add to partners list if not there
    setPartners(prev => {
      if (prev.find(p => p._id === user._id)) return prev;
      return [user, ...prev];
    });
  };

  const myId = me?._id || me?.id;

  const getRoleColor = (role: string) => {
    if (role === "admin" || role === "sub_admin") return "#ffd700";
    if (role === "host") return "var(--cyan-glow)";
    if (role === "creator") return "#9146ff";
    return "var(--purple-glow)";
  };

  const getRoleBadge = (role: string) => {
    if (role === "admin" || role === "sub_admin") return "ADMIN";
    if (role === "host") return "HOST";
    if (role === "creator") return "CREATOR";
    return "PLAYER";
  };

  return (
    <AppLayout>
      <div style={{ maxWidth: 960 }}>
        <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} style={{ marginBottom: 20, display: "flex", justifyContent: "space-between", alignItems: "center" }}>
          <div>
            <h1 className="headline-lg" style={{ margin: 0, fontSize: "1.8rem" }}>Messages</h1>
            <p style={{ margin: "4px 0 0", color: "var(--outline)", fontSize: "0.8rem", fontFamily: "var(--font-data)" }}>
              Direct messages — synced with backend
            </p>
          </div>
          <button
            onClick={() => setSearchOpen(true)}
            className="btn-primary btn-sm"
            style={{ display: "flex", alignItems: "center", gap: 6 }}
          >
            <Plus size={14} /> New Message
          </button>
        </motion.div>

        {/* New Chat Search Modal */}
        <AnimatePresence>
          {searchOpen && (
            <>
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                onClick={() => { setSearchOpen(false); setSearchQuery(""); }}
                style={{ position: "fixed", inset: 0, background: "rgba(0,0,0,0.6)", zIndex: 200 }}
              />
              <motion.div
                initial={{ opacity: 0, scale: 0.95, y: -20 }}
                animate={{ opacity: 1, scale: 1, y: 0 }}
                exit={{ opacity: 0, scale: 0.95 }}
                style={{
                  position: "fixed", top: "20%", left: "50%", transform: "translateX(-50%)",
                  width: 420, background: "#14161a", border: "1px solid rgba(188,19,254,0.3)",
                  borderRadius: 14, padding: 24, zIndex: 201,
                  boxShadow: "0 20px 60px rgba(0,0,0,0.8), 0 0 30px rgba(188,19,254,0.1)",
                }}
              >
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 16 }}>
                  <h3 style={{ margin: 0, fontFamily: "var(--font-headline)", fontSize: "1rem", color: "#e2e2e2" }}>
                    Start a New Message
                  </h3>
                  <button onClick={() => { setSearchOpen(false); setSearchQuery(""); }}
                    style={{ background: "transparent", border: "none", cursor: "pointer", color: "var(--outline)" }}>
                    <X size={18} />
                  </button>
                </div>

                <div style={{ position: "relative", marginBottom: 12 }}>
                  <Search size={14} style={{ position: "absolute", left: 12, top: "50%", transform: "translateY(-50%)", color: "var(--outline)" }} />
                  <input
                    autoFocus
                    value={searchQuery}
                    onChange={e => setSearchQuery(e.target.value)}
                    placeholder="Search by name or username..."
                    style={{
                      width: "100%", background: "var(--surface-dim)", border: "1px solid rgba(188,19,254,0.2)",
                      borderRadius: 8, padding: "10px 12px 10px 34px", color: "#e2e2e2",
                      fontFamily: "var(--font-body)", fontSize: "0.875rem", outline: "none", boxSizing: "border-box",
                    }}
                  />
                  {searchLoading && (
                    <Loader2 size={14} style={{ position: "absolute", right: 12, top: "50%", transform: "translateY(-50%)", color: "var(--outline)", animation: "spin 1s linear infinite" }} />
                  )}
                </div>

                <div style={{ display: "flex", flexDirection: "column", gap: 6, maxHeight: 280, overflowY: "auto" }}>
                  {searchQuery && searchResults.length === 0 && !searchLoading && (
                    <div style={{ textAlign: "center", color: "var(--outline)", fontSize: "0.8rem", padding: 20 }}>
                      No users found for &quot;{searchQuery}&quot;
                    </div>
                  )}
                  {!searchQuery && (
                    <div style={{ textAlign: "center", color: "var(--outline)", fontSize: "0.75rem", padding: 20 }}>
                      Type a name or username to search all players
                    </div>
                  )}
                  {searchResults.map(u => (
                    <button
                      key={u._id}
                      onClick={() => startChatWith(u)}
                      style={{
                        display: "flex", alignItems: "center", gap: 12, padding: "10px 12px",
                        background: "rgba(255,255,255,0.03)", border: "1px solid rgba(255,255,255,0.06)",
                        borderRadius: 8, cursor: "pointer", textAlign: "left", transition: "all 0.2s",
                        width: "100%",
                      }}
                      onMouseEnter={e => (e.currentTarget.style.background = "rgba(188,19,254,0.08)")}
                      onMouseLeave={e => (e.currentTarget.style.background = "rgba(255,255,255,0.03)")}
                    >
                      <img
                        src={u.avatar || `https://ui-avatars.com/api/?name=${encodeURIComponent(u.name)}&background=bc13fe&color=fff`}
                        alt={u.name}
                        style={{ width: 36, height: 36, borderRadius: "50%", objectFit: "cover", flexShrink: 0 }}
                      />
                      <div style={{ flex: 1 }}>
                        <div style={{ fontSize: "0.875rem", fontWeight: 600, color: "#e2e2e2" }}>{u.name}</div>
                        <div style={{ fontSize: "0.7rem", color: "var(--outline)", fontFamily: "var(--font-data)" }}>
                          @{u.username} • {u.tag}
                        </div>
                      </div>
                      <span style={{
                        fontSize: "0.6rem", fontWeight: 700, padding: "2px 6px", borderRadius: 4,
                        background: `${getRoleColor(u.role)}18`,
                        border: `1px solid ${getRoleColor(u.role)}40`,
                        color: getRoleColor(u.role),
                        fontFamily: "var(--font-data)",
                      }}>
                        {getRoleBadge(u.role)}
                      </span>
                    </button>
                  ))}
                </div>
              </motion.div>
            </>
          )}
        </AnimatePresence>

        {/* Main Chat Area */}
        <div className="glass" style={{ display: "flex", height: 560, overflow: "hidden", borderRadius: 14 }}>
          {/* Left: Conversations List */}
          <div style={{ width: 280, borderRight: "1px solid rgba(188,19,254,0.1)", display: "flex", flexDirection: "column", flexShrink: 0 }}>
            <div style={{ padding: "14px 14px 10px" }}>
              <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 8 }}>
                <span style={{ fontFamily: "var(--font-data)", fontSize: "0.65rem", color: "var(--outline)", letterSpacing: "0.1em" }}>DIRECT MESSAGES</span>
                <button
                  onClick={() => setSearchOpen(true)}
                  style={{ background: "transparent", border: "none", cursor: "pointer", color: "var(--outline)", padding: 2 }}
                  title="New Message"
                >
                  <Plus size={14} />
                </button>
              </div>
            </div>

            {/* Chats / Requests tab toggle */}
            <div style={{ display: "flex", borderBottom: "1px solid rgba(255,255,255,0.06)", padding: "0 10px", marginBottom: 8 }}>
              <button
                onClick={() => setChatTab("all")}
                style={{
                  flex: 1, padding: "8px 0", background: "transparent", border: "none",
                  borderBottom: chatTab === "all" ? "2px solid var(--purple)" : "2px solid transparent",
                  color: chatTab === "all" ? "var(--purple-glow)" : "var(--outline)",
                  fontFamily: "var(--font-headline)", fontSize: "0.75rem", cursor: "pointer",
                }}
              >
                Chats
              </button>
              <button
                onClick={() => setChatTab("requests")}
                style={{
                  flex: 1, padding: "8px 0", background: "transparent", border: "none",
                  borderBottom: chatTab === "requests" ? "2px solid var(--purple)" : "2px solid transparent",
                  color: chatTab === "requests" ? "var(--purple-glow)" : "var(--outline)",
                  fontFamily: "var(--font-headline)", fontSize: "0.75rem", cursor: "pointer",
                  display: "flex", justifyContent: "center", alignItems: "center", gap: 4
                }}
              >
                Requests
                {partners.filter(p => p.isRequest).length > 0 && (
                  <span style={{ background: "var(--purple)", color: "#fff", borderRadius: "50%", width: 14, height: 14, fontSize: "0.6rem", display: "flex", alignItems: "center", justifyContent: "center" }}>
                    {partners.filter(p => p.isRequest).length}
                  </span>
                )}
              </button>
            </div>

            <div style={{ flex: 1, overflowY: "auto" }}>
              {partnersLoading && (
                <div style={{ textAlign: "center", padding: 32, color: "var(--outline)", fontSize: "0.8rem" }}>
                  <Loader2 size={20} style={{ animation: "spin 1s linear infinite", marginBottom: 8 }} />
                  <br />Loading conversations...
                </div>
              )}

              {!partnersLoading && partners.length === 0 && (
                <div style={{ textAlign: "center", padding: 32 }}>
                  <MessageSquare size={28} color="var(--outline)" style={{ marginBottom: 10, opacity: 0.5 }} />
                  <p style={{ color: "var(--outline)", fontSize: "0.8rem", margin: 0 }}>No conversations yet.</p>
                  <p style={{ color: "var(--outline)", fontSize: "0.75rem", marginTop: 4, opacity: 0.6 }}>Press + to start a new message</p>
                </div>
              )}

              {partners
                .filter(p => {
                  if (chatTab === "all") {
                    return p.isAccepted || p.isRequest;
                  } else {
                    return p.isRequest || p.isIgnored;
                  }
                })
                .map(p => {
                  const isActive = activePartner?._id === p._id;
                  const displayName = p.name || p.username;
                  const avatar = p.avatar || `https://ui-avatars.com/api/?name=${encodeURIComponent(displayName)}&background=bc13fe&color=fff`;
                  return (
                    <div
                      key={p._id}
                      onClick={() => setActivePartner(p)}
                      style={{
                        padding: "12px 14px", display: "flex", gap: 10, alignItems: "center",
                        cursor: "pointer",
                        background: isActive ? "rgba(188,19,254,0.08)" : "transparent",
                        borderLeft: isActive ? "2px solid var(--purple)" : "2px solid transparent",
                        transition: "all 0.2s",
                      }}
                    >
                      <div style={{ position: "relative", flexShrink: 0 }}>
                        <img src={avatar} alt={displayName} style={{ width: 38, height: 38, borderRadius: "50%", objectFit: "cover" }} />
                        <span style={{
                          position: "absolute", bottom: 0, right: 0,
                          width: 10, height: 10, borderRadius: "50%",
                          background: "#4ade80", border: "2px solid #0d0f0f",
                        }} />
                      </div>
                      <div style={{ flex: 1, minWidth: 0 }}>
                        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                          <span style={{ fontWeight: 600, fontSize: "0.85rem", color: "#e2e2e2", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{displayName}</span>
                          {p.isRequest && (
                            <span className="badge-purple" style={{ fontSize: "0.55rem", padding: "1px 4px", scale: 0.85 }}>Req</span>
                          )}
                        </div>
                        <div style={{ fontSize: "0.7rem", color: "var(--outline)", fontFamily: "var(--font-data)" }}>
                          @{p.username || "user"} • {p.tag || ""}
                        </div>
                      </div>
                      <span style={{
                        fontSize: "0.55rem", fontWeight: 700, padding: "2px 5px", borderRadius: 3,
                        background: `${getRoleColor(p.role)}18`,
                        color: getRoleColor(p.role),
                        fontFamily: "var(--font-data)",
                        flexShrink: 0,
                      }}>
                        {getRoleBadge(p.role)}
                      </span>
                    </div>
                  );
                })}
            </div>
          </div>

          {/* Right: Chat Area */}
          <div style={{ flex: 1, display: "flex", flexDirection: "column" }}>
            {!activePartner ? (
              <div style={{ flex: 1, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", gap: 16 }}>
                <MessageSquare size={48} color="var(--outline)" style={{ opacity: 0.3 }} />
                <div style={{ textAlign: "center" }}>
                  <h3 style={{ margin: "0 0 8px", color: "#e2e2e2", fontSize: "1rem" }}>Select a conversation</h3>
                  <p style={{ margin: 0, color: "var(--outline)", fontSize: "0.8rem" }}>Or press <strong style={{ color: "var(--cyan-glow)" }}>+ New Message</strong> to start a new chat</p>
                </div>
                <button onClick={() => setSearchOpen(true)} className="btn-primary btn-sm" style={{ display: "flex", alignItems: "center", gap: 6 }}>
                  <Users size={14} /> Browse Players
                </button>
              </div>
            ) : (
              <>
                {/* Chat Header */}
                <div style={{ padding: "12px 18px", borderBottom: "1px solid rgba(188,19,254,0.08)", display: "flex", alignItems: "center", gap: 12 }}>
                  <img
                    src={activePartner.avatar || `https://ui-avatars.com/api/?name=${encodeURIComponent(activePartner.name)}&background=bc13fe&color=fff`}
                    alt={activePartner.name}
                    style={{ width: 36, height: 36, borderRadius: "50%", objectFit: "cover" }}
                  />
                  <div style={{ flex: 1 }}>
                    <div style={{ fontWeight: 700, fontSize: "0.9rem", color: "#e2e2e2" }}>{activePartner.name}</div>
                    <div style={{ fontSize: "0.7rem", color: "var(--outline)", fontFamily: "var(--font-data)" }}>
                      @{activePartner.username} • {activePartner.tag}
                    </div>
                  </div>
                  <span style={{
                    fontSize: "0.65rem", fontWeight: 700, padding: "3px 8px", borderRadius: 4,
                    background: `${getRoleColor(activePartner.role)}15`,
                    border: `1px solid ${getRoleColor(activePartner.role)}30`,
                    color: getRoleColor(activePartner.role),
                    fontFamily: "var(--font-data)",
                  }}>
                    {getRoleBadge(activePartner.role)}
                  </span>
                  <span className="dot-live" style={{ marginLeft: 4 }} />

                  {/* Block / Delete Actions */}
                  <div style={{ display: "flex", gap: 8, alignItems: "center", marginLeft: 12 }}>
                    <button
                      onClick={() => handleBlockUser(activePartner._id)}
                      className="btn-ghost btn-sm"
                      style={{
                        padding: "4px 10px",
                        fontSize: "0.75rem",
                        color: activePartner.isBlocked ? "var(--cyan-glow)" : "#f87171",
                        borderColor: activePartner.isBlocked ? "rgba(0,238,252,0.3)" : "rgba(248,113,113,0.3)",
                      }}
                    >
                      {activePartner.isBlocked ? "Unblock" : "Block"}
                    </button>
                    <button
                      onClick={() => handleDeleteConversation(activePartner._id)}
                      className="btn-ghost btn-sm"
                      style={{
                        padding: "4px 10px",
                        fontSize: "0.75rem",
                        color: "#f87171",
                        borderColor: "rgba(248,113,113,0.3)",
                      }}
                      title="Delete Conversation"
                    >
                      Delete
                    </button>
                  </div>
                </div>

                {/* Messages */}
                <div style={{ flex: 1, overflowY: "auto", padding: "16px 18px", display: "flex", flexDirection: "column", gap: 10 }}>
                  {msgsLoading && (
                    <div style={{ textAlign: "center", padding: 20, color: "var(--outline)", fontSize: "0.8rem" }}>
                      Loading messages...
                    </div>
                  )}

                  {!msgsLoading && messages.length === 0 && (
                    <div style={{ textAlign: "center", padding: 40 }}>
                      <Shield size={28} color="var(--outline)" style={{ marginBottom: 10, opacity: 0.3 }} />
                      <p style={{ color: "var(--outline)", fontSize: "0.8rem", margin: 0 }}>No messages yet. Say hello! 👋</p>
                    </div>
                  )}

                  {messages.map(m => {
                    const senderId = m.sender?._id || m.sender;
                    const isMine = senderId === myId;
                    const senderName = m.sender?.name || "Unknown";
                    const senderAvatar = m.sender?.avatar || `https://ui-avatars.com/api/?name=${encodeURIComponent(senderName)}&background=bc13fe&color=fff`;

                    return (
                      <div key={m._id} style={{ display: "flex", justifyContent: isMine ? "flex-end" : "flex-start", alignItems: "flex-end", gap: 8 }}>
                        {!isMine && (
                          <img src={senderAvatar} alt={senderName} style={{ width: 26, height: 26, borderRadius: "50%", objectFit: "cover", flexShrink: 0 }} />
                        )}
                        <div style={{ maxWidth: "65%" }}>
                          {!isMine && (
                            <div style={{ fontSize: "0.65rem", color: "var(--outline)", fontFamily: "var(--font-data)", marginBottom: 3, paddingLeft: 2 }}>
                              {senderName}
                            </div>
                          )}
                          <div style={{
                            padding: "9px 14px",
                            borderRadius: isMine ? "12px 12px 4px 12px" : "12px 12px 12px 4px",
                            background: isMine ? "var(--purple)" : "rgba(255,255,255,0.06)",
                            fontSize: "0.875rem", lineHeight: 1.5,
                            opacity: (m as any)._optimistic ? 0.7 : 1,
                          }}>
                            {m.content}
                            <div style={{
                              fontFamily: "var(--font-data)", fontSize: "0.6rem",
                              color: isMine ? "rgba(255,255,255,0.6)" : "var(--outline)",
                              marginTop: 4, display: "flex", justifyContent: "space-between", alignItems: "center", gap: 10
                            }}>
                              <span>{m.createdAt ? timeAgo(m.createdAt) : "sending..."}</span>
                              {isMine && m.createdAt && (
                                <span style={{ color: m.read ? "var(--cyan-glow)" : "rgba(255,255,255,0.4)", fontWeight: 700 }}>
                                  {m.read ? "✓✓ Read" : "✓ Sent"}
                                </span>
                              )}
                            </div>
                          </div>
                        </div>
                        {isMine && (
                          <img
                            src={me?.avatar || `https://ui-avatars.com/api/?name=${encodeURIComponent(me?.name || "Me")}&background=bc13fe&color=fff`}
                            alt="me"
                            style={{ width: 26, height: 26, borderRadius: "50%", objectFit: "cover", flexShrink: 0 }}
                          />
                        )}
                      </div>
                    );
                  })}
                  <div ref={messagesEndRef} />
                </div>

                {/* Input / Message Request Banner */}
                {activePartner.isRequest ? (
                  <div style={{
                    padding: "16px 20px", borderTop: "1px solid rgba(188,19,254,0.08)",
                    display: "flex", flexDirection: "column", alignItems: "center", gap: 10,
                    background: "rgba(188,19,254,0.02)"
                  }}>
                    <span style={{ fontSize: "0.8rem", color: "var(--outline)", textAlign: "center" }}>
                      Accept message request from <strong style={{ color: "var(--purple-glow)" }}>{activePartner.name}</strong> to reply.
                    </span>
                    <div style={{ display: "flex", gap: 12 }}>
                      <button onClick={() => handleAcceptChat(activePartner._id)} className="btn-primary btn-sm">
                        Accept Request
                      </button>
                      <button onClick={() => handleHideChat(activePartner._id)} className="btn-ghost btn-sm" style={{ color: "#f87171", borderColor: "rgba(248,113,113,0.3)" }}>
                        Hide Chat
                      </button>
                    </div>
                  </div>
                ) : activePartner.isBlocked ? (
                  <div style={{
                    padding: "16px 20px", borderTop: "1px solid rgba(188,19,254,0.08)",
                    display: "flex", justifyContent: "center", background: "rgba(248,113,113,0.02)"
                  }}>
                    <span style={{ fontSize: "0.85rem", color: "#f87171", fontFamily: "var(--font-headline)", fontWeight: 700 }}>
                      ⚠️ You have blocked this user. Unblock them in the header to chat.
                    </span>
                  </div>
                ) : (
                  <div style={{ padding: "12px 18px", borderTop: "1px solid rgba(188,19,254,0.08)", display: "flex", gap: 10 }}>
                    <input
                      value={msgInput}
                      onChange={e => setMsgInput(e.target.value)}
                      onKeyDown={e => e.key === "Enter" && !e.shiftKey && sendMessage()}
                      placeholder={`Message ${activePartner.name}...`}
                      style={{
                        flex: 1, background: "rgba(255,255,255,0.04)",
                        border: "1px solid rgba(255,255,255,0.08)", borderRadius: 8,
                        padding: "9px 14px", color: "#e2e2e2",
                        fontFamily: "var(--font-body)", fontSize: "0.875rem", outline: "none",
                      }}
                      onFocus={e => (e.target.style.borderColor = "rgba(188,19,254,0.3)")}
                      onBlur={e => (e.target.style.borderColor = "rgba(255,255,255,0.08)")}
                    />
                    <button
                      onClick={sendMessage}
                      disabled={!msgInput.trim() || sendingMsg}
                      className="btn-primary btn-sm"
                      style={{ opacity: (!msgInput.trim() || sendingMsg) ? 0.5 : 1 }}
                    >
                      {sendingMsg ? <Loader2 size={14} style={{ animation: "spin 1s linear infinite" }} /> : <Send size={14} />}
                    </button>
                  </div>
                )}
              </>
            )}
          </div>
        </div>
      </div>
    </AppLayout>
  );
}
