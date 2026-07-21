"use client";
import { useState, useRef, useEffect } from "react";
import { motion, AnimatePresence } from "motion/react";
import AppLayout from "@/components/layout/AppLayout";
import { useRouter } from "next/navigation";
import { api } from "@/lib/api";
import { useLiveData } from "@/lib/useLiveData";
import { API_BASE } from "@/lib/config";
import { 
  Edit2, Link2, Video, Globe, Plus, Trash2, X, Gamepad2, 
  ShieldCheck, Upload, AlertCircle, RefreshCw, MessageSquare, Camera, Crop
} from "lucide-react";
import Cropper from "cropperjs";
import "cropperjs/dist/cropper.css";

// Inline custom SVGs to prevent lucide version differences
const TwitterIcon = ({ size = 16, color = "#1da1f2" }: { size?: number; color?: string }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <path d="M22 4s-.7 2.1-2 3.4c1.6 10-9.4 17.3-18 11.6 2.2.1 4.4-.6 6-2C3 15.5.5 9.6 3 5c2.2 2.6 5.6 4.1 9 4-.9-4.2 4-6.6 7-3.8 1.1 0 3-1.2 3-1.2z" />
  </svg>
);

const TwitchIcon = ({ size = 16, color = "#9146ff" }: { size?: number; color?: string }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <path d="M21 2H3v16h5v4l4-4h5l4-4V2zm-10 9H9V6h2v5zm4 0h-2V6h2v5z" />
  </svg>
);

export default function ProfilePage() {
  const router = useRouter();
  const [isOtherUser, setIsOtherUser] = useState(false);

  const maskEmail = (email?: string) => {
    if (!email) return "N/A";
    const parts = email.split("@");
    if (parts.length < 2) return "*****";
    const name = parts[0];
    const domain = parts[1];
    if (name.length <= 2) return `*@${domain}`;
    return `${name[0]}***${name[name.length - 1]}@${domain}`;
  };

  const maskPhone = (phone?: string) => {
    if (!phone) return "Not set";
    if (phone.length < 4) return "****";
    return `${phone.substring(0, 3)}*****${phone.substring(phone.length - 2)}`;
  };

  // Stateful User profile
  const [user, setUser] = useState<any>({
    name: "",
    username: "",
    tag: "",
    avatar: "",
    stats: { wins: 0, losses: 0, tournaments: 0, earnings: 0 },
    status: "online" as "online" | "dnd" | "invisible",
    socials: { youtube: "", instagram: "", discord: "", twitter: "", twitch: "" }
  });

  useEffect(() => {
    if (typeof window === "undefined") return;
    const searchId = new URLSearchParams(window.location.search).get("id");

    api.auth.getProfile().then(profile => {
      const myId = profile?._id || profile?.id;
      if (searchId && searchId !== myId) {
        setIsOtherUser(true);
        api.users.getById(searchId).then(targetProfile => {
          if (targetProfile) {
            setUser((prev: any) => ({
              ...prev,
              ...targetProfile,
              socials: { ...prev.socials, ...(targetProfile.socials || {}) },
            }));
            if (targetProfile.games && targetProfile.games.length > 0) {
              setGames(targetProfile.games);
            } else if (targetProfile.codm && targetProfile.codm.linked) {
              setGames([
                { id: "g-codm", game: "CODM", uid: targetProfile.codm.uid, ign: targetProfile.name, rank: targetProfile.codm.rank, level: targetProfile.codm.level, kd: targetProfile.codm.kd, verified: true }
              ]);
            } else {
              setGames([]);
            }
          }
        }).catch(() => {});
      } else {
        setIsOtherUser(false);
        if (profile) {
          setUser((prev: any) => ({
            ...prev,
            ...profile,
            socials: { ...prev.socials, ...(profile.socials || {}) },
          }));
          if (profile.games && profile.games.length > 0) {
            setGames(profile.games);
          } else if (profile.codm && profile.codm.linked) {
            setGames([
              { id: "g-codm", game: "CODM", uid: profile.codm.uid, ign: profile.name, rank: profile.codm.rank, level: profile.codm.level, kd: profile.codm.kd, verified: true }
            ]);
          } else {
            setGames([]);
          }
          localStorage.setItem("user", JSON.stringify(profile));
        }
      }
    }).catch(() => {});
  }, []);

  const winRate = Math.round(((user.stats?.wins || 0) / (((user.stats?.wins || 0) + (user.stats?.losses || 0)) || 1)) * 100);

  // Stateful games list
  const [games, setGames] = useState([
    { id: "g-1", game: "CODM", uid: user.uid, ign: user.name, rank: user.rank, level: user.level, kd: user.kd, verified: true }
  ]);

  // Link Game modal states
  const [modalOpen, setModalOpen] = useState(false);
  const [verificationMethod, setVerificationMethod] = useState<"manual" | "api">("manual");
  const [form, setForm] = useState({ game: "CODM", ign: "", uid: "", rank: "Diamond", level: "42", kd: "3.2" });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  // Edit Profile modal states
  const [editModalOpen, setEditModalOpen] = useState(false);
  const [editForm, setEditForm] = useState({
    name: user.name,
    bio: user.bio,
    region: user.region,
    playstyle: user.playstyle,
    status: user.status,
    email: user.email,
    phone: user.phone,
    avatar: user.avatar
  });
  const [editLoading, setEditLoading] = useState(false);
  const [editError, setEditError] = useState("");
  const [avatarUploading, setAvatarUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);

  // Image cropper modal states
  const [cropModalOpen, setCropModalOpen] = useState(false);
  const [rawImageBase64, setRawImageBase64] = useState("");
  const [cropZoom, setCropZoom] = useState(1.0);
  const [cropOffsetX, setCropOffsetX] = useState(0);
  const [cropOffsetY, setCropOffsetY] = useState(0);
  const [cropRotate, setCropRotate] = useState(0);
  const [cropFlipH, setCropFlipH] = useState(false);
  const [cropFlipV, setCropFlipV] = useState(false);
  const [cropFilter, setCropFilter] = useState("none");
  const cropperImageRef = useRef<HTMLImageElement>(null);
  const cropperInstanceRef = useRef<Cropper | null>(null);

  // Teams left modal state
  const [teamsLeftModalOpen, setTeamsLeftModalOpen] = useState(false);

  // Add Social modal states
  const [socialModalOpen, setSocialModalOpen] = useState(false);
  const [socialPlatform, setSocialPlatform] = useState<"youtube" | "instagram" | "discord" | "twitter" | "twitch">("youtube");
  const [socialHandle, setSocialHandle] = useState("");
  const [socialLoading, setSocialLoading] = useState(false);

  // Direct PFP options & Camera states
  const [pfpActionModalOpen, setPfpActionModalOpen] = useState(false);
  const [emailVerifyModalOpen, setEmailVerifyModalOpen] = useState(false);
  const [emailVerifyCode, setEmailVerifyCode] = useState("");
  const [emailVerifyLoading, setEmailVerifyLoading] = useState(false);
  const [emailVerifyError, setEmailVerifyError] = useState("");
  const [emailVerifySuccess, setEmailVerifySuccess] = useState("");
  const [phoneVerifyModalOpen, setPhoneVerifyModalOpen] = useState(false);
  const [phoneVerifyCode, setPhoneVerifyCode] = useState("");
  const [phoneVerifyLoading, setPhoneVerifyLoading] = useState(false);
  const [phoneVerifyError, setPhoneVerifyError] = useState("");
  const [phoneVerifySuccess, setPhoneVerifySuccess] = useState("");
  const [cameraOpen, setCameraOpen] = useState(false);
  const videoRef = useRef<HTMLVideoElement>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (cameraOpen) {
      navigator.mediaDevices.getUserMedia({ video: { width: 480, height: 480 }, audio: false })
        .then(stream => {
          if (videoRef.current) {
            videoRef.current.srcObject = stream;
            videoRef.current.play();
          }
          streamRef.current = stream;
        })
        .catch(err => {
          console.error("Camera access failed:", err);
          alert("Could not access camera. Please check permissions or use 'Choose from Photo'.");
          setCameraOpen(false);
        });
    }
    return () => {
      if (streamRef.current) {
        streamRef.current.getTracks().forEach(track => track.stop());
        streamRef.current = null;
      }
    };
  }, [cameraOpen]);

  useEffect(() => {
    if (cropModalOpen && rawImageBase64 && cropperImageRef.current) {
      const timer = setTimeout(() => {
        if (!cropperImageRef.current) return;
        if (cropperInstanceRef.current) {
          cropperInstanceRef.current.destroy();
        }
        cropperInstanceRef.current = new Cropper(cropperImageRef.current, {
          aspectRatio: 1, // Default to square for user profile picture
          viewMode: 1,
          dragMode: 'move',
          autoCropArea: 0.8,
          background: false,
          responsive: true,
          ready() {
            // Setup initial settings if needed
          }
        });
      }, 100);

      return () => {
        clearTimeout(timer);
        if (cropperInstanceRef.current) {
          cropperInstanceRef.current.destroy();
          cropperInstanceRef.current = null;
        }
      };
    }
  }, [cropModalOpen, rawImageBase64]);

  useEffect(() => {
    // Reset all file inputs when the crop modal closes or opens to allow repeating selection
    const fileInputs = document.querySelectorAll('input[type="file"]');
    fileInputs.forEach((input: any) => {
      input.value = "";
    });
  }, [cropModalOpen]);

  const handleCapture = () => {
    const video = videoRef.current;
    if (video) {
      const canvas = document.createElement("canvas");
      canvas.width = video.videoWidth || 480;
      canvas.height = video.videoHeight || 480;
      const ctx = canvas.getContext("2d");
      if (ctx) {
        ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
        const dataUrl = canvas.toDataURL("image/jpeg");
        
        if (streamRef.current) {
          streamRef.current.getTracks().forEach(track => track.stop());
          streamRef.current = null;
        }
        
        setRawImageBase64(dataUrl);
        setCropZoom(1.0);
        setCropOffsetX(0);
        setCropOffsetY(0);
        setCropRotate(0);
        setCropFlipH(false);
        setCropFlipV(false);
        setCropFilter("none");
        setCameraOpen(false);
        setCropModalOpen(true);
      }
    }
  };

  // File reader for profile picture upload -> Opens Cropper
  const handleAvatarFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onloadend = () => {
      setRawImageBase64(reader.result as string);
      setCropZoom(1.0);
      setCropOffsetX(0);
      setCropOffsetY(0);
      setCropRotate(0);
      setCropFlipH(false);
      setCropFlipV(false);
      setCropFilter("none");
      setCropModalOpen(true);
      setPfpActionModalOpen(false);
    };
    reader.readAsDataURL(file);
    
    // Clear value on the event target and all file inputs on the page
    e.target.value = "";
    const fileInputs = document.querySelectorAll('input[type="file"]');
    fileInputs.forEach((input: any) => {
      input.value = "";
    });
  };

  // Perform client-side canvas crop using Cropper.js
  const handleApplyCrop = () => {
    if (!cropperInstanceRef.current) return;
    const canvas = cropperInstanceRef.current.getCroppedCanvas({
      width: 200,
      height: 200,
      imageSmoothingEnabled: true,
      imageSmoothingQuality: "high",
    });

    if (canvas) {
      // Apply visual filter
      const tempCanvas = document.createElement("canvas");
      tempCanvas.width = 200;
      tempCanvas.height = 200;
      const tempCtx = tempCanvas.getContext("2d");
      if (tempCtx) {
        if (cropFilter === "grayscale") {
          tempCtx.filter = "grayscale(100%)";
        } else if (cropFilter === "sepia") {
          tempCtx.filter = "sepia(100%)";
        } else if (cropFilter === "neon") {
          tempCtx.filter = "hue-rotate(90deg) saturate(150%) brightness(1.1)";
        } else if (cropFilter === "contrast") {
          tempCtx.filter = "contrast(140%) brightness(1.1)";
        } else {
          tempCtx.filter = "none";
        }

        tempCtx.drawImage(canvas, 0, 0, 200, 200);
        const croppedBase64 = tempCanvas.toDataURL("image/jpeg", 0.9);
        setUser((p: any) => ({ ...p, avatar: croppedBase64 }));
        setEditForm(p => ({ ...p, avatar: croppedBase64 }));
        setCropModalOpen(false);
      }
    }
  };

  const handleSetRatio = (ratio: number) => {
    cropperInstanceRef.current?.setAspectRatio(ratio);
  };

  const handleRotate = (deg: number) => {
    cropperInstanceRef.current?.rotate(deg);
  };

  const handleFlipH = () => {
    if (cropperInstanceRef.current) {
      const data = cropperInstanceRef.current.getData();
      cropperInstanceRef.current.scaleX(-data.scaleX || -1);
    }
  };

  const handleFlipV = () => {
    if (cropperInstanceRef.current) {
      const data = cropperInstanceRef.current.getData();
      cropperInstanceRef.current.scaleY(-data.scaleY || -1);
    }
  };

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setEditError("");
    setEditLoading(true);

    // Show upload progress if avatar changed
    const hasNewAvatar = editForm.avatar !== user.avatar && editForm.avatar?.startsWith("data:");
    if (hasNewAvatar) {
      setAvatarUploading(true);
      setUploadProgress(0);
      // Simulate upload progress
      const progressInterval = setInterval(() => {
        setUploadProgress(prev => {
          if (prev >= 90) { clearInterval(progressInterval); return 90; }
          return prev + Math.random() * 15;
        });
      }, 200);
      try {
        const updated = await api.users.updateMe(editForm);
        clearInterval(progressInterval);
        setUploadProgress(100);
        setTimeout(() => {
          setUser((prev: any) => ({
            ...prev,
            ...updated,
            socials: { ...prev.socials, ...(updated.socials || {}) },
          }));
          localStorage.setItem("user", JSON.stringify(updated));
          setAvatarUploading(false);
          setUploadProgress(0);
          setEditModalOpen(false);
          setEditLoading(false);
        }, 400);
      } catch (err: any) {
        clearInterval(progressInterval);
        setAvatarUploading(false);
        setUploadProgress(0);
        setEditError(err.message || "Failed to update profile");
        setEditLoading(false);
      }
    } else {
      try {
        const updated = await api.users.updateMe(editForm);
        setUser((prev: any) => ({
          ...prev,
          ...updated,
          socials: { ...prev.socials, ...(updated.socials || {}) },
        }));
        localStorage.setItem("user", JSON.stringify(updated));
        setEditModalOpen(false);
      } catch (err: any) {
        setEditError(err.message || "Failed to update profile");
      } finally {
        setEditLoading(false);
      }
    }
  };

  const handleTriggerPhoneVerification = async () => {
    setPhoneVerifyError("");
    setPhoneVerifySuccess("");
    setPhoneVerifyCode("");
    setPhoneVerifyModalOpen(true);
    setPhoneVerifyLoading(true);
    try {
      const res = await api.users.requestPhoneOtp(user.phone);
      if (res.success || res.otpCode) {
        setPhoneVerifySuccess(`Verification OTP sent to your phone! ${res.otpCode ? '(Mock OTP: ' + res.otpCode + ')' : ''}`);
      } else {
        setPhoneVerifyError(res.message || "Failed to send verification code.");
      }
    } catch (err: any) {
      setPhoneVerifyError(err.message || "Failed to send verification code.");
    } finally {
      setPhoneVerifyLoading(false);
    }
  };

  const handleConfirmPhoneVerification = async () => {
    setPhoneVerifyError("");
    setPhoneVerifySuccess("");
    if (!phoneVerifyCode.trim()) {
      setPhoneVerifyError("Please enter the verification code.");
      return;
    }
    setPhoneVerifyLoading(true);
    try {
      const res = await api.users.verifyPhoneOtp(user.phone, phoneVerifyCode.trim());
      if (res.success) {
        setUser((p: any) => ({ ...p, isPhoneVerified: true }));
        setPhoneVerifySuccess("Phone verified successfully!");
        setTimeout(() => {
          setPhoneVerifyModalOpen(false);
        }, 1200);
      } else {
        setPhoneVerifyError(res.message || "Invalid verification code.");
      }
    } catch (err: any) {
      setPhoneVerifyError(err.message || "Invalid verification code.");
    } finally {
      setPhoneVerifyLoading(false);
    }
  };

  const handleTriggerEmailVerification = async () => {
    setEmailVerifyError("");
    setEmailVerifySuccess("");
    setEmailVerifyCode("");
    setEmailVerifyModalOpen(true);
    setEmailVerifyLoading(true);
    try {
      const res = await api.auth.sendProfileEmailOtp(user.email);
      if (res.success) {
        setEmailVerifySuccess("Verification OTP sent to your email address!");
      } else {
        setEmailVerifyError(res.message || "Failed to send verification code.");
      }
    } catch (err: any) {
      setEmailVerifyError(err.message || "Failed to send verification code.");
    } finally {
      setEmailVerifyLoading(false);
    }
  };

  const handleConfirmEmailVerification = async () => {
    setEmailVerifyError("");
    setEmailVerifySuccess("");
    if (!emailVerifyCode.trim()) {
      setEmailVerifyError("Please enter the verification code.");
      return;
    }
    setEmailVerifyLoading(true);
    try {
      const res = await api.auth.verifyProfileEmailOtp(emailVerifyCode.trim());
      if (res.success) {
        setUser((p: any) => ({ ...p, isEmailVerified: true }));
        setEmailVerifySuccess("Email verified successfully!");
        setTimeout(() => {
          setEmailVerifyModalOpen(false);
        }, 1200);
      } else {
        setEmailVerifyError(res.message || "Invalid verification code.");
      }
    } catch (err: any) {
      setEmailVerifyError(err.message || "Invalid verification code.");
    } finally {
      setEmailVerifyLoading(false);
    }
  };

  // Add or update social handle
  const handleSaveSocial = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!socialHandle) return;
    setSocialLoading(true);

    const updatedSocials = {
      ...user.socials,
      [socialPlatform]: socialHandle
    };

    try {
      const token = localStorage.getItem("token");
      await fetch(`${API_BASE}/users/me`, {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
          "Authorization": token ? `Bearer ${token}` : "",
        },
        body: JSON.stringify({ socials: updatedSocials }),
      });

      setUser((p: any) => ({
        ...p,
        socials: updatedSocials
      }));
      setSocialModalOpen(false);
      setSocialHandle("");
    } catch (err) {
      // Offline fallback
      setUser((p: any) => ({
        ...p,
        socials: updatedSocials
      }));
      setSocialModalOpen(false);
      setSocialHandle("");
    } finally {
      setSocialLoading(false);
    }
  };

  // Delete social account
  const handleDeleteSocial = async (platform: keyof typeof user.socials) => {
    const updatedSocials = {
      ...user.socials,
      [platform]: ""
    };

    try {
      const token = localStorage.getItem("token");
      await fetch(`${API_BASE}/users/me`, {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
          "Authorization": token ? `Bearer ${token}` : "",
        },
        body: JSON.stringify({ socials: updatedSocials }),
      });

      setUser((p: any) => ({
        ...p,
        socials: updatedSocials
      }));
    } catch (err) {
      // Offline fallback
      setUser((p: any) => ({
        ...p,
        socials: updatedSocials
      }));
    }
  };

  const handleVerifyAndLink = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.ign || !form.uid) return;
    setError("");
    setLoading(true);

    try {
      const token = localStorage.getItem("token");
      let url = "/users/game-profile/verify-api";
      let body: any = { 
        game: form.game, 
        ign: form.ign, 
        uid: form.uid,
        method: verificationMethod,
        rank: form.rank,
        level: form.level,
        kd: form.kd
      };

      const res = await fetch(`${API_BASE}${url}`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "Authorization": token ? `Bearer ${token}` : "",
        },
        body: JSON.stringify(body),
      });

      const resData = await res.json();
      if (!res.ok || !resData.success) {
        setError(resData.message || "Verification failed. Check UID and try again.");
      } else {
        const freshProfile = await api.auth.getProfile();
        if (freshProfile) {
          setUser((prev: any) => ({
            ...prev,
            ...freshProfile,
            socials: { ...prev.socials, ...(freshProfile.socials || {}) },
          }));
          if (freshProfile.games) {
            setGames(freshProfile.games);
          }
          localStorage.setItem("user", JSON.stringify(freshProfile));
        }
        setForm({ game: "CODM", ign: "", uid: "", rank: "Diamond", level: "42", kd: "3.2" });
        setModalOpen(false);
      }
    } catch (err: any) {
      setError("Failed to connect to backend server. Make sure backend is running.");
    } finally {
      setLoading(false);
    }
  };

  const removeGame = async (id: string, gameName: string) => {
    try {
      const token = localStorage.getItem("token");
      const res = await fetch(`${API_BASE}/users/game-profile/${encodeURIComponent(gameName)}`, {
        method: "DELETE",
        headers: {
          "Authorization": token ? `Bearer ${token}` : "",
        }
      });
      const resData = await res.json();
      if (res.ok && resData.success) {
        const freshProfile = await api.auth.getProfile();
        if (freshProfile) {
          setUser((prev: any) => ({
            ...prev,
            ...freshProfile,
            socials: { ...prev.socials, ...(freshProfile.socials || {}) },
          }));
          if (freshProfile.games) {
            setGames(freshProfile.games);
          } else {
            setGames([]);
          }
          localStorage.setItem("user", JSON.stringify(freshProfile));
        }
      } else {
        setGames(p => p.filter(g => g.id !== id));
      }
    } catch (err) {
      console.error("Failed to remove game profile:", err);
      setGames(p => p.filter(g => g.id !== id));
    }
  };

  const statusColors = {
    online: "#4ade80",
    dnd: "#ef4444",
    invisible: "#9ca3af"
  };

  const statusLabels = {
    online: "Online",
    dnd: "Do Not Disturb (DND)",
    invisible: "Invisible"
  };

  return (
    <AppLayout>
      <div style={{ maxWidth: 900 }}>
        {/* Hero banner */}
        <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
          <div className="glass gradient-border" style={{ padding: "36px 36px 28px", marginBottom: 24, position: "relative", overflow: "hidden" }}>
            <div className="bg-radial-purple" style={{ position: "absolute", inset: 0, opacity: 0.5 }} />
            <div style={{ position: "relative", zIndex: 1, display: "flex", gap: 24, alignItems: "flex-start", flexWrap: "wrap" }}>
              
              {/* Profile Image & Status Ring */}
              <div style={{ position: "relative" }}>
                <img
                  src={user.avatar || `https://ui-avatars.com/api/?name=${encodeURIComponent(user.name)}&background=bc13fe&color=fff`}
                  alt={user.name}
                  onClick={isOtherUser ? undefined : () => setPfpActionModalOpen(true)}
                  style={{ width: 96, height: 96, borderRadius: "50%", display: "block", objectFit: "cover", cursor: isOtherUser ? "default" : "pointer", opacity: avatarUploading ? 0.5 : 1, transition: "opacity 0.3s" }}
                  className="avatar-ring-purple"
                />
                {avatarUploading && (
                  <div style={{
                    position: "absolute", inset: 0, display: "flex", flexDirection: "column",
                    alignItems: "center", justifyContent: "center", borderRadius: "50%",
                    background: "rgba(0,0,0,0.6)", backdropFilter: "blur(4px)",
                  }}>
                    <motion.div
                      animate={{ rotate: 360 }}
                      transition={{ duration: 1, repeat: Infinity, ease: "linear" }}
                      style={{ width: 24, height: 24, border: "3px solid rgba(188,19,254,0.3)", borderTopColor: "var(--purple)", borderRadius: "50%", marginBottom: 4 }}
                    />
                    <span style={{ fontFamily: "var(--font-data)", fontSize: "0.55rem", color: "var(--cyan)", fontWeight: 700 }}>
                      {Math.round(uploadProgress)}%
                    </span>
                  </div>
                )}
                
                {/* Status Dot Badge */}
                <span
                  style={{
                    position: "absolute",
                    bottom: 0,
                    left: 0,
                    width: 20,
                    height: 20,
                    borderRadius: "50%",
                    border: "3px solid #0d0f0f",
                    backgroundColor: statusColors[user.status as keyof typeof statusColors] || statusColors.online,
                    zIndex: 2
                  }}
                  title={`Status: ${statusLabels[user.status as keyof typeof statusLabels] || "online"}`}
                />

                {/* Edit Pencil Button */}
                {!isOtherUser && (
                  <button
                    onClick={() => setPfpActionModalOpen(true)}
                    style={{
                      position: "absolute", bottom: 0, right: 0,
                      width: 28, height: 28, borderRadius: "50%",
                      background: "var(--purple)", border: "none", cursor: "pointer",
                      display: "flex", alignItems: "center", justifyContent: "center",
                      zIndex: 3
                    }}
                  >
                    <Camera size={12} color="#fff" />
                  </button>
                )}
              </div>

              <div style={{ flex: 1 }}>
                <div style={{ display: "flex", alignItems: "center", gap: 12, flexWrap: "wrap", marginBottom: 6 }}>
                  <h1 className="headline-lg" style={{ margin: 0, fontSize: "1.6rem" }}>{user.name}</h1>
                  <span style={{ fontFamily: "var(--font-data)", fontSize: "0.8rem", color: "var(--outline)" }}>{user.tag || ""}</span>
                  
                  {/* Status Indicator text badge */}
                  <span
                    style={{
                      fontSize: "0.7rem",
                      padding: "3px 8px",
                      borderRadius: 12,
                      background: "rgba(255,255,255,0.05)",
                      border: `1px solid ${statusColors[user.status as keyof typeof statusColors] || statusColors.online}`,
                      color: "#fff",
                      display: "inline-flex",
                      alignItems: "center",
                      gap: 5
                    }}
                  >
                    <span style={{ width: 6, height: 6, borderRadius: "50%", background: statusColors[user.status as keyof typeof statusColors] || statusColors.online }} />
                    {statusLabels[user.status as keyof typeof statusLabels] || "Online"}
                  </span>

                  <span className="badge-cyan">{user.rankIcon} {user.rank}</span>
                </div>
                <p style={{ color: "var(--on-surface-variant)", marginBottom: 12, fontSize: "0.875rem" }}>{user.bio}</p>
                <div style={{ display: "flex", gap: 16, flexWrap: "wrap" }}>
                  <span style={{ fontFamily: "var(--font-data)", fontSize: "0.7rem", color: "var(--outline)" }}>📍 {user.region}</span>
                  <span style={{ fontFamily: "var(--font-data)", fontSize: "0.7rem", color: "var(--outline)" }}>🎮 {user.playstyle}</span>
                  <span style={{ fontFamily: "var(--font-data)", fontSize: "0.7rem", color: "var(--purple-glow)" }}>{user.clan?.tag} {user.clan?.name}</span>
                </div>
                <div style={{ display: "flex", gap: 16, marginTop: 12, borderTop: "1px solid rgba(255,255,255,0.06)", paddingTop: 12 }}>
                  <div>
                    <span style={{ fontFamily: "var(--font-data)", fontSize: "0.6rem", color: "var(--outline)", display: "block" }}>EMAIL ADDRESS</span>
                    <span style={{ fontSize: "0.85rem", color: "var(--on-surface)", display: "flex", alignItems: "center", gap: 8 }}>
                      {isOtherUser ? maskEmail(user.email) : user.email}
                      {!isOtherUser && (user.isEmailVerified ? (
                        <span style={{ color: "#4ade80", fontSize: "0.65rem", fontWeight: 600 }}>[Verified]</span>
                      ) : !isOtherUser && (
                        <button
                          onClick={handleTriggerEmailVerification}
                          style={{
                            background: "rgba(239, 68, 68, 0.15)",
                            border: "1px solid rgba(239, 68, 68, 0.3)",
                            borderRadius: 4,
                            padding: "2px 6px",
                            color: "#ef4444",
                            fontSize: "0.65rem",
                            cursor: "pointer",
                            fontFamily: "var(--font-data)",
                          }}
                        >
                          Verify Email
                        </button>
                      ))}
                    </span>
                  </div>
                  <div>
                    <span style={{ fontFamily: "var(--font-data)", fontSize: "0.6rem", color: "var(--outline)", display: "block" }}>MOBILE NUMBER</span>
                    <span style={{ fontSize: "0.85rem", color: "var(--on-surface)", display: "flex", alignItems: "center", gap: 8 }}>
                      {isOtherUser ? maskPhone(user.phone) : (user.phone || "Not set")}
                      {!isOtherUser && user.phone ? (
                        user.isPhoneVerified ? (
                          <span style={{ color: "#4ade80", fontSize: "0.65rem", fontWeight: 600 }}>[Verified]</span>
                        ) : (
                          <button
                            onClick={handleTriggerPhoneVerification}
                            style={{
                              background: "rgba(239, 68, 68, 0.15)",
                              border: "1px solid rgba(239, 68, 68, 0.3)",
                              borderRadius: 4,
                              padding: "2px 6px",
                              color: "#ef4444",
                              fontSize: "0.65rem",
                              cursor: "pointer",
                              fontFamily: "var(--font-data)",
                            }}
                          >
                            Verify Phone
                          </button>
                        )
                      ) : null}
                    </span>
                  </div>
                </div>
              </div>
              
              {!isOtherUser && (
                <button
                  className="btn-ghost btn-sm"
                  onClick={() => {
                    setEditForm({
                      name: user.name,
                      bio: user.bio,
                      region: user.region,
                      playstyle: user.playstyle,
                      status: user.status,
                      email: user.email,
                      phone: user.phone,
                      avatar: user.avatar
                    });
                    setEditError("");
                    setEditModalOpen(true);
                  }}
                >
                  <Edit2 size={13} /> Edit Profile
                </button>
              )}

            </div>
          </div>
        </motion.div>

        {/* Stats row */}
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(130px, 1fr))", gap: 14, marginBottom: 24 }}>
          {[
            { label: "TOTAL EARNINGS", value: `₹${(user.stats?.earnings || 0).toLocaleString()}`, color: "#4ade80" },
            { label: "WINS", value: user.stats?.wins || 0, color: "var(--purple-glow)" },
            { label: "LOSSES", value: user.stats?.losses || 0, color: "#f87171" },
            { label: "WIN RATE", value: `${winRate}%`, color: "var(--cyan-glow)" },
            { label: "TOURNAMENTS", value: user.stats?.tournaments || 0, color: "var(--purple-glow)" },
            { label: "K/D RATIO", value: user.kd || 0, color: "var(--cyan-glow)" },
            { label: "REPUTATION", value: `${user.reputation ?? 100}/100`, color: "#ffd700" },
          ].map((s, i) => (
            <motion.div key={s.label} initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.05 + 0.1 }} className="glass" style={{ padding: "16px 18px" }}>
              <div style={{ fontFamily: "var(--font-data)", fontSize: "0.6rem", color: "var(--outline)", letterSpacing: "0.08em", marginBottom: 6 }}>{s.label}</div>
              <div style={{ fontFamily: "var(--font-data)", fontSize: "1.2rem", fontWeight: 700, color: s.color }}>{s.value}</div>
            </motion.div>
          ))}
        </div>

        {/* Conduct Record */}
        <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.4 }} style={{ marginBottom: 24 }}>
          <div className="glass" style={{
            padding: "18px 22px",
            borderColor: (user as any).conductRecord && ((user as any).conductRecord.teamsLeft > 0 || (user as any).conductRecord.bansReceived > 0 || (user as any).conductRecord.reportsAgainst > 0 || (user as any).conductRecord.tournamentsForfeited > 0 || (user as any).conductRecord.warnings > 0) ? "rgba(245,158,11,0.2)" : "rgba(255,255,255,0.06)",
          }}>
            <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 14 }}>
              <AlertCircle size={16} color="#f59e0b" />
              <span style={{ fontFamily: "var(--font-data)", fontSize: "0.7rem", color: "#fbbf24", letterSpacing: "0.08em", fontWeight: 600 }}>
                CONDUCT RECORD
              </span>
            </div>
            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(130px, 1fr))", gap: 10 }}>
              {[
                { label: "TEAMS LEFT", value: (user as any).conductRecord?.teamsLeft ?? 0, icon: "🚪", bad: true, clickAction: () => router.push("/profile/teams-left") },
                { label: "BANS", value: (user as any).conductRecord?.bansReceived ?? 0, icon: "🚫", bad: true, sub: "(Tournament only)", clickAction: () => router.push("/profile/conduct-history?tab=bans") },
                { label: "REPORTS", value: (user as any).conductRecord?.reportsAgainst ?? 0, icon: "⚠️", bad: true, sub: "(Tournament only)", clickAction: () => router.push("/profile/conduct-history?tab=reports") },
                { label: "FORFEITED", value: (user as any).conductRecord?.tournamentsForfeited ?? 0, icon: "🏳️", bad: true, sub: "(Tournament only)", clickAction: () => router.push("/profile/conduct-history?tab=forfeited") },
                { label: "WARNINGS", value: (user as any).conductRecord?.warnings ?? 0, icon: "⛔", bad: true, sub: "(Tournament only)", clickAction: () => router.push("/profile/conduct-history?tab=warnings") },
              ].map(item => (
                <div 
                  key={item.label} 
                  onClick={item.clickAction}
                  style={{
                    background: item.value > 0 ? "rgba(245,158,11,0.05)" : "rgba(255,255,255,0.03)",
                    border: item.value > 0 ? "1px solid rgba(245,158,11,0.15)" : "1px solid rgba(255,255,255,0.06)",
                    borderRadius: 8,
                    padding: "10px 14px",
                    textAlign: "center",
                    cursor: "pointer",
                    transition: "transform 0.2s, border-color 0.2s",
                  }}
                  className="glass-hover"
                >
                  <div style={{ fontSize: "1.1rem", marginBottom: 4 }}>{item.icon}</div>
                  <div style={{
                    fontFamily: "var(--font-data)", fontSize: "1.1rem", fontWeight: 700,
                    color: item.value > 0 ? "#f87171" : "#4ade80",
                  }}>
                    {item.value}
                  </div>
                  <div style={{ fontFamily: "var(--font-data)", fontSize: "0.55rem", color: "var(--outline)", letterSpacing: "0.06em", marginTop: 2 }}>
                    {item.label}
                  </div>
                  {item.sub && (
                    <div style={{ fontFamily: "var(--font-body)", fontSize: "0.5rem", color: "var(--outline)", marginTop: 4, opacity: 0.7 }}>
                      {item.sub}
                    </div>
                  )}
                </div>
              ))}
            </div>
          </div>
        </motion.div>

        {/* Linked Games Header & Grid */}
        <div style={{ marginBottom: 24 }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 16 }}>
            <h2 className="headline-md" style={{ fontSize: "1.1rem", margin: 0, display: "flex", alignItems: "center", gap: 8 }}>
              <Gamepad2 size={18} color="var(--purple-glow)" /> Linked Game Profiles
            </h2>
            {!isOtherUser && (
              <button className="btn-primary btn-sm" onClick={() => { setModalOpen(true); setError(""); }} style={{ display: "flex", alignItems: "center", gap: 6 }}>
                <Plus size={14} /> Link Game
              </button>
            )}
          </div>

          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(280px, 1fr))", gap: 16 }}>
            {games.map(g => (
              <motion.div key={g.id} layout initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }} className="glass gradient-border" style={{ padding: 20, position: "relative" }}>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 14 }}>
                  <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                    <span className="badge-purple">{g.game}</span>
                    {g.verified && <span className="badge-success" style={{ fontSize: "0.6rem", display: "inline-flex", alignItems: "center", gap: 3 }}><ShieldCheck size={10} /> Verified</span>}
                  </div>
                  {!isOtherUser && (
                    <button onClick={() => removeGame(g.id, g.game)} style={{ background: "transparent", border: "none", cursor: "pointer", color: "var(--outline)" }} onMouseEnter={e => e.currentTarget.style.color = "#f87171"} onMouseLeave={e => e.currentTarget.style.color = "var(--outline)"}>
                      <Trash2 size={14} />
                    </button>
                  )}
                </div>
                <div style={{ fontSize: "1rem", fontWeight: 700, marginBottom: 12, color: "#fff" }}>{g.ign}</div>
                <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12 }}>
                  <div>
                    <span style={{ fontFamily: "var(--font-data)", fontSize: "0.6rem", color: "var(--outline)", display: "block" }}>ACCOUNT UID</span>
                    <span style={{ fontFamily: "var(--font-data)", fontSize: "0.85rem", color: "var(--on-surface)", textOverflow: "ellipsis", overflow: "hidden" }}>{g.uid}</span>
                  </div>
                  <div>
                    <span style={{ fontFamily: "var(--font-data)", fontSize: "0.65rem", color: "var(--outline)", display: "block" }}>RANK</span>
                    <span style={{ fontFamily: "var(--font-data)", fontSize: "0.85rem", color: "var(--on-surface)" }}>{g.rank}</span>
                  </div>

                  <div>
                    <span style={{ fontFamily: "var(--font-data)", fontSize: "0.65rem", color: "var(--outline)", display: "block" }}>K/D RATIO</span>
                    <span style={{ fontFamily: "var(--font-data)", fontSize: "0.85rem", color: "var(--on-surface)" }}>{g.kd}</span>
                  </div>
                </div>
              </motion.div>
            ))}
          </div>
        </div>

        {/* Socials Section */}
        <div className="glass" style={{ padding: 22, marginBottom: 24 }}>
          <div style={{ fontFamily: "var(--font-data)", fontSize: "0.7rem", color: "var(--outline)", letterSpacing: "0.08em", marginBottom: 14 }}>SOCIAL ACCOUNTS</div>
          <div style={{ display: "flex", gap: 12, flexWrap: "wrap", alignItems: "center" }}>
            {user.socials.youtube && (
              <div style={{ display: "flex", alignItems: "center", gap: 8, padding: "8px 14px", background: "rgba(255,0,0,0.08)", border: "1px solid rgba(255,0,0,0.15)", borderRadius: 8, color: "#e2e2e2", fontSize: "0.85rem" }}>
                <Video size={16} color="#ff4444" />
                <span>YouTube: {user.socials.youtube}</span>
                {!isOtherUser && (
                  <button onClick={() => handleDeleteSocial("youtube")} style={{ background: "transparent", border: "none", cursor: "pointer", color: "var(--outline)", marginLeft: 6, display: "flex", alignItems: "center" }}>
                    <X size={12} />
                  </button>
                )}
              </div>
            )}
            {user.socials.instagram && (
              <div style={{ display: "flex", alignItems: "center", gap: 8, padding: "8px 14px", background: "rgba(225,48,108,0.08)", border: "1px solid rgba(225,48,108,0.15)", borderRadius: 8, color: "#e2e2e2", fontSize: "0.85rem" }}>
                <Globe size={16} color="#e1306c" />
                <span>Instagram: {user.socials.instagram}</span>
                {!isOtherUser && (
                  <button onClick={() => handleDeleteSocial("instagram")} style={{ background: "transparent", border: "none", cursor: "pointer", color: "var(--outline)", marginLeft: 6, display: "flex", alignItems: "center" }}>
                    <X size={12} />
                  </button>
                )}
              </div>
            )}
            {user.socials.discord && (
              <div style={{ display: "flex", alignItems: "center", gap: 8, padding: "8px 14px", background: "rgba(88,101,242,0.08)", border: "1px solid rgba(88,101,242,0.15)", borderRadius: 8, color: "#e2e2e2", fontSize: "0.85rem" }}>
                <MessageSquare size={16} color="#5865f2" />
                <span>Discord: {user.socials.discord}</span>
                {!isOtherUser && (
                  <button onClick={() => handleDeleteSocial("discord")} style={{ background: "transparent", border: "none", cursor: "pointer", color: "var(--outline)", marginLeft: 6, display: "flex", alignItems: "center" }}>
                    <X size={12} />
                  </button>
                )}
              </div>
            )}
            {user.socials.twitter && (
              <div style={{ display: "flex", alignItems: "center", gap: 8, padding: "8px 14px", background: "rgba(29,161,242,0.08)", border: "1px solid rgba(29,161,242,0.15)", borderRadius: 8, color: "#e2e2e2", fontSize: "0.85rem" }}>
                <TwitterIcon size={16} color="#1da1f2" />
                <span>Twitter: {user.socials.twitter}</span>
                {!isOtherUser && (
                  <button onClick={() => handleDeleteSocial("twitter")} style={{ background: "transparent", border: "none", cursor: "pointer", color: "var(--outline)", marginLeft: 6, display: "flex", alignItems: "center" }}>
                    <X size={12} />
                  </button>
                )}
              </div>
            )}
            {user.socials.twitch && (
              <div style={{ display: "flex", alignItems: "center", gap: 8, padding: "8px 14px", background: "rgba(145,70,255,0.08)", border: "1px solid rgba(145,70,255,0.15)", borderRadius: 8, color: "#e2e2e2", fontSize: "0.85rem" }}>
                <TwitchIcon size={16} color="#9146ff" />
                <span>Twitch: {user.socials.twitch}</span>
                {!isOtherUser && (
                  <button onClick={() => handleDeleteSocial("twitch")} style={{ background: "transparent", border: "none", cursor: "pointer", color: "var(--outline)", marginLeft: 6, display: "flex", alignItems: "center" }}>
                    <X size={12} />
                  </button>
                )}
              </div>
            )}

            {!isOtherUser && (
              <button 
                onClick={() => { setSocialHandle(""); setSocialModalOpen(true); }}
                style={{ display: "flex", alignItems: "center", gap: 8, padding: "8px 14px", background: "rgba(255,255,255,0.04)", border: "1px solid rgba(255,255,255,0.08)", borderRadius: 8, cursor: "pointer", color: "var(--outline)", fontSize: "0.85rem" }}
              >
                <Link2 size={14} /> Add Social Link
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Edit Profile Modal */}
      <AnimatePresence>
        {editModalOpen && (
          <div style={{
            position: "fixed", inset: 0, background: "rgba(0,0,0,0.65)", backdropFilter: "blur(8px)",
            zIndex: 1000, display: "flex", alignItems: "center", justifyContent: "center", padding: 20
          }}>
            <div onClick={() => !editLoading && setEditModalOpen(false)} style={{ position: "absolute", inset: 0 }} />
            <motion.div
              initial={{ opacity: 0, scale: 0.9, y: 15 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 10 }}
              transition={{ type: "spring", stiffness: 350, damping: 25 }}
              className="glass gradient-border"
              style={{ width: "100%", maxWidth: 520, padding: 28, position: "relative", zIndex: 1 }}
            >
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 16 }}>
                <h3 className="headline-md" style={{ fontSize: "1.2rem", margin: 0 }}>Edit Profile Settings</h3>
                <button disabled={editLoading} onClick={() => setEditModalOpen(false)} style={{ background: "transparent", border: "none", cursor: "pointer", color: "var(--outline)" }}>
                  <X size={18} />
                </button>
              </div>

              {editError && (
                <div style={{ display: "flex", alignItems: "center", gap: 8, background: "rgba(239, 68, 68, 0.08)", border: "1px solid rgba(239, 68, 68, 0.2)", borderRadius: 8, padding: "10px 14px", marginBottom: 16, color: "#ef4444", fontSize: "0.8rem" }}>
                  <AlertCircle size={16} />
                  <span>{editError}</span>
                </div>
              )}

              <form onSubmit={handleSaveProfile} style={{ display: "flex", flexDirection: "column", gap: 14 }}>
                
                {/* Avatar upload option */}
                <div style={{ display: "flex", alignItems: "center", gap: 16, background: "rgba(255,255,255,0.02)", border: "1px solid var(--outline-variant)", borderRadius: 8, padding: 12 }}>
                  <img
                    src={editForm.avatar || `https://ui-avatars.com/api/?name=${encodeURIComponent(editForm.name)}&background=bc13fe&color=fff`}
                    alt="Avatar preview"
                    style={{ width: 64, height: 64, borderRadius: "50%", objectFit: "cover", border: "2px solid var(--purple)" }}
                  />
                  <div style={{ flex: 1, position: "relative" }}>
                    <label style={{ display: "block", fontFamily: "var(--font-data)", fontSize: "0.6rem", color: "var(--outline)", marginBottom: 4 }}>UPLOAD AVATAR IMAGE</label>
                    <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                      <button type="button" style={{ position: "relative", display: "flex", alignItems: "center", gap: 6, padding: "8px 12px", background: "var(--surface-dim)", border: "1px solid var(--outline-variant)", borderRadius: 6, cursor: "pointer", color: "#fff", fontSize: "0.75rem" }}>
                        <Upload size={14} /> Choose Image
                        <input type="file" accept="image/*" onClick={(e) => { e.currentTarget.value = ''; }} onChange={handleAvatarFileChange} style={{ position: "absolute", inset: 0, opacity: 0, cursor: "pointer" }} />
                      </button>
                    </div>
                  </div>
                </div>

                {/* Status Dropdown */}
                <div>
                  <label style={{ display: "block", fontFamily: "var(--font-data)", fontSize: "0.65rem", color: "var(--outline)", marginBottom: 4, letterSpacing: "0.08em" }}>STATUS INDICATOR</label>
                  <select value={editForm.status} onChange={e => setEditForm(p => ({ ...p, status: e.target.value as any }))} style={{
                    width: "100%", background: "var(--surface-dim)", border: "1px solid var(--outline-variant)",
                    borderRadius: 8, padding: "10px 12px", color: "var(--on-surface)", fontFamily: "var(--font-body)", fontSize: "0.85rem", outline: "none"
                  }}>
                    <option value="online">Online (🟢 Green)</option>
                    <option value="dnd">Do Not Disturb (🔴 Red)</option>
                    <option value="invisible">Invisible (⚫ Grey)</option>
                  </select>
                </div>

                {/* Username (IGN) */}
                <div>
                  <label style={{ display: "block", fontFamily: "var(--font-data)", fontSize: "0.65rem", color: "var(--outline)", marginBottom: 4, letterSpacing: "0.08em" }}>IN-GAME NAME (IGN)</label>
                  <input required value={editForm.name} onChange={e => setEditForm(p => ({ ...p, name: e.target.value }))} className="input-arena" style={{ padding: "10px 12px" }} />
                </div>

                {/* Region and Playstyle */}
                <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12 }}>
                  <div>
                    <label style={{ display: "block", fontFamily: "var(--font-data)", fontSize: "0.65rem", color: "var(--outline)", marginBottom: 4, letterSpacing: "0.08em" }}>REGION</label>
                    <input value={editForm.region} onChange={e => setEditForm(p => ({ ...p, region: e.target.value }))} className="input-arena" style={{ padding: "10px 12px" }} />
                  </div>
                  <div>
                    <label style={{ display: "block", fontFamily: "var(--font-data)", fontSize: "0.65rem", color: "var(--outline)", marginBottom: 4, letterSpacing: "0.08em" }}>PLAYSTYLE</label>
                    <input value={editForm.playstyle} onChange={e => setEditForm(p => ({ ...p, playstyle: e.target.value }))} className="input-arena" style={{ padding: "10px 12px" }} />
                  </div>
                </div>

                {/* Email and Mobile Number */}
                <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12 }}>
                  <div>
                    <label style={{ display: "block", fontFamily: "var(--font-data)", fontSize: "0.65rem", color: "var(--outline)", marginBottom: 4, letterSpacing: "0.08em" }}>EMAIL ADDRESS</label>
                    <input type="email" value={editForm.email} onChange={e => setEditForm(p => ({ ...p, email: e.target.value }))} className="input-arena" style={{ padding: "10px 12px" }} />
                  </div>
                  <div>
                    <label style={{ display: "block", fontFamily: "var(--font-data)", fontSize: "0.65rem", color: "var(--outline)", marginBottom: 4, letterSpacing: "0.08em" }}>MOBILE NUMBER</label>
                    <input value={editForm.phone} onChange={e => setEditForm(p => ({ ...p, phone: e.target.value }))} className="input-arena" style={{ padding: "10px 12px" }} />
                  </div>
                </div>

                {/* Bio */}
                <div>
                  <label style={{ display: "block", fontFamily: "var(--font-data)", fontSize: "0.65rem", color: "var(--outline)", marginBottom: 4, letterSpacing: "0.08em" }}>SHORT BIO</label>
                  <textarea value={editForm.bio} onChange={e => setEditForm(p => ({ ...p, bio: e.target.value }))} className="input-arena" style={{ padding: "10px 12px", height: 70, resize: "none" }} />
                </div>

                {avatarUploading && (
                  <div style={{ marginTop: 4, marginBottom: 8 }}>
                    <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 6 }}>
                      <span style={{ fontFamily: "var(--font-data)", fontSize: "0.65rem", color: "var(--outline)" }}>UPLOADING AVATAR IMAGE</span>
                      <span style={{ fontFamily: "var(--font-data)", fontSize: "0.65rem", color: "var(--cyan-glow)", fontWeight: 700 }}>{Math.round(uploadProgress)}%</span>
                    </div>
                    <div className="progress-cyber">
                      <div className="progress-cyber-fill" style={{ width: `${uploadProgress}%` }} />
                    </div>
                  </div>
                )}

                <button disabled={editLoading} type="submit" className="btn-primary" style={{ marginTop: 10, justifyContent: "center", display: "flex", alignItems: "center", gap: 8 }}>
                  {editLoading ? (
                    <>
                      <RefreshCw size={14} className="animate-spin" /> Saving...
                    </>
                  ) : (
                    "Save Profile Changes"
                  )}
                </button>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Hidden file input for Choose from Photo */}
      <input
        type="file"
        accept="image/*"
        ref={fileInputRef}
        onClick={(e) => { e.currentTarget.value = ''; }}
        onChange={handleAvatarFileChange}
        style={{ display: "none" }}
      />

      {/* Direct PFP Options Popover/Modal */}
      <AnimatePresence>
        {pfpActionModalOpen && (
          <div style={{
            position: "fixed", inset: 0, background: "rgba(0,0,0,0.6)", backdropFilter: "blur(6px)",
            zIndex: 1999, display: "flex", alignItems: "center", justifyContent: "center", padding: 20
          }}>
            <div onClick={() => setPfpActionModalOpen(false)} style={{ position: "absolute", inset: 0 }} />
            <motion.div
              initial={{ opacity: 0, scale: 0.9, y: 15 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 10 }}
              transition={{ type: "spring", stiffness: 350, damping: 25 }}
              className="glass gradient-border"
              style={{ width: "100%", maxWidth: 360, padding: 24, position: "relative", zIndex: 1 }}
            >
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 18 }}>
                <h3 className="headline-md" style={{ fontSize: "1.1rem", margin: 0 }}>Choose Profile Picture</h3>
                <button onClick={() => setPfpActionModalOpen(false)} style={{ background: "transparent", border: "none", cursor: "pointer", color: "var(--outline)" }}>
                  <X size={18} />
                </button>
              </div>
              
              <div style={{ display: "grid", gridTemplateColumns: "repeat(3, 1fr)", gap: 12 }}>
                {[
                  "https://api.dicebear.com/9.x/avataaars/svg?seed=Felix&backgroundColor=b6e3f4",
                  "https://api.dicebear.com/9.x/avataaars/svg?seed=Aneka&backgroundColor=c0aede",
                  "https://api.dicebear.com/9.x/avataaars/svg?seed=Jude&backgroundColor=d1d4f9",
                  "https://api.dicebear.com/9.x/avataaars/svg?seed=Liliana&backgroundColor=ffdfbf",
                  "https://api.dicebear.com/9.x/avataaars/svg?seed=Brian&backgroundColor=c0aede",
                  "https://api.dicebear.com/9.x/avataaars/svg?seed=Destiny&backgroundColor=b6e3f4",
                  "https://api.dicebear.com/9.x/avataaars/svg?seed=Simon&backgroundColor=ffdfbf",
                  "https://api.dicebear.com/9.x/avataaars/svg?seed=Luna&backgroundColor=d1d4f9",
                  "https://api.dicebear.com/9.x/avataaars/svg?seed=Alex&backgroundColor=b6e3f4",
                ].map((url) => (
                  <img 
                    key={url}
                    src={url}
                    alt="Preset Avatar"
                    style={{ 
                      width: "100%", aspectRatio: "1/1", borderRadius: 8, cursor: "pointer", 
                      border: editForm.avatar === url ? "2px solid var(--cyan-glow)" : "2px solid transparent",
                      transition: "transform 0.2s, border 0.2s"
                    }}
                    onMouseOver={(e) => e.currentTarget.style.transform = "scale(1.05)"}
                    onMouseOut={(e) => e.currentTarget.style.transform = "scale(1)"}
                    onClick={() => {
                      setUser((p: any) => ({ ...p, avatar: url }));
                      setEditForm(p => ({ ...p, avatar: url }));
                      setPfpActionModalOpen(false);
                    }}
                  />
                ))}
                
                <button
                  type="button"
                  onClick={() => {
                    setUser((p: any) => ({ ...p, avatar: "" }));
                    setEditForm(p => ({ ...p, avatar: "" }));
                    setPfpActionModalOpen(false);
                  }}
                  className="btn-ghost"
                  style={{ gridColumn: "span 3", justifyContent: "center", width: "100%", borderColor: "#ef4444", color: "#ef4444", marginTop: 8 }}
                >
                  <Trash2 size={16} /> Remove Photo
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Webcam Live Capture Modal */}
      <AnimatePresence>
        {cameraOpen && (
          <div style={{
            position: "fixed", inset: 0, background: "rgba(0,0,0,0.85)", backdropFilter: "blur(8px)",
            zIndex: 2000, display: "flex", alignItems: "center", justifyContent: "center", padding: 20
          }}>
            <div onClick={() => setCameraOpen(false)} style={{ position: "absolute", inset: 0 }} />
            <motion.div
              initial={{ opacity: 0, scale: 0.9, y: 15 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 10 }}
              transition={{ type: "spring", stiffness: 350, damping: 25 }}
              className="glass gradient-border"
              style={{ width: "100%", maxWidth: 420, padding: 24, position: "relative", zIndex: 1, textAlign: "center" }}
            >
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 18 }}>
                <h3 className="headline-md" style={{ fontSize: "1.1rem", margin: 0, display: "flex", alignItems: "center", gap: 8 }}>
                  <Camera size={18} color="var(--cyan-glow)" /> Camera Shutter
                </h3>
                <button onClick={() => setCameraOpen(false)} style={{ background: "transparent", border: "none", cursor: "pointer", color: "var(--outline)" }}>
                  <X size={18} />
                </button>
              </div>

              {/* Video container */}
              <div style={{
                width: "100%", aspectRatio: "1/1", borderRadius: 12, overflow: "hidden", 
                border: "1px solid var(--outline-variant)", background: "#000", marginBottom: 20,
                position: "relative"
              }}>
                <video
                  ref={videoRef}
                  style={{ width: "100%", height: "100%", objectFit: "cover", transform: "scaleX(-1)" }}
                />
                <div style={{ position: "absolute", inset: 0, border: "2px dashed rgba(0, 238, 252, 0.4)", borderRadius: "50%", pointerEvents: "none", margin: 24 }} />
              </div>

              <div style={{ display: "flex", gap: 10 }}>
                <button onClick={() => setCameraOpen(false)} className="btn-ghost" style={{ flex: 1, padding: "10px 0" }}>Cancel</button>
                <button onClick={handleCapture} className="btn-primary" style={{ flex: 1, padding: "10px 0", justifyContent: "center" }}>Capture 📸</button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Client-Side Image Cropper Modal */}
      <AnimatePresence>
        {cropModalOpen && (
          <div style={{
            position: "fixed", inset: 0, background: "rgba(0,0,0,0.8)", backdropFilter: "blur(12px)",
            zIndex: 2000, display: "flex", alignItems: "center", justifyContent: "center", padding: 20
          }}>
            <div onClick={() => setCropModalOpen(false)} style={{ position: "absolute", inset: 0 }} />
            <motion.div
              initial={{ opacity: 0, scale: 0.9, y: 15 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 10 }}
              transition={{ type: "spring", stiffness: 350, damping: 25 }}
              className="glass gradient-border"
              style={{ width: "100%", maxWidth: 440, padding: 24, position: "relative", zIndex: 1, textAlign: "center" }}
            >
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 16 }}>
                <h3 className="headline-md" style={{ fontSize: "1.1rem", margin: 0 }}>Crop Avatar Image</h3>
                <button onClick={() => setCropModalOpen(false)} style={{ background: "transparent", border: "none", cursor: "pointer", color: "var(--outline)" }}>
                  <X size={18} />
                </button>
              </div>

              {/* Cropper.js Workspace Area */}
              <div style={{
                maxHeight: 280,
                width: "100%",
                marginBottom: 16,
                background: "#090a0a",
                borderRadius: 8,
                overflow: "hidden",
                border: "1px solid var(--outline-variant)"
              }}>
                {rawImageBase64 && (
                  <img
                    ref={cropperImageRef}
                    src={rawImageBase64}
                    alt="Crop preview"
                    style={{
                      maxWidth: "100%",
                      display: "block"
                    }}
                  />
                )}
              </div>

              {/* Aspect Ratio Controls */}
              <div style={{ display: "flex", flexDirection: "column", gap: 10, marginBottom: 20 }}>
                <div style={{ display: "flex", gap: 6, justifyContent: "center", flexWrap: "wrap" }}>
                  <button type="button" className="btn-ghost btn-sm" onClick={() => handleSetRatio(NaN)} style={{ fontSize: "0.7rem", padding: "4px 8px" }}>Free</button>
                  <button type="button" className="btn-ghost btn-sm" onClick={() => handleSetRatio(1)} style={{ fontSize: "0.7rem", padding: "4px 8px" }}>1:1</button>
                  <button type="button" className="btn-ghost btn-sm" onClick={() => handleSetRatio(4/3)} style={{ fontSize: "0.7rem", padding: "4px 8px" }}>4:3</button>
                  <button type="button" className="btn-ghost btn-sm" onClick={() => handleSetRatio(16/9)} style={{ fontSize: "0.7rem", padding: "4px 8px" }}>16:9</button>
                  <button type="button" className="btn-ghost btn-sm" onClick={() => handleRotate(-45)} style={{ fontSize: "0.7rem", padding: "4px 8px" }}>↺ -45°</button>
                  <button type="button" className="btn-ghost btn-sm" onClick={() => handleRotate(45)} style={{ fontSize: "0.7rem", padding: "4px 8px" }}>↻ 45°</button>
                </div>

                <div style={{ display: "flex", gap: 8, justifyContent: "center" }}>
                  <button 
                    type="button" 
                    onClick={handleFlipH} 
                    className="btn-ghost btn-sm"
                    style={{ padding: "4px 10px", fontSize: "0.65rem", fontFamily: "var(--font-data)", height: "auto" }}
                  >
                    Flip Horiz.
                  </button>
                  <button 
                    type="button" 
                    onClick={handleFlipV} 
                    className="btn-ghost btn-sm"
                    style={{ padding: "4px 10px", fontSize: "0.65rem", fontFamily: "var(--font-data)", height: "auto" }}
                  >
                    Flip Vert.
                  </button>
                </div>

                <div>
                  <label style={{ display: "block", fontFamily: "var(--font-data)", fontSize: "0.62rem", color: "var(--outline)", marginBottom: 4, textAlign: "left" }}>PHOTO FILTER EFFECT</label>
                  <select value={cropFilter} onChange={e => setCropFilter(e.target.value)} style={{
                    width: "100%", background: "var(--surface-dim)", border: "1px solid var(--outline-variant)",
                    borderRadius: 6, padding: "6px 10px", color: "var(--on-surface)", fontFamily: "var(--font-body)", fontSize: "0.75rem", outline: "none"
                  }}>
                    <option value="none">Normal (No Filter)</option>
                    <option value="grayscale">Noir (Grayscale)</option>
                    <option value="sepia">Vintage (Sepia)</option>
                    <option value="neon">Cyberpunk Neon</option>
                    <option value="contrast">High Contrast</option>
                  </select>
                </div>
              </div>

              <div style={{ display: "flex", gap: 10 }}>
                <button type="button" onClick={() => setCropModalOpen(false)} className="btn-ghost" style={{ flex: 1, padding: "10px 0" }}>Cancel</button>
                <button type="button" onClick={handleApplyCrop} className="btn-primary" style={{ flex: 1, padding: "10px 0", justifyContent: "center" }}>Crop & Apply</button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Add Social Modal */}
      <AnimatePresence>
        {socialModalOpen && (
          <div style={{
            position: "fixed", inset: 0, background: "rgba(0,0,0,0.65)", backdropFilter: "blur(8px)",
            zIndex: 1000, display: "flex", alignItems: "center", justifyContent: "center", padding: 20
          }}>
            <div onClick={() => !socialLoading && setSocialModalOpen(false)} style={{ position: "absolute", inset: 0 }} />
            <motion.div
              initial={{ opacity: 0, scale: 0.9, y: 15 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 10 }}
              transition={{ type: "spring", stiffness: 350, damping: 25 }}
              className="glass gradient-border"
              style={{ width: "100%", maxWidth: 420, padding: 28, position: "relative", zIndex: 1 }}
            >
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 20 }}>
                <h3 className="headline-md" style={{ fontSize: "1.1rem", margin: 0 }}>Add Social Account Link</h3>
                <button disabled={socialLoading} onClick={() => setSocialModalOpen(false)} style={{ background: "transparent", border: "none", cursor: "pointer", color: "var(--outline)" }}>
                  <X size={18} />
                </button>
              </div>

              <form onSubmit={handleSaveSocial} style={{ display: "flex", flexDirection: "column", gap: 16 }}>
                <div>
                  <label style={{ display: "block", fontFamily: "var(--font-data)", fontSize: "0.65rem", color: "var(--outline)", marginBottom: 6, letterSpacing: "0.08em" }}>CHOOSE PLATFORM</label>
                  <select value={socialPlatform} onChange={e => setSocialPlatform(e.target.value as any)} style={{
                    width: "100%", background: "var(--surface-dim)", border: "1px solid var(--outline-variant)",
                    borderRadius: 8, padding: "11px 14px", color: "var(--on-surface)", fontFamily: "var(--font-body)", fontSize: "0.875rem", outline: "none"
                  }}>
                    <option value="youtube">YouTube (🔴 Red)</option>
                    <option value="instagram">Instagram (💖 Purple)</option>
                    <option value="discord">Player Discord Handle (🔵 Indigo)</option>
                    <option value="twitter">Twitter / X (🩵 Blue)</option>
                    <option value="twitch">Twitch Stream (💜 Purple)</option>
                  </select>
                </div>

                <div>
                  <label style={{ display: "block", fontFamily: "var(--font-data)", fontSize: "0.65rem", color: "var(--outline)", marginBottom: 6, letterSpacing: "0.08em" }}>HANDLE / LINK ID</label>
                  <input 
                    required 
                    value={socialHandle} 
                    onChange={e => setSocialHandle(e.target.value)} 
                    placeholder={socialPlatform === "youtube" ? "@THEYCALLMENOOB" : "e.g. theycallmenoob05"} 
                    className="input-arena" 
                  />
                </div>

                <button disabled={socialLoading} type="submit" className="btn-primary" style={{ marginTop: 10, justifyContent: "center", display: "flex", alignItems: "center", gap: 8 }}>
                  {socialLoading ? (
                    <>
                      <RefreshCw size={14} className="animate-spin" /> Adding...
                    </>
                  ) : (
                    "Add Social Account"
                  )}
                </button>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Add Game Modal Overlay */}
      <AnimatePresence>
        {modalOpen && (
          <div style={{
            position: "fixed", inset: 0, background: "rgba(0,0,0,0.65)", backdropFilter: "blur(8px)",
            zIndex: 1000, display: "flex", alignItems: "center", justifyContent: "center", padding: 20
          }}>
            <div onClick={() => !loading && setModalOpen(false)} style={{ position: "absolute", inset: 0 }} />
            <motion.div
              initial={{ opacity: 0, scale: 0.9, y: 15 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 10 }}
              transition={{ type: "spring", stiffness: 350, damping: 25 }}
              className="glass gradient-border"
              style={{ width: "100%", maxWidth: 480, padding: 28, position: "relative", zIndex: 1 }}
            >
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 16 }}>
                <h3 className="headline-md" style={{ fontSize: "1.2rem", margin: 0, display: "flex", alignItems: "center", gap: 8 }}>
                  <Gamepad2 size={20} color="var(--cyan-glow)" /> Link Game Profile
                </h3>
                <button disabled={loading} onClick={() => setModalOpen(false)} style={{ background: "transparent", border: "none", cursor: "pointer", color: "var(--outline)" }}>
                  <X size={18} />
                </button>
              </div>

              {/* Segmented control for selection method */}
              {form.game === "Valorant" && (
                <div style={{ display: "flex", background: "var(--surface-dim)", borderRadius: 8, padding: 4, marginBottom: 20, border: "1px solid var(--outline-variant)" }}>
                  {[
                    { id: "api", label: "Auto-Verify (Riot API)" },
                    { id: "manual", label: "Manual Input" },
                  ].map(tab => (
                    <button
                      key={tab.id}
                      type="button"
                      onClick={() => { setVerificationMethod(tab.id as any); setError(""); }}
                      style={{
                        flex: 1, padding: "8px 0", border: "none", borderRadius: 6, cursor: "pointer", fontSize: "0.75rem", fontFamily: "var(--font-data)",
                        background: verificationMethod === tab.id ? "var(--purple)" : "transparent",
                        color: verificationMethod === tab.id ? "#fff" : "var(--outline)",
                        transition: "all 0.2s"
                      }}
                    >
                      {tab.label}
                    </button>
                  ))}
                </div>
              )}

              {error && (
                <div style={{ display: "flex", alignItems: "center", gap: 8, background: "rgba(239, 68, 68, 0.08)", border: "1px solid rgba(239, 68, 68, 0.2)", borderRadius: 8, padding: "10px 14px", marginBottom: 16, color: "#ef4444", fontSize: "0.8rem" }}>
                  <AlertCircle size={16} />
                  <span>{error}</span>
                </div>
              )}

              <form onSubmit={handleVerifyAndLink} style={{ display: "flex", flexDirection: "column", gap: 16 }}>
                <div>
                  <label style={{ display: "block", fontFamily: "var(--font-data)", fontSize: "0.65rem", color: "var(--outline)", marginBottom: 6, letterSpacing: "0.08em" }}>SELECT GAME</label>
                  <select value={form.game} onChange={e => {
                    const val = e.target.value;
                    setForm(p => ({ ...p, game: val }));
                    setVerificationMethod(val === "Valorant" ? "api" : "manual");
                    setError("");
                  }} style={{
                    width: "100%", background: "var(--surface-dim)", border: "1px solid var(--outline-variant)",
                    borderRadius: 8, padding: "11px 14px", color: "var(--on-surface)", fontFamily: "var(--font-body)", fontSize: "0.875rem", outline: "none"
                  }}>
                    <option value="CODM">Call of Duty: Mobile (CODM)</option>
                    <option value="Valorant">Valorant Mobile</option>
                    <option value="BGMI">Battlegrounds Mobile India (BGMI)</option>
                    <option value="Free Fire">Free Fire</option>
                    <option value="PUBG Mobile">PUBG Mobile</option>
                  </select>
                </div>

                <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12 }}>
                  <div>
                    <label style={{ display: "block", fontFamily: "var(--font-data)", fontSize: "0.65rem", color: "var(--outline)", marginBottom: 6, letterSpacing: "0.08em" }}>
                      {form.game === "Valorant" ? "RIOT ID (IGN#TAG) *" : "IN-GAME NAME (IGN) *"}
                    </label>
                    <input required value={form.ign} onChange={e => setForm(p => ({ ...p, ign: e.target.value }))} placeholder={form.game === "Valorant" ? "e.g. Player#1193" : "e.g. THEYCALLMENOOB"} className="input-arena" />
                  </div>
                  <div>
                    <label style={{ display: "block", fontFamily: "var(--font-data)", fontSize: "0.65rem", color: "var(--outline)", marginBottom: 6, letterSpacing: "0.08em" }}>GAME UID / CHARACTER ID *</label>
                    <input required value={form.uid} onChange={e => setForm(p => ({ ...p, uid: e.target.value }))} placeholder="e.g. 5921847362" className="input-arena" />
                  </div>
                </div>

                {/* Show stats inputs only for manual input of Valorant */}
                {form.game === "Valorant" && verificationMethod === "manual" && (
                    <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12 }}>
                      <div>
                        <label style={{ display: "block", fontFamily: "var(--font-data)", fontSize: "0.65rem", color: "var(--outline)", marginBottom: 6, letterSpacing: "0.08em" }}>RANK</label>
                        <input value={form.rank} onChange={e => setForm(p => ({ ...p, rank: e.target.value }))} placeholder="Ascendant" className="input-arena" />
                      </div>
                      <div>
                        <label style={{ display: "block", fontFamily: "var(--font-data)", fontSize: "0.65rem", color: "var(--outline)", marginBottom: 6, letterSpacing: "0.08em" }}>K/D RATIO</label>
                        <input type="number" step="0.01" value={form.kd} onChange={e => setForm(p => ({ ...p, kd: e.target.value }))} placeholder="3.2" className="input-arena" />
                      </div>
                    </div>
                )}

                {form.game === "Valorant" && verificationMethod === "api" && (
                  <div style={{ background: "rgba(0, 238, 252, 0.04)", border: "1px solid rgba(0, 238, 252, 0.15)", borderRadius: 8, padding: 12 }}>
                    <div style={{ display: "flex", gap: 8, alignItems: "flex-start" }}>
                      <ShieldCheck size={16} color="var(--cyan-glow)" style={{ marginTop: 2, flexShrink: 0 }} />
                      <p style={{ margin: 0, fontSize: "0.75rem", color: "var(--on-surface-variant)" }}>
                        Arena-X will query the <strong>Riot Games Server</strong> to verify Riot ID <code>{form.ign || "..."}</code>, fetch stats, and automatically link a verified badge.
                      </p>
                    </div>
                  </div>
                )}

                {/* Action button */}
                <button disabled={loading} type="submit" className="btn-primary" style={{ marginTop: 10, justifyContent: "center", display: "flex", alignItems: "center", gap: 8 }}>
                  {loading ? (
                    <>
                      <RefreshCw size={14} className="animate-spin" /> Verifying Profile...
                    </>
                  ) : (
                    form.game === "Valorant" && verificationMethod === "api" ? "Verify & Link Account" : "Link Game Profile"
                  )}
                </button>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Teams Left Modal */}
      <AnimatePresence>
        {teamsLeftModalOpen && (
          <div style={{
            position: "fixed", inset: 0, background: "rgba(0,0,0,0.65)", backdropFilter: "blur(8px)",
            zIndex: 1000, display: "flex", alignItems: "center", justifyContent: "center", padding: 20
          }}>
            <div onClick={() => setTeamsLeftModalOpen(false)} style={{ position: "absolute", inset: 0 }} />
            <motion.div
              initial={{ opacity: 0, scale: 0.9, y: 15 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 10 }}
              transition={{ type: "spring", stiffness: 350, damping: 25 }}
              className="glass gradient-border"
              style={{ width: "100%", maxWidth: 400, padding: 24, position: "relative", zIndex: 1 }}
            >
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 18 }}>
                <h3 className="headline-md" style={{ fontSize: "1.1rem", margin: 0, display: "flex", alignItems: "center", gap: 8 }}>
                  🚪 Left Teams History
                </h3>
                <button onClick={() => setTeamsLeftModalOpen(false)} style={{ background: "transparent", border: "none", cursor: "pointer", color: "var(--outline)" }}>
                  <X size={18} />
                </button>
              </div>
              
              <div style={{ display: "flex", flexDirection: "column", gap: 10, maxHeight: 300, overflowY: "auto", paddingRight: 4 }}>
                {((user as any).conductRecord?.teamsLeftHistory || []).length === 0 ? (
                  <p style={{ color: "var(--outline)", fontSize: "0.85rem", textAlign: "center", margin: "20px 0" }}>No record of left teams.</p>
                ) : (
                  ((user as any).conductRecord.teamsLeftHistory).map((t: any, idx: number) => (
                    <div key={idx} className="glass" style={{ padding: "12px 16px", display: "flex", justifyContent: "space-between", alignItems: "center", background: "rgba(255,255,255,0.02)" }}>
                      <div>
                        <div style={{ fontWeight: 600, fontSize: "0.9rem", color: "#fff" }}>
                          {t.name} {t.status === "disbanded" && <span style={{ color: "var(--outline)", fontSize: "0.8rem", fontWeight: 400 }}> (disbanded)</span>}
                        </div>
                        <div style={{ fontSize: "0.7rem", color: "var(--outline)", marginTop: 2, fontFamily: "var(--font-data)" }}>Left on: {t.leftAt}</div>
                      </div>
                      <div>
                        {t.status === "disbanded" ? (
                          <span style={{ fontSize: "0.6rem", background: "rgba(239,68,68,0.1)", color: "#ef4444", border: "1px solid rgba(239,68,68,0.2)", padding: "2px 6px", borderRadius: 4 }}>DISBANDED</span>
                        ) : (
                          <span style={{ fontSize: "0.6rem", background: "rgba(74,222,128,0.1)", color: "#4ade80", border: "1px solid rgba(74,222,128,0.2)", padding: "2px 6px", borderRadius: 4 }}>ACTIVE</span>
                        )}
                      </div>
                    </div>
                  ))
                )}
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Email Verification Modal */}
      <AnimatePresence>
        {emailVerifyModalOpen && (
          <div style={{
            position: "fixed", inset: 0, background: "rgba(0,0,0,0.65)", backdropFilter: "blur(8px)",
            zIndex: 1000, display: "flex", alignItems: "center", justifyContent: "center", padding: 20
          }}>
            <div onClick={() => !emailVerifyLoading && setEmailVerifyModalOpen(false)} style={{ position: "absolute", inset: 0 }} />
            <motion.div
              initial={{ opacity: 0, scale: 0.9, y: 15 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 10 }}
              transition={{ type: "spring", stiffness: 350, damping: 25 }}
              className="glass gradient-border"
              style={{ width: "100%", maxWidth: 400, padding: 24, position: "relative", zIndex: 1 }}
            >
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 18 }}>
                <h3 className="headline-md" style={{ fontSize: "1.1rem", margin: 0, display: "flex", alignItems: "center", gap: 8 }}>
                  ✉️ Verify Your Email
                </h3>
                <button disabled={emailVerifyLoading} onClick={() => setEmailVerifyModalOpen(false)} style={{ background: "transparent", border: "none", cursor: "pointer", color: "var(--outline)" }}>
                  <X size={18} />
                </button>
              </div>

              {emailVerifyError && (
                <div style={{
                  background: "rgba(255, 68, 68, 0.1)", border: "1px solid rgba(255, 68, 68, 0.3)",
                  borderRadius: 8, padding: "10px 14px", marginBottom: 16,
                  color: "#ff8888", fontSize: "0.8rem", fontFamily: "var(--font-body)",
                }}>
                  ⚠️ {emailVerifyError}
                </div>
              )}

              {emailVerifySuccess && (
                <div style={{
                  background: "rgba(74, 222, 128, 0.1)", border: "1px solid rgba(74, 222, 128, 0.3)",
                  borderRadius: 8, padding: "10px 14px", marginBottom: 16,
                  color: "#4ade80", fontSize: "0.8rem", fontFamily: "var(--font-body)",
                }}>
                  ✅ {emailVerifySuccess}
                </div>
              )}

              <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
                <p style={{ color: "var(--outline)", fontSize: "0.8rem", margin: 0 }}>
                  We have sent a 6-digit OTP code to <strong>{user.email}</strong>. Please enter the code below to verify your email.
                </p>

                <div>
                  <label style={{ display: "block", fontFamily: "var(--font-data)", fontSize: "0.65rem", color: "var(--outline)", marginBottom: 6, letterSpacing: "0.08em" }}>
                    6-DIGIT OTP CODE
                  </label>
                  <input
                    value={emailVerifyCode}
                    onChange={e => setEmailVerifyCode(e.target.value)}
                    placeholder="Enter code"
                    className="input-arena"
                    style={{ textAlign: "center", fontSize: "1.2rem", fontWeight: 700, letterSpacing: "0.15em" }}
                    onKeyDown={e => e.key === "Enter" && handleConfirmEmailVerification()}
                  />
                </div>

                <div style={{ display: "flex", gap: 10, marginTop: 10 }}>
                  <button
                    disabled={emailVerifyLoading}
                    onClick={handleConfirmEmailVerification}
                    className="btn-primary"
                    style={{ flex: 1, justifyContent: "center" }}
                  >
                    {emailVerifyLoading ? "Verifying..." : "Verify Code"}
                  </button>
                  <button
                    disabled={emailVerifyLoading}
                    onClick={handleTriggerEmailVerification}
                    className="btn-ghost"
                    style={{ flex: 1, justifyContent: "center" }}
                  >
                    Resend
                  </button>
                </div>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Phone Verification Modal */}
      <AnimatePresence>
        {phoneVerifyModalOpen && (
          <div style={{
            position: "fixed", inset: 0, background: "rgba(0,0,0,0.65)", backdropFilter: "blur(8px)",
            zIndex: 1000, display: "flex", alignItems: "center", justifyContent: "center", padding: 20
          }}>
            <div onClick={() => !phoneVerifyLoading && setPhoneVerifyModalOpen(false)} style={{ position: "absolute", inset: 0 }} />
            <motion.div
              initial={{ opacity: 0, scale: 0.9, y: 15 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 10 }}
              transition={{ type: "spring", stiffness: 350, damping: 25 }}
              className="glass gradient-border"
              style={{ width: "100%", maxWidth: 400, padding: 24, position: "relative", zIndex: 1 }}
            >
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 18 }}>
                <h3 className="headline-md" style={{ fontSize: "1.1rem", margin: 0, display: "flex", alignItems: "center", gap: 8 }}>
                  📱 Verify Your Phone Number
                </h3>
                <button disabled={phoneVerifyLoading} onClick={() => setPhoneVerifyModalOpen(false)} style={{ background: "transparent", border: "none", cursor: "pointer", color: "var(--outline)" }}>
                  <X size={18} />
                </button>
              </div>

              {phoneVerifyError && (
                <div style={{
                  background: "rgba(255, 68, 68, 0.1)", border: "1px solid rgba(255, 68, 68, 0.3)",
                  borderRadius: 8, padding: "10px 14px", marginBottom: 16,
                  color: "#ff8888", fontSize: "0.8rem", fontFamily: "var(--font-body)",
                }}>
                  ⚠️ {phoneVerifyError}
                </div>
              )}

              {phoneVerifySuccess && (
                <div style={{
                  background: "rgba(74, 222, 128, 0.1)", border: "1px solid rgba(74, 222, 128, 0.3)",
                  borderRadius: 8, padding: "10px 14px", marginBottom: 16,
                  color: "#4ade80", fontSize: "0.8rem", fontFamily: "var(--font-body)",
                }}>
                  ✅ {phoneVerifySuccess}
                </div>
              )}

              <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
                <p style={{ color: "var(--outline)", fontSize: "0.8rem", margin: 0 }}>
                  We have sent a 6-digit OTP code to <strong>{user.phone}</strong>. Please enter the code below to verify your phone.
                </p>

                <div>
                  <label style={{ display: "block", fontFamily: "var(--font-data)", fontSize: "0.65rem", color: "var(--outline)", marginBottom: 6, letterSpacing: "0.08em" }}>
                    6-DIGIT OTP CODE
                  </label>
                  <input
                    value={phoneVerifyCode}
                    onChange={e => setPhoneVerifyCode(e.target.value)}
                    placeholder="Enter code"
                    className="input-arena"
                    style={{ textAlign: "center", fontSize: "1.2rem", fontWeight: 700, letterSpacing: "0.15em" }}
                    onKeyDown={e => e.key === "Enter" && handleConfirmPhoneVerification()}
                  />
                </div>

                <div style={{ display: "flex", gap: 10, marginTop: 10 }}>
                  <button
                    disabled={phoneVerifyLoading}
                    onClick={handleConfirmPhoneVerification}
                    className="btn-primary"
                    style={{ flex: 1, justifyContent: "center" }}
                  >
                    {phoneVerifyLoading ? "Verifying..." : "Verify Code"}
                  </button>
                  <button
                    disabled={phoneVerifyLoading}
                    onClick={handleTriggerPhoneVerification}
                    className="btn-ghost"
                    style={{ flex: 1, justifyContent: "center" }}
                  >
                    Resend
                  </button>
                </div>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </AppLayout>
  );
}
