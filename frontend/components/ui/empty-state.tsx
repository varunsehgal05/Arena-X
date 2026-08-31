import { FileQuestion } from "lucide-react";

interface EmptyStateProps {
    title?: string;
    description?: string;
}

export function EmptyState({
    title = "DATA UNAVAILABLE",
    description = "No intel found. Try adjusting your parameters or initiate a new search."
}: EmptyStateProps) {
    return (
        <div style={{
            width: "100%",
            display: "flex",
            flexDirection: "column",
            justifyContent: "center",
            alignItems: "center",
            padding: "4rem 2rem",
            background: "rgba(20, 24, 33, 0.4)",
            border: "1px dashed var(--outline-variant)",
            borderRadius: 8,
            textAlign: "center"
        }}>
            <div style={{ width: 64, height: 64, borderRadius: 32, background: "rgba(0, 240, 255, 0.1)", display: "flex", alignItems: "center", justifyContent: "center", marginBottom: 24 }}>
                <FileQuestion size={32} color="var(--accent-cyan)" />
            </div>
            <h3 style={{ fontFamily: "var(--font-headline)", fontSize: "1.2rem", fontWeight: 800, color: "var(--accent-white)", marginBottom: 8, textTransform: "uppercase" }}>{title}</h3>
            <p style={{ color: "var(--on-surface-variant)", fontSize: "0.9rem", maxWidth: 300 }}>{description}</p>
        </div>
    );
}
