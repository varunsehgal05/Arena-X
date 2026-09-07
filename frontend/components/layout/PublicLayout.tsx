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
        <Link href="/" style={{ textDecoration: "none", display: "flex", alignItems: "center", gap: 12 }}>
          <img src="/logo.png" alt="ARENAX" width={120} height={32} style={{ objectFit: "contain", mixBlendMode: "screen", filter: "brightness(1.2)" }} />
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
