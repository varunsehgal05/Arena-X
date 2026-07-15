"use client";
import AppLayout from "@/components/layout/AppLayout";
import { motion, AnimatePresence } from "motion/react";
import { MessageSquare, Send, Search, Plus, X, Users, Shield, Loader2, Copy, LogOut, ShieldAlert, MoreVertical, Ban, EyeOff, Trash2 } from "lucide-react";
import Link from "next/link";
import { api } from "@/lib/api";
import { useState, useEffect, useRef, useCallback } from "react";
import { db } from "@/lib/firebase";
import { 
  collection, 
  addDoc, 
  query, 
  where, 
  orderBy, 
  onSnapshot, 
  getDocs, 
  updateDoc, 
  deleteDoc,
  limit, 
  serverTimestamp 
} from "firebase/firestore";
import {
  staggerContainerVariants,
  staggerItemVariants,
  cardHover,
  cardTap,
  fadeUpVariants
} from "@/lib/animations";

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
  const myId = me?._id || me?.id;
  const [currentUser, setCurrentUser] = useState<any>(null);

  useEffect(() => {
    api.auth.getProfile().then(res => {
      setCurrentUser(res?.user ?? res);
    }).catch(() => {});
  }, []);

  const isVerified = currentUser 
    ? (currentUser.isEmailVerified && currentUser.isPhoneVerified)
    : (me?.isEmailVerified && me?.isPhoneVerified);

  const [safetyWarning, setSafetyWarning] = useState<{
    show: boolean;
    type: string;
    warningNumber: number;
    isBanned: boolean;
    message: string;
  } | null>(null);

  // Tabs
  const [sidebarTab, setSidebarTab] = useState<"dms" | "groups">("dms");
  const [chatTab, setChatTab] = useState<"all" | "requests">("all");

  // DMs States
  const [partners, setPartners] = useState<any[]>([]);
  const [activePartner, setActivePartner] = useState<any>(null);
  const [messages, setMessages] = useState<any[]>([]);
  const [msgInput, setMsgInput] = useState("");
  const [sendingMsg, setSendingMsg] = useState(false);
  const [partnersLoading, setPartnersLoading] = useState(true);
  const [msgsLoading, setMsgsLoading] = useState(false);

  // Group Chats States
  const [groups, setGroups] = useState<any[]>([]);
  const [activeGroup, setActiveGroup] = useState<any>(null);
  const [groupMessages, setGroupMessages] = useState<any[]>([]);
  const [groupMsgInput, setGroupMsgInput] = useState("");
  const [sendingGroupMsg, setSendingGroupMsg] = useState(false);
  const [groupsLoading, setGroupsLoading] = useState(true);
  const [groupMsgsLoading, setGroupMsgsLoading] = useState(false);

  // Create Group Modal
  const [createGroupOpen, setCreateGroupOpen] = useState(false);
  const [newGroupName, setNewGroupName] = useState("");
  const [creatingGroup, setCreatingGroup] = useState(false);

  // Join Group Modal
  const [joinGroupOpen, setJoinGroupOpen] = useState(false);
  const [joinInviteCode, setJoinInviteCode] = useState("");
  const [joiningGroup, setJoiningGroup] = useState(false);

  // New chat search
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [searchResults, setSearchResults] = useState<any[]>([]);
  const [searchLoading, setSearchLoading] = useState(false);
  const [optionsOpen, setOptionsOpen] = useState(false);

  useEffect(() => {
    setOptionsOpen(false);
  }, [activePartner, activeGroup]);

  const messagesEndRef = useRef<HTMLDivElement>(null);

  // ─── Fetch DM partners ────────────────────────────────────────────────────
  const fetchPartners = useCallback(async () => {
    try {
      const data = await api.messages.getChannels();
      setPartners(Array.isArray(data) ? data : []);
    } catch {}
    setPartnersLoading(false);
  }, []);

  // ─── Fetch Group Chats ───────────────────────────────────────────────────
  const fetchGroups = useCallback(async () => {
    try {
      const data = await api.groups.getAll();
      setGroups(Array.isArray(data) ? data : []);
    } catch {}
    setGroupsLoading(false);
  }, []);

  // ─── Initial load ─────────────────────────────────────────────────────────
  useEffect(() => {
    fetchPartners();
    fetchGroups();
  }, [fetchPartners, fetchGroups]);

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

  // ─── Group Handlers ───────────────────────────────────────────────────────
  const handleCreateGroup = async () => {
    if (!newGroupName.trim()) return;
    setCreatingGroup(true);
    try {
      const res = await api.groups.create(newGroupName.trim());
      setNewGroupName("");
      setCreateGroupOpen(false);
      await fetchGroups();
      setActiveGroup(res.group);
      setSidebarTab("groups");
    } catch (err: any) {
      alert(err.message || "Failed to create group");
    }
    setCreatingGroup(false);
  };

  const handleJoinGroup = async () => {
    if (!joinInviteCode.trim()) return;
    setJoiningGroup(true);
    try {
      const res = await api.groups.join(joinInviteCode.trim().toUpperCase());
      setJoinInviteCode("");
      setJoinGroupOpen(false);
      await fetchGroups();
      setActiveGroup(res.group);
      setSidebarTab("groups");
    } catch (err: any) {
      alert(err.message || "Failed to join group. Check invite code.");
    }
    setJoiningGroup(false);
  };

  const handleLeaveGroup = async (groupId: string) => {
    if (!confirm("Are you sure you want to leave this group chat?")) return;
    try {
      await api.groups.leave(groupId);
      setActiveGroup(null);
      await fetchGroups();
    } catch (err: any) {
      alert(err.message || "Failed to leave group");
    }
  };

  // ─── Firestore DM Snapshot Listener ───
  useEffect(() => {
    if (!myId || !activePartner || sidebarTab !== "dms") return;

    setMsgsLoading(true);
    const chatId = [myId, activePartner._id].sort().join("_");

    const q = query(
      collection(db, "dms"),
      where("chatId", "==", chatId),
      orderBy("createdAt", "asc")
    );

    const unsubscribe = onSnapshot(q, (snapshot) => {
      const msgs = snapshot.docs.map(doc => {
        const data = doc.data();
        return {
          _id: doc.id,
          sender: { _id: data.senderId },
          content: data.content,
          read: data.read,
          createdAt: data.createdAt?.toDate ? data.createdAt.toDate().toISOString() : new Date().toISOString()
        };
      });
      setMessages(msgs);
      setMsgsLoading(false);
    }, (err) => {
      console.error("Firestore snapshot error:", err);
      setMsgsLoading(false);
    });

    const markAsRead = async () => {
      try {
        const qUnread = query(
          collection(db, "dms"),
          where("chatId", "==", chatId),
          where("recipientId", "==", myId),
          where("read", "==", false)
        );
        const unreadSnap = await getDocs(qUnread);
        unreadSnap.forEach(async (docRef) => {
          await updateDoc(docRef.ref, { read: true });
        });
      } catch (err) {
        console.warn("Failed to mark messages as read:", err);
      }
    };
    markAsRead();

    return () => unsubscribe();
  }, [myId, activePartner, sidebarTab]);

  // ─── Real-time incoming DMs listener to update partners list ───
  useEffect(() => {
    if (!myId) return;

    const qIncoming = query(
      collection(db, "dms"),
      where("recipientId", "==", myId),
      orderBy("createdAt", "desc"),
      limit(20)
    );

    const unsubscribe = onSnapshot(qIncoming, async (snapshot) => {
      const newSenderIds = new Set<string>();
      snapshot.docs.forEach(doc => {
        const data = doc.data();
        if (data.senderId && data.senderId !== myId) {
          newSenderIds.add(data.senderId);
        }
      });

      if (newSenderIds.size > 0) {
        let updated = false;
        const currentPartners = [...partners];
        for (const senderId of newSenderIds) {
          if (!currentPartners.some(p => p._id === senderId)) {
            try {
              const profile = await api.users.getById(senderId);
              if (profile && !currentPartners.some(p => p._id === senderId)) {
                currentPartners.unshift({
                  ...profile,
                  isAccepted: true,
                  isRequest: false
                });
                updated = true;
              }
            } catch (err) {
              console.warn("Failed to fetch incoming user profile:", err);
            }
          }
        }
        if (updated) {
          setPartners(currentPartners);
        }
      }
    });

    return () => unsubscribe();
  }, [myId, partners]);

  // ─── Real-time Group Messages Listener ───
  useEffect(() => {
    if (!myId || !activeGroup || sidebarTab !== "groups") return;

    setGroupMsgsLoading(true);

    const q = query(
      collection(db, "group_messages"),
      where("groupId", "==", activeGroup._id),
      orderBy("createdAt", "asc")
    );

    const unsubscribe = onSnapshot(q, (snapshot) => {
      const msgs = snapshot.docs.map(doc => {
        const data = doc.data();
        return {
          _id: doc.id,
          sender: { 
            _id: data.senderId,
            name: data.senderName,
            avatar: data.senderAvatar,
            role: data.senderRole
          },
          content: data.content,
          createdAt: data.createdAt?.toDate ? data.createdAt.toDate().toISOString() : new Date().toISOString()
        };
      });
      setGroupMessages(msgs);
      setGroupMsgsLoading(false);
    }, (err) => {
      console.error("Firestore group snapshot error:", err);
      setGroupMsgsLoading(false);
    });

    return () => unsubscribe();
  }, [myId, activeGroup, sidebarTab]);

  // ─── Scroll to bottom ─────────────────────────────────────────────────────
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, groupMessages]);

  // ─── Send message ─────────────────────────────────────────────────────────
  const sendMessage = async () => {
    if (!msgInput.trim() || !activePartner || sendingMsg) return;
    const content = msgInput.trim();
    setMsgInput("");
    setSendingMsg(true);

    try {
      const chatId = [myId, activePartner._id].sort().join("_");
      const docRef = await addDoc(collection(db, "dms"), {
        chatId,
        senderId: myId,
        recipientId: activePartner._id,
        content,
        createdAt: serverTimestamp(),
        read: false
      });
      // Sync in background to MongoDB
      api.messages.send({
        recipientId: activePartner._id,
        channel: "dm",
        content,
      }).catch(async (err) => {
        // Delete message from Firestore if validation fails
        try {
          await deleteDoc(docRef);
        } catch (dbErr) {
          console.error("Failed to delete safety violation from Firestore:", dbErr);
        }

        if (err.violation) {
          setSafetyWarning({
            show: true,
            type: err.violation.type,
            warningNumber: err.violation.warningNumber,
            isBanned: err.violation.isBanned,
            message: err.message
          });
        }
      });
      fetchPartners();
    } catch (err: any) {
      alert(err.message || "Failed to send message");
    }
    setSendingMsg(false);
  };

  const sendGroupMessage = async () => {
    if (!groupMsgInput.trim() || !activeGroup || sendingGroupMsg) return;
    const content = groupMsgInput.trim();
    setGroupMsgInput("");
    setSendingGroupMsg(true);

    try {
      const docRef = await addDoc(collection(db, "group_messages"), {
        groupId: activeGroup._id,
        senderId: myId,
        senderName: me?.name || "Player",
        senderAvatar: me?.avatar || "",
        senderRole: me?.role || "player",
        content,
        createdAt: serverTimestamp()
      });
      // Sync in background to MongoDB
      api.groups.sendMessage(activeGroup._id, content).catch(async (err) => {
        // Delete message from Firestore if validation fails
        try {
          await deleteDoc(docRef);
        } catch (dbErr) {
          console.error("Failed to delete safety violation from Firestore:", dbErr);
        }

        if (err.violation) {
          setSafetyWarning({
            show: true,
            type: err.violation.type,
            warningNumber: err.violation.warningNumber,
            isBanned: err.violation.isBanned,
            message: err.message
          });
        }
      });
      fetchGroups();
    } catch (err: any) {
      alert(err.message || "Failed to send message");
    }
    setSendingGroupMsg(false);
  };

  // ─── Search users ─────────────────────────────────────────────────────────
  useEffect(() => {
    if (!searchQuery.trim()) { setSearchResults([]); return; }
    setSearchLoading(true);
    const t = setTimeout(async () => {
      try {
        const data = await api.users.search(searchQuery, 10);
        setSearchResults((Array.isArray(data) ? data : []).filter((u: any) => u._id !== myId));
      } catch {}
      setSearchLoading(false);
    }, 300);
    return () => clearTimeout(t);
  }, [searchQuery, myId]);

  const startChatWith = (user: any) => {
    setActivePartner(user);
    setSidebarTab("dms");
    setSearchOpen(false);
    setSearchQuery("");
    setSearchResults([]);
    setPartners(prev => {
      if (prev.find(p => p._id === user._id)) return prev;
      return [user, ...prev];
    });
  };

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
        {/* Top Header Section */}
        <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} style={{ marginBottom: 20, display: "flex", justifyContent: "space-between", alignItems: "center" }}>
          <div>
            <h1 className="headline-lg" style={{ margin: 0, fontSize: "1.8rem" }}>Communications</h1>
            <p style={{ margin: "4px 0 0", color: "var(--outline)", fontSize: "0.8rem", fontFamily: "var(--font-data)" }}>
              Direct messaging and Group chats
            </p>
          </div>
          <div style={{ display: "flex", gap: 10 }}>
            <button
              onClick={() => {
                if (!isVerified) {
                  alert("Verification Required: You must verify both your email and mobile number in your Profile before using the chat system.");
                  return;
                }
                if (sidebarTab === "groups") setCreateGroupOpen(true);
                else setSearchOpen(true);
              }}
              className="btn-primary btn-sm"
              style={{ display: "flex", alignItems: "center", gap: 6 }}
            >
              <Plus size={14} /> {sidebarTab === "groups" ? "Create Group" : "New Message"}
            </button>
            {sidebarTab === "groups" && (
              <button
                onClick={() => {
                  if (!isVerified) {
                    alert("Verification Required: You must verify both your email and mobile number in your Profile before using the chat system.");
                    return;
                  }
                  setJoinInviteCode("");
                  setJoinGroupOpen(true);
                }}
                className="btn-ghost btn-sm"
                style={{ borderColor: "rgba(0,238,252,0.3)", color: "var(--cyan-glow)" }}
              >
                Join with Invite Code
              </button>
            )}
          </div>
        </motion.div>

        {/* Create Group Modal */}
        <AnimatePresence>
          {createGroupOpen && (
            <>
              <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={() => setCreateGroupOpen(false)} style={{ position: "fixed", inset: 0, background: "rgba(0,0,0,0.6)", zIndex: 200 }} />
              <motion.div initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.95 }} style={{
                position: "fixed", top: "30%", left: "50%", transform: "translate(-50%, -50%)",
                width: 380, background: "#14161a", border: "1px solid rgba(188,19,254,0.3)",
                borderRadius: 14, padding: 24, zIndex: 201, boxShadow: "0 20px 60px rgba(0,0,0,0.8)"
              }}>
                <h3 style={{ margin: "0 0 16px", color: "#e2e2e2", fontFamily: "var(--font-headline)" }}>Create New Group Chat</h3>
                <input
                  autoFocus
                  value={newGroupName}
                  onChange={e => setNewGroupName(e.target.value)}
                  placeholder="Enter group name..."
                  style={{
                    width: "100%", background: "var(--surface-dim)", border: "1px solid rgba(188,19,254,0.2)",
                    borderRadius: 8, padding: "10px 12px", color: "#e2e2e2", fontSize: "0.875rem", outline: "none", boxSizing: "border-box", marginBottom: 16
                  }}
                />
                <div style={{ display: "flex", gap: 10, justifyContent: "flex-end" }}>
                  <button onClick={() => setCreateGroupOpen(false)} className="btn-ghost btn-sm">Cancel</button>
                  <button onClick={handleCreateGroup} disabled={creatingGroup || !newGroupName.trim()} className="btn-primary btn-sm">
                    {creatingGroup ? "Creating..." : "Create Group"}
                  </button>
                </div>
              </motion.div>
            </>
          )}
        </AnimatePresence>

        {/* Join Group Modal */}
        <AnimatePresence>
          {joinGroupOpen && (
            <>
              <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={() => setJoinGroupOpen(false)} style={{ position: "fixed", inset: 0, background: "rgba(0,0,0,0.6)", zIndex: 200 }} />
              <motion.div initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.95 }} style={{
                position: "fixed", top: "30%", left: "50%", transform: "translate(-50%, -50%)",
                width: 380, background: "#14161a", border: "1px solid rgba(0,238,252,0.3)",
                borderRadius: 14, padding: 24, zIndex: 201, boxShadow: "0 20px 60px rgba(0,0,0,0.8)"
              }}>
                <h3 style={{ margin: "0 0 16px", color: "#e2e2e2", fontFamily: "var(--font-headline)" }}>Join Group Chat</h3>
                <input
                  autoFocus
                  value={joinInviteCode}
                  onChange={e => setJoinInviteCode(e.target.value)}
                  placeholder="Enter 6-character invite code (e.g. AB12CD)..."
                  style={{
                    width: "100%", background: "var(--surface-dim)", border: "1px solid rgba(0,238,252,0.2)",
                    borderRadius: 8, padding: "10px 12px", color: "#e2e2e2", fontSize: "0.875rem", outline: "none", boxSizing: "border-box", marginBottom: 16
                  }}
                />
                <div style={{ display: "flex", gap: 10, justifyContent: "flex-end" }}>
                  <button onClick={() => setJoinGroupOpen(false)} className="btn-ghost btn-sm">Cancel</button>
                  <button onClick={handleJoinGroup} disabled={joiningGroup || !joinInviteCode.trim()} className="btn-primary btn-sm" style={{ background: "var(--cyan-glow)", color: "#000" }}>
                    {joiningGroup ? "Joining..." : "Join Group"}
                  </button>
                </div>
              </motion.div>
            </>
          )}
        </AnimatePresence>

        {/* New Chat Search Modal */}
        <AnimatePresence>
          {searchOpen && (
            <>
              <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={() => { setSearchOpen(false); setSearchQuery(""); }} style={{ position: "fixed", inset: 0, background: "rgba(0,0,0,0.6)", zIndex: 200 }} />
              <motion.div initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.95 }} style={{
                position: "fixed", top: "20%", left: "50%", transform: "translateX(-50%)",
                width: 420, background: "#14161a", border: "1px solid rgba(188,19,254,0.3)",
                borderRadius: 14, padding: 24, zIndex: 201, boxShadow: "0 20px 60px rgba(0,0,0,0.8)"
              }}>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 16 }}>
                  <h3 style={{ margin: 0, fontFamily: "var(--font-headline)", fontSize: "1rem", color: "#e2e2e2" }}>Start a New Message</h3>
                  <button onClick={() => { setSearchOpen(false); setSearchQuery(""); }} style={{ background: "transparent", border: "none", cursor: "pointer", color: "var(--outline)" }}><X size={18} /></button>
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
                      borderRadius: 8, padding: "10px 12px 10px 34px", color: "#e2e2e2", fontSize: "0.875rem", outline: "none", boxSizing: "border-box"
                    }}
                  />
                  {searchLoading && <Loader2 size={14} style={{ position: "absolute", right: 12, top: "50%", transform: "translateY(-50%)", color: "var(--outline)", animation: "spin 1s linear infinite" }} />}
                </div>
                <div style={{ display: "flex", flexDirection: "column", gap: 6, maxHeight: 280, overflowY: "auto" }}>
                  {searchQuery && searchResults.length === 0 && !searchLoading && <div style={{ textAlign: "center", color: "var(--outline)", fontSize: "0.8rem", padding: 20 }}>No users found for &quot;{searchQuery}&quot;</div>}
                  {!searchQuery && <div style={{ textAlign: "center", color: "var(--outline)", fontSize: "0.75rem", padding: 20 }}>Type a name or username to search all players</div>}
                  {searchResults.map(u => (
                    <button
                      key={u._id}
                      onClick={() => startChatWith(u)}
                      style={{
                        display: "flex", alignItems: "center", gap: 12, padding: "10px 12px",
                        background: "rgba(255,255,255,0.03)", border: "1px solid rgba(255,255,255,0.06)",
                        borderRadius: 8, cursor: "pointer", textAlign: "left", transition: "all 0.2s", width: "100%"
                      }}
                      onMouseEnter={e => (e.currentTarget.style.background = "rgba(188,19,254,0.08)")}
                      onMouseLeave={e => (e.currentTarget.style.background = "rgba(255,255,255,0.03)")}
                    >
                      <img src={u.avatar || `https://ui-avatars.com/api/?name=${encodeURIComponent(u.name)}&background=bc13fe&color=fff`} alt={u.name} style={{ width: 36, height: 36, borderRadius: "50%", objectFit: "cover" }} />
                      <div style={{ flex: 1 }}>
                        <div style={{ fontSize: "0.875rem", fontWeight: 600, color: "#e2e2e2" }}>{u.name}</div>
                        <div style={{ fontSize: "0.7rem", color: "var(--outline)", fontFamily: "var(--font-data)" }}>@{u.username} • {u.tag}</div>
                      </div>
                      <span style={{ fontSize: "0.6rem", fontWeight: 700, padding: "2px 6px", borderRadius: 4, background: `${getRoleColor(u.role)}18`, border: `1px solid ${getRoleColor(u.role)}40`, color: getRoleColor(u.role), fontFamily: "var(--font-data)" }}>{getRoleBadge(u.role)}</span>
                    </button>
                  ))}
                </div>
              </motion.div>
            </>
          )}
        </AnimatePresence>
        {/* Main Communications Console */}
        <div className="glass" style={{ display: "flex", height: 560, overflow: "hidden", borderRadius: 14 }}>
          {/* Left Panel: Sidebar list */}
          <div style={{ width: 280, borderRight: "1px solid rgba(188,19,254,0.1)", display: "flex", flexDirection: "column", flexShrink: 0 }}>
            {/* Tab Selector: DMs vs Groups */}
            <div style={{ display: "flex", background: "rgba(0,0,0,0.2)", borderBottom: "1px solid rgba(188,19,254,0.08)" }}>
              <button
                onClick={() => setSidebarTab("dms")}
                style={{
                  flex: 1, padding: "12px 0", background: "transparent", border: "none",
                  borderBottom: sidebarTab === "dms" ? "2px solid var(--purple)" : "2px solid transparent",
                  color: sidebarTab === "dms" ? "#fff" : "var(--outline)",
                  fontFamily: "var(--font-headline)", fontSize: "0.8rem", fontWeight: 700, cursor: "pointer",
                }}
              >
                Direct Messages
              </button>
              <button
                onClick={() => setSidebarTab("groups")}
                style={{
                  flex: 1, padding: "12px 0", background: "transparent", border: "none",
                  borderBottom: sidebarTab === "groups" ? "2px solid var(--cyan-glow)" : "2px solid transparent",
                  color: sidebarTab === "groups" ? "#fff" : "var(--outline)",
                  fontFamily: "var(--font-headline)", fontSize: "0.8rem", fontWeight: 700, cursor: "pointer",
                }}
              >
                Group Chats
              </button>
            </div>

            {/* Sub Tabs for DMs */}
            {sidebarTab === "dms" && (
              <div style={{ display: "flex", borderBottom: "1px solid rgba(255,255,255,0.06)", padding: "0 10px", margin: "8px 0" }}>
                <button
                  onClick={() => setChatTab("all")}
                  style={{
                    flex: 1, padding: "8px 0", background: "transparent", border: "none",
                    borderBottom: chatTab === "all" ? "2px solid var(--purple)" : "2px solid transparent",
                    color: chatTab === "all" ? "var(--purple-glow)" : "var(--outline)",
                    fontSize: "0.75rem", cursor: "pointer",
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
                    fontSize: "0.75rem", cursor: "pointer",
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
            )}

            {/* List Stream */}
            <div style={{ flex: 1, overflowY: "auto" }}>
              {sidebarTab === "dms" ? (
                <>
                  {partnersLoading && <div style={{ textAlign: "center", padding: 32, color: "var(--outline)", fontSize: "0.8rem" }}><Loader2 size={20} style={{ animation: "spin 1s linear infinite", marginBottom: 8 }} /><br />Loading...</div>}
                  {!partnersLoading && partners.length === 0 && <div style={{ textAlign: "center", padding: 32 }}><MessageSquare size={28} color="var(--outline)" style={{ marginBottom: 10, opacity: 0.5 }} /><p style={{ color: "var(--outline)", fontSize: "0.8rem", margin: 0 }}>No chats yet.</p></div>}
                  <motion.div variants={staggerContainerVariants} initial="hidden" animate="visible" style={{ display: "flex", flexDirection: "column" }}>
                    {partners
                      .filter(p => chatTab === "all" ? (p.isAccepted || p.isRequest) : (p.isRequest || p.isIgnored))
                      .map(p => {
                        const isActive = activePartner?._id === p._id;
                        const displayName = p.name || p.username;
                        const avatar = p.avatar || `https://ui-avatars.com/api/?name=${encodeURIComponent(displayName)}&background=bc13fe&color=fff`;
                        return (
                          <motion.div
                            key={p._id}
                            variants={staggerItemVariants}
                            whileHover={{ background: "rgba(188,19,254,0.05)" }}
                            onClick={() => { setActivePartner(p); setActiveGroup(null); }}
                            style={{
                              padding: "12px 14px", display: "flex", gap: 10, alignItems: "center", cursor: "pointer",
                              background: isActive ? "rgba(188,19,254,0.08)" : "transparent",
                              borderLeft: isActive ? "2px solid var(--purple)" : "2px solid transparent",
                            }}
                          >
                            <img src={avatar} alt={displayName} style={{ width: 38, height: 38, borderRadius: "50%", objectFit: "cover" }} />
                            <div style={{ flex: 1, minWidth: 0 }}>
                              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                                <span style={{ fontWeight: 600, fontSize: "0.85rem", color: "#e2e2e2", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{displayName}</span>
                                {p.isRequest && <span className="badge-purple" style={{ fontSize: "0.55rem", padding: "1px 4px", scale: 0.85 }}>Req</span>}
                              </div>
                              <div style={{ fontSize: "0.7rem", color: "var(--outline)" }}>@{p.username}</div>
                            </div>
                          </motion.div>
                        );
                      })}
                  </motion.div>
                </>
              ) : (
                <>
                  {groupsLoading && <div style={{ textAlign: "center", padding: 32, color: "var(--outline)", fontSize: "0.8rem" }}><Loader2 size={20} style={{ animation: "spin 1s linear infinite", marginBottom: 8 }} /><br />Loading groups...</div>}
                  {!groupsLoading && groups.length === 0 && <div style={{ textAlign: "center", padding: 32 }}><Users size={28} color="var(--outline)" style={{ marginBottom: 10, opacity: 0.5 }} /><p style={{ color: "var(--outline)", fontSize: "0.8rem", margin: 0 }}>No group chats.</p></div>}
                  <motion.div variants={staggerContainerVariants} initial="hidden" animate="visible" style={{ display: "flex", flexDirection: "column" }}>
                    {groups.map(g => {
                      const isActive = activeGroup?._id === g._id;
                      const avatar = `https://ui-avatars.com/api/?name=${encodeURIComponent(g.name)}&background=00eefc&color=000`;
                      return (
                        <motion.div
                          key={g._id}
                          variants={staggerItemVariants}
                          whileHover={{ background: "rgba(0,238,252,0.05)" }}
                          onClick={() => { setActiveGroup(g); setActivePartner(null); }}
                          style={{
                            padding: "12px 14px", display: "flex", gap: 10, alignItems: "center", cursor: "pointer",
                            background: isActive ? "rgba(0,238,252,0.08)" : "transparent",
                            borderLeft: isActive ? "2px solid var(--cyan-glow)" : "2px solid transparent",
                          }}
                        >
                          <img src={avatar} alt={g.name} style={{ width: 38, height: 38, borderRadius: "50%" }} />
                          <div style={{ flex: 1, minWidth: 0 }}>
                            <div style={{ fontWeight: 600, fontSize: "0.85rem", color: "#e2e2e2", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{g.name}</div>
                            <div style={{ fontSize: "0.7rem", color: "var(--outline)" }}>{g.members?.length || 0} members</div>
                          </div>
                        </motion.div>
                      );
                    })}
                  </motion.div>
                </>
              )}
            </div>
          </div>

          {/* Right Panel: Chat Area */}
          <div style={{ flex: 1, display: "flex", flexDirection: "column" }}>
            {sidebarTab === "dms" ? (
              // ─── Direct Messages View ───
              !activePartner ? (
                <div style={{ flex: 1, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", gap: 16 }}>
                  <MessageSquare size={48} color="var(--outline)" style={{ opacity: 0.3 }} />
                  <h3 style={{ margin: "0 0 8px", color: "#e2e2e2", fontSize: "1rem" }}>Select a direct message</h3>
                </div>
              ) : (
                <>
                  {/* Chat Header */}
                  <div style={{ padding: "12px 18px", borderBottom: "1px solid rgba(188,19,254,0.08)", display: "flex", alignItems: "center", gap: 12 }}>
                    <img src={activePartner.avatar || `https://ui-avatars.com/api/?name=${encodeURIComponent(activePartner.name)}&background=bc13fe&color=fff`} alt={activePartner.name} style={{ width: 36, height: 36, borderRadius: "50%", objectFit: "cover" }} />
                    <div style={{ flex: 1 }}>
                      <div style={{ fontWeight: 700, fontSize: "0.9rem", color: "#e2e2e2" }}>{activePartner.name}</div>
                      <div style={{ fontSize: "0.7rem", color: "var(--outline)" }}>@{activePartner.username}</div>
                    </div>
                    {/* WhatsApp-style Options Menu */}
                    <div style={{ position: "relative" }}>
                      <button
                        onClick={() => setOptionsOpen(!optionsOpen)}
                        className="btn-ghost"
                        style={{ padding: 6, borderRadius: "50%", borderColor: "transparent", display: "flex", alignItems: "center", justifyContent: "center", cursor: "pointer" }}
                        title="Chat Options"
                      >
                        <MoreVertical size={18} color="var(--outline)" />
                      </button>
                      
                      {optionsOpen && (
                        <>
                          <div
                            onClick={() => setOptionsOpen(false)}
                            style={{ position: "fixed", inset: 0, zIndex: 90 }}
                          />
                          <div style={{
                            position: "absolute", right: 0, top: "100%", marginTop: 8,
                            background: "#14161a", border: "1px solid rgba(188,19,254,0.2)",
                            borderRadius: 8, padding: "6px 0", width: 180, zIndex: 91,
                            boxShadow: "0 10px 25px rgba(0,0,0,0.5)"
                          }}>
                            <button
                              onClick={() => {
                                setOptionsOpen(false);
                                handleBlockUser(activePartner._id);
                              }}
                              style={{
                                display: "flex", alignItems: "center", gap: 8, width: "100%",
                                padding: "8px 12px", background: "transparent", border: "none",
                                color: activePartner.isBlocked ? "var(--cyan-glow)" : "#f87171",
                                fontSize: "0.8rem", textAlign: "left", cursor: "pointer"
                              }}
                              onMouseEnter={e => (e.currentTarget.style.background = "rgba(255,255,255,0.03)")}
                              onMouseLeave={e => (e.currentTarget.style.background = "transparent")}
                            >
                              <Ban size={14} /> {activePartner.isBlocked ? "Unblock User" : "Block User"}
                            </button>
                            <button
                              onClick={() => {
                                setOptionsOpen(false);
                                handleHideChat(activePartner._id);
                              }}
                              style={{
                                display: "flex", alignItems: "center", gap: 8, width: "100%",
                                padding: "8px 12px", background: "transparent", border: "none",
                                color: "#e2e2e2", fontSize: "0.8rem", textAlign: "left", cursor: "pointer"
                              }}
                              onMouseEnter={e => (e.currentTarget.style.background = "rgba(255,255,255,0.03)")}
                              onMouseLeave={e => (e.currentTarget.style.background = "transparent")}
                            >
                              <EyeOff size={14} /> Hide Chat
                            </button>
                            <div style={{ height: 1, background: "rgba(255,255,255,0.06)", margin: "4px 0" }} />
                            <button
                              onClick={() => {
                                setOptionsOpen(false);
                                handleDeleteConversation(activePartner._id);
                              }}
                              style={{
                                display: "flex", alignItems: "center", gap: 8, width: "100%",
                                padding: "8px 12px", background: "transparent", border: "none",
                                color: "#f87171", fontSize: "0.8rem", textAlign: "left", cursor: "pointer"
                              }}
                              onMouseEnter={e => (e.currentTarget.style.background = "rgba(255,255,255,0.03)")}
                              onMouseLeave={e => (e.currentTarget.style.background = "transparent")}
                            >
                              <Trash2 size={14} /> Delete Chat
                            </button>
                          </div>
                        </>
                      )}
                    </div>
                  </div>

                  {/* Message Stream */}
                  <div style={{ flex: 1, overflowY: "auto", padding: "16px 18px", display: "flex", flexDirection: "column", gap: 10 }}>
                    {msgsLoading && <div style={{ textAlign: "center", padding: 20, color: "var(--outline)" }}>Loading messages...</div>}
                    {messages.map(m => {
                      const senderId = m.sender?._id || m.sender;
                      const isMine = senderId === myId;
                      return (
                        <div key={m._id} style={{ display: "flex", justifyContent: isMine ? "flex-end" : "flex-start", gap: 8 }}>
                          <div style={{
                            maxWidth: "70%",
                            padding: "10px 14px",
                            borderRadius: isMine ? "16px 16px 4px 16px" : "16px 16px 16px 4px",
                            background: isMine ? "linear-gradient(135deg, #a855f7, #7c3aed)" : "rgba(30, 30, 38, 0.85)",
                            border: isMine ? "1px solid rgba(168, 85, 247, 0.4)" : "1px solid rgba(255, 255, 255, 0.08)",
                            color: "#ffffff",
                            fontSize: "0.85rem",
                            boxShadow: isMine ? "0 4px 12px rgba(124, 58, 237, 0.15)" : "0 4px 12px rgba(0, 0, 0, 0.2)"
                          }}>
                            <div style={{ wordBreak: "break-word", lineHeight: 1.4 }}>{m.content}</div>
                            <div style={{
                              fontSize: "0.65rem",
                              color: isMine ? "rgba(255, 255, 255, 0.75)" : "rgba(255, 255, 255, 0.45)",
                              marginTop: 6,
                              display: "flex",
                              gap: 12,
                              justifyContent: "space-between",
                              alignItems: "center"
                            }}>
                              <span>{timeAgo(m.createdAt)}</span>
                              {isMine && (
                                <span style={{ display: "inline-flex", alignItems: "center", gap: 3 }}>
                                  {m.read ? (
                                    <span style={{ color: "#38bdf8", fontWeight: 700 }}>✓✓ Read</span>
                                  ) : (
                                    <span style={{ color: "rgba(255, 255, 255, 0.55)" }}>✓ Sent</span>
                                  )}
                                </span>
                              )}
                            </div>
                          </div>
                        </div>
                      );
                    })}
                    <div ref={messagesEndRef} />
                  </div>

                  {/* Input Block */}
                  {activePartner.isRequest ? (
                    <div style={{ padding: "16px 20px", borderTop: "1px solid rgba(188,19,254,0.08)", display: "flex", flexDirection: "column", alignItems: "center", gap: 10, background: "rgba(188,19,254,0.02)" }}>
                      <span style={{ fontSize: "0.8rem", color: "var(--outline)" }}>Accept chat request to reply.</span>
                      <div style={{ display: "flex", gap: 12 }}>
                        <button onClick={() => handleAcceptChat(activePartner._id)} className="btn-primary btn-sm">Accept Request</button>
                        <button onClick={() => handleHideChat(activePartner._id)} className="btn-ghost btn-sm" style={{ color: "#f87171" }}>Hide Chat</button>
                      </div>
                    </div>
                  ) : !isVerified ? (
                    <div style={{ padding: "16px 20px", borderTop: "1px solid rgba(188,19,254,0.08)", display: "flex", flexDirection: "column", alignItems: "center", gap: 10, background: "rgba(239, 68, 68, 0.02)" }}>
                      <span style={{ fontSize: "0.85rem", color: "#ef4444", display: "flex", alignItems: "center", gap: 8 }}>
                        <ShieldAlert size={14} /> Verification Required: Verify email and phone in your <Link href="/profile" style={{ color: "var(--cyan)", textDecoration: "underline" }}>Profile</Link> to chat.
                      </span>
                    </div>
                  ) : (
                    <div style={{ padding: "12px 18px", borderTop: "1px solid rgba(188,19,254,0.08)", display: "flex", gap: 10 }}>
                      <input value={msgInput} onChange={e => setMsgInput(e.target.value)} onKeyDown={e => e.key === "Enter" && sendMessage()} placeholder={`Message ${activePartner.name}...`} style={{ flex: 1, background: "rgba(255,255,255,0.04)", border: "1px solid rgba(255,255,255,0.08)", borderRadius: 8, padding: "9px 14px", color: "#fff" }} />
                      <button onClick={sendMessage} disabled={!msgInput.trim() || sendingMsg} className="btn-primary btn-sm">{sendingMsg ? "..." : <Send size={14} />}</button>
                    </div>
                  )}
                </>
              )
            ) : (
              // ─── Group Chats View ───
              !activeGroup ? (
                <div style={{ flex: 1, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", gap: 16 }}>
                  <Users size={48} color="var(--outline)" style={{ opacity: 0.3 }} />
                  <h3 style={{ margin: "0 0 8px", color: "#e2e2e2", fontSize: "1rem" }}>Select a group chat</h3>
                  <button onClick={() => setCreateGroupOpen(true)} className="btn-primary btn-sm">Create New Group</button>
                </div>
              ) : (
                <>
                  {/* Group Chat Header */}
                  <div style={{ padding: "12px 18px", borderBottom: "1px solid rgba(0,238,252,0.08)", display: "flex", alignItems: "center", gap: 12 }}>
                    <img src={`https://ui-avatars.com/api/?name=${encodeURIComponent(activeGroup.name)}&background=00eefc&color=000`} alt={activeGroup.name} style={{ width: 36, height: 36, borderRadius: "50%" }} />
                    <div style={{ flex: 1 }}>
                      <div style={{ fontWeight: 700, fontSize: "0.9rem", color: "#e2e2e2" }}>{activeGroup.name}</div>
                      <div style={{ fontSize: "0.7rem", color: "var(--cyan-glow)", fontFamily: "var(--font-data)" }}>
                        Code: <span style={{ fontWeight: 700 }}>{activeGroup.inviteCode}</span>
                        <button onClick={() => { navigator.clipboard.writeText(activeGroup.inviteCode); alert("Invite code copied!"); }} style={{ background: "transparent", border: "none", cursor: "pointer", marginLeft: 6, color: "var(--outline)" }} title="Copy invite code"><Copy size={10} /></button>
                      </div>
                    </div>
                    {/* Leave Group Action */}
                    <button onClick={() => handleLeaveGroup(activeGroup._id)} className="btn-ghost btn-sm" style={{ padding: 6, borderColor: "rgba(248,113,113,0.3)", color: "#f87171" }} title="Leave Group"><LogOut size={14} /></button>
                  </div>

                  {/* Group Message Stream */}
                  <div style={{ flex: 1, overflowY: "auto", padding: "16px 18px", display: "flex", flexDirection: "column", gap: 10 }}>
                    {groupMsgsLoading && <div style={{ textAlign: "center", padding: 20, color: "var(--outline)" }}>Loading group messages...</div>}
                    {groupMessages.map(m => {
                      const senderId = m.sender?._id || m.sender;
                      const isMine = senderId === myId;
                      const senderName = m.sender?.name || "Player";
                      const role = m.sender?.role || "player";
                      const isSystem = !m.sender; // message with no sender is a system announcement

                      if (isSystem) {
                        return (
                          <div key={m._id} style={{ textAlign: "center", margin: "8px 0" }}>
                            <span style={{ fontSize: "0.75rem", color: "var(--outline)", background: "rgba(255,255,255,0.03)", padding: "4px 10px", borderRadius: 8 }}>{m.content}</span>
                          </div>
                        );
                      }

                      return (
                        <div key={m._id} style={{ display: "flex", justifyContent: isMine ? "flex-end" : "flex-start", gap: 8 }}>
                          <div style={{
                            maxWidth: "70%",
                            padding: "10px 14px",
                            borderRadius: isMine ? "16px 16px 4px 16px" : "16px 16px 16px 4px",
                            background: isMine ? "linear-gradient(135deg, #06b6d4, #0891b2)" : "rgba(30, 30, 38, 0.85)",
                            border: isMine ? "1px solid rgba(6, 182, 212, 0.4)" : "1px solid rgba(255, 255, 255, 0.08)",
                            color: "#ffffff",
                            fontSize: "0.85rem",
                            boxShadow: isMine ? "0 4px 12px rgba(6, 182, 212, 0.15)" : "0 4px 12px rgba(0, 0, 0, 0.2)"
                          }}>
                            {!isMine && (
                              <div style={{ display: "flex", alignItems: "center", gap: 6, marginBottom: 6 }}>
                                <span style={{ fontWeight: 700, fontSize: "0.75rem", color: "var(--cyan-glow)" }}>{senderName}</span>
                                <span style={{ fontSize: "0.55rem", fontWeight: 700, padding: "1px 4px", borderRadius: 3, background: `${getRoleColor(role)}18`, color: getRoleColor(role) }}>{getRoleBadge(role)}</span>
                              </div>
                            )}
                            <div style={{ wordBreak: "break-word", lineHeight: 1.4 }}>{m.content}</div>
                            <div style={{
                              fontSize: "0.65rem",
                              color: isMine ? "rgba(255, 255, 255, 0.75)" : "rgba(255, 255, 255, 0.45)",
                              marginTop: 6
                            }}>
                              {timeAgo(m.createdAt)}
                            </div>
                          </div>
                        </div>
                      );
                    })}
                    <div ref={messagesEndRef} />
                  </div>

                  {/* Group Input Block */}
                  {!isVerified ? (
                    <div style={{ padding: "16px 20px", borderTop: "1px solid rgba(0,238,252,0.08)", display: "flex", flexDirection: "column", alignItems: "center", gap: 10, background: "rgba(239, 68, 68, 0.02)" }}>
                      <span style={{ fontSize: "0.85rem", color: "#ef4444", display: "flex", alignItems: "center", gap: 8 }}>
                        <ShieldAlert size={14} /> Verification Required: Verify email and phone in your <Link href="/profile" style={{ color: "var(--cyan)", textDecoration: "underline" }}>Profile</Link> to chat.
                      </span>
                    </div>
                  ) : (
                    <div style={{ padding: "12px 18px", borderTop: "1px solid rgba(0,238,252,0.08)", display: "flex", gap: 10 }}>
                      <input value={groupMsgInput} onChange={e => setGroupMsgInput(e.target.value)} onKeyDown={e => e.key === "Enter" && sendGroupMessage()} placeholder={`Message in ${activeGroup.name}...`} style={{ flex: 1, background: "rgba(255,255,255,0.04)", border: "1px solid rgba(255,255,255,0.08)", borderRadius: 8, padding: "9px 14px", color: "#fff" }} />
                      <button onClick={sendGroupMessage} disabled={!groupMsgInput.trim() || sendingGroupMsg} className="btn-primary btn-sm" style={{ background: "var(--cyan-glow)", color: "#000" }}>{sendingGroupMsg ? "..." : <Send size={14} />}</button>
                    </div>
                  )}
                </>
              )
            )}
          </div>
        </div>

        {/* Safety Violation Warning / Ban Modal */}
        <AnimatePresence>
          {safetyWarning?.show && (
            <>
              <motion.div 
                initial={{ opacity: 0 }} 
                animate={{ opacity: 1 }} 
                exit={{ opacity: 0 }} 
                onClick={() => setSafetyWarning(null)} 
                style={{ position: "fixed", inset: 0, background: "rgba(0,0,0,0.8)", zIndex: 300, backdropFilter: "blur(4px)" }} 
              />
              <motion.div 
                initial={{ opacity: 0, scale: 0.9, y: 20 }} 
                animate={{ opacity: 1, scale: 1, y: 0 }} 
                exit={{ opacity: 0, scale: 0.9, y: 20 }} 
                style={{
                  position: "fixed", top: "50%", left: "50%", transform: "translate(-50%, -50%)",
                  width: 420, background: "#1c0a1a", border: "2px solid #ef4444",
                  borderRadius: 16, padding: 24, zIndex: 301, boxShadow: "0 0 40px rgba(239,68,68,0.25)",
                  textAlign: "center"
                }}
              >
                <div style={{ display: "flex", justifyContent: "center", marginBottom: 16 }}>
                  <ShieldAlert size={48} color="#ef4444" className="animate-pulse" />
                </div>
                <h3 style={{ margin: "0 0 8px", color: "#fff", fontFamily: "var(--font-headline)", fontSize: "1.25rem", textTransform: "uppercase", letterSpacing: "0.05em" }}>
                  {safetyWarning.isBanned ? "ACCOUNT BANNED" : "SAFETY VIOLATION WARNING"}
                </h3>
                <p style={{ color: "#ef4444", fontSize: "0.85rem", fontWeight: 700, margin: "0 0 16px" }}>
                  {safetyWarning.isBanned 
                    ? `3 strikes reached. Your account has been suspended.`
                    : `STRIKE ${safetyWarning.warningNumber} OF 3`
                  }
                </p>
                <div style={{ background: "rgba(0,0,0,0.3)", borderRadius: 8, padding: 12, marginBottom: 20, border: "1px solid rgba(239,68,68,0.15)" }}>
                  <p style={{ color: "var(--outline)", fontSize: "0.85rem", margin: 0, textAlign: "left", lineHeight: 1.4 }}>
                    {safetyWarning.message}
                  </p>
                </div>
                <button 
                  onClick={() => {
                    setSafetyWarning(null);
                    if (safetyWarning.isBanned) {
                      localStorage.clear();
                      window.location.href = "/auth/login";
                    }
                  }} 
                  className="btn-primary btn-sm" 
                  style={{ background: "#ef4444", color: "#fff", border: "none", width: "100%" }}
                >
                  {safetyWarning.isBanned ? "Exit to Login" : "I Understand"}
                </button>
              </motion.div>
            </>
          )}
        </AnimatePresence>
      </div>
    </AppLayout>
  );
}
