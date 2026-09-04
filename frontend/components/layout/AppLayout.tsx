"use client";
import Sidebar from "@/components/layout/Sidebar";
import Topbar from "@/components/layout/Topbar";
import { CyberGrid, ParticleField } from "@/components/ui/backgrounds";
import { useEffect, useState } from "react";
import { api } from "@/lib/api";
import { motion, AnimatePresence } from "motion/react";
import { ShieldAlert, LogOut, Send, CheckCircle2 } from "lucide-react";
import OTPInput from "@/components/OTPInput";
import GlobalCallModal from "@/components/ui/GlobalCallModal";

export default function AppLayout({ children }: { children: React.ReactNode }) {
  const [checkingAuth, setCheckingAuth] = useState(true);
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const [showOtpGate, setShowOtpGate] = useState(false);
  const [email, setEmail] = useState("");
  const [otpCode, setOtpCode] = useState("");
  const [otpSent, setOtpSent] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [profile, setProfile] = useState<any>(null);
  const [incomingCall, setIncomingCall] = useState<any>(null);
  const [hasNewNotification, setHasNewNotification] = useState(false);

  useEffect(() => {
    api.auth.getProfile()
      .then(p => {
        if (p) {
          setProfile(p);
          const isVerified = p.isEmailVerified;
          const role = p.role || "player";
          const userEmail = p.email || "";

          if (!isVerified && !["admin", "owner", "sub_admin"].includes(role)) {
            setShowOtpGate(true);
            setEmail(userEmail);
          }
        }
      })
      .catch(err => {
        console.error("Auth check failed in layout", err);
      })
      .finally(() => {
        setCheckingAuth(false);
      });
  }, []);

  useEffect(() => {
    const myId = profile?._id || profile?.id;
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

        // If we are currently on the messages page, the page level listener handles this message.
        if (typeof window !== "undefined" && window.location.pathname.startsWith("/messages")) {
          return;
        }

        import("@/lib/chatCacheSync").then(({ patchCacheWithIncomingMessage }) => {
          patchCacheWithIncomingMessage(newMsg, myId, null);
        });
      });

      channel.bind("call-initiated", (data: any) => {
        // If we're already on the messages page with this person, the page handles it
        if (typeof window !== "undefined" && window.location.pathname.startsWith("/messages")) {
          return;
        }
        setIncomingCall(data);
      });

      channel.bind("new-notification", () => {
        setHasNewNotification(true);
      });

      channel.bind("force-logout", (data: any) => {
        alert(data.reason || "Your session has been terminated by an administrator.");
        localStorage.removeItem("token");
        localStorage.removeItem("user");
        document.cookie = "access_token=; path=/; expires=Thu, 01 Jan 1970 00:00:00 GMT";
        window.location.href = "/auth";
      });
    });

    return () => {
      if (channel && pusherInstance) {
        channel.unbind_all();
        pusherInstance.unsubscribe(`private-user-${myId}`);
        pusherInstance.disconnect();
      }
    };
  }, [profile]);

  const handleSendOtp = async () => {
    setError("");
    setSuccess("");
    setLoading(true);
    try {
      await api.auth.sendProfileEmailOtp(email);
      setOtpSent(true);
      setSuccess("Verification OTP sent to your email!");
    } catch (err: any) {
      setError(err.message || "Failed to send verification OTP.");
    } finally {
      setLoading(false);
    }
  };

  const handleVerifyOtp = async () => {
    setError("");
    setSuccess("");
    if (!otpCode.trim()) {
      setError("Please enter the verification code.");
      return;
    }
    setLoading(true);
    try {
      const res = await api.auth.verifyProfileEmailOtp(otpCode.trim());
      if (res && res.success) {
        setSuccess("Email verified successfully! Unlocking Arena-X...");
        const storedUser = localStorage.getItem("user");
        if (storedUser) {
          const parsed = JSON.parse(storedUser);
          parsed.isEmailVerified = true;
          localStorage.setItem("user", JSON.stringify(parsed));
        }
        setTimeout(() => {
          setShowOtpGate(false);
        }, 1000);
      } else {
        setError("Invalid or expired verification code.");
      }
    } catch (err: any) {
      setError(err.message || "Verification failed.");
    } finally {
      setLoading(false);
    }
  };

  const handleLogout = () => {
    localStorage.removeItem("token");
    localStorage.removeItem("user");
    document.cookie = "access_token=; path=/; expires=Thu, 01 Jan 1970 00:00:00 GMT";
    window.location.href = "/auth";
  };

  if (checkingAuth) {
    return (
      <div style={{
        minHeight: "100vh",
        background: "var(--surface-base)",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        flexDirection: "column",
        gap: 16
      }}>
        <motion.div
          animate={{ rotate: 360 }}
          transition={{ duration: 1.2, repeat: Infinity, ease: "linear" }}
          style={{
            width: 48,
            height: 48,
            border: "4px solid rgba(188,19,254,0.15)",
            borderTopColor: "var(--purple)",
            borderRadius: "50%"
          }}
        />
        <span style={{ fontFamily: "var(--font-data)", fontSize: "0.8rem", color: "var(--outline)", letterSpacing: "0.1em" }}>
          VERIFYING ACCESS CRITICAL PATH...
        </span>
      </div>
    );
  }

  return (
    <div className="app-wrapper" style={{ position: "relative" }}>
      {/* Dynamic gamer backgrounds */}
      <CyberGrid />
      <ParticleField count={12} />

      {/* Sidebar */}
      <Sidebar isMobileOpen={isMobileMenuOpen} setIsMobileOpen={setIsMobileMenuOpen} />

      {/* Main Content Area */}
      <div className="arena-main" style={{ position: "relative", zIndex: 1, /* overflow: "hidden" */ }}>
        {/* Global 21st.dev Ambient Glow for all Protected Pages */}
        <div className="absolute top-0 left-1/2 -translate-x-1/2 w-[80vw] h-[600px] bg-primary-container/10 blur-[150px] rounded-full pointer-events-none -z-10 mix-blend-screen opacity-70"></div>

        <Topbar
          hasNewNotification={hasNewNotification}
          setHasNewNotification={setHasNewNotification}
          onMenuClick={() => setIsMobileMenuOpen(true)}
        />
        <main style={{ padding: "32px max(24px, 4vw)", minHeight: "calc(100vh - 60px)" }}>
          {children}
        </main>
      </div>

      <GlobalCallModal incomingCall={incomingCall} onDismiss={() => setIncomingCall(null)} />

      {/* Verification Gate Overlay */}
      <AnimatePresence>
        {showOtpGate && (
          <div style={{
            position: "fixed",
            inset: 0,
            background: "rgba(10,12,12,0.85)",
            backdropFilter: "blur(20px)",
            zIndex: 9999,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            padding: 20
          }}>
            <motion.div
              initial={{ opacity: 0, scale: 0.9, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 15 }}
              transition={{ type: "spring", stiffness: 350, damping: 25 }}
              className="glass gradient-border"
              style={{
                width: "100%",
                maxWidth: 460,
                padding: "40px 36px",
                textAlign: "center",
                position: "relative"
              }}
            >
              <div style={{
                position: "absolute", top: 0, left: 0, right: 0, height: "2px",
                background: "linear-gradient(90deg, transparent, var(--purple-glow), transparent)"
              }} />

              {/* Icon Container */}
              <div style={{ display: "inline-flex", justifyContent: "center", marginBottom: 20 }}>
                <div style={{
                  width: 64, height: 64, borderRadius: "50%",
                  background: "rgba(188,19,254,0.08)",
                  border: "1px solid rgba(188,19,254,0.25)",
                  display: "flex", alignItems: "center", justifyContent: "center",
                  boxShadow: "0 0 20px rgba(188,19,254,0.15)"
                }}>
                  <ShieldAlert size={28} color="var(--purple)" />
                </div>
              </div>

              <h2 className="headline-md" style={{ fontSize: "1.25rem", margin: "0 0 8px 0", letterSpacing: "0.02em" }}>
                EMAIL VERIFICATION GATE
              </h2>
              <p style={{ fontSize: "0.85rem", color: "var(--outline)", lineHeight: 1.5, margin: "0 0 24px 0" }}>
                You must verify your email address <span style={{ color: "#fff", fontWeight: 600 }}>{email}</span> to continue to Arena-X.
              </p>

              {/* Status Notifications */}
              {error && (
                <div style={{
                  background: "rgba(248,113,113,0.08)",
                  border: "1px solid rgba(248,113,113,0.2)",
                  color: "#f87171",
                  padding: "10px 14px",
                  borderRadius: 8,
                  fontSize: "0.8rem",
                  marginBottom: 16,
                  textAlign: "left"
                }}>
                  ⚠️ {error}
                </div>
              )}
              {success && (
                <div style={{
                  background: "rgba(74,222,128,0.08)",
                  border: "1px solid rgba(74,222,128,0.2)",
                  color: "#4ade80",
                  padding: "10px 14px",
                  borderRadius: 8,
                  fontSize: "0.8rem",
                  marginBottom: 16,
                  textAlign: "left"
                }}>
                  ✓ {success}
                </div>
              )}

              {/* Dynamic Interactive Flow */}
              {!otpSent ? (
                <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
                  <motion.button
                    whileHover={{ scale: 1.02, boxShadow: "0 0 24px rgba(188,19,254,0.3)" }}
                    whileTap={{ scale: 0.98 }}
                    onClick={handleSendOtp}
                    disabled={loading}
                    className="btn-primary"
                    style={{ width: "100%", justifyContent: "center", padding: "14px 0" }}
                  >
                    <Send size={15} /> {loading ? "Sending Code..." : "Send Verification OTP"}
                  </motion.button>
                </div>
              ) : (
                <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
                  <OTPInput
                    label="ENTER VERIFICATION CODE"
                    value={otpCode}
                    onChange={setOtpCode}
                    autoFocus
                  />

                  <div style={{ display: "flex", gap: 12, marginTop: 8 }}>
                    <motion.button
                      whileHover={{ scale: 1.02 }}
                      whileTap={{ scale: 0.98 }}
                      onClick={handleSendOtp}
                      disabled={loading}
                      style={{
                        flex: 1,
                        background: "rgba(255,255,255,0.04)",
                        border: "1px solid rgba(255,255,255,0.08)",
                        borderRadius: 10,
                        color: "var(--outline)",
                        cursor: "pointer",
                        fontSize: "0.85rem",
                        fontWeight: 600,
                        padding: "12px 0",
                        transition: "background 0.2s"
                      }}
                    >
                      Resend Code
                    </motion.button>

                    <motion.button
                      whileHover={{ scale: 1.02, boxShadow: "0 0 24px rgba(0,238,252,0.3)" }}
                      whileTap={{ scale: 0.98 }}
                      onClick={handleVerifyOtp}
                      disabled={loading || otpCode.length < 6}
                      className="btn-cyan"
                      style={{ flex: 1.5, justifyContent: "center", padding: "12px 0", opacity: (loading || otpCode.length < 6) ? 0.7 : 1 }}
                    >
                      <CheckCircle2 size={15} /> Verify & Unlock
                    </motion.button>
                  </div>
                </div>
              )}

              {/* Divider */}
              <div style={{ height: "1px", background: "rgba(255,255,255,0.06)", margin: "24px 0" }} />

              {/* Logout Button */}
              <motion.button
                whileHover={{ color: "#f87171" }}
                onClick={handleLogout}
                style={{
                  background: "transparent",
                  border: "none",
                  cursor: "pointer",
                  color: "var(--outline)",
                  fontFamily: "var(--font-data)",
                  fontSize: "0.75rem",
                  letterSpacing: "0.08em",
                  display: "inline-flex",
                  alignItems: "center",
                  gap: 6
                }}
              >
                <LogOut size={13} /> LOG OUT OF ACC
              </motion.button>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}
