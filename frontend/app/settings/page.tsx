"use client";
import AppLayout from "@/components/layout/AppLayout";
import { motion, AnimatePresence } from "motion/react";
import { Settings, Bell, Shield, Palette, User, LogOut, ChevronRight, Check, AlertCircle, Sparkles, Loader2 } from "lucide-react";
import { api } from "@/lib/api";
import { useState, useEffect } from "react";

export default function SettingsPage() {
  const [user, setUser] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  // Form inputs
  const [name, setName] = useState("");
  const [bio, setBio] = useState("");
  const [avatar, setAvatar] = useState("");
  const [playstyle, setPlaystyle] = useState("");
  const [youtube, setYoutube] = useState("");
  const [instagram, setInstagram] = useState("");

  // OTP inputs
  const [newEmail, setNewEmail] = useState("");
  const [emailOtp, setEmailOtp] = useState("");
  const [emailOtpSent, setEmailOtpSent] = useState(false);
  const [showEmailModal, setShowEmailModal] = useState(false);
  const [verifyingEmail, setVerifyingEmail] = useState(false);

  const [newPhone, setNewPhone] = useState("");
  const [phoneOtp, setPhoneOtp] = useState("");
  const [phoneOtpSent, setPhoneOtpSent] = useState(false);
  const [showPhoneModal, setShowPhoneModal] = useState(false);
  const [verifyingPhone, setVerifyingPhone] = useState(false);

  // 2FA state
  const [twoFactor, setTwoFactor] = useState(false);

  // Creator state
  const [platformName, setPlatformName] = useState("YouTube");
  const [channelLink, setChannelLink] = useState("");
  const [subscribers, setSubscribers] = useState("");
  const [creatorDesc, setCreatorDesc] = useState("");
  const [applyingCreator, setApplyingCreator] = useState(false);

  const [savingProfile, setSavingProfile] = useState(false);
  const [successMsg, setSuccessMsg] = useState("");

  const fetchProfile = async () => {
    try {
      const data = await api.auth.getProfile();
      setUser(data);
      setName(data.name || "");
      setBio(data.bio || "");
      setAvatar(data.avatar || "");
      setPlaystyle(data.playstyle || "");
      setTwoFactor(data.twoFactorEnabled || false);
      setYoutube(data.socials?.youtube || "");
      setInstagram(data.socials?.instagram || "");
    } catch {}
    setLoading(false);
  };

  useEffect(() => {
    fetchProfile();
  }, []);

  const handleUpdateProfile = async () => {
    setSavingProfile(true);
    setSuccessMsg("");
    try {
      await api.users.updateMe({
        name,
        bio,
        avatar,
        playstyle,
        twoFactorEnabled: twoFactor,
        socials: { youtube, instagram },
      });
      setSuccessMsg("Profile settings updated successfully!");
      fetchProfile();
    } catch (err: any) {
      alert(err.message || "Failed to update profile");
    }
    setSavingProfile(false);
  };

  // OTP Email Handlers
  const handleRequestEmailOtp = async () => {
    if (!newEmail.includes("@")) return alert("Please enter a valid email address");
    try {
      const res = await api.users.requestEmailOtp(newEmail.trim());
      setEmailOtpSent(true);
      alert(`OTP sent to ${newEmail}. Code is: ${res.otpCode || "check console"}`);
    } catch (err: any) {
      alert(err.message || "Failed to request OTP");
    }
  };

  const handleVerifyEmailOtp = async () => {
    if (!emailOtp.trim()) return;
    setVerifyingEmail(true);
    try {
      await api.users.verifyEmailOtp(newEmail.trim(), emailOtp.trim());
      setShowEmailModal(false);
      setEmailOtpSent(false);
      setNewEmail("");
      setEmailOtp("");
      alert("Email updated successfully!");
      fetchProfile();
    } catch (err: any) {
      alert(err.message || "Invalid or expired OTP");
    }
    setVerifyingEmail(false);
  };

  // OTP Phone Handlers
  const handleRequestPhoneOtp = async () => {
    if (!newPhone.trim()) return alert("Please enter a phone number");
    try {
      const res = await api.users.requestPhoneOtp(newPhone.trim());
      setPhoneOtpSent(true);
      alert(`OTP sent to ${newPhone}. Code is: ${res.otpCode || "check console"}`);
    } catch (err: any) {
      alert(err.message || "Failed to request OTP");
    }
  };

  const handleVerifyPhoneOtp = async () => {
    if (!phoneOtp.trim()) return;
    setVerifyingPhone(true);
    try {
      await api.users.verifyPhoneOtp(newPhone.trim(), phoneOtp.trim());
      setShowPhoneModal(false);
      setPhoneOtpSent(false);
      setNewPhone("");
      setPhoneOtp("");
      alert("Phone number updated successfully!");
      fetchProfile();
    } catch (err: any) {
      alert(err.message || "Invalid or expired OTP");
    }
    setVerifyingPhone(false);
  };

  // Creator Apply Handler
  const handleApplyCreator = async () => {
    if (!channelLink || !subscribers) return alert("Please fill all required platform fields");
    setApplyingCreator(true);
    try {
      await api.users.applyCreator({
        platformName,
        channelLink,
        subscribers: Number(subscribers),
        description: creatorDesc,
      });
      alert("Creator application submitted successfully! Admin will review your profile.");
      fetchProfile();
    } catch (err: any) {
      alert(err.message || "Failed to apply");
    }
    setApplyingCreator(false);
  };

  const handleSignOut = () => {
    localStorage.removeItem("token");
    document.cookie = "access_token=; path=/; expires=Thu, 01 Jan 1970 00:00:00 GMT";
    localStorage.removeItem("user");
    window.location.href = "/auth";
  };

  if (loading) {
    return (
      <AppLayout>
        <div style={{ textAlign: "center", padding: 80, color: "var(--outline)" }}>
          <Loader2 style={{ animation: "spin 1s linear infinite", margin: "0 auto 10px" }} />
          Loading Settings...
        </div>
      </AppLayout>
    );
  }

  return (
    <AppLayout>
      <div style={{ maxWidth: 800, paddingBottom: 60 }}>
        <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} style={{ marginBottom: 28 }}>
          <h1 className="headline-lg" style={{ margin: 0, fontSize: "1.8rem" }}>Profile & Settings</h1>
          <p style={{ margin: "4px 0 0", color: "var(--outline)", fontSize: "0.8rem" }}>
            Configure your security, verify contact channels, and apply for creator validation.
          </p>
        </motion.div>

        {successMsg && (
          <div style={{ background: "rgba(74,222,128,0.1)", border: "1px solid rgba(74,222,128,0.3)", borderRadius: 10, padding: "12px 18px", color: "#4ade80", fontSize: "0.875rem", display: "flex", alignItems: "center", gap: 10, marginBottom: 20 }}>
            <Check size={16} /> {successMsg}
          </div>
        )}

        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 24 }}>
          {/* LEFT COLUMN: Main Profile Settings */}
          <div className="glass" style={{ padding: 24, display: "flex", flexDirection: "column", gap: 18 }}>
            <h3 style={{ margin: 0, color: "#fff", fontFamily: "var(--font-headline)", borderBottom: "1px solid rgba(188,19,254,0.1)", paddingBottom: 10 }}>Personal Profile</h3>

            <div>
              <label style={{ display: "block", fontSize: "0.75rem", fontWeight: 700, color: "var(--outline)", marginBottom: 6 }}>NAME</label>
              <input value={name} onChange={e => setName(e.target.value)} style={{ width: "100%", background: "var(--surface-dim)", border: "1px solid rgba(255,255,255,0.08)", borderRadius: 8, padding: 10, color: "#fff", outline: "none", boxSizing: "border-box" }} />
            </div>

            <div>
              <label style={{ display: "block", fontSize: "0.75rem", fontWeight: 700, color: "var(--outline)", marginBottom: 6 }}>AVATAR IMAGE URL</label>
              <input value={avatar} onChange={e => setAvatar(e.target.value)} style={{ width: "100%", background: "var(--surface-dim)", border: "1px solid rgba(255,255,255,0.08)", borderRadius: 8, padding: 10, color: "#fff", outline: "none", boxSizing: "border-box" }} />
            </div>

            <div>
              <label style={{ display: "block", fontSize: "0.75rem", fontWeight: 700, color: "var(--outline)", marginBottom: 6 }}>BIO</label>
              <textarea value={bio} onChange={e => setBio(e.target.value)} rows={3} style={{ width: "100%", background: "var(--surface-dim)", border: "1px solid rgba(255,255,255,0.08)", borderRadius: 8, padding: 10, color: "#fff", outline: "none", boxSizing: "border-box", resize: "none" }} />
            </div>

            <div>
              <label style={{ display: "block", fontSize: "0.75rem", fontWeight: 700, color: "var(--outline)", marginBottom: 6 }}>PLAYSTYLE (e.g. Slayer, Objective)</label>
              <input value={playstyle} onChange={e => setPlaystyle(e.target.value)} style={{ width: "100%", background: "var(--surface-dim)", border: "1px solid rgba(255,255,255,0.08)", borderRadius: 8, padding: 10, color: "#fff", outline: "none", boxSizing: "border-box" }} />
            </div>

            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12 }}>
              <div>
                <label style={{ display: "block", fontSize: "0.75rem", fontWeight: 700, color: "var(--outline)", marginBottom: 6 }}>YOUTUBE</label>
                <input value={youtube} onChange={e => setYoutube(e.target.value)} placeholder="@channel" style={{ width: "100%", background: "var(--surface-dim)", border: "1px solid rgba(255,255,255,0.08)", borderRadius: 8, padding: 10, color: "#fff", outline: "none", boxSizing: "border-box" }} />
              </div>
              <div>
                <label style={{ display: "block", fontSize: "0.75rem", fontWeight: 700, color: "var(--outline)", marginBottom: 6 }}>INSTAGRAM</label>
                <input value={instagram} onChange={e => setInstagram(e.target.value)} placeholder="@handle" style={{ width: "100%", background: "var(--surface-dim)", border: "1px solid rgba(255,255,255,0.08)", borderRadius: 8, padding: 10, color: "#fff", outline: "none", boxSizing: "border-box" }} />
              </div>
            </div>

            <button onClick={handleUpdateProfile} disabled={savingProfile} className="btn-primary" style={{ marginTop: 10 }}>
              {savingProfile ? "Saving..." : "Save Profile Updates"}
            </button>
          </div>

          {/* RIGHT COLUMN: Contact verification, 2FA & Creator application */}
          <div style={{ display: "flex", flexDirection: "column", gap: 24 }}>
            {/* Contact channels & OTP */}
            <div className="glass" style={{ padding: 24, display: "flex", flexDirection: "column", gap: 16 }}>
              <h3 style={{ margin: 0, color: "#fff", fontFamily: "var(--font-headline)", borderBottom: "1px solid rgba(188,19,254,0.1)", paddingBottom: 10 }}>Account Channels</h3>

              {/* Email verify */}
              <div>
                <span style={{ display: "block", fontSize: "0.75rem", fontWeight: 700, color: "var(--outline)", marginBottom: 6 }}>EMAIL ADDRESS</span>
                <div style={{ display: "flex", gap: 10, alignItems: "center" }}>
                  <div style={{ flex: 1, fontSize: "0.875rem", color: "#e2e2e2", background: "rgba(255,255,255,0.02)", padding: "10px 12px", borderRadius: 8, border: "1px solid rgba(255,255,255,0.04)" }}>
                    {user?.email || "No email linked"}
                  </div>
                  <button onClick={() => setShowEmailModal(true)} className="btn-ghost btn-sm" style={{ padding: "8px 12px", borderColor: "rgba(188,19,254,0.3)", color: "var(--purple-glow)" }}>
                    Change Email
                  </button>
                </div>
              </div>

              {/* Phone verify */}
              <div>
                <span style={{ display: "block", fontSize: "0.75rem", fontWeight: 700, color: "var(--outline)", marginBottom: 6 }}>PHONE NUMBER</span>
                <div style={{ display: "flex", gap: 10, alignItems: "center" }}>
                  <div style={{ flex: 1, fontSize: "0.875rem", color: "#e2e2e2", background: "rgba(255,255,255,0.02)", padding: "10px 12px", borderRadius: 8, border: "1px solid rgba(255,255,255,0.04)" }}>
                    {user?.phone || "No phone linked"}
                  </div>
                  <button onClick={() => setShowPhoneModal(true)} className="btn-ghost btn-sm" style={{ padding: "8px 12px", borderColor: "rgba(188,19,254,0.3)", color: "var(--purple-glow)" }}>
                    Change Phone
                  </button>
                </div>
              </div>

              {/* 2FA Toggle */}
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", background: "rgba(188,19,254,0.03)", padding: 14, borderRadius: 10, border: "1px solid rgba(188,19,254,0.1)", marginTop: 8 }}>
                <div>
                  <div style={{ fontSize: "0.85rem", fontWeight: 700, color: "#fff" }}>2-Step Verification (2FA)</div>
                  <div style={{ fontSize: "0.7rem", color: "var(--outline)" }}>Require numeric security code at login</div>
                </div>
                <input
                  type="checkbox"
                  checked={twoFactor}
                  onChange={e => {
                    setTwoFactor(e.target.checked);
                    api.users.updateMe({ twoFactorEnabled: e.target.checked });
                  }}
                  style={{ width: 18, height: 18, accentColor: "var(--purple)", cursor: "pointer" }}
                />
              </div>
            </div>

            {/* Content Creator Section */}
            <div className="glass" style={{ padding: 24, display: "flex", flexDirection: "column", gap: 16 }}>
              <h3 style={{ margin: 0, color: "#fff", fontFamily: "var(--font-headline)", borderBottom: "1px solid rgba(0,238,252,0.1)", paddingBottom: 10, display: "flex", alignItems: "center", gap: 8 }}>
                <Sparkles size={16} color="var(--cyan-glow)" /> Creator Application
              </h3>

              {user?.creatorStatus === "approved" ? (
                <div style={{ background: "rgba(0,238,252,0.08)", border: "1px solid rgba(0,238,252,0.2)", borderRadius: 10, padding: 16, color: "var(--cyan-glow)", fontSize: "0.85rem" }}>
                  🏆 <strong>Verified Content Creator!</strong> You are an approved commentator. Tournament hosts can book you for commentary directly.
                </div>
              ) : user?.creatorStatus === "applied" ? (
                <div style={{ background: "rgba(255,193,7,0.08)", border: "1px solid rgba(255,193,7,0.2)", borderRadius: 10, padding: 16, color: "#ffc107", fontSize: "0.85rem" }}>
                  ⏳ <strong>Application Submitted!</strong> Admin is reviewing your 플랫폼 credentials and subscriber metrics.
                </div>
              ) : (
                <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
                  <p style={{ margin: 0, fontSize: "0.75rem", color: "var(--outline)" }}>
                    Linking your platform allows you to offer custom YouTube commentaries and monetize bookings.
                  </p>
                  <div>
                    <label style={{ display: "block", fontSize: "0.7rem", fontWeight: 700, color: "var(--outline)", marginBottom: 4 }}>PLATFORM</label>
                    <select value={platformName} onChange={e => setPlatformName(e.target.value)} style={{ width: "100%", background: "var(--surface-dim)", border: "1px solid rgba(255,255,255,0.08)", borderRadius: 8, padding: 8, color: "#fff", outline: "none" }}>
                      <option>YouTube</option>
                      <option>Twitch</option>
                      <option>Instagram</option>
                    </select>
                  </div>
                  <div>
                    <label style={{ display: "block", fontSize: "0.7rem", fontWeight: 700, color: "var(--outline)", marginBottom: 4 }}>CHANNEL LINK</label>
                    <input value={channelLink} onChange={e => setChannelLink(e.target.value)} placeholder={platformName === "Instagram" ? "https://instagram.com/..." : "https://youtube.com/c/..."} style={{ width: "100%", background: "var(--surface-dim)", border: "1px solid rgba(255,255,255,0.08)", borderRadius: 8, padding: 8, color: "#fff", outline: "none", boxSizing: "border-box" }} />
                  </div>
                  <div>
                    <label style={{ display: "block", fontSize: "0.7rem", fontWeight: 700, color: "var(--outline)", marginBottom: 4 }}>
                      {platformName === "Instagram" ? "FOLLOWER COUNT" : "SUBSCRIBER COUNT"}
                    </label>
                    <input type="number" value={subscribers} onChange={e => setSubscribers(e.target.value)} placeholder="e.g. 5000" style={{ width: "100%", background: "var(--surface-dim)", border: "1px solid rgba(255,255,255,0.08)", borderRadius: 8, padding: 8, color: "#fff", outline: "none", boxSizing: "border-box" }} />
                  </div>
                  <div>
                    <label style={{ display: "block", fontSize: "0.7rem", fontWeight: 700, color: "var(--outline)", marginBottom: 4 }}>PITCH / DESCRIPTION</label>
                    <textarea value={creatorDesc} onChange={e => setCreatorDesc(e.target.value)} placeholder="Tell us about your content style..." rows={2} style={{ width: "100%", background: "var(--surface-dim)", border: "1px solid rgba(255,255,255,0.08)", borderRadius: 8, padding: 8, color: "#fff", outline: "none", boxSizing: "border-box", resize: "none" }} />
                  </div>
                  <button onClick={handleApplyCreator} disabled={applyingCreator || !channelLink || !subscribers} className="btn-primary btn-sm" style={{ background: "var(--cyan-glow)", color: "#000", marginTop: 6 }}>
                    {applyingCreator ? "Submitting..." : "Apply as Content Creator"}
                  </button>
                </div>
              )}
            </div>

            {/* Logout button */}
            <div onClick={handleSignOut} className="glass" style={{ padding: "14px 18px", cursor: "pointer", display: "flex", alignItems: "center", gap: 10, color: "#f87171" }}>
              <LogOut size={16} />
              <span style={{ fontWeight: 500, fontSize: "0.9rem" }}>Sign Out of Arena-X</span>
            </div>
          </div>
        </div>

        {/* Change Email Modal */}
        <AnimatePresence>
          {showEmailModal && (
            <>
              <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={() => setShowEmailModal(false)} style={{ position: "fixed", inset: 0, background: "rgba(0,0,0,0.6)", zIndex: 200 }} />
              <motion.div initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.95 }} style={{
                position: "fixed", top: "30%", left: "50%", transform: "translate(-50%, -50%)",
                width: 380, background: "#14161a", border: "1px solid rgba(188,19,254,0.3)",
                borderRadius: 14, padding: 24, zIndex: 201, boxShadow: "0 20px 60px rgba(0,0,0,0.8)"
              }}>
                <h3 style={{ margin: "0 0 16px", color: "#e2e2e2", fontFamily: "var(--font-headline)" }}>Change Email Address</h3>

                <label style={{ display: "block", fontSize: "0.7rem", color: "var(--outline)", marginBottom: 4 }}>NEW EMAIL</label>
                <input value={newEmail} onChange={e => setNewEmail(e.target.value)} disabled={emailOtpSent} placeholder="enter new email address..." style={{ width: "100%", background: "var(--surface-dim)", border: "1px solid rgba(255,255,255,0.08)", borderRadius: 8, padding: 10, color: "#fff", outline: "none", boxSizing: "border-box", marginBottom: 12 }} />

                {emailOtpSent ? (
                  <>
                    <label style={{ display: "block", fontSize: "0.7rem", color: "var(--outline)", marginBottom: 4 }}>ENTER OTP CODE</label>
                    <input value={emailOtp} onChange={e => setEmailOtp(e.target.value)} placeholder="6-digit verification code..." style={{ width: "100%", background: "var(--surface-dim)", border: "1px solid rgba(255,255,255,0.08)", borderRadius: 8, padding: 10, color: "#fff", outline: "none", boxSizing: "border-box", marginBottom: 16 }} />
                    <div style={{ display: "flex", gap: 10, justifyContent: "flex-end" }}>
                      <button onClick={() => setEmailOtpSent(false)} className="btn-ghost btn-sm">Reset</button>
                      <button onClick={handleVerifyEmailOtp} disabled={verifyingEmail || !emailOtp} className="btn-primary btn-sm">
                        {verifyingEmail ? "Verifying..." : "Verify & Save"}
                      </button>
                    </div>
                  </>
                ) : (
                  <div style={{ display: "flex", gap: 10, justifyContent: "flex-end" }}>
                    <button onClick={() => setShowEmailModal(false)} className="btn-ghost btn-sm">Cancel</button>
                    <button onClick={handleRequestEmailOtp} disabled={!newEmail} className="btn-primary btn-sm">Send Verification OTP</button>
                  </div>
                )}
              </motion.div>
            </>
          )}
        </AnimatePresence>

        {/* Change Phone Modal */}
        <AnimatePresence>
          {showPhoneModal && (
            <>
              <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={() => setShowPhoneModal(false)} style={{ position: "fixed", inset: 0, background: "rgba(0,0,0,0.6)", zIndex: 200 }} />
              <motion.div initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.95 }} style={{
                position: "fixed", top: "30%", left: "50%", transform: "translate(-50%, -50%)",
                width: 380, background: "#14161a", border: "1px solid rgba(188,19,254,0.3)",
                borderRadius: 14, padding: 24, zIndex: 201, boxShadow: "0 20px 60px rgba(0,0,0,0.8)"
              }}>
                <h3 style={{ margin: "0 0 16px", color: "#e2e2e2", fontFamily: "var(--font-headline)" }}>Change Phone Number</h3>

                <label style={{ display: "block", fontSize: "0.7rem", color: "var(--outline)", marginBottom: 4 }}>NEW PHONE NUMBER</label>
                <input value={newPhone} onChange={e => setNewPhone(e.target.value)} disabled={phoneOtpSent} placeholder="e.g. +919999988888..." style={{ width: "100%", background: "var(--surface-dim)", border: "1px solid rgba(255,255,255,0.08)", borderRadius: 8, padding: 10, color: "#fff", outline: "none", boxSizing: "border-box", marginBottom: 12 }} />

                {phoneOtpSent ? (
                  <>
                    <label style={{ display: "block", fontSize: "0.7rem", color: "var(--outline)", marginBottom: 4 }}>ENTER OTP CODE</label>
                    <input value={phoneOtp} onChange={e => setPhoneOtp(e.target.value)} placeholder="6-digit verification code..." style={{ width: "100%", background: "var(--surface-dim)", border: "1px solid rgba(255,255,255,0.08)", borderRadius: 8, padding: 10, color: "#fff", outline: "none", boxSizing: "border-box", marginBottom: 16 }} />
                    <div style={{ display: "flex", gap: 10, justifyContent: "flex-end" }}>
                      <button onClick={() => setPhoneOtpSent(false)} className="btn-ghost btn-sm">Reset</button>
                      <button onClick={handleVerifyPhoneOtp} disabled={verifyingPhone || !phoneOtp} className="btn-primary btn-sm">
                        {verifyingPhone ? "Verifying..." : "Verify & Save"}
                      </button>
                    </div>
                  </>
                ) : (
                  <div style={{ display: "flex", gap: 10, justifyContent: "flex-end" }}>
                    <button onClick={() => setShowPhoneModal(false)} className="btn-ghost btn-sm">Cancel</button>
                    <button onClick={handleRequestPhoneOtp} disabled={!newPhone} className="btn-primary btn-sm">Send Verification OTP</button>
                  </div>
                )}
              </motion.div>
            </>
          )}
        </AnimatePresence>
      </div>
    </AppLayout>
  );
}
