import Link from "next/link";
import { ArrowLeft } from "lucide-react";

export default function PublicLayout({ children }: { children: React.ReactNode }) {
  return (
    <div style={{ background: "var(--surface-base)", minHeight: "100vh", color: "var(--on-surface)" }}>
      <nav style={{
        position: "sticky", top: 0, zIndex: 100,
        background: "rgba(18,20,20,0.85)", backdropFilter: "blur(20px)",
        borderBottom: "1px solid rgba(188,19,254,0.1)",
        height: 64, display: "flex", alignItems: "center",
        padding: "0 var(--margin-desktop)", gap: 24,
      }}>
        <Link href="/" style={{ textDecoration: "none", display: "flex", alignItems: "center", gap: 10 }}>
          <div
            style={{
              width: 38, height: 38, borderRadius: 8,
              background: "linear-gradient(135deg,#bc13fe,#00eefc)",
              display: "flex", alignItems: "center", justifyContent: "center",
              fontFamily: "var(--font-headline)", fontWeight: 900, fontSize: "1.2rem", color: "#fff",
              boxShadow: "0 0 20px rgba(188,19,254,0.6)",
            }}
          >
            X
          </div>
          <span style={{ fontFamily: "var(--font-headline)", fontWeight: 900, fontSize: "1.1rem", color: "#e2e2e2" }}>
            ARENA<span style={{ color: "var(--purple-glow)" }}>X</span>
          </span>
        </Link>
        <div style={{ flex: 1 }} />
        <Link href="/" className="btn-ghost btn-sm" style={{ display: "flex", gap: 8, alignItems: "center" }}>
          <ArrowLeft size={14} /> Back to Home
        </Link>
      </nav>

      <main style={{ padding: "40px var(--margin-desktop)", minHeight: "calc(100vh - 64px)" }}>
        {children}
      </main>
    </div>
  );
}
