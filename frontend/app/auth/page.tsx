"use client";
import { motion } from "motion/react";
import { Zap, Eye, EyeOff, Phone } from "lucide-react";
import { useState, useRef } from "react";
import { useRouter } from "next/navigation";
import { api } from "@/lib/api";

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
  const regPasswordRef = useRef<HTMLInputElement>(null);

  const handleLogin = async () => {
    setError("");
    setSuccess("");
    const identifier = loginIdentifierRef.current?.value?.trim();
    const password = loginPasswordRef.current?.value;

    if (!identifier || !password) {
      setError("Please enter your email/phone/username and password.");
      return;
    }

    setLoading(true);
    try {
      const data = await api.auth.login({ identifier, password });
      if (data.success && data.token) {
        // Store both token and user info
        localStorage.setItem("token", data.token);
        localStorage.setItem("user", JSON.stringify(data.user));
        setSuccess("Login successful! Redirecting...");
        setTimeout(() => router.push("/dashboard"), 800);
      } else {
        setError(data.message || "Invalid credentials. Try again.");
      }
    } catch (err: any) {
      setError(err?.message || "Server error. Please check if the backend is running.");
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
    const password = regPasswordRef.current?.value;

    if (!name || !username || !email || !password) {
      setError("All fields are required.");
      return;
    }
    if (password.length < 6) {
      setError("Password must be at least 6 characters.");
      return;
    }

    setLoading(true);
    try {
      const data = await api.auth.register({ name, username, email, password });
      if (data.success && data.token) {
        localStorage.setItem("token", data.token);
        localStorage.setItem("user", JSON.stringify(data.user));
        setSuccess("Account created! Redirecting...");
        setTimeout(() => router.push("/dashboard"), 800);
      } else {
        setError(data.message || "Registration failed. Try a different username or email.");
      }
    } catch (err: any) {
      setError(err?.message || "Server error. Please check if the backend is running.");
    } finally {
      setLoading(false);
    }
  };

  const inputStyle: React.CSSProperties = {
    width: "100%",
    background: "var(--surface-dim)",
    border: "1px solid rgba(255,255,255,0.08)",
    borderRadius: 8,
    padding: "11px 14px",
    color: "var(--on-surface)",
    fontFamily: "var(--font-body)",
    fontSize: "0.875rem",
    outline: "none",
    transition: "border-color 0.2s",
    boxSizing: "border-box",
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
      {/* BG */}
      <div className="bg-grid" style={{ position: "absolute", inset: 0 }} />
      <div className="bg-radial-purple" style={{ position: "absolute", inset: 0 }} />
      <div className="bg-radial-cyan" style={{ position: "absolute", inset: 0 }} />

      <div style={{ position: "relative", zIndex: 1, width: "100%", maxWidth: 440 }}>
        {/* Logo */}
        <motion.div initial={{ opacity: 0, y: -20 }} animate={{ opacity: 1, y: 0 }} style={{ textAlign: "center", marginBottom: 36 }}>
          <div style={{ display: "inline-flex", flexDirection: "column", alignItems: "center", gap: 8 }}>
            <div style={{
              width: 56, height: 56, borderRadius: 14,
              background: "linear-gradient(135deg, #bc13fe, #00eefc)",
              display: "flex", alignItems: "center", justifyContent: "center",
              fontFamily: "var(--font-headline)", fontWeight: 900, color: "#fff", fontSize: "1.8rem",
              boxShadow: "0 0 30px rgba(188,19,254,0.6)",
            }}>X</div>
            <span style={{ fontFamily: "var(--font-headline)", fontWeight: 800, fontSize: "1.4rem", color: "#e2e2e2" }}>
              ARENA<span style={{ color: "var(--purple-glow)" }}>X</span>
            </span>
          </div>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.1 }}
          className="glass"
          style={{ padding: "32px 36px" }}
        >
          {/* Tabs */}
          <div style={{ display: "flex", background: "rgba(255,255,255,0.04)", borderRadius: 8, padding: 4, marginBottom: 28 }}>
            {(["login", "register"] as const).map(t => (
              <button key={t} onClick={() => { setTab(t); setError(""); setSuccess(""); }} style={{
                flex: 1, padding: "8px 0",
                background: tab === t ? "var(--purple)" : "transparent",
                color: tab === t ? "#fff" : "var(--outline)",
                border: "none", borderRadius: 6,
                fontFamily: "var(--font-headline)", fontWeight: 700, fontSize: "0.85rem",
                cursor: "pointer", transition: "all 0.2s",
                letterSpacing: "0.02em",
              }}>
                {t === "login" ? "Sign In" : "Register"}
              </button>
            ))}
          </div>

          <h2 className="headline-md" style={{ textAlign: "center", marginBottom: 6, fontSize: "1.2rem" }}>
            {tab === "login" ? "Welcome Back, Commander" : "Join the Arena"}
          </h2>
          <p style={{ textAlign: "center", color: "var(--outline)", fontSize: "0.8rem", marginBottom: 28 }}>
            {tab === "login" ? "Sign in to your ARENA X account" : "Create your free account and start competing"}
          </p>

          {/* Error / Success messages */}
          {error && (
            <div style={{
              background: "rgba(255, 68, 68, 0.1)", border: "1px solid rgba(255, 68, 68, 0.3)",
              borderRadius: 8, padding: "10px 14px", marginBottom: 16,
              color: "#ff8888", fontSize: "0.8rem", fontFamily: "var(--font-body)",
            }}>
              ⚠️ {error}
            </div>
          )}
          {success && (
            <div style={{
              background: "rgba(74, 222, 128, 0.1)", border: "1px solid rgba(74, 222, 128, 0.3)",
              borderRadius: 8, padding: "10px 14px", marginBottom: 16,
              color: "#4ade80", fontSize: "0.8rem", fontFamily: "var(--font-body)",
            }}>
              ✅ {success}
            </div>
          )}

          {/* Forms */}
          <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
            {/* ===== LOGIN FORM ===== */}
            {tab === "login" && (
              <>
                <div>
                  <label style={{ display: "block", fontFamily: "var(--font-data)", fontSize: "0.65rem", color: "var(--outline)", marginBottom: 6, letterSpacing: "0.08em" }}>
                    EMAIL / PHONE / USERNAME
                  </label>
                  <div style={{ position: "relative" }}>
                    <Phone size={14} style={{ position: "absolute", left: 12, top: "50%", transform: "translateY(-50%)", color: "var(--outline)" }} />
                    <input
                      ref={loginIdentifierRef}
                      placeholder="varun@arenax.gg or VarunX"
                      style={{ ...inputStyle, paddingLeft: 36 }}
                      onFocus={e => { e.target.style.borderColor = "rgba(0,238,252,0.4)"; }}
                      onBlur={e => { e.target.style.borderColor = "rgba(255,255,255,0.08)"; }}
                      onKeyDown={e => e.key === "Enter" && handleLogin()}
                    />
                  </div>
                </div>

                <div>
                  <label style={{ display: "block", fontFamily: "var(--font-data)", fontSize: "0.65rem", color: "var(--outline)", marginBottom: 6, letterSpacing: "0.08em" }}>
                    PASSWORD
                  </label>
                  <div style={{ position: "relative" }}>
                    <input
                      ref={loginPasswordRef}
                      type={showPass ? "text" : "password"}
                      placeholder="Enter password"
                      style={{ ...inputStyle, paddingRight: 40 }}
                      onFocus={e => { e.target.style.borderColor = "rgba(0,238,252,0.4)"; }}
                      onBlur={e => { e.target.style.borderColor = "rgba(255,255,255,0.08)"; }}
                      onKeyDown={e => e.key === "Enter" && handleLogin()}
                    />
                    <button onClick={() => setShowPass(!showPass)} style={{
                      position: "absolute", right: 12, top: "50%", transform: "translateY(-50%)",
                      background: "transparent", border: "none", cursor: "pointer",
                      color: "var(--outline)", padding: 0,
                    }}>
                      {showPass ? <EyeOff size={14} /> : <Eye size={14} />}
                    </button>
                  </div>
                </div>



                <button
                  onClick={handleLogin}
                  disabled={loading}
                  className="btn-primary"
                  style={{ width: "100%", justifyContent: "center", marginTop: 4, opacity: loading ? 0.7 : 1 }}
                >
                  <Zap size={16} />
                  {loading ? "Signing In..." : "Sign In"}
                </button>

                <div style={{ textAlign: "center" }}>
                  <button
                    onClick={() => router.push("/auth/forgot-password")}
                    style={{ background: "transparent", border: "none", cursor: "pointer", fontFamily: "var(--font-data)", fontSize: "0.7rem", color: "var(--outline)" }}
                  >
                    Forgot password?
                  </button>
                </div>
              </>
            )}

            {/* ===== REGISTER FORM ===== */}
            {tab === "register" && (
              <>
                <div>
                  <label style={{ display: "block", fontFamily: "var(--font-data)", fontSize: "0.65rem", color: "var(--outline)", marginBottom: 6, letterSpacing: "0.08em" }}>
                    FULL NAME
                  </label>
                  <input
                    ref={regNameRef}
                    placeholder="Your real name"
                    style={inputStyle}
                    onFocus={e => { e.target.style.borderColor = "rgba(0,238,252,0.4)"; }}
                    onBlur={e => { e.target.style.borderColor = "rgba(255,255,255,0.08)"; }}
                  />
                </div>
                <div>
                  <label style={{ display: "block", fontFamily: "var(--font-data)", fontSize: "0.65rem", color: "var(--outline)", marginBottom: 6, letterSpacing: "0.08em" }}>
                    USERNAME (GAMER TAG)
                  </label>
                  <input
                    ref={regUsernameRef}
                    placeholder="e.g. Shadow_X99"
                    style={inputStyle}
                    onFocus={e => { e.target.style.borderColor = "rgba(0,238,252,0.4)"; }}
                    onBlur={e => { e.target.style.borderColor = "rgba(255,255,255,0.08)"; }}
                  />
                </div>
                <div>
                  <label style={{ display: "block", fontFamily: "var(--font-data)", fontSize: "0.65rem", color: "var(--outline)", marginBottom: 6, letterSpacing: "0.08em" }}>
                    EMAIL
                  </label>
                  <input
                    ref={regEmailRef}
                    type="email"
                    placeholder="you@example.com"
                    style={inputStyle}
                    onFocus={e => { e.target.style.borderColor = "rgba(0,238,252,0.4)"; }}
                    onBlur={e => { e.target.style.borderColor = "rgba(255,255,255,0.08)"; }}
                  />
                </div>
                <div>
                  <label style={{ display: "block", fontFamily: "var(--font-data)", fontSize: "0.65rem", color: "var(--outline)", marginBottom: 6, letterSpacing: "0.08em" }}>
                    PASSWORD
                  </label>
                  <div style={{ position: "relative" }}>
                    <input
                      ref={regPasswordRef}
                      type={showPass ? "text" : "password"}
                      placeholder="Min 6 characters"
                      style={{ ...inputStyle, paddingRight: 40 }}
                      onFocus={e => { e.target.style.borderColor = "rgba(0,238,252,0.4)"; }}
                      onBlur={e => { e.target.style.borderColor = "rgba(255,255,255,0.08)"; }}
                      onKeyDown={e => e.key === "Enter" && handleRegister()}
                    />
                    <button onClick={() => setShowPass(!showPass)} style={{
                      position: "absolute", right: 12, top: "50%", transform: "translateY(-50%)",
                      background: "transparent", border: "none", cursor: "pointer",
                      color: "var(--outline)", padding: 0,
                    }}>
                      {showPass ? <EyeOff size={14} /> : <Eye size={14} />}
                    </button>
                  </div>
                </div>

                <button
                  onClick={handleRegister}
                  disabled={loading}
                  className="btn-primary"
                  style={{ width: "100%", justifyContent: "center", marginTop: 4, opacity: loading ? 0.7 : 1 }}
                >
                  <Zap size={16} />
                  {loading ? "Creating Account..." : "Create Account"}
                </button>
              </>
            )}
          </div>

        </motion.div>

        <div style={{ textAlign: "center", marginTop: 20 }}>
          <p style={{ fontFamily: "var(--font-data)", fontSize: "0.65rem", color: "var(--outline)" }}>
            By continuing, you agree to our Terms & Privacy Policy
          </p>
        </div>
      </div>
    </div>
  );
}
