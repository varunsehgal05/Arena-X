"use client";
import { useState, useEffect } from "react";
import { api } from "@/lib/api";
import { motion, AnimatePresence } from "motion/react";
import { formatINR } from "@/lib/config";
import { User, Shield, CheckCircle2, XCircle, Clock, ChevronRight } from "lucide-react";
import Link from "next/link";

export default function CreatorOffersList() {
  const [incoming, setIncoming] = useState<any[]>([]);
  const [outgoing, setOutgoing] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<"incoming" | "outgoing">("incoming");
  const [currentUser, setCurrentUser] = useState<any>(null);

  const fetchOffers = async () => {
    try {
      const user = await api.auth.getProfile();
      setCurrentUser(user);
      const res = await api.creatorOffers.getAll();
      setIncoming(res.incoming || []);
      setOutgoing(res.outgoing || []);
    } catch (err) {
      console.error("Failed to fetch creator offers:", err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchOffers();
  }, []);

  const handleAccept = async (id: string) => {
    try {
      await api.creatorOffers.accept(id);
      alert("Offer accepted! You have joined the clan's lineup for the tournament, and the funds have been added to your wallet.");
      fetchOffers();
    } catch (err: any) {
      alert(err.message || "Failed to accept offer");
    }
  };

  const handleReject = async (id: string) => {
    if (!confirm("Are you sure you want to reject this offer?")) return;
    try {
      await api.creatorOffers.reject(id);
      fetchOffers();
    } catch (err: any) {
      alert(err.message || "Failed to reject offer");
    }
  };

  if (loading) {
    return <div style={{ padding: 40, textAlign: "center", color: "var(--outline)" }}>Loading offers...</div>;
  }

  const isCreator = currentUser?.isCreator;

  return (
    <div style={{ marginTop: 20 }}>
      {isCreator && (
        <div style={{ display: "flex", gap: 12, marginBottom: 20 }}>
          <button
            onClick={() => setActiveTab("incoming")}
            style={{
              flex: 1, padding: "12px 20px", background: activeTab === "incoming" ? "rgba(145,70,255,0.1)" : "rgba(255,255,255,0.02)",
              border: `1px solid ${activeTab === "incoming" ? "rgba(145,70,255,0.3)" : "rgba(255,255,255,0.05)"}`,
              borderRadius: 8, color: activeTab === "incoming" ? "#fff" : "var(--outline)",
              fontWeight: 600, cursor: "pointer", transition: "all 0.2s"
            }}
          >
            Incoming Offers ({incoming.length})
          </button>
          <button
            onClick={() => setActiveTab("outgoing")}
            style={{
              flex: 1, padding: "12px 20px", background: activeTab === "outgoing" ? "rgba(0,238,252,0.1)" : "rgba(255,255,255,0.02)",
              border: `1px solid ${activeTab === "outgoing" ? "rgba(0,238,252,0.3)" : "rgba(255,255,255,0.05)"}`,
              borderRadius: 8, color: activeTab === "outgoing" ? "#fff" : "var(--outline)",
              fontWeight: 600, cursor: "pointer", transition: "all 0.2s"
            }}
          >
            Outgoing Offers
          </button>
        </div>
      )}

      <AnimatePresence mode="wait">
        {activeTab === "incoming" && (
          <motion.div key="incoming" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -10 }}>
            {incoming.length === 0 ? (
              <div className="glass" style={{ padding: 40, textAlign: "center" }}>
                <Shield size={32} color="var(--outline)" style={{ marginBottom: 12 }} />
                <h3 style={{ margin: "0 0 8px", color: "var(--on-surface)" }}>No Pending Offers</h3>
                <p style={{ margin: 0, color: "var(--outline)", fontSize: "0.85rem" }}>
                  When Clan Leaders want to recruit you for a tournament, their paid offers will appear here.
                </p>
              </div>
            ) : (
              <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
                {incoming.map((offer: any) => (
                  <div key={offer._id} className="glass gradient-border" style={{ padding: 20, borderColor: "rgba(145,70,255,0.3)" }}>
                    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", flexWrap: "wrap", gap: 16 }}>
                      <div style={{ display: "flex", gap: 16 }}>
                        <img 
                          src={offer.sender?.avatar || `https://api.dicebear.com/7.x/initials/svg?seed=${encodeURIComponent(offer.sender?.name || "?")}&background=00eefc&color=000`}
                          alt=""
                          style={{ width: 48, height: 48, borderRadius: "50%", objectFit: "cover" }}
                        />
                        <div>
                          <h4 style={{ margin: "0 0 4px", fontSize: "1.1rem" }}>{offer.sender?.name}</h4>
                          <div style={{ fontSize: "0.8rem", color: "var(--outline)", display: "flex", alignItems: "center", gap: 4 }}>
                            invited you to join their lineup for
                            <Link href={`/tournaments/${offer.tournament?._id}`} style={{ color: "var(--cyan)", textDecoration: "none", display: "inline-flex", alignItems: "center" }}>
                              {offer.tournament?.title} <ChevronRight size={12} />
                            </Link>
                          </div>
                        </div>
                      </div>
                      
                      <div style={{ background: "rgba(74,222,128,0.1)", padding: "10px 16px", borderRadius: 8, border: "1px solid rgba(74,222,128,0.3)", textAlign: "center", minWidth: 120 }}>
                        <div style={{ fontSize: "0.65rem", color: "#4ade80", fontWeight: 700, marginBottom: 4 }}>OFFER AMOUNT</div>
                        <div style={{ fontSize: "1.4rem", color: "#4ade80", fontWeight: 800 }}>{formatINR(offer.amount)}</div>
                      </div>
                    </div>

                    {offer.message && (
                      <div style={{ marginTop: 16, padding: 12, background: "rgba(255,255,255,0.03)", borderRadius: 6, fontSize: "0.85rem", color: "var(--on-surface-variant)", fontStyle: "italic" }}>
                        "{offer.message}"
                      </div>
                    )}

                    <div style={{ display: "flex", gap: 12, marginTop: 20 }}>
                      <button onClick={() => handleAccept(offer._id)} className="btn-primary" style={{ flex: 1, justifyContent: "center", background: "#4ade80", color: "#000" }}>
                        <CheckCircle2 size={16} /> Accept & Join
                      </button>
                      <button onClick={() => handleReject(offer._id)} className="btn-ghost" style={{ flex: 1, justifyContent: "center", color: "#ef4444", borderColor: "#ef4444" }}>
                        <XCircle size={16} /> Reject
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </motion.div>
        )}

        {activeTab === "outgoing" && (
          <motion.div key="outgoing" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -10 }}>
            {outgoing.length === 0 ? (
              <div className="glass" style={{ padding: 40, textAlign: "center" }}>
                <User size={32} color="var(--outline)" style={{ marginBottom: 12 }} />
                <h3 style={{ margin: "0 0 8px", color: "var(--on-surface)" }}>No Outgoing Offers</h3>
                <p style={{ margin: 0, color: "var(--outline)", fontSize: "0.85rem" }}>
                  You haven't sent any paid offers to Content Creators yet.
                </p>
              </div>
            ) : (
              <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
                {outgoing.map((offer: any) => (
                  <div key={offer._id} className="glass" style={{ padding: 16, display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 16 }}>
                    <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
                      <img 
                        src={offer.creator?.avatar || `https://api.dicebear.com/7.x/initials/svg?seed=${encodeURIComponent(offer.creator?.name || "?")}&background=9146ff&color=fff`}
                        alt=""
                        style={{ width: 40, height: 40, borderRadius: "50%", objectFit: "cover" }}
                      />
                      <div>
                        <h4 style={{ margin: "0 0 2px", fontSize: "0.95rem" }}>{offer.creator?.name}</h4>
                        <div style={{ fontSize: "0.75rem", color: "var(--outline)" }}>
                          for {offer.tournament?.title}
                        </div>
                      </div>
                    </div>
                    
                    <div style={{ display: "flex", alignItems: "center", gap: 24 }}>
                      <div style={{ textAlign: "right" }}>
                        <div style={{ fontSize: "0.6rem", color: "var(--outline)" }}>AMOUNT</div>
                        <div style={{ fontSize: "1rem", color: "var(--cyan-glow)", fontWeight: 700 }}>{formatINR(offer.amount)}</div>
                      </div>
                      
                      <div style={{ width: 100, textAlign: "right" }}>
                        {offer.status === "pending" && <span style={{ color: "#f59e0b", fontSize: "0.8rem", display: "flex", alignItems: "center", justifyContent: "flex-end", gap: 4 }}><Clock size={14}/> Pending</span>}
                        {offer.status === "accepted" && <span style={{ color: "#4ade80", fontSize: "0.8rem", display: "flex", alignItems: "center", justifyContent: "flex-end", gap: 4 }}><CheckCircle2 size={14}/> Accepted</span>}
                        {offer.status === "rejected" && <span style={{ color: "#ef4444", fontSize: "0.8rem", display: "flex", alignItems: "center", justifyContent: "flex-end", gap: 4 }}><XCircle size={14}/> Rejected</span>}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
