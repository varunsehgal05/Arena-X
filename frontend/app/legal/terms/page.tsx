import PublicLayout from "@/components/layout/PublicLayout";
import { Shield } from "lucide-react";

export default function TermsOfServicePage() {
  return (
    <PublicLayout>
      <div style={{ maxWidth: 800, margin: "0 auto", padding: "40px 20px" }}>
        <div style={{ display: "flex", alignItems: "center", gap: 12, marginBottom: 24 }}>
          <Shield size={28} color="var(--purple-glow)" />
          <h1 className="headline-lg">Terms of Service</h1>
        </div>
        <p style={{ color: "var(--outline)", fontSize: "0.9rem", marginBottom: 40 }}>
          Last updated: July 2026
        </p>

        <div style={{ display: "flex", flexDirection: "column", gap: 24, color: "var(--on-surface-variant)", lineHeight: 1.6 }}>
          <section>
            <h2 className="headline-md" style={{ color: "#fff", marginBottom: 12 }}>1. Acceptance of Terms</h2>
            <p>By accessing and using Arena X, you agree to be bound by these Terms of Service. If you do not agree to these terms, you may not use our platform.</p>
          </section>
          
          <section>
            <h2 className="headline-md" style={{ color: "#fff", marginBottom: 12 }}>2. Eligibility and Conduct</h2>
            <p>You must be at least 13 years old to use Arena X. You agree to follow our community guidelines and fair play rules. Toxicity, cheating, and circumvention of anti-cheat systems will result in permanent suspension.</p>
          </section>

          <section>
            <h2 className="headline-md" style={{ color: "#fff", marginBottom: 12 }}>3. Tournaments and Prizing</h2>
            <p>All tournament prize pools are distributed directly to user wallets upon successful completion and verification of the match results by the Tournament Admin. Withdrawals are subject to standard processing times and KYC verifications as required by law.</p>
          </section>

          <section>
            <h2 className="headline-md" style={{ color: "#fff", marginBottom: 12 }}>4. Limitation of Liability</h2>
            <p>Arena X is provided "as is" without warranties of any kind. We are not responsible for any losses incurred during gameplay, nor for third-party service outages.</p>
          </section>
        </div>
      </div>
    </PublicLayout>
  );
}
