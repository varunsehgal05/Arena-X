"use client";
import { useEffect, useState } from "react";
import { motion, AnimatePresence } from "motion/react";
import { Phone, PhoneOff, Video } from "lucide-react";
import { useRouter } from "next/navigation";

export default function GlobalCallModal({ incomingCall, onDismiss }: { incomingCall: any, onDismiss: () => void }) {
  const router = useRouter();
  const [show, setShow] = useState(false);

  useEffect(() => {
    if (incomingCall) {
      setShow(true);
      // Auto dismiss after 30 seconds
      const timer = setTimeout(() => {
        setShow(false);
        setTimeout(onDismiss, 300);
      }, 30000);
      return () => clearTimeout(timer);
    }
  }, [incomingCall, onDismiss]);

  const handleAccept = () => {
    setShow(false);
    setTimeout(() => {
      onDismiss();
      // Navigate to messages to handle the call
      router.push(`/messages?callId=${incomingCall?.callId}&partnerId=${incomingCall?.initiator?._id}`);
    }, 300);
  };

  const handleDecline = () => {
    setShow(false);
    setTimeout(onDismiss, 300);
  };

  if (!incomingCall) return null;

  const initiatorName = incomingCall.initiator?.name || "Someone";
  const avatar = incomingCall.initiator?.avatar || `https://api.dicebear.com/7.x/initials/svg?seed=${encodeURIComponent(initiatorName)}&background=bc13fe&color=fff`;

  return (
    <AnimatePresence>
      {show && (
        <motion.div
          initial={{ opacity: 0, y: -50, scale: 0.95 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={{ opacity: 0, y: -30, scale: 0.95 }}
          style={{
            position: "fixed",
            top: 24,
            left: "50%",
            transform: "translateX(-50%)",
            background: "#14161a",
            border: "1px solid rgba(188,19,254,0.4)",
            borderRadius: 16,
            padding: "16px 24px",
            display: "flex",
            alignItems: "center",
            gap: 20,
            zIndex: 99999,
            boxShadow: "0 20px 40px rgba(0,0,0,0.8), 0 0 20px rgba(188,19,254,0.2)"
          }}
        >
          {/* Avatar with pulsing ring */}
          <div style={{ position: "relative" }}>
            <motion.div
              animate={{ scale: [1, 1.2, 1], opacity: [0.5, 0, 0.5] }}
              transition={{ repeat: Infinity, duration: 2 }}
              style={{
                position: "absolute",
                inset: -6,
                borderRadius: "50%",
                background: "var(--purple)",
                zIndex: 0
              }}
            />
            <img 
              src={avatar} 
              alt={initiatorName} 
              style={{ width: 48, height: 48, borderRadius: "50%", objectFit: "cover", position: "relative", zIndex: 1, border: "2px solid #14161a" }} 
            />
          </div>

          <div style={{ flex: 1, paddingRight: 24 }}>
            <div style={{ fontSize: "1rem", fontWeight: 700, color: "#fff", marginBottom: 2 }}>
              {initiatorName}
            </div>
            <div style={{ fontSize: "0.8rem", color: "var(--outline)" }}>
              Incoming {incomingCall.type === 'video' ? 'Video' : 'Voice'} Call...
            </div>
          </div>

          <div style={{ display: "flex", gap: 12 }}>
            <button
              onClick={handleDecline}
              style={{
                background: "rgba(248,113,113,0.1)",
                border: "1px solid rgba(248,113,113,0.4)",
                color: "#f87171",
                width: 44,
                height: 44,
                borderRadius: "50%",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                cursor: "pointer",
                transition: "all 0.2s"
              }}
              onMouseEnter={e => e.currentTarget.style.background = "rgba(248,113,113,0.2)"}
              onMouseLeave={e => e.currentTarget.style.background = "rgba(248,113,113,0.1)"}
            >
              <PhoneOff size={20} />
            </button>
            <button
              onClick={handleAccept}
              style={{
                background: "var(--green-glow, #22c55e)",
                border: "none",
                color: "#fff",
                width: 44,
                height: 44,
                borderRadius: "50%",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                cursor: "pointer",
                boxShadow: "0 0 15px rgba(34, 197, 94, 0.4)",
                transition: "all 0.2s"
              }}
              onMouseEnter={e => e.currentTarget.style.transform = "scale(1.05)"}
              onMouseLeave={e => e.currentTarget.style.transform = "scale(1)"}
            >
              {incomingCall.type === 'video' ? <Video size={20} /> : <Phone size={20} />}
            </button>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
