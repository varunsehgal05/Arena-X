"use client";
import AppLayout from "@/components/layout/AppLayout";
import { motion, AnimatePresence } from "motion/react";
import { MessageSquare, Send, Search, Plus, X, Users, Shield, Loader2, Copy, LogOut, ShieldAlert, MoreVertical, Ban, EyeOff, Trash2, Phone, PhoneOff, Video, Mic, MicOff, Volume2, VolumeX, PhoneCall, UserPlus, Eye } from "lucide-react";
import Link from "next/link";
import { api } from "@/lib/api";
import MentionToken from "@/components/chat/MentionToken";
import { useState, useEffect, useRef, useCallback } from "react";
import {
  staggerContainerVariants,
  staggerItemVariants,
  cardHover,
  cardTap,
  fadeUpVariants
} from "@/lib/animations";
import { getCachedMessages, setCachedMessages, clearCachedMessages } from "@/lib/chatCache";
import { patchCacheWithIncomingMessage } from "@/lib/chatCacheSync";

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
    }).catch(() => { });
  }, []);

  const isVerified = currentUser
    ? (currentUser.isEmailVerified)
    : (me?.isEmailVerified);

  const [safetyWarning, setSafetyWarning] = useState<{
    show: boolean;
    type: string;
    warningNumber: number;
    isBanned: boolean;
    message: string;
  } | null>(null);

  // Tabs
  const [sidebarTab, setSidebarTab] = useState<"dms" | "groups" | "global" | "offers">("dms");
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

  // Global Chat States
  const [activeGlobalSlot, setActiveGlobalSlot] = useState<string>("general");
  const [globalMessages, setGlobalMessages] = useState<any[]>([]);
  const [globalMsgInput, setGlobalMsgInput] = useState("");
  const [globalMsgsLoading, setGlobalMsgsLoading] = useState(false);
  const [sendingGlobalMsg, setSendingGlobalMsg] = useState(false);

  // Offers States
  const [offers, setOffers] = useState<any[]>([]);
  const [offersLoading, setOffersLoading] = useState(false);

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

  // Call System States
  const [callState, setCallState] = useState<"idle" | "calling" | "incoming" | "active">("idle");
  const [callType, setCallType] = useState<"voice" | "video">("voice");
  const [callId, setCallId] = useState<string | null>(null);
  const [callPartner, setCallPartner] = useState<any>(null);
  const [callDuration, setCallDuration] = useState(0);
  const [activeGroupCall, setActiveGroupCall] = useState<any>(null);
  const [callMuted, setCallMuted] = useState(false);
  const [callSpeaker, setCallSpeaker] = useState(true);
  const [addUserModalOpen, setAddUserModalOpen] = useState(false);
  const [addUserSearchQuery, setAddUserSearchQuery] = useState("");
  const [addUserSearchResults, setAddUserSearchResults] = useState<any[]>([]);
  const [addUserSearchLoading, setAddUserSearchLoading] = useState(false);

  // @ Mention states
  const [mentionQuery, setMentionQuery] = useState<string | null>(null);
  const [mentionTarget, setMentionTarget] = useState<"dm" | "group" | "global" | null>(null);
  const [mentionSearchResults, setMentionSearchResults] = useState<any[]>([]);

  useEffect(() => {
    if (mentionQuery === null || mentionQuery.length === 0) {
      setMentionSearchResults([]);
      return;
    }
    const timer = setTimeout(() => {
      api.users.search(mentionQuery, 6).then(res => {
        setMentionSearchResults(res || []);
      }).catch(() => setMentionSearchResults([]));
    }, 300);
    return () => clearTimeout(timer);
  }, [mentionQuery]);

  // Group Invite Modal
  const [inviteGroupModalOpen, setInviteGroupModalOpen] = useState(false);
  const [addingMemberId, setAddingMemberId] = useState<string | null>(null);

  // Helper for deduplicating messages
  const deduplicateMessages = useCallback((arr: any[]) => {
    if (!Array.isArray(arr)) return [];
    const seen = new Set();
    const result: any[] = [];
    for (const m of arr) {
      if (!m) continue;
      const id = m._id || m.id || `${m.createdAt}-${m.content}`;
      if (!seen.has(id)) {
        seen.add(id);
        result.push(m);
      }
    }
    return result;
  }, []);

  // Helper for rendering messages with highlighted @mentions
  const renderMessageText = (text: string) => {
    if (!text) return null;
    const tokens = text.split(/(\s+)/);
    return tokens.map((token, idx) => {
      if (token.startsWith("@") && token.length > 1) {
        return <MentionToken key={idx} token={token} />;
      }
      return token;
    });
  };

  // Helper for computing mention suggestions
  const getMentionSuggestions = () => mentionSearchResults;

  const handleSelectMention = (userObj: any) => {
    const handleName = userObj.username || userObj.name || "user";
    if (mentionTarget === "dm") {
      setMsgInput(prev => prev.replace(/@[^\s]*$/, `@${handleName} `));
    } else if (mentionTarget === "group") {
      setGroupMsgInput(prev => prev.replace(/@[^\s]*$/, `@${handleName} `));
    } else if (mentionTarget === "global") {
      setGlobalMsgInput(prev => prev.replace(/@[^\s]*$/, `@${handleName} `));
    }
    setMentionQuery(null);
    setMentionTarget(null);
  };

  const checkMentionTrigger = (val: string, target: "dm" | "group" | "global") => {
    const match = val.match(/@([a-zA-Z0-9_-]*)$/);
    if (match) {
      setMentionQuery(match[1]);
      setMentionTarget(target);
    } else {
      if (mentionTarget === target) {
        setMentionQuery(null);
        setMentionTarget(null);
      }
    }
  };

  const handleAddMemberToGroup = async (userToAdd: any) => {
    if (!activeGroup || addingMemberId) return;
    setAddingMemberId(userToAdd._id || userToAdd.id);
    try {
      const res = await api.groups.addMember(activeGroup._id, userToAdd._id || userToAdd.id);
      if (res && res.group) {
        setActiveGroup(res.group);
        setGroups(prev => prev.map(g => g._id === res.group._id ? res.group : g));
        alert(`${userToAdd.name} added to group!`);
      }
    } catch (e: any) {
      alert(e.message || "Failed to add member");
    } finally {
      setAddingMemberId(null);
    }
  };

  useEffect(() => {
    let timer: any = null;
    if (callState === "active" || activeGroupCall) {
      timer = setInterval(() => {
        setCallDuration(prev => prev + 1);
      }, 1000);
    } else {
      setCallDuration(0);
    }
    return () => clearInterval(timer);
  }, [callState, activeGroupCall]);

  const formatDuration = (seconds: number) => {
    const mm = Math.floor(seconds / 60).toString().padStart(2, "0");
    const ss = (seconds % 60).toString().padStart(2, "0");
    return `${mm}:${ss}`;
  };

  useEffect(() => {
    setOptionsOpen(false);
  }, [activePartner, activeGroup]);

  const messagesEndRef = useRef<HTMLDivElement>(null);

  // ─── Fetch DM partners ────────────────────────────────────────────────────
  const fetchPartners = useCallback(async () => {
    try {
      const data = await api.messages.getChannels();
      setPartners(Array.isArray(data) ? data : []);
    } catch { }
    setPartnersLoading(false);
  }, []);

  // ─── Fetch Group Chats ───────────────────────────────────────────────────
  const fetchGroups = useCallback(async () => {
    try {
      const data = await api.groups.getAll();
      setGroups(Array.isArray(data) ? data : []);
    } catch { }
    setGroupsLoading(false);
  }, []);

  // ─── Initial load ─────────────────────────────────────────────────────────
  useEffect(() => {
    fetchPartners();
    fetchGroups();

    if (currentUser?.isCreator) {
      api.creatorOffers.getAll().then(res => {
        if (res && res.success) {
          setOffers([...res.incoming, ...res.outgoing]);
        }
      }).catch(() => { });
    }
  }, [fetchPartners, fetchGroups, currentUser?.isCreator]);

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
    } catch { }
  };

  const handleHideChat = async (partnerId: string) => {
    try {
      await api.messages.hide(partnerId);
      setPartners(prev =>
        prev.map(p => (p._id === partnerId ? { ...p, isAccepted: false, isRequest: false, isIgnored: true } : p))
      );
      setActivePartner(null);
      fetchPartners();
    } catch { }
  };

  const handleBlockUser = async (partnerId: string) => {
    try {
      const data = await api.messages.block(partnerId);
      setPartners(prev =>
        prev.map(p => (p._id === partnerId ? { ...p, isBlocked: data.isBlocked } : p))
      );
      setActivePartner((prev: any) => prev?._id === partnerId ? { ...prev, isBlocked: data.isBlocked } : prev);
      fetchPartners();
    } catch { }
  };

  const handleDeleteConversation = async (partnerId: string) => {
    if (!confirm("Are you sure you want to delete all messages in this conversation? This cannot be undone.")) return;
    try {
      await api.messages.deleteConversation(partnerId);
      setPartners(prev => prev.filter(p => p._id !== partnerId));
      setMessages([]);
      setActivePartner(null);
      fetchPartners();
    } catch { }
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

  // ─── Fetch DM history ───
  useEffect(() => {
    if (!myId || !activePartner || sidebarTab !== "dms") return;

    let active = true;
    const channelId = `dm:${activePartner._id}`;
    const cached = getCachedMessages<any[]>(channelId);
    if (cached) {
      setMessages(cached);
      setMsgsLoading(false);
    } else {
      setMsgsLoading(true);
    }

    api.messages.getDm(activePartner._id)
      .then(data => {
        if (active) {
          const fetched = Array.isArray(data) ? data : [];
          setMessages(fetched);
          setCachedMessages(channelId, fetched);
          setMsgsLoading(false);
        }
      })
      .catch(err => {
        console.error("Failed to fetch DM history:", err);
        if (active) setMsgsLoading(false);
      });

    // Mark as read in the database if accepted
    if (activePartner.isAccepted) {
      api.messages.read(activePartner._id).catch(() => { });
    }

    return () => {
      active = false;
    };
  }, [myId, activePartner, sidebarTab]);

  // ─── Fetch Group history ───
  useEffect(() => {
    if (!myId || !activeGroup || sidebarTab !== "groups") return;

    let active = true;
    const channelId = `group:${activeGroup._id}`;
    const cached = getCachedMessages<any[]>(channelId);
    if (cached) {
      setGroupMessages(cached);
      setGroupMsgsLoading(false);
    } else {
      setGroupMsgsLoading(true);
    }

    api.groups.getMessages(activeGroup._id)
      .then(data => {
        if (active) {
          const fetched = Array.isArray(data) ? data : [];
          setGroupMessages(fetched);
          setCachedMessages(channelId, fetched);
          setGroupMsgsLoading(false);
        }
      })
      .catch(err => {
        console.error("Failed to fetch group messages:", err);
        if (active) setGroupMsgsLoading(false);
      });

    return () => {
      active = false;
    };
  }, [myId, activeGroup, sidebarTab]);

  // ─── Fetch Global Chat history ───
  useEffect(() => {
    if (!myId || sidebarTab !== "global" || !activeGlobalSlot) return;

    let active = true;
    const channelId = `global:${activeGlobalSlot}`;
    const cached = getCachedMessages<any[]>(channelId);
    if (cached) {
      setGlobalMessages(cached);
      setGlobalMsgsLoading(false);
    } else {
      setGlobalMsgsLoading(true);
    }

    api.messages.getGlobal(activeGlobalSlot)
      .then(data => {
        if (active) {
          const fetched = Array.isArray(data) ? data : [];
          setGlobalMessages(fetched);
          setCachedMessages(channelId, fetched);
          setGlobalMsgsLoading(false);
        }
      })
      .catch(err => {
        console.error("Failed to fetch global messages:", err);
        if (active) setGlobalMsgsLoading(false);
      });

    return () => {
      active = false;
    };
  }, [myId, activeGlobalSlot, sidebarTab]);

  // ─── Pusher Listener for Global Chat ───
  useEffect(() => {
    if (!myId || sidebarTab !== "global" || !activeGlobalSlot) return;

    const pusherKey = process.env.NEXT_PUBLIC_PUSHER_KEY || "90534c3c45de5357aa9a";
    const pusherCluster = process.env.NEXT_PUBLIC_PUSHER_CLUSTER || "ap2";
    let pusherInstance: any = null;
    let channel: any = null;

    import("pusher-js").then(({ default: Pusher }) => {
      pusherInstance = new Pusher(pusherKey, {
        cluster: pusherCluster,
        authEndpoint: `${process.env.NEXT_PUBLIC_API_URL || "https://arena-x-pn24.onrender.com/api"}/pusher/auth`,
        auth: {
          headers: {
            Authorization: `Bearer ${localStorage.getItem("token")}`
          }
        }
      });

      channel = pusherInstance.subscribe(`global-chat-${activeGlobalSlot}`);

      channel.bind("message-received", (data: any) => {
        const newMsg = data.message;
        if (newMsg && newMsg.channel === "global" && newMsg.game === activeGlobalSlot) {
          setGlobalMessages(prev => {
            if (prev.some(m => m._id === newMsg._id)) return prev;
            const optIdx = prev.findIndex(m => m.sending && m.content === newMsg.content && (String(m.sender?._id || m.sender) === String(newMsg.sender?._id || newMsg.sender)));
            if (optIdx !== -1) {
              const copy = [...prev];
              copy[optIdx] = newMsg;
              return copy;
            }
            return [...prev, newMsg];
          });
        }
      });
    });

    return () => {
      if (channel && pusherInstance) {
        channel.unbind_all();
        pusherInstance.unsubscribe(`global-chat-${activeGlobalSlot}`);
        pusherInstance.disconnect();
      }
    };
  }, [myId, sidebarTab, activeGlobalSlot]);

  // ─── Pusher Listener for Real-Time Messages ───
  useEffect(() => {
    if (!myId) return;

    const pusherKey = process.env.NEXT_PUBLIC_PUSHER_KEY || "90534c3c45de5357aa9a";
    const pusherCluster = process.env.NEXT_PUBLIC_PUSHER_CLUSTER || "ap2";
    let pusherInstance: any = null;
    let channel: any = null;

    import("pusher-js").then(({ default: Pusher }) => {
      pusherInstance = new Pusher(pusherKey, {
        cluster: pusherCluster,
        authEndpoint: `${process.env.NEXT_PUBLIC_API_URL || "https://arena-x-pn24.onrender.com/api"}/pusher/auth`,
        auth: {
          headers: {
            Authorization: `Bearer ${localStorage.getItem("token")}`
          }
        }
      });

      channel = pusherInstance.subscribe(`private-user-${myId}`);

      channel.bind("message-received", (data: any) => {
        const newMsg = data.message;
        const msgChannel = data.channel || newMsg.channel || "dm";

        if (msgChannel === "dm") {
          const partnerId = newMsg.sender?._id === myId || newMsg.sender === myId
            ? newMsg.recipient?._id || newMsg.recipient
            : newMsg.sender?._id || newMsg.sender;

          if (activePartner && activePartner._id === partnerId) {
            setMessages(prev => {
              if (prev.some(m => m._id === newMsg._id)) return prev;
              const optIdx = prev.findIndex(m => m.sending && m.content === newMsg.content && (String(m.sender?._id || m.sender) === String(newMsg.sender?._id || newMsg.sender)));
              let next;
              if (optIdx !== -1) {
                next = [...prev];
                next[optIdx] = newMsg;
              } else {
                next = [...prev, newMsg];
              }
              setCachedMessages(`dm:${partnerId}`, next);
              return next;
            });
            if (activePartner.isAccepted) {
              api.messages.read(activePartner._id).catch(() => { });
            }
          } else {
            patchCacheWithIncomingMessage(newMsg, myId, activePartner ? `dm:${activePartner._id}` : null);
          }
          fetchPartners();
        } else if (msgChannel === "group") {
          const gId = newMsg.group?._id || newMsg.group;
          if (activeGroup && activeGroup._id === gId) {
            setGroupMessages(prev => {
              if (prev.some(m => m._id === newMsg._id)) return prev;
              const optIdx = prev.findIndex(m => m.sending && m.content === newMsg.content && (String(m.sender?._id || m.sender) === String(newMsg.sender?._id || newMsg.sender)));
              let next;
              if (optIdx !== -1) {
                next = [...prev];
                next[optIdx] = newMsg;
              } else {
                next = [...prev, newMsg];
              }
              setCachedMessages(`group:${gId}`, next);
              return next;
            });
          } else {
            patchCacheWithIncomingMessage(newMsg, myId, activeGroup ? `group:${activeGroup._id}` : null);
          }
          fetchGroups();
        }
      });

      channel.bind("messages-read", (data: any) => {
        const { readerId } = data;
        if (activePartner && readerId === activePartner._id) {
          setMessages(prev =>
            prev.map(m => {
              const senderId = m.sender?._id || m.sender;
              if (senderId === myId) {
                return { ...m, read: true };
              }
              return m;
            })
          );
        }
      });

      // 1:1 Calling Events
      channel.bind("call-initiated", (data: any) => {
        setCallId(data.callId);
        setCallType(data.type);
        setCallPartner(data.initiator);
        setCallState("incoming");
      });

      channel.bind("call-accepted", (data: any) => {
        setCallState("active");
        fetchPartners();
      });

      channel.bind("call-declined", (data: any) => {
        setCallState("idle");
        setCallId(null);
        setCallPartner(null);
        alert("Call declined");
        fetchPartners();
      });

      channel.bind("call-ended", (data: any) => {
        setCallState("idle");
        setCallId(null);
        setCallPartner(null);
        fetchPartners();
      });

      channel.bind("call-escalated", (data: any) => {
        const { groupId, activeCall, group } = data;
        setCallState("idle");
        setCallId(null);
        setCallPartner(null);
        setActiveGroupCall({
          ...activeCall,
          groupId
        });
        setActiveGroup(group);
        setSidebarTab("groups");
        fetchGroups();
      });

      // Group Calling Events
      channel.bind("group-call-initiated", (data: any) => {
        const { groupId, activeCall } = data;
        setGroups(prev => prev.map(g => g._id === groupId ? { ...g, activeCall } : g));
        if (activeGroup && activeGroup._id === groupId) {
          setActiveGroup(prev => ({ ...prev, activeCall }));
        }
      });

      channel.bind("group-call-member-joined", (data: any) => {
        const { groupId, activeCall } = data;
        setGroups(prev => prev.map(g => g._id === groupId ? { ...g, activeCall } : g));
        if (activeGroup && activeGroup._id === groupId) {
          setActiveGroup(prev => ({ ...prev, activeCall }));
        }
        if (activeGroupCall && activeGroupCall.groupId === groupId) {
          setActiveGroupCall(activeCall);
        }
      });

      channel.bind("group-call-member-left", (data: any) => {
        const { groupId, activeCall } = data;
        setGroups(prev => prev.map(g => g._id === groupId ? { ...g, activeCall } : g));
        if (activeGroup && activeGroup._id === groupId) {
          setActiveGroup(prev => ({ ...prev, activeCall }));
        }
        if (activeGroupCall && activeGroupCall.groupId === groupId) {
          setActiveGroupCall(activeCall);
        }
      });

      channel.bind("group-call-ended", (data: any) => {
        const { groupId } = data;
        setGroups(prev => prev.map(g => g._id === groupId ? { ...g, activeCall: null } : g));
        if (activeGroup && activeGroup._id === groupId) {
          setActiveGroup(prev => ({ ...prev, activeCall: null }));
        }
        if (activeGroupCall && activeGroupCall.groupId === groupId) {
          setActiveGroupCall(null);
        }
      });
    });

    return () => {
      if (channel && pusherInstance) {
        channel.unbind_all();
        pusherInstance.unsubscribe(`private-user-${myId}`);
        pusherInstance.disconnect();
      }
    };
  }, [myId, activePartner, activeGroup, fetchPartners, fetchGroups, activeGroupCall]);

  // ─── Scroll to bottom ─────────────────────────────────────────────────────
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, groupMessages, globalMessages]);

  // ─── Call Handlers ──────────────────────────────────────────────────────────
  const initiateCall = async (type: "voice" | "video") => {
    if (!activePartner) return;
    try {
      setCallState("calling");
      setCallType(type);
      setCallPartner({
        _id: activePartner._id,
        name: activePartner.name,
        avatar: activePartner.avatar,
        username: activePartner.username
      });
      const res = await api.messages.initiateDmCall(activePartner._id, type);
      if (res && res.callId) {
        setCallId(res.callId);
      }
    } catch (err: any) {
      setCallState("idle");
      setCallId(null);
      setCallPartner(null);
      alert(err.message || "Failed to initiate call");
    }
  };

  const acceptCall = async () => {
    if (!callPartner || !callId) return;
    try {
      await api.messages.acceptDmCall(callPartner._id, callId);
      setCallState("active");
      if (activePartner && activePartner._id === callPartner._id) {
        api.messages.getDm(activePartner._id).then(setMessages).catch(() => { });
      }
    } catch (err: any) {
      alert(err.message || "Failed to accept call");
    }
  };

  const declineCall = async () => {
    if (!callPartner || !callId) return;
    try {
      await api.messages.declineDmCall(callPartner._id, callId);
      setCallState("idle");
      setCallId(null);
      setCallPartner(null);
      if (activePartner && activePartner._id === callPartner._id) {
        api.messages.getDm(activePartner._id).then(setMessages).catch(() => { });
      }
    } catch (err: any) {
      alert(err.message || "Failed to decline call");
    }
  };

  const endCall = async () => {
    if (!callPartner || !callId) return;
    try {
      await api.messages.endDmCall(callPartner._id, callId);
      setCallState("idle");
      setCallId(null);
      setCallPartner(null);
      if (activePartner && activePartner._id === callPartner._id) {
        api.messages.getDm(activePartner._id).then(setMessages).catch(() => { });
      }
    } catch (err: any) {
      alert(err.message || "Failed to end call");
    }
  };

  const startGroupCall = async (type: "voice" | "video") => {
    if (!activeGroup) return;
    try {
      const res = await api.groups.initiateGroupCall(activeGroup._id, type);
      if (res && res.activeCall) {
        setActiveGroupCall({
          ...res.activeCall,
          groupId: activeGroup._id
        });
        fetchGroups();
      }
    } catch (err: any) {
      alert(err.message || "Failed to start group call");
    }
  };

  const joinGroupCall = async () => {
    if (!activeGroup || !activeGroup.activeCall) return;
    try {
      const res = await api.groups.joinGroupCall(activeGroup._id);
      if (res && res.activeCall) {
        setActiveGroupCall({
          ...res.activeCall,
          groupId: activeGroup._id
        });
        fetchGroups();
      }
    } catch (err: any) {
      alert(err.message || "Failed to join group call");
    }
  };

  const leaveGroupCall = async () => {
    if (!activeGroupCall) return;
    try {
      await api.groups.leaveGroupCall(activeGroupCall.groupId);
      setActiveGroupCall(null);
      fetchGroups();
    } catch (err: any) {
      alert(err.message || "Failed to leave group call");
    }
  };

  // ─── Send message ─────────────────────────────────────────────────────────
  const sendMessage = async () => {
    if (!msgInput.trim() || !activePartner || sendingMsg) return;
    const content = msgInput.trim();
    setMsgInput("");
    setSendingMsg(true);

    const optimisticId = `optimistic-${Date.now()}`;
    const sender = {
      _id: myId,
      name: currentUser?.name || me?.name || "Me",
      username: currentUser?.username || me?.username || "me",
      avatar: currentUser?.avatar || me?.avatar || "",
      tag: currentUser?.tag || me?.tag || "",
      role: currentUser?.role || me?.role || "player",
    };
    const optimisticMsg = {
      _id: optimisticId,
      sender,
      content,
      createdAt: new Date().toISOString(),
      channel: "dm",
      recipient: activePartner._id,
      sending: true,
    };

    const channelId = `dm:${activePartner._id}`;
    setMessages(prev => [...prev, optimisticMsg]);
    const currentCached = getCachedMessages<any[]>(channelId) || [];
    setCachedMessages(channelId, [...currentCached, optimisticMsg]);

    try {
      const res = await api.messages.send({
        recipientId: activePartner._id,
        channel: "dm",
        content,
      });
      const newMsg = res.data || res;
      setMessages(prev => {
        if (prev.some(m => m._id === newMsg._id && m._id !== optimisticId)) {
          return prev.filter(m => m._id !== optimisticId);
        }
        return prev.map(m => m._id === optimisticId ? newMsg : m);
      });
      const freshCached = getCachedMessages<any[]>(channelId) || [];
      setCachedMessages(
        channelId,
        freshCached.map(m => m._id === optimisticId ? newMsg : m)
      );
      fetchPartners();
    } catch (err: any) {
      setMessages(prev => prev.filter(m => m._id !== optimisticId));
      const freshCached = getCachedMessages<any[]>(channelId) || [];
      setCachedMessages(
        channelId,
        freshCached.filter(m => m._id !== optimisticId)
      );

      if (err.violation) {
        setSafetyWarning({
          show: true,
          type: err.violation.type,
          warningNumber: err.violation.warningNumber,
          isBanned: err.violation.isBanned,
          message: err.message
        });
      } else {
        alert(err.message || "Failed to send message");
      }
    }
    setSendingMsg(false);
  };

  const sendGroupMessage = async () => {
    if (!groupMsgInput.trim() || !activeGroup || sendingGroupMsg) return;
    const content = groupMsgInput.trim();
    setGroupMsgInput("");
    setSendingGroupMsg(true);

    const optimisticId = `optimistic-${Date.now()}`;
    const sender = {
      _id: myId,
      name: currentUser?.name || me?.name || "Me",
      username: currentUser?.username || me?.username || "me",
      avatar: currentUser?.avatar || me?.avatar || "",
      tag: currentUser?.tag || me?.tag || "",
      role: currentUser?.role || me?.role || "player",
    };
    const optimisticMsg = {
      _id: optimisticId,
      sender,
      content,
      createdAt: new Date().toISOString(),
      channel: "group",
      group: activeGroup._id,
      sending: true,
    };

    const channelId = `group:${activeGroup._id}`;
    setGroupMessages(prev => [...prev, optimisticMsg]);
    const currentCached = getCachedMessages<any[]>(channelId) || [];
    setCachedMessages(channelId, [...currentCached, optimisticMsg]);

    try {
      const res = await api.groups.sendMessage(activeGroup._id, content);
      const newMsg = res.data || res;
      setGroupMessages(prev => {
        if (prev.some(m => m._id === newMsg._id && m._id !== optimisticId)) {
          return prev.filter(m => m._id !== optimisticId);
        }
        return prev.map(m => m._id === optimisticId ? newMsg : m);
      });
      const freshCached = getCachedMessages<any[]>(channelId) || [];
      setCachedMessages(
        channelId,
        freshCached.map(m => m._id === optimisticId ? newMsg : m)
      );
      fetchGroups();
    } catch (err: any) {
      setGroupMessages(prev => prev.filter(m => m._id !== optimisticId));
      const freshCached = getCachedMessages<any[]>(channelId) || [];
      setCachedMessages(
        channelId,
        freshCached.filter(m => m._id !== optimisticId)
      );

      if (err.violation) {
        setSafetyWarning({
          show: true,
          type: err.violation.type,
          warningNumber: err.violation.warningNumber,
          isBanned: err.violation.isBanned,
          message: err.message
        });
      } else {
        alert(err.message || "Failed to send message");
      }
    }
    setSendingGroupMsg(false);
  };

  const sendGlobalMessage = async () => {
    if (!globalMsgInput.trim() || !activeGlobalSlot || sendingGlobalMsg) return;
    const content = globalMsgInput.trim();
    setGlobalMsgInput("");
    setSendingGlobalMsg(true);

    const optimisticId = `optimistic-${Date.now()}`;
    const sender = {
      _id: myId,
      name: currentUser?.name || me?.name || "Me",
      username: currentUser?.username || me?.username || "me",
      avatar: currentUser?.avatar || me?.avatar || "",
      tag: currentUser?.tag || me?.tag || "",
      role: currentUser?.role || me?.role || "player",
    };
    const optimisticMsg = {
      _id: optimisticId,
      sender,
      content,
      createdAt: new Date().toISOString(),
      channel: "global",
      game: activeGlobalSlot,
      sending: true,
    };

    const channelId = `global:${activeGlobalSlot}`;
    setGlobalMessages(prev => [...prev, optimisticMsg]);
    const currentCached = getCachedMessages<any[]>(channelId) || [];
    setCachedMessages(channelId, [...currentCached, optimisticMsg]);

    try {
      const res = await api.messages.sendGlobal(content, activeGlobalSlot);
      const newMsg = res.data || res;
      setGlobalMessages(prev => {
        if (prev.some(m => m._id === newMsg._id && m._id !== optimisticId)) {
          return prev.filter(m => m._id !== optimisticId);
        }
        return prev.map(m => m._id === optimisticId ? newMsg : m);
      });
      const freshCached = getCachedMessages<any[]>(channelId) || [];
      setCachedMessages(
        channelId,
        freshCached.map(m => m._id === optimisticId ? newMsg : m)
      );
    } catch (err: any) {
      setGlobalMessages(prev => prev.filter(m => m._id !== optimisticId));
      const freshCached = getCachedMessages<any[]>(channelId) || [];
      setCachedMessages(
        channelId,
        freshCached.filter(m => m._id !== optimisticId)
      );

      if (err.violation) {
        setSafetyWarning({
          show: true,
          type: err.violation.type,
          warningNumber: err.violation.warningNumber,
          isBanned: err.violation.isBanned,
          message: err.message
        });
      } else {
        alert(err.message || "Failed to send message");
      }
    }
    setSendingGlobalMsg(false);
  };

  // ─── Search users ─────────────────────────────────────────────────────────
  useEffect(() => {
    if (!searchQuery.trim()) { setSearchResults([]); return; }
    setSearchLoading(true);
    const t = setTimeout(async () => {
      try {
        const data = await api.users.search(searchQuery, 10);
        setSearchResults((Array.isArray(data) ? data : []).filter((u: any) => u._id !== myId));
      } catch { }
      setSearchLoading(false);
    }, 300);
    return () => clearTimeout(t);
  }, [searchQuery, myId]);

  useEffect(() => {
    if (!addUserSearchQuery.trim()) { setAddUserSearchResults([]); return; }
    setAddUserSearchLoading(true);
    const t = setTimeout(async () => {
      try {
        const data = await api.users.search(addUserSearchQuery, 10);
        setAddUserSearchResults((Array.isArray(data) ? data : []).filter((u: any) => u._id !== myId));
      } catch { }
      setAddUserSearchLoading(false);
    }, 300);
    return () => clearTimeout(t);
  }, [addUserSearchQuery, myId]);

  const handleAddUserToCall = async (user: any) => {
    if (!user) return;
    try {
      if (callState === "active" && callId && callPartner) {
        // Escalate 1:1 call to group call
        const res = await api.messages.addUserToCall(callId, callPartner._id, user._id);
        if (res && res.groupId) {
          setCallState("idle");
          setCallId(null);
          setCallPartner(null);
          setActiveGroupCall({
            ...res.activeCall,
            groupId: res.groupId
          });
          setActiveGroup(res.group);
          setSidebarTab("groups");
          await fetchGroups();
          setAddUserModalOpen(false);
          setAddUserSearchQuery("");
        }
      } else if (activeGroupCall) {
        // Add to active group call
        const res = await api.groups.addUserToCall(activeGroupCall.groupId, user._id);
        if (res && res.activeCall) {
          setActiveGroupCall({
            ...res.activeCall,
            groupId: activeGroupCall.groupId
          });
          await fetchGroups();
          alert(`Added ${user.name} to group call`);
          setAddUserModalOpen(false);
          setAddUserSearchQuery("");
        }
      }
    } catch (err: any) {
      alert(err.message || "Failed to add user to call");
    }
  };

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
              Direct messaging, Group chats, and Global chats
            </p>
          </div>
          {sidebarTab !== "global" && (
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
          )}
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

        {/* Invite / Add Player to Group Modal */}
        <AnimatePresence>
          {inviteGroupModalOpen && activeGroup && (
            <>
              <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={() => { setInviteGroupModalOpen(false); setInviteSearchQuery(""); setInviteGroupSuccess(""); }} style={{ position: "fixed", inset: 0, background: "rgba(0,0,0,0.6)", zIndex: 200 }} />
              <motion.div initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.95 }} style={{
                position: "fixed", top: "25%", left: "50%", transform: "translateX(-50%)",
                width: 420, background: "#14161a", border: "1px solid rgba(188,19,254,0.3)",
                borderRadius: 14, padding: 24, zIndex: 201, boxShadow: "0 20px 60px rgba(0,0,0,0.8)"
              }}>
                <h3 style={{ margin: "0 0 8px", color: "#e2e2e2", fontFamily: "var(--font-headline)" }}>Invite Friends to {activeGroup.name}</h3>
                <p style={{ margin: "0 0 16px", fontSize: "0.8rem", color: "var(--outline)" }}>Search for users by username or name to invite them directly to this group.</p>
                {inviteGroupSuccess && (
                  <div style={{ padding: "8px 12px", background: "rgba(34, 197, 94, 0.1)", border: "1px solid #22c55e", borderRadius: 8, color: "#22c55e", fontSize: "0.8rem", marginBottom: 14 }}>
                    {inviteGroupSuccess}
                  </div>
                )}
                <input
                  autoFocus
                  value={inviteSearchQuery}
                  onChange={e => handleInviteSearch(e.target.value)}
                  placeholder="Search player username or name..."
                  style={{
                    width: "100%", background: "var(--surface-dim)", border: "1px solid rgba(188,19,254,0.2)",
                    borderRadius: 8, padding: "10px 12px", color: "#e2e2e2", fontSize: "0.875rem", outline: "none", boxSizing: "border-box", marginBottom: 16
                  }}
                />
                <div style={{ maxHeight: 200, overflowY: "auto", display: "flex", flexDirection: "column", gap: 8 }}>
                  {inviteSearchLoading && <div style={{ textAlign: "center", color: "var(--outline)", fontSize: "0.8rem", padding: 10 }}>Searching players...</div>}
                  {!inviteSearchLoading && inviteSearchResults.map((u: any) => (
                    <div key={u._id} style={{ display: "flex", alignItems: "center", justifyContent: "space-between", padding: "8px 12px", background: "rgba(255,255,255,0.03)", borderRadius: 8 }}>
                      <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                        <img src={u.avatar || `https://api.dicebear.com/7.x/initials/svg?seed=${encodeURIComponent(u.name)}&background=bc13fe&color=fff`} alt="" style={{ width: 32, height: 32, borderRadius: "50%", objectFit: "cover" }} />
                        <div>
                          <div style={{ fontWeight: 600, fontSize: "0.85rem", color: "#e2e2e2" }}>{u.name}</div>
                          <div style={{ fontSize: "0.75rem", color: "var(--outline)" }}>@{u.username}</div>
                        </div>
                      </div>
                      <button
                        onClick={() => handleAddMemberToGroup(u._id)}
                        disabled={invitingUserId === u._id}
                        className="btn-primary btn-sm"
                        style={{ padding: "4px 10px", fontSize: "0.75rem" }}
                      >
                        {invitingUserId === u._id ? "Adding..." : "Add"}
                      </button>
                    </div>
                  ))}
                  {!inviteSearchLoading && inviteSearchQuery.trim() && inviteSearchResults.length === 0 && (
                    <div style={{ textAlign: "center", color: "var(--outline)", fontSize: "0.8rem", padding: 10 }}>No players found matching "{inviteSearchQuery}"</div>
                  )}
                </div>
                <div style={{ display: "flex", gap: 10, justifyContent: "flex-end", marginTop: 16 }}>
                  <button onClick={() => { setInviteGroupModalOpen(false); setInviteSearchQuery(""); setInviteGroupSuccess(""); }} className="btn-ghost btn-sm">Close</button>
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
                      <img src={u.avatar || `https://api.dicebear.com/7.x/initials/svg?seed=${encodeURIComponent(u.name)}&background=bc13fe&color=fff`} alt={u.name} style={{ width: 36, height: 36, borderRadius: "50%", objectFit: "cover" }} />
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
            {/* Tab Selector: DMs vs Groups vs Global */}
            <div style={{ display: "flex", background: "rgba(0,0,0,0.2)", borderBottom: "1px solid rgba(188,19,254,0.08)" }}>
              <button
                onClick={() => setSidebarTab("dms")}
                style={{
                  flex: 1, padding: "12px 0", background: "transparent", border: "none",
                  borderBottom: sidebarTab === "dms" ? "2px solid var(--purple)" : "2px solid transparent",
                  color: sidebarTab === "dms" ? "#fff" : "var(--outline)",
                  fontFamily: "var(--font-headline)", fontSize: "0.75rem", fontWeight: 750, cursor: "pointer",
                }}
              >
                Direct
              </button>
              <button
                onClick={() => setSidebarTab("groups")}
                style={{
                  flex: 1, padding: "12px 0", background: "transparent", border: "none",
                  borderBottom: sidebarTab === "groups" ? "2px solid var(--cyan-glow)" : "2px solid transparent",
                  color: sidebarTab === "groups" ? "#fff" : "var(--outline)",
                  fontFamily: "var(--font-headline)", fontSize: "0.75rem", fontWeight: 750, cursor: "pointer",
                }}
              >
                Groups
              </button>
              <button
                onClick={() => setSidebarTab("global")}
                style={{
                  background: "transparent",
                  border: "none",
                  borderBottom: sidebarTab === "global" ? "2px solid #3b82f6" : "2px solid transparent",
                  padding: "12px 10px",
                  color: sidebarTab === "global" ? "#fff" : "var(--outline)",
                  cursor: "pointer",
                  flex: 1,
                  fontFamily: "var(--font-data)",
                  fontSize: "0.8rem",
                  transition: "all 0.2s"
                }}
              >
                Global
              </button>
              {currentUser?.isCreator && (
                <button
                  onClick={() => setSidebarTab("offers")}
                  style={{
                    background: "transparent",
                    border: "none",
                    borderBottom: sidebarTab === "offers" ? "2px solid #10b981" : "2px solid transparent",
                    padding: "12px 10px",
                    color: sidebarTab === "offers" ? "#fff" : "var(--outline)",
                    cursor: "pointer",
                    flex: 1,
                    fontFamily: "var(--font-data)",
                    fontSize: "0.8rem",
                    transition: "all 0.2s"
                  }}
                >
                  Offers
                </button>
              )}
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
                      .filter(p => chatTab === "all" ? p.isAccepted : (p.isRequest || p.isIgnored))
                      .map(p => {
                        const isActive = activePartner?._id === p._id;
                        const displayName = p.name || p.username;
                        const avatar = p.avatar || `https://api.dicebear.com/7.x/initials/svg?seed=${encodeURIComponent(displayName)}&background=bc13fe&color=fff`;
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
              ) : sidebarTab === "groups" ? (
                <>
                  {groupsLoading && <div style={{ textAlign: "center", padding: 32, color: "var(--outline)", fontSize: "0.8rem" }}><Loader2 size={20} style={{ animation: "spin 1s linear infinite", marginBottom: 8 }} /><br />Loading groups...</div>}
                  {!groupsLoading && groups.length === 0 && <div style={{ textAlign: "center", padding: 32 }}><Users size={28} color="var(--outline)" style={{ marginBottom: 10, opacity: 0.5 }} /><p style={{ color: "var(--outline)", fontSize: "0.8rem", margin: 0 }}>No group chats.</p></div>}
                  <motion.div variants={staggerContainerVariants} initial="hidden" animate="visible" style={{ display: "flex", flexDirection: "column" }}>
                    {groups.map(g => {
                      const isActive = activeGroup?._id === g._id;
                      const avatar = `https://api.dicebear.com/7.x/initials/svg?seed=${encodeURIComponent(g.name)}&background=00eefc&color=000`;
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
              ) : sidebarTab === "offers" ? (
                <div style={{ flex: 1, overflowY: "auto", padding: 16 }}>
                  {offers.length === 0 ? (
                    <div style={{ textAlign: "center", padding: "40px 20px", color: "var(--outline)" }}>
                      No offers found.
                    </div>
                  ) : (
                    offers.map((offer: any) => {
                      const isIncoming = offer.creator?._id === myId || offer.creator === myId;
                      const partner = isIncoming ? offer.sender : offer.creator;
                      return (
                        <div key={offer._id} className="glass" style={{ padding: 16, marginBottom: 12, borderRadius: 8, display: "flex", alignItems: "center", gap: 12 }}>
                          <img src={partner?.avatar || `https://api.dicebear.com/7.x/initials/svg?seed=${encodeURIComponent(partner?.name || "User")}`} style={{ width: 40, height: 40, borderRadius: "50%" }} />
                          <div style={{ flex: 1 }}>
                            <div style={{ fontWeight: 700 }}>{partner?.name || "Unknown User"}</div>
                            <div style={{ fontSize: "0.8rem", color: "var(--outline)" }}>
                              {isIncoming ? "Offered you" : "You offered"} <strong style={{ color: "#10b981" }}>₹{offer.amount}</strong> for {offer.tournament?.title || "Tournament"}
                            </div>
                            <div style={{ fontSize: "0.75rem", color: "var(--on-surface-variant)", marginTop: 4 }}>
                              Status: <span style={{ textTransform: "uppercase", color: offer.status === "accepted" ? "#10b981" : offer.status === "rejected" ? "#ef4444" : "#f59e0b" }}>{offer.status}</span>
                            </div>
                          </div>
                          {isIncoming && offer.status === "pending" && (
                            <div style={{ display: "flex", gap: 8 }}>
                              <button onClick={() => {
                                api.creatorOffers.accept(offer._id).then(() => {
                                  alert("Offer accepted!");
                                  setOffers(prev => prev.map(o => o._id === offer._id ? { ...o, status: "accepted" } : o));
                                }).catch(err => alert(err.message));
                              }} className="btn-primary btn-sm">Accept</button>
                              <button onClick={() => {
                                api.creatorOffers.reject(offer._id).then(() => {
                                  setOffers(prev => prev.map(o => o._id === offer._id ? { ...o, status: "rejected" } : o));
                                }).catch(err => alert(err.message));
                              }} className="btn-ghost btn-sm" style={{ color: "#ef4444" }}>Reject</button>
                            </div>
                          )}
                        </div>
                      )
                    })
                  )}
                </div>
              ) : (
                <div style={{ display: "flex", flexDirection: "column" }}>
                  {(() => {
                    const role = currentUser?.role || me?.role;
                    const isStaff = ['owner', 'admin', 'sub_admin'].includes(role);
                    const isCreator = currentUser?.isCreator || isStaff;

                    return [
                      { id: "general", name: "All Games", icon: "🌐", active: true },
                      ...(isStaff ? [{ id: "staff", name: "Staff Center", icon: "🛡️", active: true }] : []),
                      ...(isCreator ? [{ id: "creators", name: "Creators Lounge", icon: "🎥", active: true }] : []),
                      { id: "codm", name: "CODM", icon: "🎯", active: true },
                      { id: "freefire", name: "Free Fire", icon: "🔥", active: false },
                      { id: "bgmi", name: "BGMI", icon: "🪖", active: false },
                      { id: "valorant", name: "Valorant", icon: "⚔️", active: false },
                      { id: "pubgm", name: "PUBG Mobile", icon: "🎖️", active: false },
                      { id: "apexm", name: "Apex Mobile", icon: "🦅", active: false }
                    ].map(slot => {
                      const isActive = activeGlobalSlot === slot.id;
                      return (
                        <motion.div
                          key={slot.id}
                          whileHover={{ background: slot.active ? "rgba(255,255,255,0.05)" : "transparent" }}
                          onClick={() => {
                            if (!slot.active) return;
                            setActiveGlobalSlot(slot.id);
                          }}
                          style={{
                            padding: "12px 14px", display: "flex", gap: 10, alignItems: "center",
                            cursor: slot.active ? "pointer" : "default",
                            opacity: slot.active ? 1 : 0.4,
                            background: isActive ? "rgba(255,255,255,0.08)" : "transparent",
                            borderLeft: isActive ? "2px solid #3b82f6" : "2px solid transparent",
                          }}
                        >
                          <span style={{ fontSize: "1.2rem" }}>{slot.icon}</span>
                          <div style={{ flex: 1, minWidth: 0 }}>
                            <div style={{ fontWeight: 600, fontSize: "0.85rem", color: "#e2e2e2" }}>
                              {slot.name}
                            </div>
                            {!slot.active && (
                              <span style={{ fontSize: "0.6rem", color: "var(--outline)", fontFamily: "var(--font-data)" }}>
                                Coming Soon
                              </span>
                            )}
                          </div>
                        </motion.div>
                      );
                    })
                  })()}
                </div>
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
                    <img src={activePartner.avatar || `https://api.dicebear.com/7.x/initials/svg?seed=${encodeURIComponent(activePartner.name)}&background=bc13fe&color=fff`} alt={activePartner.name} style={{ width: 36, height: 36, borderRadius: "50%", objectFit: "cover" }} />
                    <div style={{ flex: 1 }}>
                      <div style={{ fontWeight: 700, fontSize: "0.9rem", color: "#e2e2e2" }}>{activePartner.name}</div>
                      <div style={{ fontSize: "0.7rem", color: "var(--outline)" }}>@{activePartner.username}</div>
                    </div>
                    {/* Call Actions */}
                    <div style={{ display: "flex", gap: 6 }}>
                      <button
                        onClick={() => initiateCall("voice")}
                        className="btn-ghost"
                        style={{ padding: 6, borderRadius: "50%", borderColor: "transparent", display: "flex", alignItems: "center", justifyContent: "center", cursor: "pointer" }}
                        title="Voice Call"
                      >
                        <Phone size={18} color="var(--purple-glow)" />
                      </button>
                      <button
                        onClick={() => initiateCall("video")}
                        className="btn-ghost"
                        style={{ padding: 6, borderRadius: "50%", borderColor: "transparent", display: "flex", alignItems: "center", justifyContent: "center", cursor: "pointer" }}
                        title="Video Call"
                      >
                        <Video size={18} color="var(--purple-glow)" />
                      </button>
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
                    {deduplicateMessages(messages).map(m => {
                      const senderId = m.sender?._id || m.sender;
                      const isMine = senderId === myId;
                      const senderName = m.sender?.name || (isMine ? (currentUser?.name || me?.name || "Me") : (activePartner.name || "Player"));
                      return (
                        <motion.div
                          key={m._id}
                          initial={{ opacity: 0, y: 12, scale: 0.95 }}
                          animate={{ opacity: m.sending ? 0.6 : 1, y: 0, scale: 1 }}
                          transition={{ duration: 0.25, ease: [0.22, 1, 0.36, 1] }}
                          style={{ display: "flex", flexDirection: "column", alignItems: isMine ? "flex-end" : "flex-start", gap: 4 }}
                        >
                          <div style={{ fontSize: "0.7rem", fontWeight: 700, color: isMine ? "var(--purple-glow)" : "var(--cyan-glow)", padding: "0 4px", display: "flex", alignItems: "center", gap: 6 }}>
                            {senderName}
                          </div>
                          <div style={{ display: "flex", justifyContent: isMine ? "flex-end" : "flex-start", gap: 8, width: "100%" }}>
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
                              <div style={{ wordBreak: "break-word", lineHeight: 1.4 }}>{renderMessageText(m.content)}</div>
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
                        </motion.div>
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
                  ) : activePartner.isIgnored ? (
                    <div style={{ padding: "16px 20px", borderTop: "1px solid rgba(245, 158, 11, 0.2)", display: "flex", justifyContent: "space-between", alignItems: "center", background: "rgba(245, 158, 11, 0.05)" }}>
                      <span style={{ fontSize: "0.85rem", color: "#fbbf24", display: "flex", alignItems: "center", gap: 8 }}>
                        <Eye size={16} /> This chat is currently hidden in your Requests tab.
                      </span>
                      <button onClick={() => handleAcceptChat(activePartner._id)} className="btn-primary btn-sm" style={{ background: "#fbbf24", color: "#000" }}>
                        Unhide Chat
                      </button>
                    </div>
                  ) : activePartner.isBlocked ? (
                    <div style={{ padding: "16px 20px", borderTop: "1px solid rgba(239, 68, 68, 0.2)", display: "flex", justifyContent: "space-between", alignItems: "center", background: "rgba(239, 68, 68, 0.05)" }}>
                      <span style={{ fontSize: "0.85rem", color: "#f87171", display: "flex", alignItems: "center", gap: 8 }}>
                        <Ban size={16} /> You have blocked this user. Messages cannot be sent or received.
                      </span>
                      <button onClick={() => handleBlockUser(activePartner._id)} className="btn-ghost btn-sm" style={{ borderColor: "#f87171", color: "#f87171" }}>
                        Unblock User
                      </button>
                    </div>
                  ) : !isVerified ? (
                    <div style={{ padding: "16px 20px", borderTop: "1px solid rgba(188,19,254,0.08)", display: "flex", flexDirection: "column", alignItems: "center", gap: 10, background: "rgba(239, 68, 68, 0.02)" }}>
                      <span style={{ fontSize: "0.85rem", color: "#ef4444", display: "flex", alignItems: "center", gap: 8 }}>
                        <ShieldAlert size={14} /> Verification Required: Verify email in your <Link href="/profile" style={{ color: "var(--cyan)", textDecoration: "underline" }}>Profile</Link> to chat.
                      </span>
                    </div>
                  ) : (
                    <div style={{ padding: "12px 18px", borderTop: "1px solid rgba(188,19,254,0.08)", display: "flex", gap: 10, position: "relative" }}>
                      {mentionQuery !== null && mentionTarget === "dm" && getMentionSuggestions().length > 0 && (
                        <div style={{ position: "absolute", bottom: "100%", left: 18, marginBottom: 8, width: 220, maxHeight: 150, overflowY: "auto", zIndex: 50, background: "#14161a", border: "1px solid var(--purple-glow)", borderRadius: 8, boxShadow: "0 10px 25px rgba(0,0,0,0.8)" }}>
                          {getMentionSuggestions().map((u: any) => (
                            <div key={u._id || u.username || u.name} onClick={() => handleSelectMention(u)} style={{ padding: "8px 12px", cursor: "pointer", fontSize: "0.8rem", display: "flex", alignItems: "center", gap: 8, color: "#fff" }} onMouseEnter={e => (e.currentTarget.style.background = "rgba(255,255,255,0.06)")} onMouseLeave={e => (e.currentTarget.style.background = "transparent")}>
                              <img src={u.avatar || `https://api.dicebear.com/7.x/initials/svg?seed=${encodeURIComponent(u.name || "User")}`} alt="" style={{ width: 20, height: 20, borderRadius: "50%" }} />
                              <span>{u.name} (@{u.username || u.name})</span>
                            </div>
                          ))}
                        </div>
                      )}
                      <input
                        value={msgInput}
                        onChange={e => {
                          setMsgInput(e.target.value);
                          checkMentionTrigger(e.target.value, "dm");
                        }}
                        onKeyDown={e => e.key === "Enter" && sendMessage()}
                        placeholder={`Message ${activePartner.name}... (type @ to mention)`}
                        style={{ flex: 1, background: "rgba(255,255,255,0.04)", border: "1px solid rgba(255,255,255,0.08)", borderRadius: 8, padding: "9px 14px", color: "#fff", outline: "none" }}
                      />
                      <button onClick={sendMessage} disabled={!msgInput.trim() || sendingMsg} className="btn-primary btn-sm">{sendingMsg ? "..." : <Send size={14} />}</button>
                    </div>
                  )}
                </>
              )
            ) : sidebarTab === "groups" ? (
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
                    <img src={`https://api.dicebear.com/7.x/initials/svg?seed=${encodeURIComponent(activeGroup.name)}&background=00eefc&color=000`} alt={activeGroup.name} style={{ width: 36, height: 36, borderRadius: "50%" }} />
                    <div style={{ flex: 1 }}>
                      <div style={{ fontWeight: 700, fontSize: "0.9rem", color: "#e2e2e2" }}>{activeGroup.name}</div>
                      <div style={{ fontSize: "0.7rem", color: "var(--cyan-glow)", fontFamily: "var(--font-data)" }}>
                        Code: <span style={{ fontWeight: 700 }}>{activeGroup.inviteCode}</span>
                        <button onClick={() => { navigator.clipboard.writeText(activeGroup.inviteCode); alert("Invite code copied!"); }} style={{ background: "transparent", border: "none", cursor: "pointer", marginLeft: 6, color: "var(--outline)" }} title="Copy invite code"><Copy size={10} /></button>
                      </div>
                    </div>
                    {/* Group Call Actions */}
                    {activeGroup.activeCall ? (
                      <button
                        onClick={joinGroupCall}
                        className="btn-primary"
                        style={{
                          background: "var(--green-glow, #22c55e)",
                          color: "#fff",
                          padding: "6px 12px",
                          borderRadius: 8,
                          fontSize: "0.75rem",
                          fontWeight: 700,
                          display: "flex",
                          alignItems: "center",
                          gap: 6,
                          cursor: "pointer"
                        }}
                      >
                        <PhoneCall size={12} />
                        Join Call ({activeGroup.activeCall.participants?.length || 0})
                      </button>
                    ) : (
                      <button
                        onClick={() => startGroupCall("voice")}
                        className="btn-ghost"
                        style={{
                          borderColor: "rgba(0, 238, 252, 0.3)",
                          color: "var(--cyan-glow)",
                          padding: "6px 12px",
                          borderRadius: 8,
                          fontSize: "0.75rem",
                          fontWeight: 700,
                          display: "flex",
                          alignItems: "center",
                          gap: 6,
                          cursor: "pointer"
                        }}
                      >
                        <PhoneCall size={12} />
                        Start Call
                      </button>
                    )}
                    <button
                      onClick={() => setInviteGroupModalOpen(true)}
                      className="btn-ghost"
                      style={{
                        borderColor: "rgba(188, 19, 254, 0.3)",
                        color: "var(--purple-glow)",
                        padding: "6px 12px",
                        borderRadius: 8,
                        fontSize: "0.75rem",
                        fontWeight: 700,
                        display: "flex",
                        alignItems: "center",
                        gap: 6,
                        cursor: "pointer"
                      }}
                      title="Invite Friends / Add Player"
                    >
                      <UserPlus size={12} />
                      Invite
                    </button>
                    {/* Leave Group Action */}
                    <button onClick={() => handleLeaveGroup(activeGroup._id)} className="btn-ghost btn-sm" style={{ padding: 6, borderColor: "rgba(248,113,113,0.3)", color: "#f87171" }} title="Leave Group"><LogOut size={14} /></button>
                  </div>

                  {/* Group Message Stream */}
                  <div style={{ flex: 1, overflowY: "auto", padding: "16px 18px", display: "flex", flexDirection: "column", gap: 10 }}>
                    {groupMsgsLoading && <div style={{ textAlign: "center", padding: 20, color: "var(--outline)" }}>Loading group messages...</div>}
                    {deduplicateMessages(groupMessages).map(m => {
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
                        <motion.div
                          key={m._id}
                          initial={{ opacity: 0, y: 12, scale: 0.95 }}
                          animate={{ opacity: m.sending ? 0.6 : 1, y: 0, scale: 1 }}
                          transition={{ duration: 0.25, ease: [0.22, 1, 0.36, 1] }}
                          style={{ display: "flex", flexDirection: "column", alignItems: isMine ? "flex-end" : "flex-start", gap: 4 }}
                        >
                          <div style={{ fontSize: "0.7rem", fontWeight: 700, color: isMine ? "var(--purple-glow)" : "var(--cyan-glow)", padding: "0 4px", display: "flex", alignItems: "center", gap: 6 }}>
                            {senderName}
                            {role !== "player" && (
                              <span style={{ fontSize: "0.55rem", fontWeight: 700, padding: "1px 4px", borderRadius: 3, background: `${getRoleColor(role)}18`, color: getRoleColor(role) }}>{getRoleBadge(role)}</span>
                            )}
                          </div>
                          <div style={{ display: "flex", justifyContent: isMine ? "flex-end" : "flex-start", gap: 8, width: "100%" }}>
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
                              <div style={{ wordBreak: "break-word", lineHeight: 1.4 }}>{renderMessageText(m.content)}</div>
                              <div style={{
                                fontSize: "0.65rem",
                                color: isMine ? "rgba(255, 255, 255, 0.75)" : "rgba(255, 255, 255, 0.45)",
                                marginTop: 6
                              }}>
                                {timeAgo(m.createdAt)}
                              </div>
                            </div>
                          </div>
                        </motion.div>
                      );
                    })}
                    <div ref={messagesEndRef} />
                  </div>

                  {/* Group Input Block */}
                  {!isVerified ? (
                    <div style={{ padding: "16px 20px", borderTop: "1px solid rgba(0,238,252,0.08)", display: "flex", flexDirection: "column", alignItems: "center", gap: 10, background: "rgba(239, 68, 68, 0.02)" }}>
                      <span style={{ fontSize: "0.85rem", color: "#ef4444", display: "flex", alignItems: "center", gap: 8 }}>
                        <ShieldAlert size={14} /> Verification Required: Verify email in your <Link href="/profile" style={{ color: "var(--cyan)", textDecoration: "underline" }}>Profile</Link> to chat.
                      </span>
                    </div>
                  ) : (
                    <div style={{ padding: "12px 18px", borderTop: "1px solid rgba(0,238,252,0.08)", display: "flex", gap: 10, position: "relative" }}>
                      {mentionQuery !== null && mentionTarget === "group" && getMentionSuggestions().length > 0 && (
                        <div style={{ position: "absolute", bottom: "100%", left: 18, marginBottom: 8, width: 220, maxHeight: 150, overflowY: "auto", zIndex: 50, background: "#14161a", border: "1px solid var(--cyan-glow)", borderRadius: 8, boxShadow: "0 10px 25px rgba(0,0,0,0.8)" }}>
                          {getMentionSuggestions().map((u: any) => (
                            <div key={u._id || u.username || u.name} onClick={() => handleSelectMention(u)} style={{ padding: "8px 12px", cursor: "pointer", fontSize: "0.8rem", display: "flex", alignItems: "center", gap: 8, color: "#fff" }} onMouseEnter={e => (e.currentTarget.style.background = "rgba(255,255,255,0.06)")} onMouseLeave={e => (e.currentTarget.style.background = "transparent")}>
                              <img src={u.avatar || `https://api.dicebear.com/7.x/initials/svg?seed=${encodeURIComponent(u.name || "User")}`} alt="" style={{ width: 20, height: 20, borderRadius: "50%" }} />
                              <span>{u.name} (@{u.username || u.name})</span>
                            </div>
                          ))}
                        </div>
                      )}
                      <input
                        value={groupMsgInput}
                        onChange={e => {
                          setGroupMsgInput(e.target.value);
                          checkMentionTrigger(e.target.value, "group");
                        }}
                        onKeyDown={e => e.key === "Enter" && sendGroupMessage()}
                        placeholder={`Message in ${activeGroup.name}... (type @ to mention)`}
                        style={{ flex: 1, background: "rgba(255,255,255,0.04)", border: "1px solid rgba(255,255,255,0.08)", borderRadius: 8, padding: "9px 14px", color: "#fff", outline: "none" }}
                      />
                      <button onClick={sendGroupMessage} disabled={!groupMsgInput.trim() || sendingGroupMsg} className="btn-primary btn-sm" style={{ background: "var(--cyan-glow)", color: "#000" }}>{sendingGroupMsg ? "..." : <Send size={14} />}</button>
                    </div>
                  )}
                </>
              )
            ) : (
              // ─── Global Chat View ───
              !activeGlobalSlot ? (
                <div style={{ flex: 1, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", gap: 16 }}>
                  <MessageSquare size={48} color="var(--outline)" style={{ opacity: 0.3 }} />
                  <h3 style={{ margin: "0 0 8px", color: "#e2e2e2", fontSize: "1rem" }}>Select a global chat</h3>
                </div>
              ) : (
                <>
                  {/* Global Chat Header */}
                  <div style={{ padding: "12px 18px", borderBottom: "1px solid rgba(255,255,255,0.08)", display: "flex", alignItems: "center", gap: 12 }}>
                    <div style={{ width: 36, height: 36, borderRadius: "50%", background: "rgba(255,255,255,0.05)", display: "flex", alignItems: "center", justifyContent: "center", fontSize: "1.2rem" }}>
                      {activeGlobalSlot === "general" ? "🌐" : "🎯"}
                    </div>
                    <div style={{ flex: 1 }}>
                      <div style={{ fontWeight: 700, fontSize: "0.9rem", color: "#e2e2e2" }}>
                        {activeGlobalSlot === "general" ? "All Games Chat" : "CODM Chat"}
                      </div>
                      <div style={{ fontSize: "0.7rem", color: "var(--outline)" }}>
                        Global chat for {activeGlobalSlot === "general" ? "all games" : "Call of Duty: Mobile"}
                      </div>
                    </div>
                  </div>

                  {/* Global Message Stream */}
                  <div style={{ flex: 1, overflowY: "auto", padding: "16px 18px", display: "flex", flexDirection: "column", gap: 10 }}>
                    {globalMsgsLoading && <div style={{ textAlign: "center", padding: 20, color: "var(--outline)" }}>Loading messages...</div>}
                    {!globalMsgsLoading && globalMessages.length === 0 && (
                      <div style={{ textAlign: "center", padding: 20, color: "var(--outline)", fontSize: "0.8rem" }}>
                        No messages yet. Say hello!
                      </div>
                    )}
                    {deduplicateMessages(globalMessages).map(m => {
                      const senderId = m.sender?._id || m.sender;
                      const isMine = senderId === myId;
                      const senderName = m.sender?.name || "Player";
                      const role = m.sender?.role || "player";
                      const avatar = m.sender?.avatar || `https://api.dicebear.com/7.x/initials/svg?seed=${encodeURIComponent(senderName)}&background=bc13fe&color=fff`;

                      return (
                        <motion.div
                          key={m._id}
                          initial={{ opacity: 0, y: 12, scale: 0.95 }}
                          animate={{ opacity: m.sending ? 0.6 : 1, y: 0, scale: 1 }}
                          transition={{ duration: 0.25, ease: [0.22, 1, 0.36, 1] }}
                          style={{ display: "flex", justifyContent: isMine ? "flex-end" : "flex-start", gap: 8 }}
                        >
                          {!isMine && (
                            <img src={avatar} alt={senderName} style={{ width: 28, height: 28, borderRadius: "50%", alignSelf: "flex-end", objectFit: "cover" }} />
                          )}
                          <div style={{ display: "flex", flexDirection: "column", alignItems: isMine ? "flex-end" : "flex-start", gap: 4, maxWidth: "70%" }}>
                            <div style={{ fontSize: "0.7rem", fontWeight: 700, color: isMine ? "var(--purple-glow)" : "var(--cyan-glow)", padding: "0 4px", display: "flex", alignItems: "center", gap: 6 }}>
                              {senderName}
                              {role !== "player" && (
                                <span style={{ fontSize: "0.55rem", fontWeight: 700, padding: "1px 4px", borderRadius: 3, background: `${getRoleColor(role)}18`, color: getRoleColor(role) }}>{getRoleBadge(role)}</span>
                              )}
                            </div>
                            <div style={{
                              width: "100%",
                              padding: "10px 14px",
                              borderRadius: isMine ? "16px 16px 4px 16px" : "16px 16px 16px 4px",
                              background: isMine ? "linear-gradient(135deg, #3b82f6, #1d4ed8)" : "rgba(30, 30, 38, 0.85)",
                              border: isMine ? "1px solid rgba(59, 130, 246, 0.4)" : "1px solid rgba(255, 255, 255, 0.08)",
                              color: "#ffffff",
                              fontSize: "0.85rem",
                              boxShadow: isMine ? "0 4px 12px rgba(59, 130, 246, 0.15)" : "0 4px 12px rgba(0, 0, 0, 0.2)"
                            }}>
                              <div style={{ wordBreak: "break-word", lineHeight: 1.4 }}>{renderMessageText(m.content)}</div>
                              <div style={{
                                fontSize: "0.65rem",
                                color: isMine ? "rgba(255, 255, 255, 0.75)" : "rgba(255, 255, 255, 0.45)",
                                marginTop: 6
                              }}>
                                {timeAgo(m.createdAt)}
                              </div>
                            </div>
                          </div>
                        </motion.div>
                      );
                    })}
                    <div ref={messagesEndRef} />
                  </div>

                  {/* Global Input Block */}
                  {!isVerified ? (
                    <div style={{ padding: "16px 20px", borderTop: "1px solid rgba(255,255,255,0.08)", display: "flex", flexDirection: "column", alignItems: "center", gap: 10, background: "rgba(239, 68, 68, 0.02)" }}>
                      <span style={{ fontSize: "0.85rem", color: "#ef4444", display: "flex", alignItems: "center", gap: 8 }}>
                        <ShieldAlert size={14} /> Verification Required: Verify email in your <Link href="/profile" style={{ color: "var(--cyan)", textDecoration: "underline" }}>Profile</Link> to chat.
                      </span>
                    </div>
                  ) : (
                    <div style={{ padding: "12px 18px", borderTop: "1px solid rgba(255,255,255,0.08)", display: "flex", gap: 10, position: "relative" }}>
                      {mentionQuery !== null && mentionTarget === "global" && getMentionSuggestions().length > 0 && (
                        <div style={{ position: "absolute", bottom: "100%", left: 18, marginBottom: 8, width: 220, maxHeight: 150, overflowY: "auto", zIndex: 50, background: "#14161a", border: "1px solid #3b82f6", borderRadius: 8, boxShadow: "0 10px 25px rgba(0,0,0,0.8)" }}>
                          {getMentionSuggestions().map((u: any) => (
                            <div key={u._id || u.username || u.name} onClick={() => handleSelectMention(u)} style={{ padding: "8px 12px", cursor: "pointer", fontSize: "0.8rem", display: "flex", alignItems: "center", gap: 8, color: "#fff" }} onMouseEnter={e => (e.currentTarget.style.background = "rgba(255,255,255,0.06)")} onMouseLeave={e => (e.currentTarget.style.background = "transparent")}>
                              <img src={u.avatar || `https://api.dicebear.com/7.x/initials/svg?seed=${encodeURIComponent(u.name || "User")}`} alt="" style={{ width: 20, height: 20, borderRadius: "50%" }} />
                              <span>{u.name} (@{u.username || u.name})</span>
                            </div>
                          ))}
                        </div>
                      )}
                      <input
                        value={globalMsgInput}
                        onChange={e => {
                          setGlobalMsgInput(e.target.value);
                          checkMentionTrigger(e.target.value, "global");
                        }}
                        onKeyDown={e => e.key === "Enter" && sendGlobalMessage()}
                        placeholder={`Message in global chat... (type @ to mention)`}
                        style={{ flex: 1, background: "rgba(255,255,255,0.04)", border: "1px solid rgba(255,255,255,0.08)", borderRadius: 8, padding: "9px 14px", color: "#fff", outline: "none" }}
                      />
                      <button onClick={sendGlobalMessage} disabled={!globalMsgInput.trim() || sendingGlobalMsg} className="btn-primary btn-sm" style={{ background: "#3b82f6", color: "#fff" }}>{sendingGlobalMsg ? "..." : <Send size={14} />}</button>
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

        {/* Call Overlay Modal (Direct DMs / Groups) */}
        <AnimatePresence>
          {((callState !== "idle" && callPartner) || activeGroupCall) && (
            <>
              {callState !== "incoming" && (
                <motion.div
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  style={{
                    position: "fixed",
                    inset: 0,
                    background: "rgba(10, 10, 12, 0.8)",
                    zIndex: 250,
                    backdropFilter: "blur(14px)"
                  }}
                />
              )}
              <motion.div
                initial={{ opacity: 0, scale: 0.9, y: callState === "incoming" ? -100 : "-35%" }}
                animate={{
                  opacity: 1,
                  scale: 1,
                  y: callState === "incoming" ? 0 : "-50%",
                  boxShadow: callState === "incoming" || callState === "calling"
                    ? [
                      "0 15px 40px rgba(0,0,0,0.6), 0 0 10px rgba(188, 19, 254, 0.2)",
                      "0 15px 40px rgba(0,0,0,0.6), 0 0 25px rgba(188, 19, 254, 0.5)",
                      "0 15px 40px rgba(0,0,0,0.6), 0 0 10px rgba(188, 19, 254, 0.2)"
                    ]
                    : "0 25px 60px rgba(0,0,0,0.8), inset 0 1px 1px rgba(255,255,255,0.1)"
                }}
                exit={{ opacity: 0, scale: 0.9, y: callState === "incoming" ? -100 : "-35%" }}
                transition={{
                  y: { type: "spring", stiffness: 300, damping: 25 },
                  boxShadow: { repeat: Infinity, duration: 2, ease: "easeInOut" }
                }}
                style={{
                  position: "fixed",
                  top: callState === "incoming" ? 24 : "50%",
                  left: "50%",
                  x: "-50%",
                  width: activeGroupCall || (callState === "active" && callType === "video") ? 640 : 400,
                  background: "rgba(20, 20, 25, 0.85)",
                  border: "1px solid rgba(188,19,254,0.3)",
                  borderRadius: 20,
                  padding: 28,
                  zIndex: 251,
                  display: "flex",
                  flexDirection: "column",
                  alignItems: "center"
                }}
              >
                {/* Outgoing or Incoming Call View */}
                {!activeGroupCall && callState !== "active" && (
                  <div style={{ display: "flex", flexDirection: "column", alignItems: "center", width: "100%" }}>
                    <div style={{ position: "relative", marginBottom: 24 }}>
                      <motion.div
                        animate={{ scale: [1, 1.4, 1], opacity: [0.6, 0, 0.6] }}
                        transition={{ repeat: Infinity, duration: 2, ease: "easeInOut" }}
                        style={{
                          position: "absolute",
                          inset: -12,
                          borderRadius: "50%",
                          background: callState === "calling" ? "rgba(188, 19, 254, 0.25)" : "rgba(34, 197, 94, 0.25)"
                        }}
                      />
                      <img
                        src={callPartner.avatar || `https://api.dicebear.com/7.x/initials/svg?seed=${encodeURIComponent(callPartner.name)}&background=bc13fe&color=fff`}
                        alt={callPartner.name}
                        style={{ width: 110, height: 110, borderRadius: "50%", border: "3px solid var(--purple)", objectFit: "cover", position: "relative", zIndex: 1 }}
                      />
                    </div>

                    <h3 style={{ margin: "0 0 4px", fontSize: "1.35rem", fontWeight: 700, color: "#fff", fontFamily: "var(--font-headline)" }}>{callPartner.name}</h3>
                    <p style={{ margin: "0 0 24px", fontSize: "0.8rem", color: "var(--outline)" }}>@{callPartner.username}</p>

                    <div style={{ fontSize: "0.95rem", color: "#e2e2e2", marginBottom: 36, fontWeight: 500, letterSpacing: "0.03em" }}>
                      {callState === "calling" ? "Calling..." : `Incoming ${callType} call...`}
                    </div>

                    <div style={{ display: "flex", gap: 20 }}>
                      {callState === "incoming" && (
                        <button
                          onClick={acceptCall}
                          style={{
                            background: "#22c55e",
                            color: "#fff",
                            border: "none",
                            width: 60,
                            height: 60,
                            borderRadius: "50%",
                            display: "flex",
                            alignItems: "center",
                            justifyContent: "center",
                            cursor: "pointer",
                            boxShadow: "0 8px 20px rgba(34,197,94,0.3)"
                          }}
                          title="Accept Call"
                        >
                          <Phone size={24} />
                        </button>
                      )}
                      <button
                        onClick={callState === "calling" ? () => endCall() : declineCall}
                        style={{
                          background: "#ef4444",
                          color: "#fff",
                          border: "none",
                          width: 60,
                          height: 60,
                          borderRadius: "50%",
                          display: "flex",
                          alignItems: "center",
                          justifyContent: "center",
                          cursor: "pointer",
                          boxShadow: "0 8px 20px rgba(239,68,68,0.3)"
                        }}
                        title={callState === "calling" ? "Cancel Call" : "Decline Call"}
                      >
                        <PhoneOff size={24} />
                      </button>
                    </div>
                  </div>
                )}

                {/* Active 1:1 Call View */}
                {!activeGroupCall && callState === "active" && (
                  <div style={{ display: "flex", flexDirection: "column", alignItems: "center", width: "100%" }}>
                    {callType === "video" ? (
                      /* Premium Simulated Video Streams */
                      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 16, width: "100%", height: 260, marginBottom: 24 }}>
                        {/* Remote Video */}
                        <div style={{ position: "relative", background: "linear-gradient(45deg, #1f122e, #0f1c24)", borderRadius: 14, overflow: "hidden", border: "1px solid rgba(255,255,255,0.06)", display: "flex", alignItems: "center", justifyContent: "center" }}>
                          <img
                            src={callPartner.avatar || `https://api.dicebear.com/7.x/initials/svg?seed=${encodeURIComponent(callPartner.name)}&background=bc13fe&color=fff`}
                            alt={callPartner.name}
                            style={{ width: 80, height: 80, borderRadius: "50%", objectFit: "cover", opacity: 0.6, border: "2px solid var(--purple)" }}
                          />
                          <div style={{ position: "absolute", bottom: 12, left: 12, fontSize: "0.75rem", background: "rgba(0,0,0,0.6)", padding: "4px 8px", borderRadius: 6, color: "#fff" }}>
                            {callPartner.name} (Remote)
                          </div>
                          {/* Animated grid filter overlay to look premium */}
                          <div style={{ position: "absolute", inset: 0, background: "linear-gradient(rgba(188,19,254,0.05) 50%, rgba(0,0,0,0.2) 50%)", backgroundSize: "100% 4px", pointerEvents: "none" }} />
                        </div>
                        {/* Local Video */}
                        <div style={{ position: "relative", background: "linear-gradient(45deg, #0f1c24, #1f122e)", borderRadius: 14, overflow: "hidden", border: "1px solid rgba(255,255,255,0.06)", display: "flex", alignItems: "center", justifyContent: "center" }}>
                          <img
                            src={currentUser?.avatar || `https://api.dicebear.com/7.x/initials/svg?seed=${encodeURIComponent(currentUser?.name || "Me")}&background=00eefc&color=000`}
                            alt="Me"
                            style={{ width: 80, height: 80, borderRadius: "50%", objectFit: "cover", opacity: 0.6, border: "2px solid var(--cyan-glow)" }}
                          />
                          <div style={{ position: "absolute", bottom: 12, left: 12, fontSize: "0.75rem", background: "rgba(0,0,0,0.6)", padding: "4px 8px", borderRadius: 6, color: "#fff" }}>
                            You
                          </div>
                          <div style={{ position: "absolute", inset: 0, background: "linear-gradient(rgba(0,238,252,0.05) 50%, rgba(0,0,0,0.2) 50%)", backgroundSize: "100% 4px", pointerEvents: "none" }} />
                        </div>
                      </div>
                    ) : (
                      /* Premium Voice Call View with audio bars */
                      <div style={{ display: "flex", flexDirection: "column", alignItems: "center", marginBottom: 24 }}>
                        <div style={{ display: "flex", gap: 32, alignItems: "center", marginBottom: 24 }}>
                          <img
                            src={currentUser?.avatar || `https://api.dicebear.com/7.x/initials/svg?seed=${encodeURIComponent(currentUser?.name || "Me")}&background=00eefc&color=000`}
                            alt="Me"
                            style={{ width: 70, height: 70, borderRadius: "50%", border: "2.5px solid var(--cyan-glow)", objectFit: "cover" }}
                          />
                          {/* Animated voice bars */}
                          <div style={{ display: "flex", gap: 4, alignItems: "center", height: 30 }}>
                            {[1, 2, 3, 4, 5, 4, 3, 2, 1].map((x, idx) => (
                              <motion.div
                                key={idx}
                                animate={{ height: [10, 30, 10] }}
                                transition={{ repeat: Infinity, duration: 1 + (idx * 0.1), ease: "easeInOut" }}
                                style={{ width: 3, background: "var(--purple-glow)", borderRadius: 1.5 }}
                              />
                            ))}
                          </div>
                          <img
                            src={callPartner.avatar || `https://api.dicebear.com/7.x/initials/svg?seed=${encodeURIComponent(callPartner.name)}&background=bc13fe&color=fff`}
                            alt={callPartner.name}
                            style={{ width: 70, height: 70, borderRadius: "50%", border: "2.5px solid var(--purple)", objectFit: "cover" }}
                          />
                        </div>
                        <h3 style={{ margin: "0 0 4px", fontSize: "1.2rem", color: "#fff" }}>{callPartner.name}</h3>
                        <p style={{ margin: 0, fontSize: "0.75rem", color: "var(--outline)" }}>Direct {callType} call active</p>
                      </div>
                    )}

                    <div style={{ fontSize: "1.1rem", fontFamily: "var(--font-data)", color: "var(--cyan-glow)", marginBottom: 32, fontWeight: 700 }}>
                      {formatDuration(callDuration)}
                    </div>

                    {/* Controls Bar */}
                    <div style={{ display: "flex", gap: 16, alignItems: "center" }}>
                      <button
                        onClick={() => setCallMuted(!callMuted)}
                        style={{
                          background: callMuted ? "#ef4444" : "rgba(255,255,255,0.06)",
                          color: "#fff",
                          border: "1px solid rgba(255,255,255,0.1)",
                          width: 48,
                          height: 48,
                          borderRadius: "50%",
                          display: "flex",
                          alignItems: "center",
                          justifyContent: "center",
                          cursor: "pointer",
                          transition: "all 0.2s"
                        }}
                        title={callMuted ? "Unmute Mic" : "Mute Mic"}
                      >
                        {callMuted ? <MicOff size={20} /> : <Mic size={20} />}
                      </button>
                      <button
                        onClick={() => endCall()}
                        style={{
                          background: "#ef4444",
                          color: "#fff",
                          border: "none",
                          width: 56,
                          height: 56,
                          borderRadius: "50%",
                          display: "flex",
                          alignItems: "center",
                          justifyContent: "center",
                          cursor: "pointer",
                          boxShadow: "0 8px 20px rgba(239,68,68,0.3)"
                        }}
                        title="End Call"
                      >
                        <PhoneOff size={22} />
                      </button>
                      <button
                        onClick={() => setCallSpeaker(!callSpeaker)}
                        style={{
                          background: !callSpeaker ? "rgba(255,255,255,0.06)" : "rgba(34,197,94,0.15)",
                          color: !callSpeaker ? "#fff" : "#22c55e",
                          border: !callSpeaker ? "1px solid rgba(255,255,255,0.1)" : "1px solid rgba(34,197,94,0.3)",
                          width: 48,
                          height: 48,
                          borderRadius: "50%",
                          display: "flex",
                          alignItems: "center",
                          justifyContent: "center",
                          cursor: "pointer",
                          transition: "all 0.2s"
                        }}
                        title="Toggle Speaker"
                      >
                        {callSpeaker ? <Volume2 size={20} /> : <VolumeX size={20} />}
                      </button>
                      <button
                        onClick={() => setAddUserModalOpen(true)}
                        style={{
                          background: "rgba(255,255,255,0.06)",
                          color: "#fff",
                          border: "1px solid rgba(255,255,255,0.1)",
                          width: 48,
                          height: 48,
                          borderRadius: "50%",
                          display: "flex",
                          alignItems: "center",
                          justifyContent: "center",
                          cursor: "pointer",
                          transition: "all 0.2s"
                        }}
                        title="Add Player"
                      >
                        <Plus size={20} />
                      </button>
                    </div>
                  </div>
                )}

                {/* Group Call View */}
                {activeGroupCall && (
                  <div style={{ display: "flex", flexDirection: "column", alignItems: "center", width: "100%" }}>
                    <h3 style={{ margin: "0 0 4px", fontSize: "1.25rem", color: "#fff", fontFamily: "var(--font-headline)" }}>{activeGroup?.name}</h3>
                    <p style={{ margin: "0 0 24px", fontSize: "0.75rem", color: "var(--cyan-glow)" }}>Active Group Call</p>

                    {/* Participant Grid */}
                    <div style={{
                      display: "grid",
                      gridTemplateColumns: "repeat(auto-fill, minmax(110px, 1fr))",
                      gap: 16,
                      width: "100%",
                      maxHeight: 280,
                      overflowY: "auto",
                      background: "rgba(0,0,0,0.2)",
                      borderRadius: 14,
                      padding: 16,
                      marginBottom: 24,
                      border: "1px solid rgba(255,255,255,0.04)"
                    }}>
                      {/* Self participant */}
                      <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 8 }}>
                        <div style={{ position: "relative" }}>
                          <img
                            src={currentUser?.avatar || `https://api.dicebear.com/7.x/initials/svg?seed=${encodeURIComponent(currentUser?.name || "Me")}&background=00eefc&color=000`}
                            alt="You"
                            style={{ width: 56, height: 56, borderRadius: "50%", border: "2px solid var(--cyan-glow)", objectFit: "cover" }}
                          />
                          <span style={{ position: "absolute", bottom: 0, right: 0, width: 12, height: 12, borderRadius: "50%", background: "#22c55e", border: "2px solid #14161a" }} />
                        </div>
                        <span style={{ fontSize: "0.75rem", color: "#fff", fontWeight: 600, textAlign: "center", width: "100%", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>You</span>
                      </div>

                      {/* Other participants */}
                      {(activeGroup?.members || [])
                        .filter((m: any) => (m._id || m.id) !== myId && activeGroupCall.participants?.includes((m._id || m.id)?.toString()))
                        .map((m: any) => (
                          <div key={m._id || m.id} style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 8 }}>
                            <div style={{ position: "relative" }}>
                              <img
                                src={m.avatar || `https://api.dicebear.com/7.x/initials/svg?seed=${encodeURIComponent(m.name)}&background=bc13fe&color=fff`}
                                alt={m.name}
                                style={{ width: 56, height: 56, borderRadius: "50%", border: "2px solid var(--purple)", objectFit: "cover" }}
                              />
                              <span style={{ position: "absolute", bottom: 0, right: 0, width: 12, height: 12, borderRadius: "50%", background: "#22c55e", border: "2px solid #14161a" }} />
                            </div>
                            <span style={{ fontSize: "0.75rem", color: "#e2e2e2", fontWeight: 500, textAlign: "center", width: "100%", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{m.name}</span>
                          </div>
                        ))}
                    </div>

                    <div style={{ fontSize: "1.1rem", fontFamily: "var(--font-data)", color: "var(--cyan-glow)", marginBottom: 28, fontWeight: 700 }}>
                      {formatDuration(callDuration)}
                    </div>

                    {/* Group Call Controls */}
                    <div style={{ display: "flex", gap: 16 }}>
                      <button
                        onClick={() => setCallMuted(!callMuted)}
                        style={{
                          background: callMuted ? "#ef4444" : "rgba(255,255,255,0.06)",
                          color: "#fff",
                          border: "1px solid rgba(255,255,255,0.1)",
                          width: 48,
                          height: 48,
                          borderRadius: "50%",
                          display: "flex",
                          alignItems: "center",
                          justifyContent: "center",
                          cursor: "pointer"
                        }}
                        title={callMuted ? "Unmute Mic" : "Mute Mic"}
                      >
                        {callMuted ? <MicOff size={20} /> : <Mic size={20} />}
                      </button>
                      <button
                        onClick={leaveGroupCall}
                        style={{
                          background: "#ef4444",
                          color: "#fff",
                          border: "none",
                          padding: "0 24px",
                          height: 48,
                          borderRadius: 24,
                          display: "flex",
                          alignItems: "center",
                          gap: 8,
                          fontWeight: 700,
                          fontSize: "0.85rem",
                          cursor: "pointer",
                          boxShadow: "0 8px 20px rgba(239,68,68,0.3)"
                        }}
                      >
                        <PhoneOff size={16} /> Disconnect
                      </button>
                      <button
                        onClick={() => setAddUserModalOpen(true)}
                        style={{
                          background: "rgba(255,255,255,0.06)",
                          color: "#fff",
                          border: "1px solid rgba(255,255,255,0.1)",
                          width: 48,
                          height: 48,
                          borderRadius: "50%",
                          display: "flex",
                          alignItems: "center",
                          justifyContent: "center",
                          cursor: "pointer",
                          transition: "all 0.2s"
                        }}
                        title="Add Player"
                      >
                        <Plus size={20} />
                      </button>
                    </div>
                  </div>
                )}
              </motion.div>
            </>
          )}
        </AnimatePresence>

        {/* Add User to Call Modal */}
        <AnimatePresence>
          {addUserModalOpen && (
            <>
              <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={() => { setAddUserModalOpen(false); setAddUserSearchQuery(""); }} style={{ position: "fixed", inset: 0, background: "rgba(0,0,0,0.6)", zIndex: 300 }} />
              <motion.div initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.95 }} style={{
                position: "fixed", top: "20%", left: "50%", transform: "translateX(-50%)",
                width: 420, background: "#14161a", border: "1px solid rgba(188,19,254,0.3)",
                borderRadius: 14, padding: 24, zIndex: 301, boxShadow: "0 20px 60px rgba(0,0,0,0.8)"
              }}>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 16 }}>
                  <h3 style={{ margin: 0, fontFamily: "var(--font-headline)", fontSize: "1rem", color: "#e2e2e2" }}>Add Player to Call</h3>
                  <button onClick={() => { setAddUserModalOpen(false); setAddUserSearchQuery(""); }} style={{ background: "transparent", border: "none", cursor: "pointer", color: "var(--outline)" }}><X size={18} /></button>
                </div>
                <div style={{ position: "relative", marginBottom: 12 }}>
                  <Search size={14} style={{ position: "absolute", left: 12, top: "50%", transform: "translateY(-50%)", color: "var(--outline)" }} />
                  <input
                    autoFocus
                    value={addUserSearchQuery}
                    onChange={e => setAddUserSearchQuery(e.target.value)}
                    placeholder="Search by name or username..."
                    style={{
                      width: "100%", background: "var(--surface-dim)", border: "1px solid rgba(188,19,254,0.2)",
                      borderRadius: 8, padding: "10px 12px 10px 34px", color: "#e2e2e2", fontSize: "0.875rem", outline: "none", boxSizing: "border-box"
                    }}
                  />
                  {addUserSearchLoading && <Loader2 size={14} style={{ position: "absolute", right: 12, top: "50%", transform: "translateY(-50%)", color: "var(--outline)", animation: "spin 1s linear infinite" }} />}
                </div>
                <div style={{ display: "flex", flexDirection: "column", gap: 6, maxHeight: 280, overflowY: "auto" }}>
                  {addUserSearchQuery && addUserSearchResults.length === 0 && !addUserSearchLoading && <div style={{ textAlign: "center", color: "var(--outline)", fontSize: "0.8rem", padding: 20 }}>No users found for &quot;{addUserSearchQuery}&quot;</div>}
                  {!addUserSearchQuery && <div style={{ textAlign: "center", color: "var(--outline)", fontSize: "0.75rem", padding: 20 }}>Type a name or username to search players</div>}
                  {addUserSearchResults.map(u => (
                    <button
                      key={u._id}
                      onClick={() => handleAddUserToCall(u)}
                      style={{
                        display: "flex", alignItems: "center", gap: 12, padding: "10px 12px",
                        background: "rgba(255,255,255,0.03)", border: "1px solid rgba(255,255,255,0.06)",
                        borderRadius: 8, cursor: "pointer", textAlign: "left", transition: "all 0.2s", width: "100%"
                      }}
                      onMouseEnter={e => (e.currentTarget.style.background = "rgba(188,19,254,0.08)")}
                      onMouseLeave={e => (e.currentTarget.style.background = "rgba(255,255,255,0.03)")}
                    >
                      <img src={u.avatar || `https://api.dicebear.com/7.x/initials/svg?seed=${encodeURIComponent(u.name)}&background=bc13fe&color=fff`} alt={u.name} style={{ width: 36, height: 36, borderRadius: "50%", objectFit: "cover" }} />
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
      </div>
    </AppLayout>
  );
}
