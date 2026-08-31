import Link from "next/link";
import { AlertTriangle, Home } from "lucide-react";

export default function NotFound() {
    return (
        <div style={{
            minHeight: "100vh",
            display: "flex",
            flexDirection: "column",
            justifyContent: "center",
            alignItems: "center",
            background: "var(--surface-base)",
            padding: "2rem",
            textAlign: "center"
        }}>
            <AlertTriangle size={64} color="var(--accent-cyan)" style={{ marginBottom: 24 }} />
            <h1 className="headline-lg" style={{ marginBottom: 16 }}>SYSTEM 404: AREA CLEARED</h1>
            <p style={{ color: "var(--on-surface-variant)", marginBottom: 32, maxWidth: 400, lineHeight: 1.6 }}>
                The zone you are trying to deploy into does not exist. It may have been destroyed or relocated.
            </p>
            <Link href="/" className="btn-primary" style={{ padding: "12px 24px", color: "var(--accent-black)" }}>
                <Home size={18} /> RETURN TO BASE
            </Link>
        </div>
    );
}
