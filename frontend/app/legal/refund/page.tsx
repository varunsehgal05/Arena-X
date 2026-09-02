import PublicLayout from "@/components/layout/PublicLayout";
import { RefreshCcw } from "lucide-react";

export default function RefundPolicyPage() {
    return (
        <PublicLayout>
            <div style={{ maxWidth: 800, margin: "0 auto", padding: "40px 20px" }}>
                <div style={{ display: "flex", alignItems: "center", gap: 12, marginBottom: 24 }}>
                    <RefreshCcw size={28} color="var(--accent-cyan)" />
                    <h1 className="headline-lg">Refund & Cancellation Policy</h1>
                </div>
                <p style={{ color: "var(--outline)", fontSize: "0.9rem", marginBottom: 40 }}>
                    Last updated: September 2026
                </p>

                <div style={{ display: "flex", flexDirection: "column", gap: 24, color: "var(--on-surface-variant)", lineHeight: 1.6 }}>
                    <section>
                        <h2 className="headline-md" style={{ color: "#fff", marginBottom: 12 }}>1. Tournament Entry Fees</h2>
                        <p>Tournament entry fees are non-refundable once the tournament bracket has been generated or the tournament has officially commenced. If you cancel your registration prior to the bracket generation, a full refund will be credited back to your Arena X wallet.</p>
                    </section>

                    <section>
                        <h2 className="headline-md" style={{ color: "#fff", marginBottom: 12 }}>2. Wallet Top-ups</h2>
                        <p>Funds added to your Arena X wallet can be withdrawn to your original payment method subject to a standard processing fee. Refund requests for unused wallet balances must be initiated within 7 days of the top-up transaction.</p>
                    </section>

                    <section>
                        <h2 className="headline-md" style={{ color: "#fff", marginBottom: 12 }}>3. Technical FailURES and Disputes</h2>
                        <p>If a tournament is cancelled by Arena X due to technical difficulties, all participants will receive a full refund of their entry fee. Disputed matches are reviewed by admins, and refunds are issued on a case-by-case basis if foul play is detected.</p>
                    </section>

                    <section>
                        <h2 className="headline-md" style={{ color: "#fff", marginBottom: 12 }}>4. Processing Time</h2>
                        <p>Approved refunds are typically processed within 5-7 business days depending on your bank or payment provider (Razorpay).</p>
                    </section>
                </div>
            </div>
        </PublicLayout>
    );
}
