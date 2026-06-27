"use client";
import { motion } from "motion/react";
import { Zap, Mail, KeyRound, ArrowLeft, ShieldCheck, Eye, EyeOff, Phone, MessageSquare } from "lucide-react";
import { useState, useRef } from "react";
import { useRouter } from "next/navigation";
import { api } from "@/lib/api";

type Step = "email" | "code" | "newpass" | "done";

export default function ForgotPasswordPage() {
  const router = useRouter();
  const [step, setStep] = useState<Step>("email");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [email, setEmail] = useState("");
  const [resetCode, setResetCode] = useState("");
  const [showPass, setShowPass] = useState(false);
  const [resetMethod, setResetMethod] = useState<"email" | "phone">("email");
  const [resetChannel, setResetChannel] = useState<"sms" | "whatsapp">("sms");

  // Refs
  const emailRef = useRef<HTMLInputElement>(null);
  const codeRefs = useRef<(HTMLInputElement | null)[]>([]);
  const newPassRef = useRef<HTMLInputElement>(null);
  const confirmPassRef = useRef<HTMLInputElement>(null);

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
    boxSizing: "border-box" as const,
  };

  const handleSendCode = async () => {
    setError("");
    setSuccess("");
    const emailVal = emailRef.current?.value?.trim();
    if (!emailVal) {
      setError("Please enter your email, username, or phone number.");
      return;
    }
    setLoading(true);
    try {
      const data = await api.auth.forgotPassword({
        email: emailVal,
        method: resetMethod,
        channel: resetChannel
      });
      if (data.resetCode) {
        setResetCode(data.resetCode);
      }
      setEmail(emailVal);
      setSuccess(`Reset code generated! Sent via ${resetMethod === 'phone' ? 'phone' : 'email'}.`);
      setStep("code");
    } catch (err: any) {
      setError(err.message || "Could not find an account with those credentials.");
    } finally {
      setLoading(false);
    }
  };

  const handleVerifyCode = () => {
    setError("");
    const code = codeRefs.current.map(r => r?.value || "").join("");
    if (code.length !== 6) {
      setError("Please enter the full 6-digit code.");
      return;
    }
    setResetCode(code);
    setStep("newpass");
    setSuccess("");
  };

  const handleResetPassword = async () => {
    setError("");
    setSuccess("");
    const newPassword = newPassRef.current?.value;
    const confirmPassword = confirmPassRef.current?.value;

    if (!newPassword || !confirmPassword) {
      setError("Please fill in both password fields.");
      return;
    }
    if (newPassword.length < 6) {
      setError("Password must be at least 6 characters.");
      return;
    }
    if (newPassword !== confirmPassword) {
      setError("Passwords do not match.");
      return;
    }

    setLoading(true);
    try {
      const data = await api.auth.resetPassword({
        email,
        code: resetCode,
        newPassword,
      });
      if (data.token) {
        localStorage.setItem("token", data.token);
        if (data.user) localStorage.setItem("user", JSON.stringify(data.user));
      }
      setSuccess("Password reset successful!");
      setStep("done");
    } catch (err: any) {
      setError(err.message || "Invalid or expired reset code. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  const handleCodeInput = (index: number, value: string) => {
    if (value.length > 1) {
      // Handle paste
      const chars = value.replace(/\D/g, "").split("").slice(0, 6);
      chars.forEach((char, i) => {
        if (codeRefs.current[i]) {
          codeRefs.current[i]!.value = char;
        }
      });
      const nextIndex = Math.min(chars.length, 5);
      codeRefs.current[nextIndex]?.focus();
      return;
    }
    if (value && index < 5) {
      codeRefs.current[index + 1]?.focus();
    }
  };

  const handleCodeKeyDown = (index: number, e: React.KeyboardEvent) => {
    if (e.key === "Backspace" && !codeRefs.current[index]?.value && index > 0) {
      codeRefs.current[index - 1]?.focus();
    }
    if (e.key === "Enter") {
      handleVerifyCode();
    }
  };

  const stepInfo = {
    email: { icon: Mail, title: "Forgot Password?", desc: "Enter your registered Email address or Phone number to get reset code" },
    code: { icon: ShieldCheck, title: "Enter Reset Code", desc: "A 6-digit reset code has been sent" },
    newpass: { icon: KeyRound, title: "Create New Password", desc: "Choose a strong new password for your account" },
    done: { icon: ShieldCheck, title: "Password Reset!", desc: "Your password has been successfully reset" },
  };

  const { icon: StepIcon, title, desc } = stepInfo[step];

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
          {/* Step indicator */}
          <div style={{ display: "flex", justifyContent: "center", gap: 8, marginBottom: 24 }}>
            {(["email", "code", "newpass"] as Step[]).map((s, i) => (
              <div key={s} style={{
                width: step === s ? 32 : 10,
                height: 4,
                borderRadius: 2,
                background: ["email", "code", "newpass"].indexOf(step) >= i
                  ? "linear-gradient(90deg, #bc13fe, #00eefc)"
                  : "rgba(255,255,255,0.1)",
                transition: "all 0.3s",
              }} />
            ))}
          </div>

          {/* Step icon + title */}
          <div style={{ textAlign: "center", marginBottom: 24 }}>
            <motion.div
              key={step}
              initial={{ scale: 0.8, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              transition={{ type: "spring", stiffness: 300, damping: 20 }}
              style={{
                display: "inline-flex", alignItems: "center", justifyContent: "center",
                width: 52, height: 52, borderRadius: 16,
                background: step === "done"
                  ? "linear-gradient(135deg, rgba(74,222,128,0.15), rgba(74,222,128,0.05))"
                  : "linear-gradient(135deg, rgba(188,19,254,0.15), rgba(0,238,252,0.05))",
                marginBottom: 16,
                border: step === "done"
                  ? "1px solid rgba(74,222,128,0.2)"
                  : "1px solid rgba(188,19,254,0.2)",
              }}
            >
              <StepIcon size={24} style={{ color: step === "done" ? "#4ade80" : "#bc13fe" }} />
            </motion.div>
            <h2 className="headline-md" style={{ fontSize: "1.2rem", marginBottom: 6 }}>{title}</h2>
            <p style={{ color: "var(--outline)", fontSize: "0.8rem" }}>{desc}</p>
          </div>

          {/* Error / Success */}
          {error && (
            <motion.div initial={{ opacity: 0, y: -8 }} animate={{ opacity: 1, y: 0 }} style={{
              background: "rgba(255, 68, 68, 0.1)", border: "1px solid rgba(255, 68, 68, 0.3)",
              borderRadius: 8, padding: "10px 14px", marginBottom: 16,
              color: "#ff8888", fontSize: "0.8rem", fontFamily: "var(--font-body)",
            }}>
              ⚠️ {error}
            </motion.div>
          )}
          {success && step !== "done" && (
            <motion.div initial={{ opacity: 0, y: -8 }} animate={{ opacity: 1, y: 0 }} style={{
              background: "rgba(74, 222, 128, 0.1)", border: "1px solid rgba(74, 222, 128, 0.3)",
              borderRadius: 8, padding: "10px 14px", marginBottom: 16,
              color: "#4ade80", fontSize: "0.8rem", fontFamily: "var(--font-body)",
            }}>
              ✅ {success}
            </motion.div>
          )}

          {/* Forms by step */}
          <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
            {/* STEP 1: Email */}
            {step === "email" && (
              <motion.div initial={{ opacity: 0, x: -20 }} animate={{ opacity: 1, x: 0 }} style={{ display: "flex", flexDirection: "column", gap: 16 }}>
                <div>
                  <label style={{ display: "block", fontFamily: "var(--font-data)", fontSize: "0.65rem", color: "var(--outline)", marginBottom: 6, letterSpacing: "0.08em" }}>
                    EMAIL / USERNAME / PHONE
                  </label>
                  <div style={{ position: "relative" }}>
                    <Mail size={14} style={{ position: "absolute", left: 12, top: "50%", transform: "translateY(-50%)", color: "var(--outline)" }} />
                    <input
                      ref={emailRef}
                      type="text"
                      placeholder="e.g. varun@arenax.gg or +919399361193"
                      style={{ ...inputStyle, paddingLeft: 36 }}
                      onFocus={e => { e.target.style.borderColor = "rgba(0,238,252,0.4)"; }}
                      onBlur={e => { e.target.style.borderColor = "rgba(255,255,255,0.08)"; }}
                      onKeyDown={e => e.key === "Enter" && handleSendCode()}
                    />
                  </div>
                </div>

                <div>
                  <label style={{ display: "block", fontFamily: "var(--font-data)", fontSize: "0.65rem", color: "var(--outline)", marginBottom: 6, letterSpacing: "0.08em" }}>
                    RESET OTP DELIVERY METHOD
                  </label>
                  <div style={{ display: "flex", gap: 10 }}>
                    {(["email", "phone"] as const).map(method => (
                      <button
                        key={method}
                        type="button"
                        onClick={() => setResetMethod(method)}
                        style={{
                          flex: 1,
                          padding: "10px 0",
                          background: resetMethod === method ? "rgba(0,238,252,0.15)" : "rgba(255,255,255,0.04)",
                          color: resetMethod === method ? "var(--cyan-glow)" : "var(--outline)",
                          border: `1px solid ${resetMethod === method ? "var(--cyan)" : "rgba(255,255,255,0.08)"}`,
                          borderRadius: 8,
                          fontSize: "0.75rem",
                          fontWeight: 600,
                          fontFamily: "var(--font-headline)",
                          cursor: "pointer",
                          textTransform: "uppercase",
                          display: "flex",
                          alignItems: "center",
                          justifyContent: "center",
                          gap: 6
                        }}
                      >
                        {method === "email" ? <Mail size={12} /> : <Phone size={12} />}
                        {method === "email" ? "Email" : "Phone/SMS"}
                      </button>
                    ))}
                  </div>
                </div>

                {resetMethod === "phone" && (
                  <motion.div initial={{ opacity: 0, y: -10 }} animate={{ opacity: 1, y: 0 }}>
                    <label style={{ display: "block", fontFamily: "var(--font-data)", fontSize: "0.65rem", color: "var(--outline)", marginBottom: 6, letterSpacing: "0.08em" }}>
                      MOBILE CHANNEL
                    </label>
                    <div style={{ display: "flex", gap: 10 }}>
                      {(["sms", "whatsapp"] as const).map(ch => (
                        <button
                          key={ch}
                          type="button"
                          onClick={() => setResetChannel(ch)}
                          style={{
                            flex: 1,
                            padding: "10px 0",
                            background: resetChannel === ch ? "rgba(0,238,252,0.15)" : "rgba(255,255,255,0.04)",
                            color: resetChannel === ch ? "var(--cyan-glow)" : "var(--outline)",
                            border: `1px solid ${resetChannel === ch ? "var(--cyan)" : "rgba(255,255,255,0.08)"}`,
                            borderRadius: 8,
                            fontSize: "0.75rem",
                            fontWeight: 600,
                            fontFamily: "var(--font-headline)",
                            cursor: "pointer",
                            textTransform: "uppercase"
                          }}
                        >
                          {ch}
                        </button>
                      ))}
                    </div>
                  </motion.div>
                )}

                <button
                  onClick={handleSendCode}
                  disabled={loading}
                  className="btn-primary"
                  style={{ width: "100%", justifyContent: "center", marginTop: 4, opacity: loading ? 0.7 : 1 }}
                >
                  <Zap size={16} />
                  {loading ? "Sending..." : "Send Reset Code"}
                </button>
              </motion.div>
            )}

            {/* STEP 2: Enter Code */}
            {step === "code" && (
              <motion.div initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} style={{ display: "flex", flexDirection: "column", gap: 16 }}>
                {/* Show the reset code (since no email service) */}
                {resetCode && (
                  <div style={{
                    background: "linear-gradient(135deg, rgba(188,19,254,0.08), rgba(0,238,252,0.08))",
                    border: "1px solid rgba(188,19,254,0.2)",
                    borderRadius: 10, padding: "14px 16px", textAlign: "center",
                  }}>
                    <p style={{ fontFamily: "var(--font-data)", fontSize: "0.65rem", color: "var(--outline)", marginBottom: 6, letterSpacing: "0.08em" }}>
                      YOUR RESET CODE (SHOWN HERE — WOULD BE EMAILED IN PRODUCTION)
                    </p>
                    <p style={{
                      fontFamily: "var(--font-headline)", fontSize: "2rem", fontWeight: 900,
                      letterSpacing: "0.3em",
                      background: "linear-gradient(90deg, #bc13fe, #00eefc)",
                      WebkitBackgroundClip: "text", WebkitTextFillColor: "transparent",
                    }}>
                      {resetCode}
                    </p>
                  </div>
                )}

                <div>
                  <label style={{ display: "block", fontFamily: "var(--font-data)", fontSize: "0.65rem", color: "var(--outline)", marginBottom: 10, letterSpacing: "0.08em", textAlign: "center" }}>
                    ENTER 6-DIGIT CODE
                  </label>
                  <div style={{ display: "flex", gap: 8, justifyContent: "center" }}>
                    {Array.from({ length: 6 }).map((_, i) => (
                      <input
                        key={i}
                        ref={el => { codeRefs.current[i] = el; }}
                        type="text"
                        inputMode="numeric"
                        maxLength={i === 0 ? 6 : 1}
                        style={{
                          ...inputStyle,
                          width: 48,
                          height: 52,
                          textAlign: "center" as const,
                          fontSize: "1.3rem",
                          fontWeight: 700,
                          fontFamily: "var(--font-headline)",
                          padding: "0",
                          letterSpacing: 0,
                        }}
                        onFocus={e => { e.target.style.borderColor = "rgba(188,19,254,0.5)"; }}
                        onBlur={e => { e.target.style.borderColor = "rgba(255,255,255,0.08)"; }}
                        onChange={e => handleCodeInput(i, e.target.value)}
                        onKeyDown={e => handleCodeKeyDown(i, e)}
                      />
                    ))}
                  </div>
                </div>

                <button
                  onClick={handleVerifyCode}
                  className="btn-primary"
                  style={{ width: "100%", justifyContent: "center", marginTop: 4 }}
                >
                  <ShieldCheck size={16} />
                  Verify Code
                </button>

                <button
                  onClick={() => { setStep("email"); setError(""); setSuccess(""); }}
                  style={{
                    background: "transparent", border: "none", cursor: "pointer",
                    color: "var(--outline)", fontFamily: "var(--font-data)", fontSize: "0.7rem",
                    display: "flex", alignItems: "center", justifyContent: "center", gap: 4,
                  }}
                >
                  <ArrowLeft size={12} /> Back to email
                </button>
              </motion.div>
            )}

            {/* STEP 3: New Password */}
            {step === "newpass" && (
              <motion.div initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} style={{ display: "flex", flexDirection: "column", gap: 16 }}>
                <div>
                  <label style={{ display: "block", fontFamily: "var(--font-data)", fontSize: "0.65rem", color: "var(--outline)", marginBottom: 6, letterSpacing: "0.08em" }}>
                    NEW PASSWORD
                  </label>
                  <div style={{ position: "relative" }}>
                    <input
                      ref={newPassRef}
                      type={showPass ? "text" : "password"}
                      placeholder="Min 6 characters"
                      style={{ ...inputStyle, paddingRight: 40 }}
                      onFocus={e => { e.target.style.borderColor = "rgba(0,238,252,0.4)"; }}
                      onBlur={e => { e.target.style.borderColor = "rgba(255,255,255,0.08)"; }}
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

                <div>
                  <label style={{ display: "block", fontFamily: "var(--font-data)", fontSize: "0.65rem", color: "var(--outline)", marginBottom: 6, letterSpacing: "0.08em" }}>
                    CONFIRM PASSWORD
                  </label>
                  <div style={{ position: "relative" }}>
                    <input
                      ref={confirmPassRef}
                      type={showPass ? "text" : "password"}
                      placeholder="Re-enter password"
                      style={{ ...inputStyle, paddingRight: 40 }}
                      onFocus={e => { e.target.style.borderColor = "rgba(0,238,252,0.4)"; }}
                      onBlur={e => { e.target.style.borderColor = "rgba(255,255,255,0.08)"; }}
                      onKeyDown={e => e.key === "Enter" && handleResetPassword()}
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
                  onClick={handleResetPassword}
                  disabled={loading}
                  className="btn-primary"
                  style={{ width: "100%", justifyContent: "center", marginTop: 4, opacity: loading ? 0.7 : 1 }}
                >
                  <KeyRound size={16} />
                  {loading ? "Resetting..." : "Reset Password"}
                </button>
              </motion.div>
            )}

            {/* STEP 4: Done */}
            {step === "done" && (
              <motion.div
                initial={{ opacity: 0, scale: 0.9 }}
                animate={{ opacity: 1, scale: 1 }}
                style={{ display: "flex", flexDirection: "column", gap: 16, alignItems: "center" }}
              >
                <motion.div
                  initial={{ scale: 0 }}
                  animate={{ scale: 1 }}
                  transition={{ type: "spring", stiffness: 400, damping: 15 }}
                  style={{
                    width: 72, height: 72, borderRadius: "50%",
                    background: "linear-gradient(135deg, rgba(74,222,128,0.15), rgba(74,222,128,0.05))",
                    border: "2px solid rgba(74,222,128,0.3)",
                    display: "flex", alignItems: "center", justifyContent: "center",
                  }}
                >
                  <ShieldCheck size={32} style={{ color: "#4ade80" }} />
                </motion.div>

                <p style={{ textAlign: "center", color: "#4ade80", fontFamily: "var(--font-body)", fontSize: "0.9rem", fontWeight: 600 }}>
                  Your password has been successfully reset!
                </p>
                <p style={{ textAlign: "center", color: "var(--outline)", fontSize: "0.8rem", fontFamily: "var(--font-body)" }}>
                  You can now sign in with your new password.
                </p>

                <button
                  onClick={() => router.push("/auth")}
                  className="btn-primary"
                  style={{ width: "100%", justifyContent: "center", marginTop: 8 }}
                >
                  <Zap size={16} />
                  Sign In Now
                </button>

                <button
                  onClick={() => router.push("/dashboard")}
                  style={{
                    width: "100%", padding: "10px 0",
                    background: "rgba(255,255,255,0.04)",
                    border: "1px solid rgba(255,255,255,0.1)",
                    borderRadius: 8, cursor: "pointer",
                    color: "var(--on-surface)", fontFamily: "var(--font-headline)", fontWeight: 600,
                    fontSize: "0.85rem",
                    transition: "all 0.2s",
                  }}
                  onMouseEnter={e => { (e.target as HTMLElement).style.borderColor = "rgba(0,238,252,0.3)"; }}
                  onMouseLeave={e => { (e.target as HTMLElement).style.borderColor = "rgba(255,255,255,0.1)"; }}
                >
                  Go to Dashboard →
                </button>
              </motion.div>
            )}
          </div>

          {/* Bottom link */}
          {step !== "done" && (
            <div style={{ marginTop: 24, textAlign: "center" }}>
              <button onClick={() => router.push("/auth")} style={{
                background: "transparent", border: "none", cursor: "pointer",
                color: "var(--outline)", fontFamily: "var(--font-data)", fontSize: "0.7rem",
                display: "inline-flex", alignItems: "center", gap: 4,
              }}>
                <ArrowLeft size={12} />
                Back to Sign In
              </button>
            </div>
          )}
        </motion.div>

        <div style={{ textAlign: "center", marginTop: 20 }}>
          <p style={{ fontFamily: "var(--font-data)", fontSize: "0.65rem", color: "var(--outline)" }}>
            ARENA<span style={{ color: "var(--purple-glow)" }}>X</span> — Secure Password Reset
          </p>
        </div>
      </div>
    </div>
  );
}
