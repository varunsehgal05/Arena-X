"use client";
import Sidebar from "@/components/layout/Sidebar";
import Topbar from "@/components/layout/Topbar";
import { CyberGrid, ParticleField } from "@/components/ui/backgrounds";

export default function AppLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="arena-layout" style={{ position: "relative" }}>
      {/* Dynamic gamer backgrounds */}
      <CyberGrid />
      <ParticleField count={12} />
      
      {/* Sidebar */}
      <Sidebar />
      
      {/* Main Content Area */}
      <div className="arena-main" style={{ position: "relative", zIndex: 1 }}>
        <Topbar />
        <main style={{ padding: "32px var(--gutter)", minHeight: "calc(100vh - 60px)" }}>
          {children}
        </main>
      </div>
    </div>
  );
}

