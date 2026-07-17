"use client";
import { motion, AnimatePresence } from "motion/react";
import { Zap, Eye, EyeOff, Phone, Shield, Trophy, Swords, Gamepad2 } from "lucide-react";
import { useState, useRef } from "react";
import { useRouter } from "next/navigation";
import { api } from "@/lib/api";
import { API_BASE } from "@/lib/config";
import Link from "next/link";
import OTPInput from "@/components/OTPInput";

const floatingIcons = [
  { icon: Trophy, x: "8%", y: "15%", delay: 0, size: 28, color: "rgba(188,19,254,0.15)" },
  { icon: Swords, x: "85%", y: "20%", delay: 1.5, size: 24, color: "rgba(0,238,252,0.12)" },
  { icon: Shield, x: "12%", y: "75%", delay: 3, size: 22, color: "rgba(188,19,254,0.1)" },
  { icon: Gamepad2, x: "80%", y: "80%", delay: 2, size: 30, color: "rgba(0,238,252,0.1)" },
  { icon: Trophy, x: "50%", y: "10%", delay: 4, size: 18, color: "rgba(188,19,254,0.08)" },
];

export default function AuthPage() {
  const router = useRouter();
  const [tab, setTab] = useState<"login" | "register">("login");
  const [showPass, setShowPass] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  // Login form refs
  const loginIdentifierRef = useRef<HTMLInputElement>(null);
  const loginPasswordRef = useRef<HTMLInputElement>(null);

  // Register form refs
  const regNameRef = useRef<HTMLInputElement>(null);
  const regUsernameRef = useRef<HTMLInputElement>(null);
  const regEmailRef = useRef<HTMLInputElement>(null);
  const regPhoneRef = useRef<HTMLInputElement>(null);
  const regPasswordRef = useRef<HTMLInputElement>(null);

  // 2FA States
  const [require2FA, setRequire2FA] = useState(false);
  const [userId2FA, setUserId2FA] = useState("");
  const [twoFactorCode, setTwoFactorCode] = useState("");

  // Registration OTP States
  const [requireOtp, setRequireOtp] = useState(false);
  const [otpCode, setOtpCode] = useState("");
  const [mobileOtpCode, setMobileOtpCode] = useState("");
  const [otpChannel, setOtpChannel] = useState<"sms" | "whatsapp">("sms");

  const handleLogin = async () => {
    setError("");
    setSuccess("");
    const identifier = loginIdentifierRef.current?.value?.trim();
    const password = loginPasswordRef.current?.value;

    if (!identifier || !password) {
      setError("Please enter your email/username and password.");
      return;
    }

    setLoading(true);
    try {
      const data = await api.auth.login({ identifier, password });
      if (data.require2FA) {
        setRequire2FA(true);
        setUserId2FA(data.userId);
        setSuccess(data.message || "2-Step verification code sent to your email/phone!");
      } else if (data.success && data.token) {
        localStorage.setItem("token", data.token);
        document.cookie = `access_token=${data.token}; path=/; max-age=604800; SameSite=Lax; Secure`;
        localStorage.setItem("user", JSON.stringify(data.user));
        setSuccess("Login successful! Redirecting...");
        setTimeout(() => router.push("/dashboard"), 800);
      } else {
        setError(data.message || "Invalid credentials. Try again.");
      }
    } catch (err: any) {
      const msg = err?.response?.data?.message || err?.message || "Server error. Please check if the backend is running.";
      setError(msg);
    } finally {
      setLoading(false);
    }
  };

  const handleGoogleLogin = async () => {
    setError("");
    setSuccess("");
    setLoading(true);
    try {
      const { getAuth, signInWithPopup, GoogleAuthProvider } = await import("firebase/auth");
      const { app } = await import("@/lib/firebase");
      const auth = getAuth(app);
      const provider = new GoogleAuthProvider();
      provider.setCustomParameters({ prompt: "select_account" });

      const result = await signInWithPopup(auth, provider);
      const firebaseUser = result.user;
      const email = firebaseUser.email;
      const name = firebaseUser.displayName || email?.split("@")[0] || "User";

      if (!email) {
        setError("Google account has no email address.");
        setLoading(false);
        return;
      }

      // Send to backend to get Arena X JWT
      const res = await fetch(`${API_BASE}/auth/google`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, name }),
      });
      const data = await res.json();

      if (data.success && data.token) {
        localStorage.setItem("token", data.token);
        document.cookie = `access_token=${data.token}; path=/; max-age=604800; SameSite=Lax; Secure`;
        localStorage.setItem("user", JSON.stringify(data.user));
        setSuccess("Google Sign-In successful! Redirecting...");
        setTimeout(() => router.push("/dashboard"), 800);
      } else {
        setError(data.message || "Google Sign-In failed.");
      }
    } catch (err: any) {
      if (err?.code === "auth/popup-closed-by-user") {
        // User closed the popup, not an error
        setError("");
      } else if (err?.code === "auth/cancelled-popup-request") {
        // Duplicate popup request, ignore
      } else {
        const msg = err?.message || "Google Sign-In failed. Please try again.";
        setError(msg);
      }
    } finally {
      setLoading(false);
    }
  };

  const handleVerify2FA = async () => {
    setError("");
    setSuccess("");
    if (!twoFactorCode.trim()) {
      setError("Please enter the verification code.");
      return;
    }
    setLoading(true);
    try {
      const data = await api.auth.verify2FA(userId2FA, twoFactorCode.trim());
      if (data.success && data.token) {
        localStorage.setItem("token", data.token);
        document.cookie = `access_token=${data.token}; path=/; max-age=604800; SameSite=Lax; Secure`;
        localStorage.setItem("user", JSON.stringify(data.user));
        setSuccess("Verification successful! Redirecting...");
        setTimeout(() => router.push("/dashboard"), 800);
      } else {
        setError(data.message || "Invalid or expired verification code.");
      }
    } catch (err: any) {
      const msg = err?.response?.data?.message || err?.message || "Verification failed.";
      setError(msg);
    } finally {
      setLoading(false);
    }
  };

  const handleRegister = async () => {
    setError("");
    setSuccess("");
    const name = regNameRef.current?.value?.trim();
    const username = regUsernameRef.current?.value?.trim();
    const email = regEmailRef.current?.value?.trim();
    const phone = regPhoneRef.current?.value?.trim();
    const password = regPasswordRef.current?.value;

    if (!name || !username || !email || !password) {
      setError("Name, username, email, and password are required.");
      return;
    }
    if (password.length < 6) {
      setError("Password must be at least 6 characters.");
      return;
    }

    setLoading(true);
    try {
      if (!requireOtp) {
        // Send OTP to email via otp-service
        const mobileData = await api.auth.sendRegisterMobileOtp(phone || '', username, otpChannel, email);
        if (!mobileData.success) {
          setError(mobileData.message || "Failed to send verification code.");
          setLoading(false);
          return;
        }

        setRequireOtp(true);
        setSuccess("Verification OTP code sent to your email! Check your inbox.");
      } else {
        if (!mobileOtpCode.trim()) {
          setError("Please enter the verification code sent to your email.");
          setLoading(false);
          return;
        }
        const data = await api.auth.register({
          name,
          username,
          email,
          phone,
          password,
          mobileCode: mobileOtpCode.trim()
        });
        if (data.success && data.token) {
          localStorage.setItem("token", data.token);
          document.cookie = `access_token=${data.token}; path=/; max-age=604800; SameSite=Lax; Secure`;
          localStorage.setItem("user", JSON.stringify(data.user));
          setSuccess("Account created! Redirecting...");
          setTimeout(() => router.push("/dashboard"), 800);
        } else {
          setError(data.message || "Registration failed. Try a different username, email or phone.");
        }
      }
    } catch (err: any) {
      const msg = err?.response?.data?.message || err?.message || "Server error. Please check if the backend is running.";
      setError(msg);
    } finally {
      setLoading(false);
    }
  };

  const inputStyle: React.CSSProperties = {
    width: "100%",
    background: "var(--surface-dim)",
    border: "1px solid rgba(255,255,255,0.08)",
    borderRadius: 10,
    padding: "13px 14px",
    color: "var(--on-surface)",
    fontFamily: "var(--font-body)",
    fontSize: "0.875rem",
    outline: "none",
    transition: "border-color 0.3s, box-shadow 0.3s",
    boxSizing: "border-box",
  };

  const labelStyle: React.CSSProperties = {
    display: "block",
    fontFamily: "var(--font-data)",
    fontSize: "0.65rem",
    color: "var(--outline)",
    marginBottom: 6,
    letterSpacing: "0.08em",
  };

  return (
    <div style={{
      minHeight: "100vh",
      background: "var(--surface-base)",
      display: "flex",
      alignItems: "center",
      justifyContent: "center",
      padding: 20,
      position: "relative",
      overflow: "hidden",
    }}>
      {/* ── Animated Background ── */}
      <div style={{ position: "absolute", inset: 0, zIndex: 0 }}>
        {/* Cyber Grid */}
        <div style={{
          position: "absolute", inset: 0,
          backgroundImage: "linear-gradient(rgba(188,19,254,0.04) 1px,transparent 1px),linear-gradient(90deg,rgba(188,19,254,0.04) 1px,transparent 1px)",
          backgroundSize: "60px 60px",
          animation: "gridShift 20s linear infinite",
        }} />
        {/* Aurora blobs */}
        <motion.div
          animate={{ x: [0, 30, -20, 0], y: [0, -20, 10, 0], scale: [1, 1.1, 0.95, 1] }}
          transition={{ duration: 12, repeat: Infinity, ease: "easeInOut" }}
          style={{ position: "absolute", top: "-15%", left: "-10%", width: "60vw", height: "50vh", borderRadius: "50%", background: "radial-gradient(ellipse,rgba(188,19,254,0.18) 0%,transparent 70%)", filter: "blur(80px)" }}
        />
        <motion.div
          animate={{ x: [0, -30, 15, 0], y: [0, 15, -25, 0], scale: [1, 0.95, 1.1, 1] }}
          transition={{ duration: 16, repeat: Infinity, ease: "easeInOut" }}
          style={{ position: "absolute", bottom: "-10%", right: "-10%", width: "50vw", height: "50vh", borderRadius: "50%", background: "radial-gradient(ellipse,rgba(0,238,252,0.1) 0%,transparent 70%)", filter: "blur(80px)" }}
        />
        {/* Floating gaming icons */}
        {floatingIcons.map((fi, i) => (
          <motion.div
            key={i}
            animate={{ y: [0, -15, 0], rotate: [0, 5, -5, 0], opacity: [0.4, 0.8, 0.4] }}
            transition={{ duration: 6 + i * 1.5, repeat: Infinity, delay: fi.delay, ease: "easeInOut" }}
            style={{ position: "absolute", left: fi.x, top: fi.y }}
          >
            <fi.icon size={fi.size} color={fi.color} />
          </motion.div>
        ))}
        {/* Particles */}
        {[...Array(12)].map((_, i) => (
          <motion.div
            key={`p-${i}`}
            animate={{ y: [0, -100], opacity: [0, 1, 0] }}
            transition={{ duration: 5 + (i % 4) * 2, repeat: Infinity, delay: i * 0.8, ease: "easeOut" }}
            style={{
              position: "absolute",
              left: `${(i * 8.3) % 100}%`,
              bottom: "0%",
              width: i % 3 === 0 ? 3 : 2,
              height: i % 3 === 0 ? 3 : 2,
              borderRadius: "50%",
              background: i % 2 === 0 ? "var(--purple)" : "var(--cyan)",
              boxShadow: `0 0 ${i % 2 === 0 ? 8 : 6}px ${i % 2 === 0 ? "var(--purple)" : "var(--cyan)"}`,
            }}
          />
        ))}
      </div>

      <div style={{ position: "relative", zIndex: 1, width: "100%", maxWidth: 440 }}>
        {/* Logo with breathing glow */}
        <motion.div
          initial={{ opacity: 0, y: -30, scale: 0.9 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
          style={{ textAlign: "center", marginBottom: 36 }}
        >
          <div style={{ display: "inline-flex", flexDirection: "column", alignItems: "center", gap: 10 }}>
            <motion.div
              animate={{ boxShadow: ["0 0 20px rgba(188,19,254,0.4)", "0 0 40px rgba(188,19,254,0.7)", "0 0 20px rgba(188,19,254,0.4)"] }}
              transition={{ duration: 3, repeat: Infinity, ease: "easeInOut" }}
              style={{
                width: 60, height: 60, borderRadius: 16,
                background: "linear-gradient(135deg, #bc13fe, #00eefc)",
                display: "flex", alignItems: "center", justifyContent: "center",
                fontFamily: "var(--font-headline)", fontWeight: 900, color: "#fff", fontSize: "2rem",
              }}
            >X</motion.div>
            <span style={{ fontFamily: "var(--font-headline)", fontWeight: 800, fontSize: "1.5rem", color: "#e2e2e2" }}>
              ARENA<span style={{ color: "var(--purple-glow)" }}>X</span>
            </span>
            <span style={{ fontFamily: "var(--font-data)", fontSize: "0.6rem", color: "var(--cyan)", letterSpacing: "0.2em" }}>
              COMPETITIVE ESPORTS PLATFORM
            </span>
          </div>
        </motion.div>

        {/* Main Card */}
        <motion.div
          initial={{ opacity: 0, y: 30, scale: 0.97 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          transition={{ delay: 0.15, duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
          className="glass"
          style={{ padding: "36px 36px 32px", position: "relative", overflow: "hidden" }}
        >
          {/* Shimmer overlay */}
          <div style={{
            position: "absolute", top: 0, left: 0, right: 0, height: "1px",
            background: "linear-gradient(90deg, transparent, rgba(188,19,254,0.4), transparent)",
          }} />

          {/* Tabs with animated indicator */}
          <div style={{ display: "flex", background: "rgba(255,255,255,0.04)", borderRadius: 10, padding: 4, marginBottom: 28, position: "relative" }}>
            {(["login", "register"] as const).map(t => (
              <button key={t} onClick={() => { setTab(t); setError(""); setSuccess(""); }} style={{
                flex: 1, padding: "10px 0",
                background: "transparent",
                color: tab === t ? "#fff" : "var(--outline)",
                border: "none", borderRadius: 8,
                fontFamily: "var(--font-headline)", fontWeight: 700, fontSize: "0.85rem",
                cursor: "pointer", transition: "color 0.2s",
                letterSpacing: "0.02em", position: "relative", zIndex: 1,
              }}>
                {t === "login" ? "Sign In" : "Register"}
              </button>
            ))}
            <motion.div
              layout
              transition={{ type: "spring", stiffness: 400, damping: 30 }}
              style={{
                position: "absolute",
                top: 4, bottom: 4,
                left: tab === "login" ? 4 : "50%",
                width: "calc(50% - 4px)",
                background: "var(--purple)",
                borderRadius: 8,
                boxShadow: "0 0 16px rgba(188,19,254,0.3)",
              }}
            />
          </div>

          <AnimatePresence mode="wait">
            <motion.div
              key={tab}
              initial={{ opacity: 0, x: tab === "login" ? -20 : 20 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: tab === "login" ? 20 : -20 }}
              transition={{ duration: 0.25, ease: [0.22, 1, 0.36, 1] }}
            >
              <h2 className="headline-md" style={{ textAlign: "center", marginBottom: 6, fontSize: "1.2rem" }}>
                {tab === "login" ? "Welcome Back, Commander" : "Join the Arena"}
              </h2>
              <p style={{ textAlign: "center", color: "var(--outline)", fontSize: "0.8rem", marginBottom: 28 }}>
                {tab === "login" ? "Sign in to your ARENA X account" : "Create your free account and start competing"}
              </p>

              {/* Error / Success messages */}
              <AnimatePresence>
                {error && (
                  <motion.div
                    key={error}
                    initial={{ opacity: 0, height: 0, marginBottom: 0, x: 0 }}
                    animate={{ opacity: 1, height: "auto", marginBottom: 16, x: [0, -6, 6, -4, 4, 0] }}
                    exit={{ opacity: 0, height: 0, marginBottom: 0 }}
                    transition={{ x: { duration: 0.4, ease: "easeOut" } }}
                    style={{
                      background: "rgba(255, 68, 68, 0.1)", border: "1px solid rgba(255, 68, 68, 0.3)",
                      borderRadius: 8, padding: "10px 14px", overflow: "hidden",
                      color: "#ff8888", fontSize: "0.8rem", fontFamily: "var(--font-body)",
                    }}
                  >
                    ⚠️ {error}
                  </motion.div>
                )}
                {success && (
                  <motion.div
                    initial={{ opacity: 0, height: 0, marginBottom: 0 }}
                    animate={{ opacity: 1, height: "auto", marginBottom: 16 }}
                    exit={{ opacity: 0, height: 0, marginBottom: 0 }}
                    style={{
                      background: "rgba(74, 222, 128, 0.1)", border: "1px solid rgba(74, 222, 128, 0.3)",
                      borderRadius: 8, padding: "10px 14px", overflow: "hidden",
                      color: "#4ade80", fontSize: "0.8rem", fontFamily: "var(--font-body)",
                    }}
                  >
                    ✅ {success}
                  </motion.div>
                )}
              </AnimatePresence>

              <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
                 {/* ===== LOGIN FORM ===== */}
                {tab === "login" && (
                  <>
                    {require2FA ? (
                      <>
                        <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}>
                          <OTPInput
                            label="2-STEP VERIFICATION CODE"
                            value={twoFactorCode}
                            onChange={setTwoFactorCode}
                            autoFocus
                          />
                        </motion.div>
                        <motion.button
                          whileHover={{ scale: 1.02, boxShadow: "0 0 32px rgba(188,19,254,0.5)" }}
                          whileTap={{ scale: 0.98 }}
                          onClick={handleVerify2FA}
                          disabled={loading || twoFactorCode.length < 6}
                          className="btn-primary"
                          style={{ width: "100%", justifyContent: "center", marginTop: 8, opacity: (loading || twoFactorCode.length < 6) ? 0.7 : 1, padding: "14px 0" }}
                        >
                          Verify Code & Login
                        </motion.button>
                      </>
                    ) : (
                      <>
                        <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.05 }}>
                          <label style={labelStyle}>EMAIL / USERNAME</label>
                          <div style={{ position: "relative" }}>
                            <Phone size={14} style={{ position: "absolute", left: 12, top: "50%", transform: "translateY(-50%)", color: "var(--outline)" }} />
                            <input
                              ref={loginIdentifierRef}
                              placeholder="varun@arenax.gg or VarunX"
                              style={{ ...inputStyle, paddingLeft: 36 }}
                              onFocus={e => { e.target.style.borderColor = "rgba(0,238,252,0.5)"; e.target.style.boxShadow = "0 0 0 1px rgba(0,238,252,0.2), 0 0 20px rgba(0,238,252,0.08)"; }}
                              onBlur={e => { e.target.style.borderColor = "rgba(255,255,255,0.08)"; e.target.style.boxShadow = "none"; }}
                              onKeyDown={e => e.key === "Enter" && handleLogin()}
                            />
                          </div>
                        </motion.div>

                        <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 }}>
                          <label style={labelStyle}>PASSWORD</label>
                          <div style={{ position: "relative" }}>
                            <input
                              ref={loginPasswordRef}
                              type={showPass ? "text" : "password"}
                              placeholder="Enter password"
                              style={{ ...inputStyle, paddingRight: 40 }}
                              onFocus={e => { e.target.style.borderColor = "rgba(0,238,252,0.5)"; e.target.style.boxShadow = "0 0 0 1px rgba(0,238,252,0.2), 0 0 20px rgba(0,238,252,0.08)"; }}
                              onBlur={e => { e.target.style.borderColor = "rgba(255,255,255,0.08)"; e.target.style.boxShadow = "none"; }}
                              onKeyDown={e => e.key === "Enter" && handleLogin()}
                            />
                            <motion.button
                              whileHover={{ scale: 1.1 }}
                              whileTap={{ scale: 0.9 }}
                              onClick={() => setShowPass(!showPass)}
                              style={{
                                position: "absolute", right: 12, top: "50%", transform: "translateY(-50%)",
                                background: "transparent", border: "none", cursor: "pointer",
                                color: "var(--outline)", padding: 0,
                              }}
                            >
                              {showPass ? <EyeOff size={14} /> : <Eye size={14} />}
                            </motion.button>
                          </div>
                        </motion.div>

                        <motion.button
                          initial={{ opacity: 0, y: 10 }}
                          animate={{ opacity: 1, y: 0 }}
                          transition={{ delay: 0.15 }}
                          whileHover={{ scale: 1.02, boxShadow: "0 0 32px rgba(188,19,254,0.5)" }}
                          whileTap={{ scale: 0.98 }}
                          onClick={handleLogin}
                          disabled={loading}
                          className="btn-primary"
                          style={{ width: "100%", justifyContent: "center", marginTop: 8, opacity: loading ? 0.7 : 1, padding: "14px 0" }}
                        >
                          {loading ? (
                            <motion.div animate={{ rotate: 360 }} transition={{ duration: 1, repeat: Infinity, ease: "linear" }}>
                              <Zap size={16} />
                            </motion.div>
                          ) : <Zap size={16} />}
                          {loading ? "Signing In..." : "Sign In"}
                        </motion.button>

                        <div style={{ display: "flex", alignItems: "center", margin: "8px 0", gap: 10 }}>
                          <div style={{ flex: 1, height: 1, background: "rgba(255,255,255,0.06)" }} />
                          <span style={{ fontFamily: "var(--font-data)", fontSize: "0.6rem", color: "var(--outline)" }}>OR</span>
                          <div style={{ flex: 1, height: 1, background: "rgba(255,255,255,0.06)" }} />
                        </div>

                        <motion.button
                          type="button"
                          whileHover={{ scale: 1.02, background: "rgba(255,255,255,0.08)" }}
                          whileTap={{ scale: 0.98 }}
                          onClick={handleGoogleLogin}
                          disabled={loading}
                          style={{
                            width: "100%",
                            background: "rgba(255,255,255,0.04)",
                            border: "1px solid rgba(255,255,255,0.08)",
                            borderRadius: 10,
                            padding: "13px 0",
                            color: "#fff",
                            fontFamily: "var(--font-headline)",
                            fontWeight: 700,
                            fontSize: "0.85rem",
                            cursor: "pointer",
                            display: "flex",
                            alignItems: "center",
                            justifyContent: "center",
                            gap: 10,
                            boxSizing: "border-box"
                          }}
                        >
                          <svg width="18" height="18" viewBox="0 0 24 24">
                            <path fill="#EA4335" d="M12 5.04c1.66 0 3.2.57 4.38 1.69l3.27-3.27C17.68 1.54 14.98 1 12 1 7.35 1 3.37 3.67 1.41 7.56l3.82 2.96c.92-2.76 3.49-4.48 6.77-4.48z"/>
                            <path fill="#4285F4" d="M23.49 12.27c0-.81-.07-1.59-.2-2.34H12v4.51h6.46c-.29 1.48-1.14 2.73-2.42 3.58v2.96h3.9c2.28-2.1 3.55-5.19 3.55-8.71z"/>
                            <path fill="#FBBC05" d="M5.23 14.52c-.24-.72-.38-1.49-.38-2.27s.14-1.55.38-2.27L1.41 7.02C.51 8.81 0 10.81 0 13s.51 4.19 1.41 5.98l3.82-2.96z"/>
                            <path fill="#34A853" d="M12 23c3.24 0 5.97-1.07 7.96-2.92l-3.9-2.96c-1.08.72-2.47 1.16-4.06 1.16-3.28 0-5.85-1.72-6.77-4.48L1.41 16.7C3.37 20.59 7.35 23 12 23z"/>
                          </svg>
                          Continue with Google
                        </motion.button>
                      </>
                    )}

                    <div style={{ textAlign: "center" }}>
                      <motion.button
                        whileHover={{ color: "var(--cyan-glow)" }}
                        onClick={() => router.push("/auth/forgot-password")}
                        style={{ background: "transparent", border: "none", cursor: "pointer", fontFamily: "var(--font-data)", fontSize: "0.7rem", color: "var(--outline)", transition: "color 0.2s" }}
                      >
                        Forgot password?
                      </motion.button>
                    </div>
                  </>
                )}

                {/* ===== REGISTER FORM ===== */}
                {tab === "register" && (
                  <>
                    {/* Fields Section (Kept in DOM so refs stay populated) */}
                    <div style={{ display: !requireOtp ? "flex" : "none", flexDirection: "column", gap: 16 }}>
                      {[
                        { ref: regNameRef, label: "FULL NAME", placeholder: "Your real name", delay: 0.05 },
                        { ref: regUsernameRef, label: "USERNAME (GAMER TAG)", placeholder: "e.g. Shadow_X99", delay: 0.1 },
                        { ref: regEmailRef, label: "EMAIL", placeholder: "you@example.com", type: "email", delay: 0.15 },
                      ].map((field) => (
                        <motion.div key={field.label} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: field.delay }}>
                          <label style={labelStyle}>{field.label}</label>
                          <input
                            ref={field.ref}
                            type={field.type || "text"}
                            placeholder={field.placeholder}
                            style={inputStyle}
                            onFocus={e => { e.target.style.borderColor = "rgba(0,238,252,0.5)"; e.target.style.boxShadow = "0 0 0 1px rgba(0,238,252,0.2), 0 0 20px rgba(0,238,252,0.08)"; }}
                            onBlur={e => { e.target.style.borderColor = "rgba(255,255,255,0.08)"; e.target.style.boxShadow = "none"; }}
                          />
                        </motion.div>
                      ))}

                      <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.18 }}>
                        <label style={labelStyle}>PHONE NUMBER (OPTIONAL)</label>
                        <input
                          ref={regPhoneRef}
                          type="tel"
                          placeholder="e.g. +919999999999"
                          style={inputStyle}
                          onFocus={e => { e.target.style.borderColor = "rgba(0,238,252,0.5)"; e.target.style.boxShadow = "0 0 0 1px rgba(0,238,252,0.2), 0 0 20px rgba(0,238,252,0.08)"; }}
                          onBlur={e => { e.target.style.borderColor = "rgba(255,255,255,0.08)"; e.target.style.boxShadow = "none"; }}
                        />
                      </motion.div>



                      <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.2 }}>
                        <label style={labelStyle}>PASSWORD</label>
                        <div style={{ position: "relative" }}>
                          <input
                            ref={regPasswordRef}
                            type={showPass ? "text" : "password"}
                            placeholder="Min 6 characters"
                            style={{ ...inputStyle, paddingRight: 40 }}
                            onFocus={e => { e.target.style.borderColor = "rgba(0,238,252,0.5)"; e.target.style.boxShadow = "0 0 0 1px rgba(0,238,252,0.2), 0 0 20px rgba(0,238,252,0.08)"; }}
                            onBlur={e => { e.target.style.borderColor = "rgba(255,255,255,0.08)"; e.target.style.boxShadow = "none"; }}
                            onKeyDown={e => e.key === "Enter" && handleRegister()}
                          />
                          <motion.button
                            whileHover={{ scale: 1.1 }}
                            whileTap={{ scale: 0.9 }}
                            type="button"
                            onClick={() => setShowPass(!showPass)}
                            style={{
                              position: "absolute", right: 12, top: "50%", transform: "translateY(-50%)",
                              background: "transparent", border: "none", cursor: "pointer",
                              color: "var(--outline)", padding: 0,
                            }}
                          >
                            {showPass ? <EyeOff size={14} /> : <Eye size={14} />}
                          </motion.button>
                        </div>
                      </motion.div>

                      <motion.button
                        initial={{ opacity: 0, y: 10 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ delay: 0.25 }}
                        whileHover={{ scale: 1.02, boxShadow: "0 0 32px rgba(188,19,254,0.5)" }}
                        whileTap={{ scale: 0.98 }}
                        onClick={handleRegister}
                        disabled={loading}
                        className="btn-primary"
                        style={{ width: "100%", justifyContent: "center", marginTop: 8, opacity: loading ? 0.7 : 1, padding: "14px 0" }}
                      >
                        {loading ? (
                          <motion.div animate={{ rotate: 360 }} transition={{ duration: 1, repeat: Infinity, ease: "linear" }}>
                            <Zap size={16} />
                          </motion.div>
                        ) : <Zap size={16} />}
                        {loading ? "Sending OTP Codes..." : "Create Account"}
                      </motion.button>
                    </div>

                    {/* OTP verification section */}
                    {requireOtp && (
                      <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
                        {otpCode && (
                          <div style={{
                            background: "linear-gradient(135deg, rgba(188,19,254,0.08), rgba(0,238,252,0.08))",
                            border: "1px solid rgba(188,19,254,0.2)",
                            borderRadius: 10, padding: "14px 16px", textAlign: "center",
                          }}>
                            <p style={{ fontFamily: "var(--font-data)", fontSize: "0.65rem", color: "var(--outline)", marginBottom: 6, letterSpacing: "0.08em" }}>
                              YOUR REGISTRATION OTP CODE (SHOWN FOR CONVENIENCE)
                            </p>
                            <p style={{
                              fontFamily: "var(--font-headline)", fontSize: "2rem", fontWeight: 900,
                              letterSpacing: "0.3em",
                              background: "linear-gradient(90deg, #bc13fe, #00eefc)",
                              WebkitBackgroundClip: "text", WebkitTextFillColor: "transparent",
                            }}>
                              {otpCode}
                            </p>
                          </div>
                        )}

                        <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}>
                          <OTPInput
                            label="EMAIL VERIFICATION OTP CODE"
                            value={mobileOtpCode}
                            onChange={setMobileOtpCode}
                            autoFocus
                          />
                        </motion.div>

                        <motion.button
                          whileHover={{ scale: 1.02, boxShadow: "0 0 32px rgba(188,19,254,0.5)" }}
                          whileTap={{ scale: 0.98 }}
                          onClick={handleRegister}
                          disabled={loading}
                          className="btn-primary"
                          style={{ width: "100%", justifyContent: "center", marginTop: 8, opacity: loading ? 0.7 : 1, padding: "14px 0" }}
                        >
                          {loading ? "Verifying..." : "Verify Code & Register"}
                        </motion.button>

                        <div style={{ textAlign: "center", marginTop: 10 }}>
                          <motion.button
                            whileHover={{ color: "var(--cyan-glow)" }}
                            onClick={() => { setRequireOtp(false); setError(""); setSuccess(""); }}
                            style={{ background: "transparent", border: "none", cursor: "pointer", fontFamily: "var(--font-data)", fontSize: "0.7rem", color: "var(--outline)", transition: "color 0.2s" }}
                          >
                            ← Go back / Change details
                          </motion.button>
                        </div>
                      </div>
                    )}
                  </>
                )}
              </div>
            </motion.div>
          </AnimatePresence>
        </motion.div>

        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.4 }}
          style={{ textAlign: "center", marginTop: 24 }}
        >
          <p style={{ fontFamily: "var(--font-data)", fontSize: "0.65rem", color: "var(--outline)" }}>
            By continuing, you agree to our Terms & Privacy Policy
          </p>
          <Link href="/" style={{ fontFamily: "var(--font-data)", fontSize: "0.65rem", color: "var(--cyan)", textDecoration: "none", marginTop: 8, display: "inline-block" }}>
            ← Back to Home
          </Link>
        </motion.div>
      </div>
    </div>
  );
}
