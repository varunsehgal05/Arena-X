"use client";
import { motion, AnimatePresence } from "motion/react";
import AppLayout from "@/components/layout/AppLayout";
import { Trophy, Zap, Calendar, Users, MapPin, FileText, DollarSign, Tag, X, AlertCircle } from "lucide-react";
import { useState } from "react";
import Link from "next/link";
import { formatINR } from "@/lib/config";
import { api } from "@/lib/api";

const GAME_CONFIG: Record<string, { modes: string[]; maps: Record<string, string[]> }> = {
  "CODM": {
    modes: ["Hardpoint", "SND", "Control", "TDM", "Domination"],
    maps: {
      "Hardpoint": ["Nuketown", "Raid", "Standoff", "Crossfire", "Firing Range", "Summit"],
      "SND": ["Nuketown", "Raid", "Standoff", "Firing Range", "Meltdown"],
      "Control": ["Raid", "Standoff", "Firing Range"],
      "TDM": ["Nuketown", "Raid", "Standoff", "Crossfire", "Killhouse", "Rust"],
      "Domination": ["Nuketown", "Raid", "Standoff", "Firing Range", "Summit"]
    }
  },
  "Valorant": {
    modes: ["Spike Rush", "Unrated", "Competitive", "Deathmatch"],
    maps: {
      "Spike Rush": ["Bind", "Haven", "Split", "Ascent", "Icebox", "Breeze"],
      "Unrated": ["Bind", "Haven", "Split", "Ascent", "Icebox", "Breeze", "Fracture", "Pearl", "Lotus", "Sunset"],
      "Competitive": ["Bind", "Haven", "Split", "Ascent", "Icebox", "Breeze", "Fracture", "Pearl", "Lotus", "Sunset"],
      "Deathmatch": ["Bind", "Haven", "Split", "Ascent", "Icebox", "Breeze"]
    }
  },
  "BGMI": {
    modes: ["BR Squad", "BR Duo", "BR Solo", "4v4 TDM"],
    maps: {
      "BR Squad": ["Erangel", "Miramar", "Sanhok", "Vikendi", "Livik", "Karakin"],
      "BR Duo": ["Erangel", "Miramar", "Sanhok", "Vikendi", "Livik", "Karakin"],
      "BR Solo": ["Erangel", "Miramar", "Sanhok", "Vikendi", "Livik", "Karakin"],
      "4v4 TDM": ["Warehouse", "Hangar", "Ruins", "Inventory"]
    }
  },
  "Free Fire": {
    modes: ["BR Squad", "BR Solo", "Clash Squad"],
    maps: {
      "BR Squad": ["Bermuda", "Purgatory", "Kalahari", "Alpine"],
      "BR Solo": ["Bermuda", "Purgatory", "Kalahari", "Alpine"],
      "Clash Squad": ["Bermuda", "Kalahari"]
    }
  },
  "PUBG Mobile": {
    modes: ["BR Squad", "BR Duo", "BR Solo", "4v4 TDM"],
    maps: {
      "BR Squad": ["Erangel", "Miramar", "Sanhok", "Vikendi", "Livik", "Karakin"],
      "BR Duo": ["Erangel", "Miramar", "Sanhok", "Vikendi", "Livik", "Karakin"],
      "BR Solo": ["Erangel", "Miramar", "Sanhok", "Vikendi", "Livik", "Karakin"],
      "4v4 TDM": ["Warehouse", "Hangar", "Ruins", "Inventory"]
    }
  }
};

const labelStyle = { display: "block" as const, color: "var(--outline)", marginBottom: 8 };
const selectStyle = {
  width: "100%", background: "var(--surface-dim)", border: "1px solid var(--outline-variant)",
  borderRadius: 8, padding: "11px 14px", color: "var(--on-surface)",
  fontFamily: "var(--font-body)", fontSize: "0.875rem", outline: "none" as const,
};

export default function CreateTournamentPage() {
  const [selectedGame, setSelectedGame] = useState("CODM");
  const [form, setForm] = useState({
    title: "",
    mode: "",
    map: "",
    entryFee: "0",
    prizePool: "",
    maxTeams: "",
    startsAt: "",
    rules: "",
    tags: "",
    region: "IN"
  });
  const [error, setError] = useState("");
  const [submitted, setSubmitted] = useState(false);
  const [datePickerOpen, setDatePickerOpen] = useState(false);
  const [tempStartsAt, setTempStartsAt] = useState("");
  const [showEscrow, setShowEscrow] = useState(false);
  const [utrNumber, setUtrNumber] = useState("");
  const [paymentScreenshot, setPaymentScreenshot] = useState("");
  const [escrowError, setEscrowError] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [customMapName, setCustomMapName] = useState("");

  const up = (k: string, v: string) => setForm(p => ({ ...p, [k]: v }));

  const handleGameChange = (game: string) => {
    setSelectedGame(game);
    setForm(p => ({ ...p, mode: "", map: "" }));
    setError("");
  };

  const selectedModes = form.mode ? form.mode.split(", ").filter(Boolean) : [];
  const selectedMaps = form.map ? form.map.split(", ").filter(Boolean) : [];

  // Union map selection list from all chosen modes
  const availableMaps: string[] = [];
  selectedModes.forEach(m => {
    const mapsForMode = GAME_CONFIG[selectedGame]?.maps[m] || [];
    mapsForMode.forEach(mapName => {
      if (!availableMaps.includes(mapName)) {
        availableMaps.push(mapName);
      }
    });
  });
  if (!availableMaps.includes("Custom") && availableMaps.length > 0) availableMaps.push("Custom");

  const toggleMode = (m: string) => {
    let updated;
    if (selectedModes.includes(m)) {
      updated = selectedModes.filter(x => x !== m);
    } else {
      if (m === "TDM" || m === "4v4 TDM") {
        updated = [m];
      } else {
        updated = selectedModes.filter(x => x !== "TDM" && x !== "4v4 TDM");
        updated.push(m);
      }
    }
    up("mode", updated.join(", "));
    // Clear any maps that are no longer available under the new modes combination
    up("map", "");
  };

  const toggleMap = (m: string) => {
    let updated;
    if (selectedMaps.includes(m)) {
      updated = selectedMaps.filter(x => x !== m);
    } else {
      updated = [...selectedMaps, m];
    }
    up("map", updated.join(", "));
  };

  const handleSubmit = async (skipEscrowCheck: boolean = false) => {
    setError("");

    // Enforce all fields are filled/non-empty
    if (form.title.trim() === "") {
      setError("Tournament Title is required.");
      return;
    }
    if (selectedModes.length === 0) {
      setError("Please select at least one Game Mode.");
      return;
    }
    if (selectedMaps.length === 0) {
      setError("Please select at least one Map.");
      return;
    }
    if (form.entryFee.trim() === "") {
      setError("Entry Fee is required (enter 0 for Free).");
      return;
    }
    if (!form.prizePool.trim()) {
      setError("Prize Pool is required.");
      return;
    }
    if (!form.maxTeams.trim()) {
      setError("Max Teams limit is required.");
      return;
    }
    const maxT = Number(form.maxTeams);
    if (isNaN(maxT) || maxT < 2) {
      setError("Max teams must be at least 2.");
      return;
    }
    if (selectedModes.includes("TDM") || selectedModes.includes("4v4 TDM")) {
      if (maxT > 128) {
        setError("For TDM, maximum allowed teams/players is 128.");
        return;
      }
    } else {
      if (maxT > 64) {
        setError("Max teams cannot exceed 64 for team-based modes.");
        return;
      }
    }
    if (!form.startsAt.trim()) {
      setError("Start Date & Time is required.");
      return;
    }
    if (!form.rules.trim()) {
      setError("Rules & Description are required.");
      return;
    }
    if (!form.tags.trim()) {
      setError("Please provide at least one Tag.");
      return;
    }

    // Validate prize pool is 500 or more
    const prize = Number(form.prizePool);
    if (isNaN(prize) || prize < 500) {
      setError("Prize Pool must be at least ₹500 INR.");
      return;
    }

    // Validate date is not in the past
    const startMs = new Date(form.startsAt).getTime();
    if (startMs <= Date.now()) {
      setError("Start Date & Time cannot be in the past or present. Select a future timing.");
      return;
    }

    try {
      if (!skipEscrowCheck) {
        setShowEscrow(true);
        return;
      }

      setIsSubmitting(true);

      await api.tournaments.create({
        title: form.title,
        game: selectedGame,
        mode: form.mode,
        map: form.map.includes("Custom") && customMapName ? form.map.replace("Custom", customMapName) : form.map,
        entryFee: Number(form.entryFee),
        prizePool: prize,
        maxTeams: Number(form.maxTeams),
        startsAt: form.startsAt,
        rules: form.rules,
        tags: form.tags,
        region: form.region,
        paymentUtr: utrNumber,
        paymentScreenshot
      });
    } catch (err: any) {
      setError(err.message || "Failed to create tournament.");
      return;
    } finally {
      setIsSubmitting(false);
    }

    setSubmitted(true);
    setShowEscrow(false);
  };

  const handleEscrowSubmit = () => {
    if (!utrNumber.trim() || utrNumber.length < 12) {
      setEscrowError("Please enter a valid 12-digit UTR transaction ID.");
      return;
    }
    if (!paymentScreenshot) {
      setEscrowError("Please upload a screenshot of your successful UPI payment.");
      return;
    }
    setEscrowError("");
    handleSubmit(true);
  }

  if (submitted) return (
    <AppLayout>
      <div style={{ maxWidth: 680 }}>
        <motion.div initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }} className="glass" style={{ padding: 48, textAlign: "center" }}>
          <div style={{ fontSize: "3.5rem", marginBottom: 20 }}>⏳</div>
          <h2 className="headline-md" style={{ marginBottom: 8 }}>Verification Requested!</h2>
          <p style={{ color: "var(--on-surface-variant)", marginBottom: 16 }}>
            Your tournament <span style={{ fontFamily: "var(--font-headline)", fontWeight: 700, color: "var(--purple-glow)" }}>{form.title}</span> and Prize Pool Deposit have been submitted to the Admin Panel.
          </p>
          <div className="glass" style={{ padding: 16, marginBottom: 28, background: "rgba(0, 238, 252, 0.02)", borderColor: "rgba(0, 238, 252, 0.2)" }}>
            <p style={{ margin: 0, fontSize: "0.85rem", color: "var(--cyan-glow)", fontWeight: 600 }}>
              ⏰ Escrow Approval Pending
            </p>
            <p style={{ margin: "6px 0 0", fontSize: "0.8rem", color: "var(--outline)" }}>
              Administrators will review your UTR Transaction [{utrNumber}] and automatically approve your tournament on the public dashboard once the Escrow deposit is verified.
            </p>
          </div>
          <div style={{ display: "flex", gap: 12, justifyContent: "center" }}>
            <Link href="/requests" className="btn-primary"><Trophy size={14} /> My Requests Hub</Link>
            <button className="btn-ghost btn-sm" onClick={() => {
              setForm({ title: "", mode: "", map: "", entryFee: "0", prizePool: "", maxTeams: "", startsAt: "", rules: "", tags: "", region: "IN" });
              setSubmitted(false);
              setUtrNumber("");
            }}>Create Another</button>
          </div>
        </motion.div>
      </div>


    </AppLayout>
  );

  return (
    <AppLayout>
      <div style={{ maxWidth: 720 }}>
        <div style={{ fontFamily: "var(--font-data)", fontSize: "0.7rem", color: "var(--outline)", marginBottom: 20, display: "flex", gap: 8 }}>
          <Link href="/tournaments" style={{ color: "var(--outline)", textDecoration: "none" }}>Tournaments</Link>
          <span>›</span><span style={{ color: "var(--on-surface-variant)" }}>Host Tournament</span>
        </div>

        <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} style={{ marginBottom: 28 }}>
          <h1 className="headline-lg" style={{ margin: 0, fontSize: "1.8rem" }}>
            <Trophy size={26} color="var(--purple-glow)" style={{ marginRight: 10, verticalAlign: "middle" }} />Host Tournament
          </h1>
          <p style={{ color: "var(--on-surface-variant)", marginTop: 6, fontSize: "0.875rem" }}>Set up your tournament, define rules, and let players join.</p>
        </motion.div>

        {error && (
          <div style={{ display: "flex", alignItems: "center", gap: 8, background: "rgba(239, 68, 68, 0.08)", border: "1px solid rgba(239, 68, 68, 0.2)", borderRadius: 8, padding: "12px 16px", marginBottom: 20, color: "#ef4444", fontSize: "0.85rem" }}>
            <AlertCircle size={16} />
            <span>{error}</span>
          </div>
        )}

        {form.title && (
          <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} className="glass gradient-border" style={{ padding: "20px 24px", marginBottom: 24, position: "relative", overflow: "hidden" }}>
            <div className="bg-radial-purple" style={{ position: "absolute", inset: 0, opacity: 0.3 }} />
            <div style={{ position: "relative", zIndex: 1 }}>
              <div style={{ fontFamily: "var(--font-data)", fontSize: "0.6rem", color: "var(--cyan)", letterSpacing: "0.1em", marginBottom: 6 }}>LIVE PREVIEW</div>
              <div style={{ fontFamily: "var(--font-headline)", fontWeight: 700, fontSize: "1.1rem", marginBottom: 8 }}>{form.title}</div>
              <div style={{ display: "flex", gap: 8, flexWrap: "wrap", marginBottom: 6 }}>
                <span className="badge-cyan">{selectedGame}</span>
                {form.mode && <span className="badge-purple">{form.mode}</span>}
                {form.prizePool && <span className="badge-cyan">Prize: {formatINR(Number(form.prizePool))}</span>}
                {form.entryFee && <span className="badge-purple">Entry: {Number(form.entryFee) === 0 ? "FREE" : formatINR(Number(form.entryFee))}</span>}
                {form.maxTeams && <span className="badge-cyan">0/{form.maxTeams} slots</span>}
              </div>
              {form.map && (
                <div style={{ fontSize: "0.75rem", color: "var(--outline)", marginTop: 4 }}>
                  <strong>Maps:</strong> {form.map}
                </div>
              )}
            </div>
          </motion.div>
        )}

        <div className="glass" style={{ padding: 28 }}>
          <div style={{ display: "flex", flexDirection: "column", gap: 22 }}>
            {/* Title */}
            <div>
              <label className="label-caps" style={labelStyle}>Tournament Title *</label>
              <input value={form.title} onChange={e => up("title", e.target.value)} placeholder="e.g. CODM Squad Cup — Season 7" className="input-arena" />
            </div>

            {/* Game Selector */}
            <div>
              <label className="label-caps" style={labelStyle}>Select Game *</label>
              <div style={{ display: "flex", flexWrap: "wrap", gap: 8 }}>
                {Object.keys(GAME_CONFIG).filter(g => g === "CODM").map(gameName => (
                  <button
                    key={gameName}
                    type="button"
                    onClick={() => handleGameChange(gameName)}
                    style={{
                      padding: "8px 16px",
                      borderRadius: 8,
                      border: selectedGame === gameName ? "1px solid var(--cyan)" : "1px solid rgba(255,255,255,0.08)",
                      background: selectedGame === gameName ? "rgba(0,238,252,0.15)" : "transparent",
                      color: selectedGame === gameName ? "var(--cyan-glow)" : "var(--outline)",
                      fontFamily: "var(--font-headline)",
                      fontSize: "0.8rem",
                      fontWeight: 600,
                      cursor: "pointer",
                      transition: "all 0.2s",
                    }}
                  >
                    {gameName}
                  </button>
                ))}
              </div>
            </div>

            {/* Mode & Map Multi-Select */}
            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 16 }}>
              <div>
                <label className="label-caps" style={labelStyle}>Game Modes (Select multiple) *</label>
                <div style={{
                  display: "flex",
                  flexDirection: "column",
                  gap: 6,
                  maxHeight: 150,
                  overflowY: "auto",
                  background: "var(--surface-dim)",
                  padding: 12,
                  borderRadius: 8,
                  border: "1px solid var(--outline-variant)"
                }}>
                  {GAME_CONFIG[selectedGame].modes.map(m => {
                    const isChecked = selectedModes.includes(m);
                    return (
                      <label
                        key={m}
                        style={{
                          display: "flex",
                          alignItems: "center",
                          gap: 8,
                          cursor: "pointer",
                          fontSize: "0.8rem",
                          color: isChecked ? "var(--purple-glow)" : "var(--on-surface-variant)",
                          padding: "4px 0"
                        }}
                      >
                        <input
                          type="checkbox"
                          checked={isChecked}
                          onChange={() => toggleMode(m)}
                          style={{ accentColor: "var(--purple)", width: 14, height: 14 }}
                        />
                        {m}
                      </label>
                    );
                  })}
                </div>
              </div>

              <div>
                <label className="label-caps" style={labelStyle}>Select Maps *</label>
                {selectedModes.length === 0 ? (
                  <div style={{
                    padding: "11px 14px",
                    borderRadius: 8,
                    background: "rgba(255,255,255,0.02)",
                    color: "var(--outline)",
                    fontSize: "0.8rem",
                    border: "1px dashed rgba(255,255,255,0.1)"
                  }}>
                    Select a game mode first
                  </div>
                ) : (
                  <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
                    <div style={{
                      display: "flex",
                      flexWrap: "wrap",
                      gap: 6,
                      minHeight: 40,
                      padding: "8px 10px",
                      border: "1px solid var(--outline-variant)",
                      borderRadius: 8,
                      background: "var(--surface-dim)"
                    }}>
                      {selectedMaps.length === 0 ? (
                        <span style={{ color: "var(--outline)", fontSize: "0.75rem" }}>Check maps below...</span>
                      ) : (
                        selectedMaps.map(m => (
                          <span
                            key={m}
                            className="badge-cyan"
                            style={{
                              display: "inline-flex",
                              alignItems: "center",
                              gap: 4,
                              padding: "2px 6px",
                              fontSize: "0.7rem",
                            }}
                          >
                            {m === "Custom" ? (customMapName || "Custom") : m}
                            <button
                              type="button"
                              onClick={() => toggleMap(m)}
                              style={{
                                background: "transparent",
                                border: "none",
                                color: "var(--cyan)",
                                cursor: "pointer",
                                padding: 0,
                                fontWeight: "bold",
                                fontSize: "0.8rem"
                              }}
                            >
                              ×
                            </button>
                          </span>
                        ))
                      )}
                    </div>

                    <div style={{
                      display: "grid",
                      gridTemplateColumns: "1fr 1fr",
                      gap: 6,
                      maxHeight: 100,
                      overflowY: "auto",
                      background: "rgba(255,255,255,0.02)",
                      padding: 10,
                      borderRadius: 8,
                      border: "1px solid rgba(255,255,255,0.05)"
                    }}>
                      {availableMaps.map(m => {
                        const isChecked = selectedMaps.includes(m);
                        return (
                          <label
                            key={m}
                            style={{
                              display: "flex",
                              alignItems: "center",
                              gap: 8,
                              cursor: "pointer",
                              fontSize: "0.8rem",
                              color: isChecked ? "var(--cyan-glow)" : "var(--on-surface-variant)"
                            }}
                          >
                            <input
                              type="checkbox"
                              checked={isChecked}
                              onChange={() => toggleMap(m)}
                              style={{ accentColor: "var(--cyan)" }}
                            />
                            {m}
                          </label>
                        );
                      })}
                    </div>
                    {selectedMaps.includes("Custom") && (
                      <div style={{ marginTop: 8 }}>
                        <input
                          type="text"
                          placeholder="Type custom map name..."
                          value={customMapName}
                          onChange={e => setCustomMapName(e.target.value)}
                          className="input-arena"
                          style={{ width: "100%", padding: "8px 12px", border: "1px solid var(--outline-variant)", borderRadius: 6, background: "rgba(255,255,255,0.02)", color: "var(--on-surface)", fontSize: "0.8rem", height: 38 }}
                        />
                      </div>
                    )}
                  </div>
                )}
              </div>
            </div>

            {/* Prize pool, Entry fee, Max teams */}
            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: 16 }}>
              <div>
                <label className="label-caps" style={labelStyle}>Prize Pool (₹) *</label>
                <input type="number" value={form.prizePool} onChange={e => up("prizePool", e.target.value)} placeholder="Min ₹500" className="input-arena input-field" />
                {form.prizePool !== "" && !isNaN(Number(form.prizePool)) && Number(form.prizePool) < 500 && (
                  <div style={{ marginTop: 6, fontSize: "0.75rem", color: "#f87171", display: "flex", alignItems: "center", gap: 4, background: "rgba(248,113,113,0.1)", padding: "4px 8px", borderRadius: 6, border: "1px solid rgba(248,113,113,0.3)" }}>
                    ⚠️ Prize pool must be at least ₹500 INR.
                  </div>
                )}
              </div>
              <div>
                <label className="label-caps" style={labelStyle}>Entry Fee (₹) *</label>
                <input type="number" value="0" disabled title="Entry fees are temporarily paused." className="input-arena" style={{ opacity: 0.5, cursor: "not-allowed" }} />
              </div>
              <div>
                <label className="label-caps" style={labelStyle}>Max Teams Limit *
                  <span style={{ textTransform: "none", color: "var(--cyan)", fontSize: "0.7rem", marginLeft: 4 }}>(Max: 64 | TDM: 128)</span></label>
                <input
                  type="number"
                  value={form.maxTeams}
                  onChange={e => {
                    const rawText = e.target.value;
                    if (rawText === "") return up("maxTeams", "");
                    let val = parseInt(rawText, 10);
                    if (isNaN(val) || val < 0) val = 0;
                    const limit = selectedModes.includes("TDM") ? 128 : 64;
                    if (val > limit) val = limit;
                    up("maxTeams", val.toString());
                  }}
                  placeholder="e.g. 32"
                  className="input-arena"
                />
              </div>
            </div>

            {/* Date & Region */}
            <div style={{ display: "grid", gridTemplateColumns: "2fr 1fr", gap: 16 }}>
              <div>
                <label className="label-caps" style={labelStyle}>Start Date & Time (Future Only) *</label>
                <button
                  type="button"
                  onClick={() => {
                    setTempStartsAt(form.startsAt || new Date(Date.now() + 86400000).toISOString().slice(0, 16));
                    setDatePickerOpen(true);
                  }}
                  className="input-arena"
                  style={{
                    width: "100%",
                    textAlign: "left",
                    background: "var(--surface-dim)",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "space-between",
                    cursor: "pointer",
                    height: 44,
                  }}
                >
                  <span style={{ color: form.startsAt ? "var(--on-surface)" : "var(--outline)" }}>
                    {form.startsAt
                      ? new Date(form.startsAt).toLocaleString("en-IN", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" })
                      : "Choose future date & time..."
                    }
                  </span>
                  <Calendar size={16} color="var(--outline)" />
                </button>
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

            {/* Description & Rules */}
            <div>
              <label className="label-caps" style={labelStyle}>Rules & Description *</label>
              <textarea rows={4} value={form.rules} onChange={e => up("rules", e.target.value)} placeholder="Standard rules apply. No cheats. Screenshot proof required..." className="input-arena" style={{ resize: "vertical" }} />
            </div>

            {/* Tags */}
            <div>
              <label className="label-caps" style={labelStyle}>Tags (comma separated) *</label>
              <input value={form.tags} onChange={e => up("tags", e.target.value)} placeholder="e.g. squad, 5v5, competitive" className="input-arena" />
            </div>

            {/* Buttons */}
            <div style={{ display: "flex", gap: 12, justifyContent: "flex-end", borderTop: "1px solid rgba(188,19,254,0.1)", paddingTop: 20 }}>
              <Link href="/tournaments" className="btn-ghost btn-sm">Cancel</Link>
              <button type="button" className="btn-primary" onClick={handleSubmit}><Zap size={16} /> Request Hosting</button>
            </div>
          </div>
        </div>
      </div>

      {/* custom date-time picker popover modal */}
      {datePickerOpen && (
        <div style={{
          position: "fixed",
          inset: 0,
          background: "rgba(0,0,0,0.6)",
          backdropFilter: "blur(4px)",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          zIndex: 9999,
        }}>
          <motion.div
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            className="glass gradient-border"
            style={{
              width: "90%",
              maxWidth: 360,
              padding: 24,
              textAlign: "center",
            }}
          >
            <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 16, justifyContent: "center" }}>
              <Calendar size={20} color="var(--cyan)" />
              <h3 className="headline-md" style={{ fontSize: "1.1rem", margin: 0 }}>Select Start Date</h3>
            </div>
            <p style={{ color: "var(--outline)", fontSize: "0.8rem", marginBottom: 16 }}>Set when matches start. Players register until this date.</p>
            <div style={{ marginBottom: 20 }}>
              <input
                type="datetime-local"
                value={tempStartsAt}
                onChange={e => setTempStartsAt(e.target.value)}
                className="input-arena input-field"
                style={{
                  colorScheme: "dark",
                  width: "100%",
                  textAlign: "center",
                  fontSize: "1rem",
                  padding: 12,
                  color: "#ffffff"
                }}
              />
            </div>
            <div style={{ display: "flex", gap: 10, justifyContent: "center" }}>
              <button
                type="button"
                className="btn-ghost btn-sm"
                onClick={() => setDatePickerOpen(false)}
              >
                Cancel
              </button>
              <button
                type="button"
                className="btn-primary btn-sm"
                style={{ background: "var(--cyan-glow)", color: "#000", fontWeight: "bold" }}
                onClick={() => {
                  up("startsAt", tempStartsAt);
                  setDatePickerOpen(false);
                }}
              >
                Done, OK!
              </button>
            </div>
          </motion.div>
        </div>
      )}

      {/* Escrow ModalOverlay */}
      <AnimatePresence>
        {showEscrow && (
          <div style={{ position: "fixed", inset: 0, zIndex: 1000, display: "flex", alignItems: "center", justifyContent: "center", background: "rgba(0,0,0,0.8)", backdropFilter: "blur(5px)" }}>
            <motion.div initial={{ opacity: 0, scale: 0.9 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.9 }} className="glass" style={{ width: "90%", maxWidth: 460, padding: 32, background: "rgba(30, 20, 45, 0.95)", border: "1px solid var(--purple-glow)", borderRadius: 16 }}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 20 }}>
                <h3 className="headline-md" style={{ color: "#fff", fontSize: "1.2rem", margin: 0, display: "flex", alignItems: "center", gap: 8 }}>
                  <DollarSign size={20} color="var(--purple-glow)" /> Escrow Deposit
                </h3>
                <button onClick={() => setShowEscrow(false)} style={{ background: "transparent", border: "none", color: "var(--outline)", cursor: "pointer" }}><X size={20} /></button>
              </div>

              <div style={{ marginBottom: 24, textAlign: "center" }}>
                <p style={{ color: "var(--on-surface-variant)", fontSize: "0.85rem", marginBottom: 16 }}>
                  To prevent fraud, organizers must deposit the tournament prize pool into the official Arena-X Escrow before publication.
                </p>
                <div style={{ background: "#fff", padding: 16, borderRadius: 12, display: "inline-block", marginBottom: 12 }}>
                  <img
                    src={`https://api.qrserver.com/v1/create-qr-code/?size=150x150&data=upi://pay?pa=arenax@upi&pn=ArenaX&am=${form.prizePool}`}
                    alt="UPI QR Code"
                    style={{ width: 150, height: 150 }}
                  />
                </div>
                <p style={{ color: "#fff", fontWeight: 700, fontSize: "1.4rem" }}>₹{(Number(form.prizePool)).toLocaleString()}</p>
                <p style={{ color: "var(--cyan-glow)", fontSize: "0.8rem", fontFamily: "var(--font-data)", marginTop: 4 }}>UPI ID: arenax@upi</p>
              </div>

              {escrowError && (
                <div style={{ background: "rgba(239, 68, 68, 0.1)", border: "1px solid rgba(239, 68, 68, 0.3)", padding: 12, borderRadius: 8, color: "#f87171", fontSize: "0.8rem", marginBottom: 16, display: "flex", alignItems: "center", gap: 8 }}>
                  <AlertCircle size={14} /> {escrowError}
                </div>
              )}

              <div style={{ marginBottom: 16 }}>
                <label style={labelStyle}>Payment Screenshot Proof</label>
                <div style={{
                  width: "100%", background: "rgba(255,255,255,0.05)", border: escrowError && !paymentScreenshot ? "1px solid #f87171" : "1px dashed rgba(188,19,254,0.3)",
                  borderRadius: 8, padding: 16, textAlign: "center", cursor: "pointer", position: "relative"
                }}>
                  <input
                    type="file" accept="image/*"
                    onChange={e => {
                      const f = e.target.files?.[0];
                      if (f) {
                        if (f.size > 5 * 1024 * 1024) return setEscrowError("Screenshot must be under 5MB.");
                        const r = new FileReader();
                        r.onload = () => setPaymentScreenshot(r.result as string);
                        r.readAsDataURL(f);
                      }
                    }}
                    style={{ position: "absolute", top: 0, left: 0, width: "100%", height: "100%", opacity: 0, cursor: "pointer" }}
                  />
                  {paymentScreenshot ? (
                    <div style={{ color: "var(--purple-glow)", fontSize: "0.85rem", fontWeight: 600 }}>Screenshot Attached ✓</div>
                  ) : (
                    <div style={{ color: "var(--outline)", fontSize: "0.85rem" }}>Upload Receipt Screenshot</div>
                  )}
                </div>
              </div>

              <div style={{ marginBottom: 24 }}>
                <label style={labelStyle}>12-Digit UTR Number</label>
                <input
                  type="text"
                  placeholder="e.g. 301294857211"
                  value={utrNumber}
                  onChange={e => setUtrNumber(e.target.value)}
                  style={{ ...selectStyle, border: escrowError ? "1px solid #f87171" : "1px solid var(--outline-variant)" }}
                  maxLength={12}
                />
              </div>

              <button className="btn-primary" style={{ width: "100%", opacity: isSubmitting ? 0.7 : 1, display: "flex", justifyContent: "center", gap: 8 }} onClick={handleEscrowSubmit} disabled={isSubmitting}>
                {isSubmitting ? "Verifying..." : "Confirm Escrow Deposit"}
              </button>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </AppLayout>
  );
}
