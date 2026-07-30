"use client";

import { useState, useEffect } from "react";
import AppLayout from "@/components/layout/AppLayout";
import { 
  Play, ThumbsUp, ThumbsDown, AlertOctagon, Trash2, 
  Plus, MessageCircle, Share2, Film, Send, ShieldAlert,
  Loader2, AlertCircle
} from "lucide-react";
import { motion, AnimatePresence } from "motion/react";
import { API_BASE } from "@/lib/config";

interface Comment {
  _id: string;
  author: {
    _id: string;
    name: string;
    username: string;
    avatar: string;
  };
  content: string;
  createdAt: string;
}

interface Clip {
  _id: string;
  title: string;
  videoUrl: string;
  caption?: string;
  author: {
    _id: string;
    name: string;
    username: string;
    tag: string;
    avatar: string;
  };
  likes: string[];
  dislikes: string[];
  comments: Comment[];
  reports: { reporter: string; reason: string }[];
  createdAt: string;
}

function LazyClipCard({ clip, active, onClick }: { clip: Clip; active: boolean; onClick: () => void }) {
  const [isIntersecting, setIsIntersecting] = useState(false);
  const [ref, setRef] = useState<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!ref) return;
    const observer = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting) {
        setIsIntersecting(true);
        observer.unobserve(ref);
      }
    }, { rootMargin: "100px" });
    observer.observe(ref);
    return () => observer.disconnect();
  }, [ref]);

  return (
    <div
      ref={setRef}
      onClick={onClick}
      style={{
        display: "flex", gap: "12px", padding: "10px",
        background: active ? "rgba(188,19,254,0.1)" : "rgba(30,20,45,0.2)",
        border: `1px solid ${active ? "var(--purple)" : "rgba(188,19,254,0.08)"}`,
        borderRadius: "10px", cursor: "pointer", transition: "all 0.2s",
        minHeight: 82
      }}
      className="glass-hover"
    >
      {isIntersecting ? (
        <>
          {/* Video Thumbnail Mock */}
          <div style={{
            width: "100px", height: "60px", background: "#05020a", borderRadius: "6px",
            display: "flex", alignItems: "center", justifyContent: "center", position: "relative",
            border: "1px solid rgba(255,255,255,0.05)", overflow: "hidden"
          }}>
            <Play size={18} style={{ color: active ? "var(--purple-glow)" : "#fff", zIndex: 2 }} />
            <div style={{ position: "absolute", top: 0, left: 0, right: 0, bottom: 0, background: "rgba(0,0,0,0.3)" }} />
          </div>

          <div style={{ flex: 1, minWidth: 0, display: "flex", flexDirection: "column", justifyContent: "space-between" }}>
            <h4 style={{
              fontSize: "0.8rem", fontWeight: 600, color: active ? "var(--purple-glow)" : "#fff",
              whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis"
            }}>
              {clip.title}
            </h4>
            <span style={{ fontSize: "0.7rem", color: "var(--outline)" }}>
              by {clip.author?.name || "Player"}
            </span>
            <span style={{ fontSize: "0.65rem", color: "var(--cyan)", fontFamily: "var(--font-data)" }}>
              {clip.likes?.length || 0} likes
            </span>
          </div>
        </>
      ) : (
        <div style={{ width: "100%", height: 60, display: "flex", alignItems: "center", justifyContent: "center" }}>
          <Loader2 className="animate-spin" size={16} color="var(--purple)" />
        </div>
      )}
    </div>
  );
}

export default function ClipsPage() {
  const [clips, setClips] = useState<Clip[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeClip, setActiveClip] = useState<Clip | null>(null);
  const [showUploadModal, setShowUploadModal] = useState(false);
  const [newTitle, setNewTitle] = useState("");
  const [videoFile, setVideoFile] = useState<File | null>(null);
  const [newCaption, setNewCaption] = useState("");
  const [uploadProgress, setUploadProgress] = useState(0);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [currentUser, setCurrentUser] = useState<any>(null);
  
  // Reporting state
  const [reportingClipId, setReportingClipId] = useState<string | null>(null);
  const [reportReason, setReportReason] = useState("");
  const [reporting, setReporting] = useState(false);

  useEffect(() => {
    const stored = localStorage.getItem("user");
    if (stored) {
      try { setCurrentUser(JSON.parse(stored)); } catch {}
    }
    fetchClips();
  }, []);

  const fetchClips = async () => {
    try {
      setLoading(true);
      const res = await fetch(`${API_BASE}/clips`);
      const data = await res.json();
      if (data.success) {
        setClips(data.data);
        if (data.data.length > 0) {
          setActiveClip(data.data[0]);
        }
      }
    } catch (err) {
      console.error("Error fetching clips:", err);
    } finally {
      setLoading(false);
    }
  };

  const handleUpload = async (e: React.FormEvent) => {
    e.preventDefault();
    
    const badWords = ['porn', 'xxx', 'hentai', 'nudity', 'sex', 'nude', 'nsfw', '18+', 'adult', 'sexy'];
    const titleLower = newTitle.toLowerCase();
    if (badWords.some(word => titleLower.includes(word))) {
      setError("This title contains prohibited content. Please use appropriate language.");
      return;
    }

    if (!newTitle.trim() || !videoFile) {
      setError("Title and Video File are required.");
      return;
    }

    if (videoFile.size > 50 * 1024 * 1024) {
      setError("Video file size must be less than 50MB.");
      return;
    }

    const validTypes = ['video/mp4', 'video/webm', 'video/quicktime'];
    if (!validTypes.includes(videoFile.type)) {
      setError("Invalid file type. Only MP4, WebM, and MOV are supported.");
      return;
    }

    try {
      setSubmitting(true);
      setError("");
      setUploadProgress(0);
      
      const reader = new FileReader();
      reader.readAsDataURL(videoFile);
      
      reader.onprogress = (e) => {
        if (e.lengthComputable) {
          setUploadProgress(Math.round((e.loaded / e.total) * 50));
        }
      };

      reader.onload = async () => {
        const base64Video = reader.result as string;
        setUploadProgress(75);
        
        try {
          const token = localStorage.getItem("token");
          const res = await fetch(`${API_BASE}/clips`, {
            method: "POST",
            headers: {
              "Content-Type": "application/json",
              Authorization: `Bearer ${token}`
            },
            body: JSON.stringify({ title: newTitle, videoUrl: base64Video, caption: newCaption })
          });
          
          setUploadProgress(100);
          const data = await res.json();
          
          if (data.success) {
            setClips([data.data, ...clips]);
            setActiveClip(data.data);
            setShowUploadModal(false);
            setNewTitle("");
            setVideoFile(null);
            setNewCaption("");
            setUploadProgress(0);
          } else {
            setError(data.message || "Failed to upload clip.");
            setUploadProgress(0);
          }
        } catch (err) {
          setError("Network error. Please try again.");
          setUploadProgress(0);
        } finally {
          setSubmitting(false);
        }
      };
      
      reader.onerror = () => {
        setError("Error reading file.");
        setSubmitting(false);
        setUploadProgress(0);
      };

    } catch (err) {
      setError("Upload error. Please try again.");
      setSubmitting(false);
      setUploadProgress(0);
    }
  };

  const handleLike = async (clipId: string) => {
    try {
      const token = localStorage.getItem("token");
      if (!token) return;

      const res = await fetch(`${API_BASE}/clips/${clipId}/like`, {
        method: "POST",
        headers: { Authorization: `Bearer ${token}` }
      });
      const data = await res.json();
      if (data.success) {
        updateClipInState(clipId, data.likes, data.dislikes);
      }
    } catch (err) {
      console.error(err);
    }
  };

  const handleDislike = async (clipId: string) => {
    try {
      const token = localStorage.getItem("token");
      if (!token) return;

      const res = await fetch(`${API_BASE}/clips/${clipId}/dislike`, {
        method: "POST",
        headers: { Authorization: `Bearer ${token}` }
      });
      const data = await res.json();
      if (data.success) {
        updateClipInState(clipId, data.likes, data.dislikes);
      }
    } catch (err) {
      console.error(err);
    }
  };

  const handleReport = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!reportingClipId || !reportReason.trim()) return;

    try {
      setReporting(true);
      const token = localStorage.getItem("token");
      const res = await fetch(`${API_BASE}/clips/${reportingClipId}/report`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify({ reason: reportReason })
      });
      const data = await res.json();
      if (data.success) {
        alert("Clip has been reported to administration. Thank you for keeping Arena-X safe.");
        setReportingClipId(null);
        setReportReason("");
      } else {
        alert(data.message || "Failed to submit report.");
      }
    } catch (err) {
      console.error(err);
    } finally {
      setReporting(false);
    }
  };

  const handleDelete = async (clipId: string) => {
    if (!confirm("Are you sure you want to delete this clip?")) return;

    try {
      const token = localStorage.getItem("token");
      const res = await fetch(`${API_BASE}/clips/${clipId}`, {
        method: "DELETE",
        headers: { Authorization: `Bearer ${token}` }
      });
      const data = await res.json();
      if (data.success) {
        const filtered = clips.filter(c => c._id !== clipId);
        setClips(filtered);
        if (activeClip?._id === clipId) {
          setActiveClip(filtered.length > 0 ? filtered[0] : null);
        }
      } else {
        alert(data.message || "Failed to delete clip.");
      }
    } catch (err) {
      console.error(err);
    }
  };

  const updateClipInState = (clipId: string, likes: string[], dislikes: string[]) => {
    const updated = clips.map(c => {
      if (c._id === clipId) {
        const copy = { ...c, likes, dislikes };
        if (activeClip?._id === clipId) {
          setActiveClip(copy);
        }
        return copy;
      }
      return c;
    });
    setClips(updated);
  };

  const renderVideoPlayer = (url: string) => {
    // If it's a YouTube embed or watch link, convert to proper embed
    if (url.includes("youtube.com") || url.includes("youtu.be")) {
      let videoId = "";
      if (url.includes("embed/")) {
        videoId = url.split("embed/")[1]?.split("?")[0] || "";
      } else if (url.includes("watch?v=")) {
        videoId = url.split("watch?v=")[1]?.split("&")[0] || "";
      } else if (url.includes("youtu.be/")) {
        videoId = url.split("youtu.be/")[1]?.split("?")[0] || "";
      }
      
      return (
        <iframe
          src={`https://www.youtube.com/embed/${videoId}?autoplay=1&mute=1`}
          className="w-full h-full border-0"
          allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
          allowFullScreen
        />
      );
    }

    // Default to native HTML5 video element
    return (
      <video 
        src={url} 
        controls 
        autoPlay 
        muted 
        loop
        className="w-full h-full object-contain bg-black"
      />
    );
  };

  const isLiked = activeClip?.likes?.includes(currentUser?.id || "");
  const isDisliked = activeClip?.dislikes?.includes(currentUser?.id || "");
  const isAdmin = ["admin", "sub_admin"].includes(currentUser?.role || "");
  const isAuthor = activeClip?.author?._id === currentUser?.id;

  return (
    <AppLayout>
      <div style={{ maxWidth: 1200 }}>
        {/* Page Title & Upload Button */}
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "24px" }}>
            <div>
              <h1 style={{ fontFamily: "var(--font-headline)", fontWeight: 800, fontSize: "1.8rem", color: "#fff", display: "flex", alignItems: "center", gap: "10px" }}>
                <Film style={{ color: "var(--purple-glow)" }} /> ARENA CLIPS
              </h1>
              <p style={{ color: "var(--outline)", fontSize: "0.85rem", marginTop: "4px" }}>
                Watch and share premium gaming moments, highlights, and community clips.
              </p>
            </div>
            
            <button 
              onClick={() => setShowUploadModal(true)}
              style={{
                background: "linear-gradient(135deg, #bc13fe, #00eefc)",
                border: "none", borderRadius: "8px", color: "#fff",
                fontWeight: 600, fontSize: "0.85rem", padding: "10px 16px",
                display: "flex", alignItems: "center", gap: "8px",
                cursor: "pointer", boxShadow: "0 0 15px rgba(188,19,254,0.4)"
              }}
            >
              <Plus size={16} /> Share Highlight
            </button>
          </div>

          {loading ? (
            <div style={{ display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", height: "50vh" }}>
              <Loader2 className="animate-spin" size={36} color="var(--purple)" />
              <p style={{ color: "var(--outline)", marginTop: "12px", fontFamily: "var(--font-data)" }}>Loading clips arena...</p>
            </div>
          ) : clips.length === 0 ? (
            <div style={{
              background: "rgba(188,19,254,0.02)",
              border: "1px dashed rgba(188,19,254,0.15)",
              borderRadius: "12px", padding: "48px", textAlign: "center"
            }}>
              <AlertCircle size={48} color="var(--outline)" style={{ margin: "0 auto 16px" }} />
              <h3 style={{ color: "#fff", fontWeight: 600, fontSize: "1.1rem" }}>No Clips Found</h3>
              <p style={{ color: "var(--outline)", fontSize: "0.85rem", marginTop: "6px" }}>Be the first to share an epic gameplay clip!</p>
              <button 
                onClick={() => setShowUploadModal(true)}
                style={{
                  background: "rgba(188,19,254,0.1)",
                  border: "1px solid rgba(188,19,254,0.3)",
                  borderRadius: "8px", color: "var(--purple-glow)",
                  fontWeight: 600, fontSize: "0.85rem", padding: "8px 16px",
                  marginTop: "16px", cursor: "pointer"
                }}
              >
                Upload Clip
              </button>
            </div>
          ) : (
            <div style={{ display: "grid", gridTemplateColumns: "1fr 320px", gap: "24px", alignItems: "start" }} className="clips-layout-grid">
              
              {/* Left Column: Active Player & Details */}
              {activeClip && (
                <div style={{ display: "flex", flexDirection: "column", gap: "16px" }}>
                  {/* Video Player Box */}
                  <div style={{
                    position: "relative",
                    aspectRatio: "16/9",
                    background: "#000",
                    borderRadius: "12px",
                    overflow: "hidden",
                    border: "1px solid rgba(188,19,254,0.15)",
                    boxShadow: "0 8px 30px rgba(0,0,0,0.5)"
                  }}>
                    {renderVideoPlayer(activeClip.videoUrl)}
                  </div>

                  {/* Video Info Box */}
                  <div style={{
                    background: "rgba(30, 20, 45, 0.4)",
                    border: "1px solid rgba(188,19,254,0.1)",
                    borderRadius: "12px",
                    padding: "20px"
                  }} className="glass-panel">
                    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: "12px" }}>
                      <div>
                        <h2 style={{ fontSize: "1.25rem", fontWeight: 700, color: "#fff", fontFamily: "var(--font-headline)" }}>
                          {activeClip.title}
                        </h2>
                        {activeClip.caption && (
                          <p style={{ fontSize: "0.85rem", color: "#e2e2e2", fontStyle: "italic", marginTop: "8px", borderLeft: "2px solid var(--purple)", paddingLeft: "8px" }}>
                            "{activeClip.caption}"
                          </p>
                        )}
                        
                        {/* Author Card */}
                        <div style={{ display: "flex", alignItems: "center", gap: "10px", marginTop: "12px" }}>
                          <img 
                            src={activeClip.author?.avatar || `https://api.dicebear.com/7.x/initials/svg?seed=${encodeURIComponent(activeClip.author?.name || "Player")}&background=bc13fe&color=fff`} 
                            alt={activeClip.author?.name}
                            style={{ width: "32px", height: "32px", borderRadius: "50%", border: "1px solid rgba(188,19,254,0.3)" }}
                          />
                          <div>
                            <div style={{ fontSize: "0.85rem", fontWeight: 600, color: "#fff" }}>{activeClip.author?.name}</div>
                            <div style={{ fontSize: "0.7rem", color: "var(--cyan)", fontFamily: "var(--font-data)" }}>@{activeClip.author?.username}</div>
                          </div>
                        </div>
                      </div>

                      {/* Interaction Buttons */}
                      <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
                        {/* Like Button */}
                        <button 
                          onClick={() => handleLike(activeClip._id)}
                          style={{
                            background: isLiked ? "rgba(188,19,254,0.2)" : "rgba(255,255,255,0.05)",
                            border: `1px solid ${isLiked ? "var(--purple)" : "rgba(255,255,255,0.1)"}`,
                            borderRadius: "8px", padding: "8px 12px", display: "flex", alignItems: "center", gap: "6px",
                            color: isLiked ? "var(--purple-glow)" : "var(--outline)", cursor: "pointer", transition: "all 0.2s"
                          }}
                        >
                          <ThumbsUp size={16} />
                          <span style={{ fontSize: "0.8rem", fontFamily: "var(--font-data)" }}>{activeClip.likes?.length || 0}</span>
                        </button>

                        {/* Dislike Button */}
                        <button 
                          onClick={() => handleDislike(activeClip._id)}
                          style={{
                            background: isDisliked ? "rgba(244,63,94,0.15)" : "rgba(255,255,255,0.05)",
                            border: `1px solid ${isDisliked ? "#f43f5e" : "rgba(255,255,255,0.1)"}`,
                            borderRadius: "8px", padding: "8px 12px", display: "flex", alignItems: "center", gap: "6px",
                            color: isDisliked ? "#f43f5e" : "var(--outline)", cursor: "pointer", transition: "all 0.2s"
                          }}
                        >
                          <ThumbsDown size={16} />
                          <span style={{ fontSize: "0.8rem", fontFamily: "var(--font-data)" }}>{activeClip.dislikes?.length || 0}</span>
                        </button>

                        {/* Report Button */}
                        <button 
                          onClick={() => setReportingClipId(activeClip._id)}
                          style={{
                            background: "rgba(255,255,255,0.05)", border: "1px solid rgba(255,255,255,0.1)",
                            borderRadius: "8px", padding: "8px", cursor: "pointer", color: "var(--outline)"
                          }}
                          title="Report Clip"
                        >
                          <AlertOctagon size={16} />
                        </button>

                        {/* Admin/Author Delete */}
                        {(isAdmin || isAuthor) && (
                          <button 
                            onClick={() => handleDelete(activeClip._id)}
                            style={{
                              background: "rgba(239,68,68,0.1)", border: "1px solid rgba(239,68,68,0.3)",
                              borderRadius: "8px", padding: "8px", cursor: "pointer", color: "#f87171"
                            }}
                            title="Delete Clip"
                          >
                            <Trash2 size={16} />
                          </button>
                        )}
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {/* Right Column: Other Clips List */}
              <div style={{ display: "flex", flexDirection: "column", gap: "12px" }}>
                <h3 style={{ fontSize: "0.95rem", fontWeight: 700, color: "#fff", fontFamily: "var(--font-headline)", letterSpacing: "0.05em", textTransform: "uppercase" }}>
                  Trending Highlights
                </h3>

                <div style={{ display: "flex", flexDirection: "column", gap: "10px", maxHeight: "75vh", overflowY: "auto" }}>
                  {clips.map(c => (
                    <LazyClipCard
                      key={c._id}
                      clip={c}
                      active={c._id === activeClip?._id}
                      onClick={() => setActiveClip(c)}
                    />
                  ))}
                </div>
              </div>

            </div>
          )}
        </div>

      {/* Share Highlight / Upload Modal */}
      <AnimatePresence>
        {showUploadModal && (
          <div style={{
            position: "fixed", top: 0, left: 0, right: 0, bottom: 0,
            background: "rgba(5, 2, 10, 0.85)", backdropFilter: "blur(8px)",
            display: "flex", alignItems: "center", justifyContent: "center", zIndex: 1000
          }}>
            <motion.div 
              initial={{ scale: 0.9, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.9, opacity: 0 }}
              style={{
                width: "480px", background: "rgba(30, 20, 45, 0.95)",
                border: "1px solid rgba(188,19,254,0.3)", borderRadius: "16px",
                padding: "24px", boxShadow: "0 0 40px rgba(188,19,254,0.2)"
              }}
            >
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "20px" }}>
                <h3 style={{ fontFamily: "var(--font-headline)", fontWeight: 800, fontSize: "1.2rem", color: "#fff", display: "flex", alignItems: "center", gap: "8px" }}>
                  <Film size={18} color="var(--purple-glow)" /> Share Highlight Clip
                </h3>
                <button 
                  onClick={() => setShowUploadModal(false)}
                  style={{ background: "transparent", border: "none", color: "var(--outline)", fontSize: "1.2rem", cursor: "pointer" }}
                >
                  &times;
                </button>
              </div>

              {error && (
                <div style={{
                  background: "rgba(239,68,68,0.1)", border: "1px solid rgba(239,68,68,0.3)",
                  borderRadius: "8px", padding: "10px", display: "flex", alignItems: "center", gap: "8px",
                  color: "#f87171", fontSize: "0.8rem", marginBottom: "16px"
                }}>
                  <AlertCircle size={14} /> {error}
                </div>
              )}

              <form onSubmit={handleUpload} style={{ display: "flex", flexDirection: "column", gap: "16px" }}>
                <div>
                  <label style={{ display: "block", color: "var(--outline)", fontSize: "0.75rem", fontWeight: 600, textTransform: "uppercase", marginBottom: "6px" }}>
                    Clip Title
                  </label>
                  <input 
                    type="text" 
                    placeholder="e.g. Insane 1v4 Clutch in Tournament Finals!"
                    value={newTitle}
                    onChange={e => setNewTitle(e.target.value)}
                    style={{
                      width: "100%", background: "rgba(255,255,255,0.05)", border: "1px solid rgba(188,19,254,0.2)",
                      borderRadius: "8px", padding: "10px 12px", color: "#fff", outline: "none", fontSize: "0.85rem"
                    }}
                  />
                </div>

                <div>
                  <label style={{ display: "block", color: "var(--outline)", fontSize: "0.75rem", fontWeight: 600, textTransform: "uppercase", marginBottom: "6px" }}>
                    Video File (Max 50MB)
                  </label>
                  <div style={{
                    width: "100%", background: "rgba(255,255,255,0.05)", border: "1px dashed rgba(188,19,254,0.3)",
                    borderRadius: "8px", padding: "20px", textAlign: "center", cursor: "pointer",
                    position: "relative"
                  }}>
                    <input 
                      type="file" 
                      accept="video/mp4,video/webm,video/quicktime"
                      onChange={e => {
                        if (e.target.files && e.target.files.length > 0) {
                          setVideoFile(e.target.files[0]);
                        }
                      }}
                      style={{
                        position: "absolute", top: 0, left: 0, width: "100%", height: "100%", opacity: 0, cursor: "pointer"
                      }}
                    />
                    {videoFile ? (
                      <div style={{ color: "var(--purple-glow)", fontSize: "0.85rem", fontWeight: 600 }}>
                        {videoFile.name} ({(videoFile.size / (1024 * 1024)).toFixed(2)} MB)
                      </div>
                    ) : (
                      <div style={{ color: "var(--outline)", fontSize: "0.85rem" }}>
                        Drag & Drop or Click to Upload Video
                      </div>
                    )}
                  </div>
                  {submitting && uploadProgress > 0 && (
                    <div style={{ marginTop: "12px" }}>
                      <div style={{ display: "flex", justifyContent: "space-between", fontSize: "0.75rem", color: "var(--outline)", marginBottom: "4px" }}>
                        <span>Uploading...</span>
                        <span>{uploadProgress}%</span>
                      </div>
                      <div style={{ width: "100%", height: "6px", background: "rgba(255,255,255,0.1)", borderRadius: "3px", overflow: "hidden" }}>
                        <div style={{ height: "100%", width: `${uploadProgress}%`, background: "var(--purple-glow)", transition: "width 0.3s" }} />
                      </div>
                    </div>
                  )}
                </div>

                <div>
                  <label style={{ display: "block", color: "var(--outline)", fontSize: "0.75rem", fontWeight: 600, textTransform: "uppercase", marginBottom: "6px" }}>
                    Caption / Description (Optional)
                  </label>
                  <input 
                    type="text" 
                    placeholder="Add a quick description or reaction..."
                    value={newCaption}
                    onChange={e => setNewCaption(e.target.value)}
                    style={{
                      width: "100%", background: "rgba(255,255,255,0.05)", border: "1px solid rgba(188,19,254,0.2)",
                      borderRadius: "8px", padding: "10px 12px", color: "#fff", outline: "none", fontSize: "0.85rem"
                    }}
                  />
                </div>

                <div style={{ display: "flex", gap: "12px", marginTop: "8px" }}>
                  <button 
                    type="button"
                    onClick={() => setShowUploadModal(false)}
                    style={{
                      flex: 1, background: "rgba(255,255,255,0.05)", border: "1px solid rgba(255,255,255,0.1)",
                      borderRadius: "8px", color: "#fff", fontWeight: 600, fontSize: "0.85rem", padding: "10px",
                      cursor: "pointer"
                    }}
                  >
                    Cancel
                  </button>
                  <button 
                    type="submit"
                    disabled={submitting}
                    style={{
                      flex: 1, background: "linear-gradient(135deg, #bc13fe, #00eefc)", border: "none",
                      borderRadius: "8px", color: "#fff", fontWeight: 600, fontSize: "0.85rem", padding: "10px",
                      cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center", gap: "6px"
                    }}
                  >
                    {submitting ? <Loader2 className="animate-spin" size={14} /> : "Publish"}
                  </button>
                </div>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Report Modal */}
      <AnimatePresence>
        {reportingClipId && (
          <div style={{
            position: "fixed", top: 0, left: 0, right: 0, bottom: 0,
            background: "rgba(5, 2, 10, 0.85)", backdropFilter: "blur(8px)",
            display: "flex", alignItems: "center", justifyContent: "center", zIndex: 1000
          }}>
            <motion.div 
              initial={{ scale: 0.9, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.9, opacity: 0 }}
              style={{
                width: "400px", background: "rgba(30, 20, 45, 0.95)",
                border: "1px solid rgba(239,68,68,0.3)", borderRadius: "16px",
                padding: "24px", boxShadow: "0 0 40px rgba(239,68,68,0.2)"
              }}
            >
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "20px" }}>
                <h3 style={{ fontFamily: "var(--font-headline)", fontWeight: 800, fontSize: "1.1rem", color: "#fff", display: "flex", alignItems: "center", gap: "8px" }}>
                  <ShieldAlert size={18} color="#f87171" /> Report Prohibited Content
                </h3>
                <button 
                  onClick={() => setReportingClipId(null)}
                  style={{ background: "transparent", border: "none", color: "var(--outline)", fontSize: "1.2rem", cursor: "pointer" }}
                >
                  &times;
                </button>
              </div>

              <form onSubmit={handleReport} style={{ display: "flex", flexDirection: "column", gap: "16px" }}>
                <div>
                  <label style={{ display: "block", color: "var(--outline)", fontSize: "0.75rem", fontWeight: 600, textTransform: "uppercase", marginBottom: "6px" }}>
                    Reason for reporting
                  </label>
                  <textarea 
                    placeholder="Describe why this video violates safety policies (e.g. 18+ content, toxicity, abusive keywords, copyright)..."
                    value={reportReason}
                    onChange={e => setReportReason(e.target.value)}
                    rows={4}
                    style={{
                      width: "100%", background: "rgba(255,255,255,0.05)", border: "1px solid rgba(239,68,68,0.2)",
                      borderRadius: "8px", padding: "10px 12px", color: "#fff", outline: "none", fontSize: "0.85rem",
                      resize: "none"
                    }}
                    required
                  />
                </div>

                <div style={{ display: "flex", gap: "12px" }}>
                  <button 
                    type="button"
                    onClick={() => setReportingClipId(null)}
                    style={{
                      flex: 1, background: "rgba(255,255,255,0.05)", border: "1px solid rgba(255,255,255,0.1)",
                      borderRadius: "8px", color: "#fff", fontWeight: 600, fontSize: "0.85rem", padding: "10px",
                      cursor: "pointer"
                    }}
                  >
                    Cancel
                  </button>
                  <button 
                    type="submit"
                    disabled={reporting}
                    style={{
                      flex: 1, background: "rgba(239,68,68,0.2)", border: "1px solid rgba(239,68,68,0.4)",
                      borderRadius: "8px", color: "#f87171", fontWeight: 600, fontSize: "0.85rem", padding: "10px",
                      cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center", gap: "6px"
                    }}
                  >
                    {reporting ? <Loader2 className="animate-spin" size={14} /> : "Submit Report"}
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
