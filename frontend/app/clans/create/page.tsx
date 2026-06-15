"use client";
import { motion } from "motion/react";
import AppLayout from "@/components/layout/AppLayout";
import { Shield, Zap, Users, MapPin } from "lucide-react";
import { useState, useEffect } from "react";
import Link from "next/link";
import { api } from "@/lib/api";

const REGIONS = ["IN", "IN-South", "IN-North", "IN-West", "IN-East", "SEA", "ME", "EU"];
const labelStyle = { display: "block" as const, color: "var(--outline)", marginBottom: 8 };

export default function CreateClanPage() {
  const [currentUser, setCurrentUser] = useState<any>(null);
  const [form, setForm] = useState({ name: "", tag: "", description: "", region: "IN" });
  const [submitted, setSubmitted] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    const stored = localStorage.getItem("user");
    if (stored) {
      try { setCurrentUser(JSON.parse(stored)); } catch {}
    }
    api.auth.getProfile().then(u => { if (u) setCurrentUser(u); }).catch(() => {});
  }, []);

  const user = currentUser;
  const hasClan = user && (
    (user.clan && Object.keys(user.clan).length > 0) ||
    user.role === "clan_leader"
  );

  const up = (k: string, v: string) => setForm(p => ({ ...p, [k]: v }));

  const handleCreateClan = async () => {
    if (!form.name || !form.tag) {
      setError("Clan Name and Tag are required.");
      return;
    }
    setLoading(true);
    setError("");
    try {
      await api.clans.create({
        name: form.name,
        tag: form.tag,
        description: form.description,
        region: form.region
      });
      // Fetch updated profile to sync local user role and status
      const freshUser = await api.auth.getProfile();
      if (freshUser) {
        setCurrentUser(freshUser);
        localStorage.setItem("user", JSON.stringify(freshUser));
      }
      setSubmitted(true);
    } catch (err: any) {
      setError(err.message || "Failed to create clan.");
    } finally {
      setLoading(false);
    }
  };

  if (hasClan) return (
    <AppLayout>
      <div style={{ maxWidth: 620 }}>
        <div style={{ fontFamily: "var(--font-data)", fontSize: "0.7rem", color: "var(--outline)", marginBottom: 20, display: "flex", gap: 8 }}>
          <Link href="/clans" style={{ color: "var(--outline)", textDecoration: "none" }}>Clans</Link>
          <span>›</span><span style={{ color: "var(--on-surface-variant)" }}>Create Clan</span>
        </div>

        <motion.div initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }} className="glass" style={{ padding: "40px 32px", textAlign: "center", border: "1px solid rgba(239, 68, 68, 0.2)", background: "rgba(239, 68, 68, 0.02)" }}>
          <div style={{ fontSize: "3rem", marginBottom: 16 }}>⚠️</div>
          <h2 className="headline-md" style={{ color: "#f87171", marginBottom: 12 }}>CLAN LIMIT REACHED</h2>
          <p style={{ color: "var(--on-surface-variant)", fontSize: "0.9rem", lineHeight: 1.6, marginBottom: 24 }}>
            You are already registered as a member or the leader of the clan <strong style={{ color: "var(--cyan-glow)" }}>{user.clan?.name || "SHADOW OPS"}</strong>.
            <br />
            In ARENA-X, each user is strictly limited to creating, leading, or joining **1 clan** at a time.
          </p>
          <p style={{ color: "var(--outline)", fontSize: "0.8rem", marginBottom: 28 }}>
            To host a new team, you must first disband or leave your current clan in your settings panel.
          </p>
          <div style={{ display: "flex", gap: 12, justifyContent: "center" }}>
            <Link href="/clans" className="btn-primary">Discover Clans</Link>
            {(() => {
              const clanId = typeof user.clan === "object" ? (user.clan?._id || user.clan?.id) : user.clan;
              return (
                <Link href={clanId ? `/clans/${clanId}` : "/clans"} className="btn-ghost">My Clan</Link>
              );
            })()}
          </div>
        </motion.div>
      </div>
    </AppLayout>
  );

  if (submitted) return (
    <AppLayout>
      <div style={{ maxWidth: 680 }}>
        <motion.div initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }} className="glass" style={{ padding: 48, textAlign: "center" }}>
          <div style={{ fontSize: "3.5rem", marginBottom: 20 }}>🛡️</div>
          <h2 className="headline-md" style={{ marginBottom: 8 }}>Clan Created!</h2>
          <p style={{ color: "var(--on-surface-variant)", marginBottom: 4 }}>
            <span style={{ fontFamily: "var(--font-headline)", fontWeight: 700, color: "var(--purple-glow)" }}>{form.name}</span>{" "}
            <span style={{ fontFamily: "var(--font-data)", color: "var(--cyan)" }}>{form.tag}</span>
          </p>
          <p style={{ color: "var(--outline)", fontSize: "0.8rem", marginBottom: 28 }}>
            Your clan is pending admin verification. You'll be notified once approved.
          </p>
          <div style={{ display: "flex", gap: 12, justifyContent: "center" }}>
            <Link href="/clans" className="btn-primary"><Shield size={14} /> View Clans</Link>
            <button className="btn-ghost btn-sm" onClick={() => setSubmitted(false)}>Create Another</button>
          </div>
        </motion.div>
      </div>
    </AppLayout>
  );

  return (
    <AppLayout>
      <div style={{ maxWidth: 620 }}>
        <div style={{ fontFamily: "var(--font-data)", fontSize: "0.7rem", color: "var(--outline)", marginBottom: 20, display: "flex", gap: 8 }}>
          <Link href="/clans" style={{ color: "var(--outline)", textDecoration: "none" }}>Clans</Link>
          <span>›</span><span style={{ color: "var(--on-surface-variant)" }}>Create Clan</span>
        </div>

        <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} style={{ marginBottom: 28 }}>
          <h1 className="headline-lg" style={{ margin: 0, fontSize: "1.8rem" }}>
            <Shield size={26} color="var(--purple-glow)" style={{ marginRight: 10, verticalAlign: "middle" }} />Create Clan
          </h1>
          <p style={{ color: "var(--on-surface-variant)", marginTop: 6, fontSize: "0.875rem" }}>
            Build your team. Recruit the best. Dominate the arena.
          </p>
        </motion.div>

        {/* Live preview */}
        {form.name && (
          <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} className="glass gradient-border" style={{ padding: "18px 22px", marginBottom: 24, position: "relative", overflow: "hidden" }}>
            <div className="bg-radial-purple" style={{ position: "absolute", inset: 0, opacity: 0.3 }} />
            <div style={{ position: "relative", zIndex: 1, display: "flex", alignItems: "center", gap: 14 }}>
              <div style={{ width: 52, height: 52, borderRadius: 12, background: "linear-gradient(135deg, #bc13fe, #00eefc)", display: "flex", alignItems: "center", justifyContent: "center", fontFamily: "var(--font-headline)", fontWeight: 900, fontSize: "1.1rem", color: "#fff" }}>
                {form.tag ? form.tag.replace(/[\[\]]/g, "").slice(0, 3) : "?"}
              </div>
              <div>
                <div style={{ fontFamily: "var(--font-data)", fontSize: "0.6rem", color: "var(--cyan)", letterSpacing: "0.1em", marginBottom: 4 }}>PREVIEW</div>
                <div style={{ fontFamily: "var(--font-headline)", fontWeight: 700, fontSize: "1rem" }}>
                  {form.name} <span style={{ fontFamily: "var(--font-data)", color: "var(--purple-glow)", fontSize: "0.8rem" }}>{form.tag}</span>
                </div>
              </div>
            </div>
          </motion.div>
        )}

        <div className="glass" style={{ padding: 28 }}>
          <div style={{ display: "flex", flexDirection: "column", gap: 22 }}>
            <div style={{ display: "grid", gridTemplateColumns: "2fr 1fr", gap: 16 }}>
              <div>
                <label className="label-caps" style={labelStyle}>Clan Name *</label>
                <input value={form.name} onChange={e => up("name", e.target.value)} placeholder="e.g. Shadow Ops" className="input-arena" maxLength={24} />
              </div>
              <div>
                <label className="label-caps" style={labelStyle}>Clan Tag *</label>
                <input value={form.tag} onChange={e => up("tag", e.target.value)} placeholder="e.g. [SHD]" className="input-arena" maxLength={6} />
                <div style={{ fontFamily: "var(--font-data)", fontSize: "0.6rem", color: "var(--outline)", marginTop: 4 }}>Max 6 chars, e.g. [SHD]</div>
              </div>
            </div>

            <div>
              <label className="label-caps" style={labelStyle}>Description</label>
              <textarea rows={3} value={form.description} onChange={e => up("description", e.target.value)} placeholder="What is your clan about? What makes you different?" className="input-arena" style={{ resize: "vertical" }} />
            </div>

            <div>
              <label className="label-caps" style={labelStyle}><MapPin size={12} style={{ verticalAlign: "middle", marginRight: 6 }} />Region</label>
              <div style={{ display: "flex", flexWrap: "wrap", gap: 6 }}>
                {REGIONS.map(r => (
                  <button key={r} onClick={() => up("region", r)} style={{
                    padding: "6px 14px", borderRadius: 99,
                    border: form.region === r ? "1px solid var(--purple)" : "1px solid rgba(255,255,255,0.08)",
                    background: form.region === r ? "rgba(188,19,254,0.15)" : "transparent",
                    color: form.region === r ? "var(--purple-glow)" : "var(--outline)",
                    fontFamily: "var(--font-data)", fontSize: "0.7rem", fontWeight: 600, cursor: "pointer", transition: "all 0.2s",
                  }}>{r}</button>
                ))}
              </div>
            </div>

            {/* Info notice */}
            <div className="glass" style={{ padding: "14px 18px", borderColor: "rgba(0,238,252,0.2)" }}>
              <div style={{ display: "flex", gap: 10, alignItems: "flex-start" }}>
                <Users size={16} color="var(--cyan)" style={{ flexShrink: 0, marginTop: 2 }} />
                <div style={{ fontSize: "0.8rem", color: "var(--on-surface-variant)", lineHeight: 1.6 }}>
                  As clan leader, you can manage members, set recruitment requirements, and represent your team in scrims and tournaments. Clans require admin verification before appearing publicly.
                </div>
              </div>
            </div>

            {error && (
              <div style={{ color: "#f87171", fontSize: "0.8rem", background: "rgba(239, 68, 68, 0.1)", padding: "10px 12px", borderRadius: 6, border: "1px solid rgba(239, 68, 68, 0.2)", width: "100%", boxSizing: "border-box" }}>
                {error}
              </div>
            )}

            <div style={{ display: "flex", gap: 12, justifyContent: "flex-end", borderTop: "1px solid rgba(188,19,254,0.1)", paddingTop: 20 }}>
              <Link href="/clans" className="btn-ghost btn-sm">Cancel</Link>
              <button className="btn-primary" onClick={handleCreateClan} disabled={loading}>
                {loading ? "Creating..." : <><Zap size={16} /> Create Clan</>}
              </button>
            </div>
          </div>
        </div>
      </div>
    </AppLayout>
  );
}
