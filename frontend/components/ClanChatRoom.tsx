"use client";
import { useState, useEffect, useRef } from "react";
import { motion } from "motion/react";
import { Send, Loader2, ShieldAlert } from "lucide-react";
import { api } from "@/lib/api";
import { pusherClient } from "@/lib/pusher";

interface Message {
  _id: string;
  content: string;
  sender: {
    _id: string;
    name: string;
    username?: string;
    avatar?: string;
    tag?: string;
  };
  createdAt: string;
}

export default function ClanChatRoom({ clanId, currentUserId }: { clanId: string, currentUserId: string }) {
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState("");
  const messagesEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    fetchHistory();

    const channelName = `private-user-${currentUserId}`;
    const channel = pusherClient.subscribe(channelName);
    
    channel.bind("message-received", (data: any) => {
      if (data.channel === "clan" && data.message.clan === clanId) {
        setMessages(prev => {
          // Avoid duplicates
          if (prev.find(m => m._id === data.message._id)) return prev;
          return [...prev, data.message];
        });
      }
    });

    return () => {
      channel.unbind("message-received");
      pusherClient.unsubscribe(channelName);
    };
  }, [clanId, currentUserId]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  const fetchHistory = async () => {
    try {
      const res = await api.client.get(`/messages/clan/${clanId}`);
      setMessages(res.data.data || []);
    } catch (err: any) {
      console.error("Failed to load clan chat:", err);
      setError("Failed to load chat history");
    } finally {
      setLoading(false);
    }
  };

  const handleSend = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!input.trim() || sending) return;

    const messageText = input.trim();
    setInput("");
    setSending(true);

    try {
      const res = await api.client.post("/messages", {
        channel: "clan",
        clanId,
        content: messageText
      });
      // Add own message locally
      if (res.data.success) {
        setMessages(prev => [...prev, res.data.data]);
      }
    } catch (err: any) {
      alert(err.response?.data?.message || "Failed to send message");
    } finally {
      setSending(false);
    }
  };

  if (loading) {
    return (
      <div className="glass" style={{ height: 500, display: "flex", alignItems: "center", justifyContent: "center" }}>
        <Loader2 className="animate-spin" size={32} color="var(--purple)" />
      </div>
    );
  }

  if (error) {
    return (
      <div className="glass" style={{ padding: 32, textAlign: "center", color: "#ef4444" }}>
        <ShieldAlert size={32} style={{ margin: "0 auto 12px" }} />
        <p>{error}</p>
      </div>
    );
  }

  return (
    <div className="glass" style={{ display: "flex", flexDirection: "column", height: 600, overflow: "hidden" }}>
      {/* Chat Header */}
      <div style={{ padding: "16px 20px", borderBottom: "1px solid rgba(255,255,255,0.06)", background: "rgba(0,0,0,0.2)" }}>
        <h3 className="headline-md" style={{ fontSize: "1.1rem", margin: 0, color: "var(--cyan-glow)", display: "flex", alignItems: "center", gap: 8 }}>
          <span style={{ display: "inline-block", width: 8, height: 8, borderRadius: "50%", background: "#4ade80", boxShadow: "0 0 10px #4ade80" }} />
          Clan Secure Channel
        </h3>
        <p style={{ margin: "4px 0 0", fontSize: "0.75rem", color: "var(--outline)" }}>
          End-to-end encrypted room. Only current members can read or send messages.
        </p>
      </div>

      {/* Chat Messages Area */}
      <div style={{ flex: 1, overflowY: "auto", padding: 20, display: "flex", flexDirection: "column", gap: 16 }}>
        {messages.length === 0 ? (
          <div style={{ margin: "auto", textAlign: "center", color: "var(--outline)", fontSize: "0.85rem" }}>
            No messages yet. Be the first to say hello to your clan!
          </div>
        ) : (
          messages.map(msg => {
            const isMe = msg.sender?._id === currentUserId;
            const senderName = msg.sender?.name || msg.sender?.username || "Unknown";
            const avatar = msg.sender?.avatar || `https://api.dicebear.com/7.x/initials/svg?seed=${encodeURIComponent(senderName)}&background=bc13fe&color=fff`;
            
            return (
              <motion.div 
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                key={msg._id} 
                style={{ 
                  display: "flex", 
                  gap: 12, 
                  alignSelf: isMe ? "flex-end" : "flex-start",
                  flexDirection: isMe ? "row-reverse" : "row",
                  maxWidth: "80%"
                }}
              >
                <img src={avatar} alt={senderName} style={{ width: 32, height: 32, borderRadius: "50%", flexShrink: 0 }} />
                <div style={{ display: "flex", flexDirection: "column", alignItems: isMe ? "flex-end" : "flex-start" }}>
                  <div style={{ fontSize: "0.7rem", color: "var(--outline)", marginBottom: 4, display: "flex", gap: 6, alignItems: "baseline", flexDirection: isMe ? "row-reverse" : "row" }}>
                    <span style={{ fontWeight: 600, color: isMe ? "var(--purple-glow)" : "var(--cyan-glow)" }}>{isMe ? "You" : senderName}</span>
                    <span style={{ opacity: 0.7 }}>{new Date(msg.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>
                  </div>
                  <div style={{
                    padding: "10px 14px",
                    borderRadius: 12,
                    background: isMe ? "var(--purple)" : "rgba(255,255,255,0.05)",
                    color: "#fff",
                    fontSize: "0.9rem",
                    lineHeight: 1.4,
                    borderBottomRightRadius: isMe ? 2 : 12,
                    borderBottomLeftRadius: isMe ? 12 : 2,
                    border: isMe ? "none" : "1px solid rgba(255,255,255,0.1)",
                    wordBreak: "break-word"
                  }}>
                    {msg.content}
                  </div>
                </div>
              </motion.div>
            );
          })
        )}
        <div ref={messagesEndRef} />
      </div>

      {/* Input Area */}
      <div style={{ padding: "16px 20px", borderTop: "1px solid rgba(255,255,255,0.06)", background: "rgba(0,0,0,0.2)" }}>
        <form onSubmit={handleSend} style={{ display: "flex", gap: 10 }}>
          <input 
            type="text" 
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="Type a message to your clan..."
            style={{
              flex: 1,
              background: "rgba(0,0,0,0.4)",
              border: "1px solid rgba(255,255,255,0.1)",
              borderRadius: 8,
              padding: "12px 16px",
              color: "#fff",
              fontSize: "0.9rem",
              outline: "none",
              transition: "border-color 0.2s"
            }}
            onFocus={(e) => e.target.style.borderColor = "var(--purple)"}
            onBlur={(e) => e.target.style.borderColor = "rgba(255,255,255,0.1)"}
          />
          <button 
            type="submit" 
            disabled={!input.trim() || sending}
            className="btn-primary"
            style={{ padding: "0 20px", display: "flex", alignItems: "center", gap: 8, opacity: (!input.trim() || sending) ? 0.5 : 1 }}
          >
            {sending ? <Loader2 size={18} className="animate-spin" /> : <Send size={18} />}
            <span>Send</span>
          </button>
        </form>
      </div>
    </div>
  );
}
