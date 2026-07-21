"use client";
import { motion } from "motion/react";
import AppLayout from "@/components/layout/AppLayout";
import { Users, MessageSquare, ChevronRight, Send, Check, X } from "lucide-react";
import { useParams } from "next/navigation";
import Link from "next/link";
import { useState, useEffect } from "react";
import { api } from "@/lib/api";
import { useLiveData } from "@/lib/useLiveData";
import { getUserId } from "@/lib/utils";

export default function CommunityDetailPage() {
  const params = useParams();
  const id = params.id as string;

  const { data: community, loading: communityLoading, refresh: refreshCommunity } = useLiveData(
    () => api.communities.getById(id),
    { interval: 30000 }
  );
  const { data: apiPosts = [], refresh: refreshPosts } = useLiveData(
    () => api.communities.getPosts(id),
    { interval: 20000 }
  );

  const [postText, setPostText] = useState("");
  const [currentUser, setCurrentUser] = useState<any>(null);
  const [joining, setJoining] = useState(false);

  useEffect(() => {
    api.auth.getProfile().then(setCurrentUser).catch(() => {});
  }, []);

  useEffect(() => {
    if (!id || !currentUser) return;
    
    // Ping redis presence
    api.communities.sendPresence(id).catch(() => {});
    const interval = setInterval(() => {
      api.communities.sendPresence(id).catch(() => {});
    }, 30000);
    
    return () => clearInterval(interval);
  }, [id, currentUser]);

  const userId = getUserId(currentUser);
  const memberIds = (community?.members || []).map((m: any) => String(m._id || m));
  const joined = userId ? memberIds.includes(userId) : false;

  const posts = (apiPosts ?? []).map((p: any) => ({
    id: p._id || p.id,
    author: p.author?.name || "User",
    avatar: p.author?.avatar || `https://ui-avatars.com/api/?name=User&background=bc13fe&color=fff`,
    text: p.text || "",
    time: p.createdAt ? new Date(p.createdAt).toLocaleString() : "Recently",
    winMatches: p.winMatches ?? 0,
    lossMatches: p.lossMatches ?? 0,
    userVotedWin: !!p.userVotedWin,
    userVotedLoss: !!p.userVotedLoss,
    replies: p.replies ?? 0,
  }));

  const handleWinClick = async (postId: string) => {
    try {
      await api.communities.reactToPost(id, postId, "win");
      refreshPosts();
    } catch {
      alert("Please log in to react to posts.");
    }
  };

  const handleLossClick = async (postId: string) => {
    try {
      await api.communities.reactToPost(id, postId, "loss");
      refreshPosts();
    } catch {
      alert("Please log in to react to posts.");
    }
  };

  const handleJoinToggle = async () => {
    setJoining(true);
    try {
      await api.communities.join(id);
      refreshCommunity();
    } catch {
      alert("Please log in to join communities.");
    } finally {
      setJoining(false);
    }
  };

  const handleNewPost = async () => {
    if (!postText.trim()) return;
    try {
      await api.communities.createPost(id, postText.trim());
      setPostText("");
      refreshPosts();
    } catch {
      alert("Please log in to post.");
    }
  };

  if (communityLoading || !community) {
    const skeletonPulse: React.CSSProperties = {
      background: "linear-gradient(90deg, rgba(255,255,255,0.04) 25%, rgba(255,255,255,0.08) 50%, rgba(255,255,255,0.04) 75%)",
      backgroundSize: "200% 100%",
      animation: "shimmer 1.5s infinite",
      borderRadius: 8,
    };
    return (
      <AppLayout>
        <style>{`@keyframes shimmer { 0% { background-position: 200% 0; } 100% { background-position: -200% 0; } }`}</style>
        <div style={{ maxWidth: 900 }}>
          {/* Breadcrumb skeleton */}
          <div style={{ display: "flex", gap: 8, marginBottom: 20 }}>
            <div style={{ ...skeletonPulse, width: 100, height: 14 }} />
            <div style={{ ...skeletonPulse, width: 12, height: 14 }} />
            <div style={{ ...skeletonPulse, width: 140, height: 14 }} />
          </div>
          {/* Header card skeleton */}
          <div className="glass" style={{ padding: "28px 32px", marginBottom: 24 }}>
            <div style={{ display: "flex", gap: 16, alignItems: "center", marginBottom: 16 }}>
              <div style={{ ...skeletonPulse, width: 64, height: 64, borderRadius: 14, flexShrink: 0 }} />
              <div style={{ flex: 1 }}>
                <div style={{ ...skeletonPulse, width: "60%", height: 22, marginBottom: 10 }} />
                <div style={{ display: "flex", gap: 10 }}>
                  <div style={{ ...skeletonPulse, width: 70, height: 18, borderRadius: 12 }} />
                  <div style={{ ...skeletonPulse, width: 100, height: 18 }} />
                </div>
              </div>
              <div style={{ ...skeletonPulse, width: 120, height: 34, borderRadius: 8 }} />
            </div>
            <div style={{ ...skeletonPulse, width: "90%", height: 14, marginBottom: 8 }} />
            <div style={{ ...skeletonPulse, width: "70%", height: 14 }} />
          </div>
          {/* Compose bar skeleton */}
          <div className="glass" style={{ padding: "16px 20px", marginBottom: 20 }}>
            <div style={{ display: "flex", gap: 12, alignItems: "center" }}>
              <div style={{ ...skeletonPulse, width: 36, height: 36, borderRadius: "50%", flexShrink: 0 }} />
              <div style={{ ...skeletonPulse, flex: 1, height: 38, borderRadius: 8 }} />
              <div style={{ ...skeletonPulse, width: 40, height: 34, borderRadius: 8 }} />
            </div>
          </div>
          {/* Post card skeletons */}
          {[0, 1, 2].map(i => (
            <div key={i} className="glass" style={{ padding: "18px 22px", marginBottom: 14 }}>
              <div style={{ display: "flex", gap: 12 }}>
                <div style={{ ...skeletonPulse, width: 38, height: 38, borderRadius: "50%", flexShrink: 0 }} />
                <div style={{ flex: 1 }}>
                  <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 10 }}>
                    <div style={{ ...skeletonPulse, width: 120, height: 14 }} />
                    <div style={{ ...skeletonPulse, width: 80, height: 12 }} />
                  </div>
                  <div style={{ ...skeletonPulse, width: "95%", height: 14, marginBottom: 6 }} />
                  <div style={{ ...skeletonPulse, width: "60%", height: 14, marginBottom: 14 }} />
                  <div style={{ display: "flex", gap: 12 }}>
                    <div style={{ ...skeletonPulse, width: 100, height: 28, borderRadius: 6 }} />
                    <div style={{ ...skeletonPulse, width: 100, height: 28, borderRadius: 6 }} />
                    <div style={{ ...skeletonPulse, width: 80, height: 28, borderRadius: 6, marginLeft: "auto" }} />
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>
      </AppLayout>
    );
  }

  const communityDesc = community.desc || community.description || "";
  const memberCount = community.memberCount ?? community.members?.length ?? 0;

  return (
    <AppLayout>
      <div style={{ maxWidth: 900 }}>
        <div style={{ fontFamily: "var(--font-data)", fontSize: "0.7rem", color: "var(--outline)", marginBottom: 20, display: "flex", alignItems: "center", gap: 8 }}>
          <Link href="/communities" style={{ color: "var(--outline)", textDecoration: "none" }}>Communities</Link>
          <ChevronRight size={12} />
          <span style={{ color: "var(--on-surface-variant)" }}>{community.name}</span>
        </div>

        <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }}>
          <div className="glass gradient-border" style={{ padding: "28px 32px", marginBottom: 24, position: "relative", overflow: "hidden" }}>
            <div className="bg-radial-purple" style={{ position: "absolute", inset: 0, opacity: 0.4 }} />
            <div style={{ position: "relative", zIndex: 1, display: "flex", justifyContent: "space-between", alignItems: "flex-start", flexWrap: "wrap", gap: 16 }}>
              <div style={{ display: "flex", gap: 16, alignItems: "center" }}>
                <div style={{ width: 64, height: 64, borderRadius: 14, background: "rgba(188,19,254,0.1)", border: `1px solid ${community.color}`, display: "flex", alignItems: "center", justifyContent: "center", fontSize: "2rem" }}>
                  {community.icon}
                </div>
                <div>
                  <h1 className="headline-lg" style={{ margin: 0, fontSize: "1.5rem" }}>{community.name}</h1>
                  <div style={{ display: "flex", gap: 12, marginTop: 6, flexWrap: "wrap" }}>
                    <span className="badge-purple">{community.category}</span>
                    <span style={{ fontFamily: "var(--font-data)", fontSize: "0.7rem", color: "var(--outline)" }}>
                      <Users size={12} style={{ verticalAlign: "middle", marginRight: 4 }} />{memberCount.toLocaleString()} members
                    </span>
                    <span style={{ fontFamily: "var(--font-data)", fontSize: "0.7rem", color: "#10b981", display: "flex", alignItems: "center", gap: 4 }}>
                      <span style={{ width: 6, height: 6, borderRadius: "50%", background: "#10b981", boxShadow: "0 0 8px #10b981" }} />
                      {community.onlineCount || 0} online
                    </span>
                  </div>
                </div>
              </div>
              <button
                className={joined ? "btn-ghost btn-sm" : "btn-primary btn-sm"}
                onClick={handleJoinToggle}
                disabled={joining}
              >
                {joined ? "✓ Joined" : "Join Community"}
              </button>
            </div>
            <p style={{ position: "relative", zIndex: 1, color: "var(--on-surface-variant)", fontSize: "0.875rem", marginTop: 16, lineHeight: 1.6 }}>
              {communityDesc}
            </p>
          </div>
        </motion.div>

        <div className="glass" style={{ padding: "16px 20px", marginBottom: 20 }}>
          <div style={{ display: "flex", gap: 12 }}>
            <img src={currentUser ? (currentUser.avatar || `https://ui-avatars.com/api/?name=${encodeURIComponent(currentUser.name || currentUser.username || "User")}&background=bc13fe&color=fff`) : "https://ui-avatars.com/api/?name=User&background=bc13fe&color=fff"} alt="You" style={{ width: 36, height: 36, borderRadius: "50%", flexShrink: 0 }} />
            <input
              value={postText}
              onChange={e => setPostText(e.target.value)}
              onKeyDown={e => e.key === "Enter" && handleNewPost()}
              placeholder="Share something with the community..."
              style={{ flex: 1, background: "rgba(255,255,255,0.04)", border: "1px solid rgba(255,255,255,0.08)", borderRadius: 8, padding: "9px 14px", color: "#e2e2e2", fontFamily: "var(--font-body)", fontSize: "0.875rem", outline: "none" }}
            />
            <button className="btn-primary btn-sm" onClick={handleNewPost}><Send size={14} /></button>
          </div>
        </div>

        <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
          {posts.length === 0 && (
            <div className="glass" style={{ padding: 32, textAlign: "center", color: "var(--outline)" }}>
              No posts yet. Be the first to share something.
            </div>
          )}
          {posts.map((post, i) => (
            <motion.div key={post.id} initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.06 }} className="glass glass-hover" style={{ padding: "18px 22px" }}>
              <div style={{ display: "flex", gap: 12 }}>
                <img src={post.avatar} alt={post.author} style={{ width: 38, height: 38, borderRadius: "50%", flexShrink: 0 }} />
                <div style={{ flex: 1 }}>
                  <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 6 }}>
                    <span style={{ fontWeight: 600, fontSize: "0.9rem" }}>{post.author}</span>
                    <span style={{ fontFamily: "var(--font-data)", fontSize: "0.6rem", color: "var(--outline)" }}>{post.time}</span>
                  </div>
                  <p style={{ fontSize: "0.875rem", color: "var(--on-surface-variant)", lineHeight: 1.6, marginBottom: 12 }}>{post.text}</p>
                  <div style={{ display: "flex", gap: 12, alignItems: "center" }}>
                    <button
                      onClick={() => handleWinClick(post.id)}
                      style={{
                        display: "flex",
                        alignItems: "center",
                        gap: 6,
                        background: post.userVotedWin ? "rgba(74,222,128,0.12)" : "rgba(255,255,255,0.02)",
                        border: `1px solid ${post.userVotedWin ? "rgba(74,222,128,0.3)" : "rgba(255,255,255,0.08)"}`,
                        borderRadius: 6,
                        padding: "5px 10px",
                        color: post.userVotedWin ? "#4ade80" : "var(--outline)",
                        fontFamily: "var(--font-data)",
                        fontSize: "0.7rem",
                        cursor: "pointer",
                        transition: "all 0.2s"
                      }}
                    >
                      <Check size={12} strokeWidth={post.userVotedWin ? 3 : 2} /> WIN MATCH · {post.winMatches}
                    </button>
                    <button
                      onClick={() => handleLossClick(post.id)}
                      style={{
                        display: "flex",
                        alignItems: "center",
                        gap: 6,
                        background: post.userVotedLoss ? "rgba(248,113,113,0.12)" : "rgba(255,255,255,0.02)",
                        border: `1px solid ${post.userVotedLoss ? "rgba(248,113,113,0.3)" : "rgba(255,255,255,0.08)"}`,
                        borderRadius: 6,
                        padding: "5px 10px",
                        color: post.userVotedLoss ? "#f87171" : "var(--outline)",
                        fontFamily: "var(--font-data)",
                        fontSize: "0.7rem",
                        cursor: "pointer",
                        transition: "all 0.2s"
                      }}
                    >
                      <X size={12} strokeWidth={post.userVotedLoss ? 3 : 2} /> LOSS MATCH · {post.lossMatches}
                    </button>
                    <div style={{ display: "flex", alignItems: "center", gap: 4, color: "var(--outline)", fontFamily: "var(--font-data)", fontSize: "0.7rem", marginLeft: "auto" }}>
                      <MessageSquare size={12} /> {post.replies} Replies
                    </div>
                  </div>
                </div>
              </div>
            </motion.div>
          ))}
        </div>
      </div>
    </AppLayout>
  );
}
