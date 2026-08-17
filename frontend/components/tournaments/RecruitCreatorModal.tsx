"use client";
import { useState, useEffect } from "react";
import { motion, AnimatePresence } from "motion/react";
import { Search, Star, DollarSign, X, CheckCircle2, ChevronRight, User, AlertCircle } from "lucide-react";
import { api } from "@/lib/api";

interface RecruitCreatorModalProps {
  isOpen: boolean;
  onClose: () => void;
  tournamentId: string;
}

export default function RecruitCreatorModal({ isOpen, onClose, tournamentId }: RecruitCreatorModalProps) {
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<any[]>([]);
  const [loadingSearch, setLoadingSearch] = useState(false);
  
  const [selectedCreator, setSelectedCreator] = useState<any | null>(null);
  const [amount, setAmount] = useState<string>("");
  const [message, setMessage] = useState<string>("");
  const [clanData, setClanData] = useState<any | null>(null);
  const [selectedLineupId, setSelectedLineupId] = useState<string>("");
  
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState(false);

  useEffect(() => {
    if (isOpen) {
      // Fetch user's clan to get lineups
      api.auth.getProfile().then(user => {
        if (user?.clan) {
          api.clans.getById(user.clan).then(res => {
            if (res.data) {
              setClanData(res.data);
              if (res.data.lineups && res.data.lineups.length > 0) {
                setSelectedLineupId(res.data.lineups[0]._id || res.data.lineups[0].id);
              }
            }
          }).catch(console.error);
        }
      });
    } else {
      // Reset state on close
      setQuery("");
      setResults([]);
      setSelectedCreator(null);
      setAmount("");
      setMessage("");
      setError("");
      setSuccess(false);
    }
  }, [isOpen]);

  useEffect(() => {
    if (!query.trim()) {
      setResults([]);
      return;
    }
    const timer = setTimeout(async () => {
      setLoadingSearch(true);
      try {
        const data = await api.search.query(query, "creator");
        setResults(data || []);
      } catch {
        setResults([]);
      } finally {
        setLoadingSearch(false);
      }
    }, 300);
    return () => clearTimeout(timer);
  }, [query]);

  const handleSubmit = async () => {
    setError("");
    if (!selectedCreator) {
      setError("Please select a content creator to recruit.");
      return;
    }
    if (!amount || isNaN(Number(amount)) || Number(amount) <= 0) {
      setError("Please enter a valid offer amount.");
      return;
    }
    if (!selectedLineupId) {
      setError("Please select a lineup for the creator to join.");
      return;
    }

    setIsSubmitting(true);
    try {
      await api.creatorOffers.create({
        creatorId: selectedCreator.id || selectedCreator._id,
        tournamentId,
        lineupId: selectedLineupId,
        amount: Number(amount),
        message: message.trim()
      });
      setSuccess(true);
      setTimeout(() => {
        onClose();
      }, 2000);
    } catch (err: any) {
      setError(err.message || "Failed to send paid offer.");
    } finally {
      setIsSubmitting(false);
    }
  };

  if (!isOpen) return null;

  return (
    <div style={{
      position: "fixed", inset: 0, zIndex: 9999,
      background: "rgba(10,12,12,0.85)", backdropFilter: "blur(20px)",
      display: "flex", alignItems: "center", justifyContent: "center", padding: 20
    }}>
      <motion.div
        initial={{ opacity: 0, scale: 0.95 }}
        animate={{ opacity: 1, scale: 1 }}
        exit={{ opacity: 0, scale: 0.95 }}
        className="glass gradient-border"
        style={{ width: "100%", maxWidth: 500, padding: 24, position: "relative", maxHeight: "90vh", overflowY: "auto" }}
      >
        <button onClick={onClose} style={{ position: "absolute", top: 20, right: 20, background: "none", border: "none", color: "var(--outline)", cursor: "pointer" }}>
          <X size={20} />
        </button>

        <h2 className="headline-md" style={{ fontSize: "1.25rem", marginBottom: 8, color: "var(--cyan-glow)" }}>
          Recruit Content Creator
        </h2>
        <p style={{ fontSize: "0.85rem", color: "var(--on-surface-variant)", marginBottom: 24 }}>
          Offer a verified Content Creator a paid incentive to join your tournament lineup!
        </p>

        {success ? (
          <div style={{ textAlign: "center", padding: "40px 0" }}>
            <motion.div initial={{ scale: 0 }} animate={{ scale: 1 }} style={{ width: 64, height: 64, background: "rgba(74,222,128,0.1)", borderRadius: "50%", display: "flex", alignItems: "center", justifyContent: "center", margin: "0 auto 16px" }}>
              <CheckCircle2 size={32} color="#4ade80" />
            </motion.div>
            <h3 style={{ margin: "0 0 8px", color: "#4ade80", fontSize: "1.2rem", fontWeight: 700 }}>Offer Sent!</h3>
            <p style={{ margin: 0, color: "var(--outline)", fontSize: "0.85rem" }}>
              The creator has been notified. If accepted, the funds will be transferred and they will be added to your lineup.
            </p>
          </div>
        ) : (
          <div style={{ display: "flex", flexDirection: "column", gap: 20 }}>
            {/* Search Creators */}
            {!selectedCreator && (
              <div>
                <label style={{ display: "block", fontSize: "0.75rem", color: "var(--outline)", fontFamily: "var(--font-data)", marginBottom: 8 }}>
                  SEARCH CREATORS
                </label>
                <div style={{ position: "relative" }}>
                  <input
                    value={query}
                    onChange={(e) => setQuery(e.target.value)}
                    placeholder="Search by name or username..."
                    style={{
                      width: "100%", background: "rgba(255,255,255,0.03)", border: "1px solid rgba(255,255,255,0.1)",
                      padding: "12px 12px 12px 40px", borderRadius: 8, color: "#fff", outline: "none",
                      fontFamily: "var(--font-body)"
                    }}
                  />
                  <Search size={16} color="var(--outline)" style={{ position: "absolute", left: 14, top: 14 }} />
                </div>
                
                {query.trim() && (
                  <div style={{ marginTop: 12, display: "flex", flexDirection: "column", gap: 8, maxHeight: 200, overflowY: "auto" }}>
                    {loadingSearch ? (
                      <div style={{ padding: 12, textAlign: "center", color: "var(--outline)", fontSize: "0.85rem" }}>Searching...</div>
                    ) : results.length > 0 ? (
                      results.map(creator => (
                        <div key={creator.id} onClick={() => setSelectedCreator(creator)} style={{
                          display: "flex", alignItems: "center", gap: 12, padding: 12, background: "rgba(255,255,255,0.02)",
                          border: "1px solid rgba(255,255,255,0.05)", borderRadius: 8, cursor: "pointer"
                        }} className="glass-hover">
                          <img src={creator.avatar || `https://api.dicebear.com/7.x/initials/svg?seed=${encodeURIComponent(creator.name)}&background=9146ff&color=fff`} alt={creator.name} style={{ width: 40, height: 40, borderRadius: "50%", objectFit: "cover" }} />
                          <div style={{ flex: 1 }}>
                            <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
                              <h4 style={{ margin: 0, fontSize: "0.95rem", color: "#fff", fontWeight: 600 }}>{creator.name}</h4>
                              <Star size={10} fill="#9146ff" color="#9146ff" />
                            </div>
                            <span style={{ fontSize: "0.7rem", color: "var(--outline)", fontFamily: "var(--font-data)" }}>@{creator.username}</span>
                          </div>
                        </div>
                      ))
                    ) : (
                      <div style={{ padding: 12, textAlign: "center", color: "var(--outline)", fontSize: "0.85rem" }}>No creators found.</div>
                    )}
                  </div>
                )}
              </div>
            )}

            {/* Selected Creator & Offer Details */}
            {selectedCreator && (
              <>
                <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", background: "rgba(145,70,255,0.1)", border: "1px solid rgba(145,70,255,0.3)", padding: 16, borderRadius: 8 }}>
                  <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
                    <img src={selectedCreator.avatar || `https://api.dicebear.com/7.x/initials/svg?seed=${encodeURIComponent(selectedCreator.name)}&background=9146ff&color=fff`} alt={selectedCreator.name} style={{ width: 48, height: 48, borderRadius: "50%", objectFit: "cover" }} />
                    <div>
                      <h4 style={{ margin: 0, fontSize: "1rem", color: "#fff", fontWeight: 600 }}>{selectedCreator.name}</h4>
                      <span style={{ fontSize: "0.75rem", color: "#9146ff", fontWeight: 700 }}>CONTENT CREATOR</span>
                    </div>
                  </div>
                  <button onClick={() => setSelectedCreator(null)} className="btn-ghost btn-sm" style={{ fontSize: "0.7rem", padding: "4px 8px" }}>Change</button>
                </div>

                {clanData && clanData.lineups && clanData.lineups.length > 0 ? (
                  <div>
                    <label style={{ display: "block", fontSize: "0.75rem", color: "var(--outline)", fontFamily: "var(--font-data)", marginBottom: 8 }}>
                      SELECT LINEUP FOR CREATOR
                    </label>
                    <select
                      value={selectedLineupId}
                      onChange={e => setSelectedLineupId(e.target.value)}
                      style={{
                        width: "100%", background: "rgba(255,255,255,0.03)", border: "1px solid rgba(255,255,255,0.1)",
                        padding: 12, borderRadius: 8, color: "#fff", outline: "none", fontFamily: "var(--font-body)"
                      }}
                    >
                      {clanData.lineups.map((l: any) => (
                        <option key={l._id || l.id} value={l._id || l.id} style={{ background: "#111" }}>
                          {l.name} ({l.players?.length || 0} players)
                        </option>
                      ))}
                    </select>
                  </div>
                ) : (
                  <div style={{ padding: 12, background: "rgba(239,68,68,0.1)", border: "1px solid rgba(239,68,68,0.3)", borderRadius: 8, color: "#ef4444", fontSize: "0.85rem", display: "flex", gap: 8, alignItems: "center" }}>
                    <AlertCircle size={16} />
                    You must have a Clan Lineup created before recruiting a Creator.
                  </div>
                )}

                <div>
                  <label style={{ display: "block", fontSize: "0.75rem", color: "var(--outline)", fontFamily: "var(--font-data)", marginBottom: 8 }}>
                    OFFER AMOUNT (₹)
                  </label>
                  <div style={{ position: "relative" }}>
                    <input
                      type="number"
                      min="1"
                      value={amount}
                      onChange={(e) => setAmount(e.target.value)}
                      placeholder="e.g. 500"
                      style={{
                        width: "100%", background: "rgba(255,255,255,0.03)", border: "1px solid rgba(255,255,255,0.1)",
                        padding: "12px 12px 12px 40px", borderRadius: 8, color: "#fff", outline: "none",
                        fontFamily: "var(--font-body)", fontSize: "1.1rem", fontWeight: 600
                      }}
                    />
                    <DollarSign size={18} color="#4ade80" style={{ position: "absolute", left: 14, top: 13 }} />
                  </div>
                </div>

                <div>
                  <label style={{ display: "block", fontSize: "0.75rem", color: "var(--outline)", fontFamily: "var(--font-data)", marginBottom: 8 }}>
                    PERSONAL MESSAGE (OPTIONAL)
                  </label>
                  <textarea
                    value={message}
                    onChange={(e) => setMessage(e.target.value)}
                    placeholder="Why should they join your team?"
                    rows={3}
                    style={{
                      width: "100%", background: "rgba(255,255,255,0.03)", border: "1px solid rgba(255,255,255,0.1)",
                      padding: 12, borderRadius: 8, color: "#fff", outline: "none", fontFamily: "var(--font-body)", resize: "none"
                    }}
                  />
                </div>
              </>
            )}

            {error && (
              <div style={{ color: "#ef4444", fontSize: "0.85rem", background: "rgba(239,68,68,0.1)", padding: 12, borderRadius: 8 }}>
                ⚠️ {error}
              </div>
            )}

            <button
              onClick={handleSubmit}
              disabled={isSubmitting || !selectedCreator || !amount || !selectedLineupId}
              className="btn-cyan"
              style={{
                width: "100%", padding: 14, justifyContent: "center", marginTop: 8,
                opacity: (isSubmitting || !selectedCreator || !amount || !selectedLineupId) ? 0.5 : 1
              }}
            >
              {isSubmitting ? "Sending Offer..." : "Send Paid Offer"}
            </button>
          </div>
        )}
      </motion.div>
    </div>
  );
}
