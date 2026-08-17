const fs = require('fs');
const path = require('path');

const filePath = path.join(__dirname, '..', 'app', 'auth', 'page.tsx');
let content = fs.readFileSync(filePath, 'utf8');

// Find the return statement and everything after it until the end of the file
const returnIndex = content.indexOf('  return (');
if (returnIndex === -1) {
  console.error('Could not find return statement');
  process.exit(1);
}

const logicPart = content.slice(0, returnIndex);

const newReturnJSX = `  return (
    <div style={{ display: "flex", minHeight: "100vh", background: "#000", fontFamily: "var(--font-data)", color: "var(--accent-white)" }}>
      
      {/* ── LEFT: TACTICAL HUD ── */}
      <div style={{
        flex: 1, position: "relative", borderRight: "1px solid var(--outline-variant)",
        background: "var(--surface-base)", overflow: "hidden", display: "flex", alignItems: "center", justifyContent: "center"
      }}>
        {/* Grid Background */}
        <div style={{
          position: "absolute", inset: 0, opacity: 0.3,
          backgroundImage: "linear-gradient(rgba(255,255,255,0.1) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,0.1) 1px, transparent 1px)",
          backgroundSize: "30px 30px", pointerEvents: "none"
        }} />
        
        {/* Top Left Status */}
        <div style={{ position: "absolute", top: 32, left: 32, display: "flex", alignItems: "center", gap: 8 }}>
          <div style={{ width: 6, height: 6, borderRadius: "50%", background: "#FF5500", boxShadow: "0 0 10px #FF5500" }} />
          <span style={{ color: "#FF5500", fontSize: "0.6rem", fontWeight: 800, letterSpacing: "0.1em" }}>SYSTEM STATUS: ACTIVE</span>
        </div>

        {/* Center Logo Area */}
        <div style={{ textAlign: "center", zIndex: 10 }}>
          <motion.div initial={{ opacity: 0, scale: 0.9 }} animate={{ opacity: 1, scale: 1 }} transition={{ duration: 1 }}>
            <img src="/logo.png" alt="ARENAX" style={{ height: 120, objectFit: "contain", marginBottom: 16 }} />
            <div style={{ fontFamily: "var(--font-headline)", fontSize: "3.5rem", fontWeight: 900, color: "var(--accent-white)", letterSpacing: "-0.02em", lineHeight: 1 }}>ARENAX</div>
            <div style={{ color: "#FF5500", fontSize: "0.7rem", fontWeight: 800, letterSpacing: "0.2em", marginTop: 8 }}>TACTICAL COMMAND PROTOCOL</div>
          </motion.div>
        </div>

        {/* Bottom Right Info */}
        <div style={{ position: "absolute", bottom: 32, right: 32, textAlign: "right" }}>
          <div style={{ color: "var(--on-surface-variant)", fontSize: "0.55rem", fontWeight: 700, letterSpacing: "0.1em" }}>v2.0.4 build_892</div>
          <div style={{ color: "#00E5FF", fontSize: "0.55rem", fontWeight: 700, letterSpacing: "0.1em" }}>LATENCY: 12ms</div>
        </div>
      </div>

      {/* ── RIGHT: AUTH FORM ── */}
      <div style={{ flex: 1, display: "flex", alignItems: "center", justifyContent: "center", background: "#0B0E14", position: "relative" }}>
        
        {/* Return to Home Link */}
        <Link href="/" style={{ position: "absolute", top: 32, right: 32, color: "var(--on-surface-variant)", fontSize: "0.65rem", textDecoration: "none", fontWeight: 700 }}>
          [ ABORT SEQUENCE ]
        </Link>

        <div style={{ width: "100%", maxWidth: 400, position: "relative", padding: 24 }}>
          {/* Tactical Corner Brackets */}
          <div style={{ position: "absolute", top: 0, left: 0, width: 12, height: 12, borderTop: "2px solid #FF5500", borderLeft: "2px solid #FF5500" }} />
          <div style={{ position: "absolute", top: 0, right: 0, width: 12, height: 12, borderTop: "2px solid #FF5500", borderRight: "2px solid #FF5500" }} />
          <div style={{ position: "absolute", bottom: 0, left: 0, width: 12, height: 12, borderBottom: "2px solid #FF5500", borderLeft: "2px solid #FF5500" }} />
          <div style={{ position: "absolute", bottom: 0, right: 0, width: 12, height: 12, borderBottom: "2px solid #FF5500", borderRight: "2px solid #FF5500" }} />

          {error && <div style={{ background: "rgba(255,0,0,0.1)", border: "1px solid #FF0000", color: "#FF0000", padding: "8px 12px", fontSize: "0.65rem", marginBottom: 16 }}>{error}</div>}
          {success && <div style={{ background: "rgba(0,229,255,0.1)", border: "1px solid #00E5FF", color: "#00E5FF", padding: "8px 12px", fontSize: "0.65rem", marginBottom: 16 }}>{success}</div>}

          {/* Regular Login / Register Views */}
          {!require2FA && !requireOtp && (
            <>
              {/* Tabs */}
              <div style={{ display: "flex", borderBottom: "1px solid var(--outline-variant)", marginBottom: 24 }}>
                <button 
                  onClick={() => { setTab("login"); setError(""); setSuccess(""); }}
                  style={{ flex: 1, background: "transparent", border: "none", borderBottom: tab === "login" ? "2px solid #FF5500" : "2px solid transparent", color: tab === "login" ? "#FF5500" : "var(--on-surface-variant)", padding: "12px 0", fontSize: "0.75rem", fontWeight: 800, cursor: "pointer", letterSpacing: "0.1em" }}
                >SIGN IN</button>
                <button 
                  onClick={() => { setTab("register"); setError(""); setSuccess(""); }}
                  style={{ flex: 1, background: "transparent", border: "none", borderBottom: tab === "register" ? "2px solid #FF5500" : "2px solid transparent", color: tab === "register" ? "#FF5500" : "var(--on-surface-variant)", padding: "12px 0", fontSize: "0.75rem", fontWeight: 800, cursor: "pointer", letterSpacing: "0.1em" }}
                >REGISTER</button>
              </div>

              {tab === "login" ? (
                <div>
                  <div style={{ marginBottom: 16 }}>
                    <div style={{ color: "#FF5500", fontSize: "0.6rem", fontWeight: 800, letterSpacing: "0.1em", marginBottom: 8, textTransform: "uppercase" }}>EMAIL / USERNAME</div>
                    <input ref={loginIdentifierRef} type="text" placeholder="Enter identification" style={{ width: "100%", background: "#000", border: "1px solid var(--outline-variant)", color: "var(--accent-white)", padding: "12px 16px", fontSize: "0.8rem", outline: "none", fontFamily: "var(--font-data)" }} />
                  </div>
                  <div style={{ marginBottom: 24 }}>
                    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 8 }}>
                      <div style={{ color: "#FF5500", fontSize: "0.6rem", fontWeight: 800, letterSpacing: "0.1em", textTransform: "uppercase" }}>PASSWORD</div>
                      <Link href="/auth/forgot-password" style={{ color: "var(--on-surface-variant)", fontSize: "0.55rem", textDecoration: "none" }}>FORGOT?</Link>
                    </div>
                    <div style={{ position: "relative" }}>
                      <input ref={loginPasswordRef} type={showPass ? "text" : "password"} placeholder="Enter access code" style={{ width: "100%", background: "#000", border: "1px solid var(--outline-variant)", color: "var(--accent-white)", padding: "12px 16px", fontSize: "0.8rem", outline: "none", fontFamily: "var(--font-data)" }} onKeyDown={e => e.key === "Enter" && handleLogin()} />
                      <button onClick={() => setShowPass(!showPass)} style={{ position: "absolute", right: 12, top: 12, background: "transparent", border: "none", color: "var(--on-surface-variant)", cursor: "pointer" }}>
                        {showPass ? <EyeOff size={16} /> : <Eye size={16} />}
                      </button>
                    </div>
                  </div>
                  <button onClick={handleLogin} disabled={loading} style={{ width: "100%", background: "#FF5500", color: "#000", border: "none", padding: "14px 0", fontSize: "0.85rem", fontWeight: 900, cursor: loading ? "not-allowed" : "pointer", letterSpacing: "0.05em" }}>
                    {loading ? "AUTHENTICATING..." : "INITIATE LINK"}
                  </button>
                </div>
              ) : (
                <div>
                  <div style={{ display: "flex", gap: 16, marginBottom: 16 }}>
                    <div style={{ flex: 1 }}>
                      <div style={{ color: "#FF5500", fontSize: "0.6rem", fontWeight: 800, letterSpacing: "0.1em", marginBottom: 8 }}>DISPLAY NAME</div>
                      <input ref={regNameRef} type="text" placeholder="e.g. Shadow" style={{ width: "100%", background: "#000", border: "1px solid var(--outline-variant)", color: "var(--accent-white)", padding: "12px 16px", fontSize: "0.8rem", outline: "none", fontFamily: "var(--font-data)" }} />
                    </div>
                    <div style={{ flex: 1 }}>
                      <div style={{ color: "#FF5500", fontSize: "0.6rem", fontWeight: 800, letterSpacing: "0.1em", marginBottom: 8 }}>GAMER TAG</div>
                      <input ref={regUsernameRef} type="text" placeholder="e.g. shadow_99" style={{ width: "100%", background: "#000", border: "1px solid var(--outline-variant)", color: "var(--accent-white)", padding: "12px 16px", fontSize: "0.8rem", outline: "none", fontFamily: "var(--font-data)" }} />
                    </div>
                  </div>
                  <div style={{ marginBottom: 16 }}>
                    <div style={{ color: "#FF5500", fontSize: "0.6rem", fontWeight: 800, letterSpacing: "0.1em", marginBottom: 8 }}>SECURE EMAIL</div>
                    <input ref={regEmailRef} type="email" placeholder="Enter identification" style={{ width: "100%", background: "#000", border: "1px solid var(--outline-variant)", color: "var(--accent-white)", padding: "12px 16px", fontSize: "0.8rem", outline: "none", fontFamily: "var(--font-data)" }} />
                  </div>
                  <div style={{ marginBottom: 24 }}>
                    <div style={{ color: "#FF5500", fontSize: "0.6rem", fontWeight: 800, letterSpacing: "0.1em", marginBottom: 8 }}>ACCESS CODE</div>
                    <div style={{ position: "relative" }}>
                      <input ref={regPasswordRef} type={showPass ? "text" : "password"} placeholder="Enter access code" style={{ width: "100%", background: "#000", border: "1px solid var(--outline-variant)", color: "var(--accent-white)", padding: "12px 16px", fontSize: "0.8rem", outline: "none", fontFamily: "var(--font-data)" }} onKeyDown={e => e.key === "Enter" && handleRegisterStep1()} />
                      <button onClick={() => setShowPass(!showPass)} style={{ position: "absolute", right: 12, top: 12, background: "transparent", border: "none", color: "var(--on-surface-variant)", cursor: "pointer" }}>
                        {showPass ? <EyeOff size={16} /> : <Eye size={16} />}
                      </button>
                    </div>
                  </div>
                  <button onClick={handleRegisterStep1} disabled={loading} style={{ width: "100%", background: "#FF5500", color: "#000", border: "none", padding: "14px 0", fontSize: "0.85rem", fontWeight: 900, cursor: loading ? "not-allowed" : "pointer", letterSpacing: "0.05em" }}>
                    {loading ? "PROCESSING..." : "REGISTER ACCOUNT"}
                  </button>
                </div>
              )}

              {/* OR Divider */}
              <div style={{ display: "flex", alignItems: "center", margin: "24px 0" }}>
                <div style={{ flex: 1, height: 1, background: "var(--outline-variant)" }} />
                <span style={{ padding: "0 12px", fontSize: "0.55rem", color: "var(--on-surface-variant)", fontWeight: 800 }}>OR</span>
                <div style={{ flex: 1, height: 1, background: "var(--outline-variant)" }} />
              </div>

              {/* Google Login */}
              <button onClick={handleGoogleLogin} disabled={loading} style={{ width: "100%", background: "transparent", border: "1px solid var(--accent-white)", color: "var(--accent-white)", padding: "14px 0", fontSize: "0.8rem", fontWeight: 800, cursor: loading ? "not-allowed" : "pointer", display: "flex", alignItems: "center", justifyContent: "center", gap: 8 }}>
                <span style={{ fontSize: "1rem" }}>→]</span> EXTERNAL AUTHORIZATION
              </button>
            </>
          )}

          {/* 2FA Verification View */}
          {require2FA && (
            <div style={{ textAlign: "center", padding: "16px 0" }}>
              <div style={{ color: "#FF5500", fontSize: "1rem", fontWeight: 800, letterSpacing: "0.1em", marginBottom: 16 }}>2FA REQUIRED</div>
              <p style={{ color: "var(--on-surface-variant)", fontSize: "0.75rem", marginBottom: 24 }}>Enter the authentication code generated by your app or sent to your email.</p>
              
              <div style={{ display: "flex", justifyContent: "center", marginBottom: 24 }}>
                <OTPInput length={6} onComplete={(code) => setTwoFactorCode(code)} />
              </div>
              
              <button onClick={handleVerify2FA} disabled={loading} style={{ width: "100%", background: "#FF5500", color: "#000", border: "none", padding: "14px 0", fontSize: "0.85rem", fontWeight: 900, cursor: loading ? "not-allowed" : "pointer", letterSpacing: "0.05em", marginBottom: 12 }}>
                {loading ? "VERIFYING..." : "CONFIRM CLEARANCE"}
              </button>
              
              <button onClick={() => { setRequire2FA(false); setUserId2FA(""); setError(""); setSuccess(""); }} style={{ background: "transparent", border: "none", color: "var(--on-surface-variant)", fontSize: "0.6rem", cursor: "pointer" }}>
                ← ABORT VERIFICATION
              </button>
            </div>
          )}

          {/* Registration OTP View */}
          {requireOtp && (
             <div style={{ textAlign: "center", padding: "16px 0" }}>
              <div style={{ color: "#FF5500", fontSize: "1rem", fontWeight: 800, letterSpacing: "0.1em", marginBottom: 16 }}>IDENTITY VERIFICATION</div>
              <p style={{ color: "var(--on-surface-variant)", fontSize: "0.75rem", marginBottom: 24 }}>Enter the 6-digit access code sent to your secure email terminal.</p>
              
              <div style={{ display: "flex", justifyContent: "center", marginBottom: 24 }}>
                <OTPInput length={6} onComplete={(code) => setOtpCode(code)} />
              </div>
              
              <button onClick={handleRegister} disabled={loading} style={{ width: "100%", background: "#FF5500", color: "#000", border: "none", padding: "14px 0", fontSize: "0.85rem", fontWeight: 900, cursor: loading ? "not-allowed" : "pointer", letterSpacing: "0.05em", marginBottom: 12 }}>
                {loading ? "VERIFYING..." : "COMPLETE LINK"}
              </button>
              
              <button onClick={() => { setRequireOtp(false); setError(""); setSuccess(""); }} style={{ background: "transparent", border: "none", color: "var(--on-surface-variant)", fontSize: "0.6rem", cursor: "pointer" }}>
                ← CHANGE IDENTIFICATION
              </button>
            </div>
          )}

        </div>
      </div>
    </div>
  );
}
`;

fs.writeFileSync(filePath, logicPart + newReturnJSX);
console.log('Successfully rewrote auth page JSX');
