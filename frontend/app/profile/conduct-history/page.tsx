"use client";
import { useState, useEffect, Suspense } from "react";
import { useSearchParams, useRouter } from "next/navigation";
import { motion } from "motion/react";
import AppLayout from "@/components/layout/AppLayout";
import { api } from "@/lib/api";
import { useLiveData } from "@/lib/useLiveData";
import { Search, ChevronLeft, ShieldAlert, AlertTriangle, FileText, Ban, Trash2, Calendar, Trophy } from "lucide-react";
import Link from "next/link";

function ConductHistoryContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const initialTab = searchParams.get("tab") || "bans";
  
  const [activeTab, setActiveTab] = useState(initialTab);
  const [search, setSearch] = useState("");
  const [recordData, setRecordData] = useState<any>({
    bans: [],
    reports: [],
    forfeits: [],
    warnings: []
  });

  const { data: profile } = useLiveData(() => api.auth.getProfile(), { interval: 0 });

  useEffect(() => {
    const record = profile?.conductRecord || {};
    setRecordData({
      bans: record.bansHistory || [],
      reports: record.reportsHistory || [],
      forfeits: record.forfeitedHistory || [],
      warnings: record.warningsHistory || []
    });
  }, [profile]);

  // Update URL tab param silently when switching tabs
  const handleTabChange = (tab: string) => {
    setActiveTab(tab);
    router.replace(`/profile/conduct-history?tab=${tab}`);
  };

  const getActiveList = () => {
    switch (activeTab) {
      case "bans": return recordData.bans;
      case "reports": return recordData.reports;
      case "forfeited": return recordData.forfeits;
      case "warnings": return recordData.warnings;
      default: return [];
    }
  };

  const getTabTitle = () => {
    switch (activeTab) {
      case "bans": return "Bans";
      case "reports": return "Reports Against User";
      case "forfeited": return "Forfeited Tournaments";
      case "warnings": return "Warnings History";
      default: return "History";
    }
  };

  const getTabIcon = (tabType: string) => {
    switch (tabType) {
      case "bans": return <Ban size={16} />;
      case "reports": return <AlertTriangle size={16} />;
      case "forfeited": return <Trash2 size={16} />;
      case "warnings": return <ShieldAlert size={16} />;
      default: return <FileText size={16} />;
    }
  };

  const filteredRecords = getActiveList().filter((r: any) =>
    r.tournamentName.toLowerCase().includes(search.toLowerCase()) ||
    r.reason.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div style={{ maxWidth: 750 }}>
      {/* Back Link & Header */}
      <div style={{ marginBottom: 24 }}>
        <button 
          onClick={() => router.push("/profile")}
          style={{
            background: "transparent", border: "none", cursor: "pointer", 
            color: "var(--outline)", display: "flex", alignItems: "center", gap: 6,
            fontFamily: "var(--font-data)", fontSize: "0.75rem", padding: 0, marginBottom: 16
          }}
          onMouseEnter={e => e.currentTarget.style.color = "var(--purple-glow)"}
          onMouseLeave={e => e.currentTarget.style.color = "var(--outline)"}
        >
          <ChevronLeft size={14} /> Back to Profile
        </button>

        <h1 className="headline-lg" style={{ margin: 0, fontSize: "1.8rem", display: "flex", alignItems: "center", gap: 10 }}>
          🛡️ Conduct History
        </h1>
        <p style={{ color: "var(--on-surface-variant)", marginTop: 6, fontSize: "0.875rem" }}>
          Tournament-only conduct violations, report logs, match forfeits, and warning instances.
        </p>
      </div>

      {/* Tabs */}
      <div style={{ 
        display: "flex", 
        borderBottom: "1px solid rgba(255,255,255,0.08)", 
        marginBottom: 20, 
        gap: 8,
        overflowX: "auto",
        paddingBottom: 2
      }}>
        {[
          { id: "bans", label: `Bans (${recordData.bans.length})` },
          { id: "reports", label: `Reports (${recordData.reports.length})` },
          { id: "forfeited", label: `Forfeits (${recordData.forfeits.length})` },
          { id: "warnings", label: `Warnings (${recordData.warnings.length})` }
        ].map(t => (
          <button
            key={t.id}
            onClick={() => handleTabChange(t.id)}
            style={{
              padding: "10px 16px",
              background: activeTab === t.id ? "rgba(188,19,254,0.08)" : "transparent",
              border: "none",
              borderBottom: activeTab === t.id ? "2px solid var(--purple)" : "2px solid transparent",
              color: activeTab === t.id ? "#fff" : "var(--outline)",
              fontFamily: "var(--font-data)",
              fontSize: "0.8rem",
              fontWeight: 600,
              cursor: "pointer",
              display: "flex",
              alignItems: "center",
              gap: 6,
              borderRadius: "4px 4px 0 0",
              transition: "all 0.2s",
              whiteSpace: "nowrap"
            }}
            onMouseEnter={e => {
              if (activeTab !== t.id) e.currentTarget.style.color = "#fff";
            }}
            onMouseLeave={e => {
              if (activeTab !== t.id) e.currentTarget.style.color = "var(--outline)";
            }}
          >
            {getTabIcon(t.id)}
            {t.label}
          </button>
        ))}
      </div>

      {/* Search Input */}
      <div style={{ position: "relative", marginBottom: 20 }}>
        <Search size={16} style={{ position: "absolute", left: 14, top: "50%", transform: "translateY(-50%)", color: "var(--outline)" }} />
        <input
          value={search}
          onChange={e => setSearch(e.target.value)}
          placeholder={`Search ${activeTab} by tournament name or infraction...`}
          style={{
            width: "100%",
            background: "var(--surface-container)",
            border: "1px solid rgba(188,19,254,0.12)",
            borderRadius: 8,
            padding: "12px 14px 12px 42px",
            color: "var(--on-surface)",
            fontFamily: "var(--font-body)",
            fontSize: "0.9rem",
            outline: "none",
          }}
        />
      </div>

      {/* Records List */}
      <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
        {filteredRecords.length === 0 ? (
          <div className="glass" style={{ padding: "48px 20px", textAlign: "center", color: "var(--outline)" }}>
            <FileText size={36} style={{ opacity: 0.3, marginBottom: 12 }} />
            <p style={{ margin: 0, fontSize: "0.9rem" }}>No conduct records found under {getTabTitle()}.</p>
          </div>
        ) : (
          filteredRecords.map((r: any, idx: number) => (
            <motion.div
              key={idx}
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: idx * 0.05 }}
              className="glass"
              style={{
                padding: "20px 24px",
                background: "rgba(255,255,255,0.01)",
                borderColor: "rgba(188,19,254,0.1)",
              }}
            >
              {/* Header Info */}
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: 12, flexWrap: "wrap", marginBottom: 14 }}>
                <div>
                  <div style={{ display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap" }}>
                    <Link 
                      href={`/tournaments/${r.id}`}
                      style={{ 
                        fontWeight: 700, 
                        fontSize: "1.05rem", 
                        color: "var(--purple-glow)",
                        textDecoration: "none",
                        display: "flex",
                        alignItems: "center",
                        gap: 6
                      }}
                      onMouseEnter={e => e.currentTarget.style.textDecoration = "underline"}
                      onMouseLeave={e => e.currentTarget.style.textDecoration = "none"}
                    >
                      <Trophy size={14} />
                      {r.tournamentName}
                    </Link>
                  </div>
                  <div style={{ display: "flex", alignItems: "center", gap: 6, color: "var(--outline)", fontSize: "0.72rem", marginTop: 4, fontFamily: "var(--font-data)" }}>
                    <Calendar size={12} />
                    Logged on: {r.date}
                  </div>
                </div>

                {/* Status Badges */}
                <div>
                  {activeTab === "bans" && (
                    <span style={{
                      fontSize: "0.65rem", fontWeight: 700,
                      background: "rgba(239,68,68,0.1)", color: "#ef4444",
                      border: "1px solid rgba(239,68,68,0.2)", padding: "4px 10px", borderRadius: 4,
                      fontFamily: "var(--font-data)", letterSpacing: "0.05em"
                    }}>
                      DURATION: {r.duration.toUpperCase()}
                    </span>
                  )}
                  {activeTab === "reports" && (
                    <span style={{
                      fontSize: "0.65rem", fontWeight: 700,
                      background: "rgba(245,158,11,0.1)", color: "#f59e0b",
                      border: "1px solid rgba(245,158,11,0.2)", padding: "4px 10px", borderRadius: 4,
                      fontFamily: "var(--font-data)", letterSpacing: "0.05em"
                    }}>
                      STATUS: {r.actionTaken.toUpperCase()}
                    </span>
                  )}
                  {activeTab === "forfeited" && (
                    <span style={{
                      fontSize: "0.65rem", fontWeight: 700,
                      background: "rgba(239,68,68,0.1)", color: "#ef4444",
                      border: "1px solid rgba(239,68,68,0.2)", padding: "4px 10px", borderRadius: 4,
                      fontFamily: "var(--font-data)", letterSpacing: "0.05em"
                    }}>
                      PENALTY: {r.actionTaken.toUpperCase()}
                    </span>
                  )}
                  {activeTab === "warnings" && (
                    <span style={{
                      fontSize: "0.65rem", fontWeight: 700,
                      background: "rgba(245,158,11,0.1)", color: "#f59e0b",
                      border: "1px solid rgba(245,158,11,0.2)", padding: "4px 10px", borderRadius: 4,
                      fontFamily: "var(--font-data)", letterSpacing: "0.05em"
                    }}>
                      ACTION: {r.actionTaken.toUpperCase()}
                    </span>
                  )}
                </div>
              </div>

              {/* Reason box */}
              <div style={{
                background: "rgba(0,0,0,0.2)",
                borderLeft: "3px solid var(--purple)",
                padding: "12px 16px",
                borderRadius: "0 8px 8px 0",
                fontSize: "0.85rem",
                color: "var(--on-surface-variant)",
                lineHeight: 1.5
              }}>
                <div style={{ 
                  fontFamily: "var(--font-data)", 
                  fontSize: "0.65rem", 
                  color: "var(--outline)", 
                  marginBottom: 4, 
                  letterSpacing: "0.08em" 
                }}>
                  INCIDENT REPORT / WHAT HAPPENED
                </div>
                {r.reason}
              </div>
            </motion.div>
          ))
        )}
      </div>
    </div>
  );
}

export default function ConductHistoryPage() {
  return (
    <AppLayout>
      <Suspense fallback={
        <div style={{ display: "flex", justifyContent: "center", alignItems: "center", height: "100px" }}>
          <div className="animate-spin" style={{ width: 24, height: 24, border: "2px solid var(--purple)", borderTopColor: "transparent", borderRadius: "50%" }} />
        </div>
      }>
        <ConductHistoryContent />
      </Suspense>
    </AppLayout>
  );
}
