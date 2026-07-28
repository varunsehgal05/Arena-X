import PublicLayout from "@/components/layout/PublicLayout";
import { Star } from "lucide-react";

export default function BrandKitPage() {
  return (
    <PublicLayout>
      <div style={{ display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", minHeight: "50vh", textAlign: "center" }}>
        <div style={{ width: 64, height: 64, borderRadius: "50%", background: "rgba(188,19,254,0.1)", display: "flex", alignItems: "center", justifyContent: "center", marginBottom: 24 }}>
          <Star size={32} color="var(--purple-glow)" />
        </div>
        <h1 className="headline-lg">Brand Kit</h1>
        <p style={{ color: "var(--outline)", marginTop: 12 }}>
          Our media assets and brand guidelines are currently being finalized. Coming soon!
        </p>
      </div>
    </PublicLayout>
  );
}
