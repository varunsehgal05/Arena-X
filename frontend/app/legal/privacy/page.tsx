import PublicLayout from "@/components/layout/PublicLayout";
import { Lock } from "lucide-react";

export default function PrivacyPolicyPage() {
  return (
    <PublicLayout>
      <div style={{ maxWidth: 800, margin: "0 auto", padding: "40px 20px" }}>
        <div style={{ display: "flex", alignItems: "center", gap: 12, marginBottom: 24 }}>
          <Lock size={28} color="var(--cyan)" />
          <h1 className="headline-lg">Privacy Policy</h1>
        </div>
        <p style={{ color: "var(--outline)", fontSize: "0.9rem", marginBottom: 40 }}>
          Last updated: July 2026
        </p>

        <div style={{ display: "flex", flexDirection: "column", gap: 24, color: "var(--on-surface-variant)", lineHeight: 1.6 }}>
          <section>
            <h2 className="headline-md" style={{ color: "#fff", marginBottom: 12 }}>1. Information We Collect</h2>
            <p>We collect information you provide directly to us, such as when you create or modify your account, participate in tournaments, or communicate with us. This includes your email, gaming IDs, and payment details for prize distributions.</p>
          </section>
          
          <section>
            <h2 className="headline-md" style={{ color: "#fff", marginBottom: 12 }}>2. How We Use Your Information</h2>
            <p>Your information is strictly used to maintain the platform, verify your identity for financial transactions, enforce fair play, and match you with suitable players. We do not sell your personal data to third parties.</p>
          </section>

          <section>
            <h2 className="headline-md" style={{ color: "#fff", marginBottom: 12 }}>3. Security Measures</h2>
            <p>We implement strict security measures including cryptographic signatures, HTTPS protocols, and server-side validation to protect your data. However, no electronic transmission is 100% secure.</p>
          </section>

          <section>
            <h2 className="headline-md" style={{ color: "#fff", marginBottom: 12 }}>4. Data Deletion</h2>
            <p>You may request full account deletion at any time by contacting our Support team. Your gaming history will be anonymized to preserve tournament brackets for other users.</p>
          </section>
        </div>
      </div>
    </PublicLayout>
  );
}
