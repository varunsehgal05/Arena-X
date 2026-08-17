"use client";
import { motion } from "motion/react";
import AppLayout from "@/components/layout/AppLayout";
import { ShieldAlert, Home } from "lucide-react";
import Link from "next/link";

export default function Unauthorized({ 
  title = "Access Denied", 
  message = "You do not have permission to view this page. If you believe this is a mistake, please contact support." 
}) {
  return (
    <AppLayout>
      <div style={{ display: "flex", alignItems: "center", justifyContent: "center", minHeight: "70vh", padding: 20 }}>
        <motion.div 
          initial={{ opacity: 0, scale: 0.95 }} 
          animate={{ opacity: 1, scale: 1 }} 
          className="glass gradient-border" 
          style={{ width: "100%", maxWidth: 440, padding: "40px 30px", textAlign: "center", borderColor: "rgba(239, 68, 68, 0.3)" }}
        >
          <div style={{
            width: 80, height: 80, borderRadius: "50%", background: "rgba(239, 68, 68, 0.1)", border: "2px solid rgba(239, 68, 68, 0.5)",
            display: "flex", alignItems: "center", justifyContent: "center", margin: "0 auto 24px",
            boxShadow: "0 0 30px rgba(239, 68, 68, 0.2)"
          }}>
            <ShieldAlert size={40} color="#ef4444" />
          </div>

          {/* User's custom image if they provided one, falling back to icon */}
          <div style={{ marginBottom: 20, display: "none" }}>
            {/* The user can add their custom <img src="/error.png" /> here if they want! */}
          </div>

          <h1 className="headline-lg" style={{ fontSize: "1.8rem", color: "#f87171", margin: "0 0 12px" }}>
            {title}
          </h1>
          <p style={{ color: "var(--on-surface-variant)", fontSize: "0.95rem", lineHeight: 1.6, margin: "0 0 32px" }}>
            {message}
          </p>

          <Link href="/dashboard" className="btn-primary" style={{ width: "100%", justifyContent: "center", background: "#ef4444", borderColor: "#ef4444", color: "#000" }}>
            <Home size={18} /> Return to Dashboard
          </Link>
        </motion.div>
      </div>
    </AppLayout>
  );
}
