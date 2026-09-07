import PublicLayout from "@/components/layout/PublicLayout";
import { Mail, Phone, MapPin } from "lucide-react";

export default function ContactUsPage() {
    return (
        <PublicLayout>
            <div style={{ maxWidth: 800, margin: "0 auto", padding: "40px 20px" }}>
                <div style={{ display: "flex", alignItems: "center", gap: 12, marginBottom: 24 }}>
                    <Mail size={28} color="var(--accent-cyan)" />
                    <h1 className="headline-lg">Contact Us</h1>
                </div>
                <p style={{ color: "var(--outline)", fontSize: "0.9rem", marginBottom: 40 }}>
                    We're here to help you around the clock. Reach out if you have issues with tournaments, payments, or your account.
                </p>

                <div style={{ display: "flex", flexDirection: "column", gap: 32, color: "var(--on-surface-variant)", lineHeight: 1.6 }}>
                    <div className="glass-panel" style={{ padding: 24, borderRadius: 8, display: "flex", alignItems: "flex-start", gap: 16 }}>
                        <Mail color="var(--accent-cyan)" />
                        <div>
                            <h3 style={{ color: "#fff", fontFamily: "var(--font-headline)", fontSize: "1.1rem", marginBottom: 4 }}>Email Support</h3>
                            <p>For general inquiries and support, drop us an email.</p>
                            <a href="mailto:arenaxgamingworld@gmail.com" style={{ color: "var(--accent-cyan)", textDecoration: "none", fontWeight: "bold" }}>arenaxgamingworld@gmail.com</a>
                        </div>
                    </div>

                    <div className="glass-panel" style={{ padding: 24, borderRadius: 8, display: "flex", alignItems: "flex-start", gap: 16 }}>
                        <MapPin color="var(--accent-cyan)" />
                        <div>
                            <h3 style={{ color: "#fff", fontFamily: "var(--font-headline)", fontSize: "1.1rem", marginBottom: 4 }}>Registered Office</h3>
                            <p>Arena X Industrial Systems</p>
                            <p>Connaught Place, New Delhi, India 110001</p>
                        </div>
                    </div>
                </div>
            </div>
        </PublicLayout>
    );
}
