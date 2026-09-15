"use client";
import { motion } from "motion/react";
import AppLayout from "@/components/layout/AppLayout";
import { Swords, Zap, Calendar, Users, MapPin, Shield, AlertCircle } from "lucide-react";
import { useState, useEffect } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { api } from "@/lib/api";
import { getUserId } from "@/lib/utils";

const labelStyle = { display: "block" as const, color: "var(--outline)", marginBottom: 8 };
const selectStyle = {
  width: "100%", background: "var(--surface-dim)", border: "1px solid var(--outline-variant)",
  borderRadius: 8, padding: "11px 14px", color: "var(--on-surface)",
  fontFamily: "var(--font-body)", fontSize: "0.875rem", outline: "none" as const,
};

export default function PostScrimPage() {
  const router = useRouter();
  const [form, setForm] = useState({
    game: "codm",
    team: "",
    tag: "",
    mode: "5v5 MP",
    region: "IN",
    avgKD: "",
    members: "",
    note: "",
    contact: "",
    scheduledAt: ""
  });
  const [error, setError] = useState("");
  const [submitted, setSubmitted] = useState(false);
  const [selectedLineup, setSelectedLineup] = useState<string[]>([]);
  const [clanRoster, setClanRoster] = useState<any[]>([]);
  const toggleLineup = (username: string) => setSelectedLineup(prev => prev.includes(username) ? prev.filter(x => x !== username) : [...prev, username]);

  const up = (k: string, v: string) => setForm(p => ({ ...p, [k]: v }));

  useEffect(() => {
    const stored = localStorage.getItem("user");
    if (stored) {
      try {
        const u = JSON.parse(stored);
        if (u.clan) {
          api.clans.getOne(getUserId(u.clan)).then(c => {
             if (c.data && c.data.clan && c.data.clan.members) {
                 setClanRoster(c.data.clan.members);
             }
          }).catch(e => console.log(e));
          setForm(p => ({
            ...p,
            team: u.clan.name || p.team,
            tag: u.clan.tag || p.tag
          }));
        }
      } catch (e) { }
    }
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");

    if (!form.team.trim()) {
      setError("Team Name is required.");
      return;
    }
    if (!form.tag.trim()) {
      setError("Team Tag is required (e.g. [AWF]).");
      return;
    }
    if (!form.scheduledAt) {
      setError("Scheduled Date & Time is required.");
      return;
    }
    if (!form.avgKD.trim() || isNaN(Number(form.avgKD)) || Number(form.avgKD) <= 0) {
      setError("Please enter a valid average K/D (must be greater than 0).");
      return;
    }
    if (selectedLineup.length < 5 || selectedLineup.length > 7) {
      setError("Squad Size must be exactly 5, 6, or 7 members. Please select members from the layout.");
      return;
    }
    if (!form.contact.trim()) {
      setError("Contact info or Discord/In-game name is required.");
      return;
    }

    const scheduledMs = new Date(form.scheduledAt).getTime();
    if (scheduledMs <= Date.now()) {
      setError("Scheduled time cannot be in the past or present. Select a future timing.");
      return;
    }

    try {
      const profile = await api.auth.getProfile();
      const clanId = getUserId(profile?.clan);
      if (!clanId) {
        setError("You must be in a clan to post a scrim request.");
        return;
      }
      await api.scrims.create({
        teamAId: clanId,
        mode: form.mode,
        region: form.region,
        scheduledAt: form.scheduledAt,
        game: form.game,
        avgKD: form.avgKD,
        members: selectedLineup.length, lineup: selectedLineup.join(", "),
        note: form.note,
        contact: form.contact
      });
      setSubmitted(true);
      setTimeout(() => router.push("/scrims"), 1500);
    } catch (err: any) {
      setError(err.message || "Failed to post scrim request.");
    }
  };

  if (submitted) {
    return (
      <AppLayout>
        <div style={{ maxWidth: 600 }}>
          <motion.div initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }} className="glass" style={{ padding: 48, textAlign: "center" }}>
            <div style={{ fontSize: "3.5rem", marginBottom: 20 }}>⚔️</div>
            <h2 className="headline-md" style={{ marginBottom: 8 }}>Scrim Request Posted!</h2>
            <p style={{ color: "var(--on-surface-variant)", marginBottom: 8 }}>
              Your team <span style={{ color: "var(--cyan-glow)", fontWeight: 700 }}>{form.team.toUpperCase()}</span> is now listed on the terminal.
            </p>
            <p style={{ color: "var(--outline)", fontSize: "0.8rem" }}>Redirecting you back to the Scrim Terminal...</p>
          </motion.div>
        </div>
      </AppLayout>
    );
  }

  return (
    <AppLayout>
      <div style={{ maxWidth: 640 }}>
        <div style={{ fontFamily: "var(--font-data)", fontSize: "0.7rem", color: "var(--outline)", marginBottom: 20, display: "flex", gap: 8 }}>
          <Link href="/scrims" style={{ color: "var(--outline)", textDecoration: "none" }}>Scrims</Link>
          <span>›</span><span style={{ color: "var(--on-surface-variant)" }}>Post Request</span>
        </div>

        <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} style={{ marginBottom: 28 }}>
          <h1 className="headline-lg" style={{ margin: 0, fontSize: "1.8rem" }}>
            <Swords size={26} color="var(--cyan-glow)" style={{ marginRight: 10, verticalAlign: "middle" }} />
            Post Scrim Request
          </h1>
          <p style={{ color: "var(--on-surface-variant)", marginTop: 6, fontSize: "0.875rem" }}>
            Advertise your squad and invite other teams to challenge you.
          </p>
        </motion.div>

        {error && (
          <div style={{ display: "flex", alignItems: "center", gap: 8, background: "rgba(239, 68, 68, 0.08)", border: "1px solid rgba(239, 68, 68, 0.2)", borderRadius: 8, padding: "12px 16px", marginBottom: 20, color: "#ef4444", fontSize: "0.85rem" }}>
            <AlertCircle size={16} />
            <span>{error}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="glass" style={{ padding: 28 }}>
          <div style={{ display: "flex", flexDirection: "column", gap: 20 }}>
            {/* Game Selection */}
            <div>
              <label className="label-caps" style={labelStyle}>Select Game *</label>
              <select value={form.game} onChange={e => up("game", e.target.value)} style={selectStyle}>
                <option value="codm">Call of Duty: Mobile (CODM)</option>
              </select>
            </div>

            {/* Team details */}
            <div style={{ display: "grid", gridTemplateColumns: "2fr 1fr", gap: 16 }}>
              <div>
                <label className="label-caps" style={labelStyle}>Team Name *</label>
                <input value={form.team} onChange={e => up("team", e.target.value)} placeholder="e.g. VORTEX GAMING" className="input-arena" />
              </div>
              <div>
                <label className="label-caps" style={labelStyle}>Team Tag *</label>
                <input value={form.tag} onChange={e => up("tag", e.target.value)} placeholder="e.g. VTX" className="input-arena" />
              </div>
            </div>

            {/* Mode & Region */}
            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 16 }}>
              <div>
                <label className="label-caps" style={labelStyle}>Game Mode *</label>
                <select value={form.mode} onChange={e => up("mode", e.target.value)} style={selectStyle}>
                  <option value="5v5 MP">5v5 Multiplayer</option>
                  <option value="BR Squad">BR Squad (4v4)</option>
                  <option value="BR Duo">BR Duo (2v2)</option>
                  <option value="BR Solo">BR Solo (1v1)</option>
                  <option value="1v1 MP">1v1 Duel</option>
                </select>
              </div>
              <div>
                <label className="label-caps" style={labelStyle}>Region *</label>
                <select value={form.region} onChange={e => up("region", e.target.value)} style={selectStyle}>
                  <option value="IN">India (IN)</option>
                  <option value="SEA">South-East Asia</option>
                  <option value="ME">Middle East</option>
                </select>
              </div>
            </div>

            {/* KD and Members */}
            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 16 }}>
              <div>
                <label className="label-caps" style={labelStyle}>Average Team K/D *</label>
                <input type="number" step="0.01" value={form.avgKD} onChange={e => up("avgKD", e.target.value)} placeholder="e.g. 2.45" className="input-arena" />
              </div>
              <div>
                <label className="label-caps" style={labelStyle}>Squad Size (Players) *</label>
                <input type="number" value={form.members} onChange={e => up("members", e.target.value)} placeholder="e.g. 5" className="input-arena" />
              </div>
            </div>

            {/* Scheduled Date & Time */}
            <div>
              <label className="label-caps" style={labelStyle}>Scheduled Date & Time *</label>
              <input
                type="datetime-local"
                value={form.scheduledAt}
                onChange={e => up("scheduledAt", e.target.value)}
                className="input-arena"
                style={{ width: "100%", outline: "none" }}
              />
            </div>

            {/* Contact details */}
            <div>
              <label className="label-caps" style={labelStyle}>In-Game Contact / DM Handle *</label>
              <input value={form.contact} onChange={e => up("contact", e.target.value)} placeholder="e.g. Discord: VortexLeader#1234 or IG Name" className="input-arena" />
            </div>

            {/* Short Note */}
            <div>
              <label className="label-caps" style={labelStyle}>Special Instructions / Note</label>
              <textarea rows={3} value={form.note} onChange={e => up("note", e.target.value)} placeholder="e.g. Available daily from 7 PM to 11 PM. No snipers." className="input-arena" style={{ resize: "vertical" }} />
            </div>

            {/* Buttons */}
            <div style={{ display: "flex", gap: 12, justifyContent: "flex-end", borderTop: "1px solid rgba(0,238,252,0.1)", paddingTop: 20 }}>
              <Link href="/scrims" className="btn-ghost btn-sm">Cancel</Link>
              <button type="submit" className="btn-primary"><Zap size={14} /> Post Scrim Request</button>
            </div>
          </div>
        </form>
      </div>
    </AppLayout>
  );
}
