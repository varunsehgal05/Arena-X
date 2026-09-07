"use client";
import Sidebar from "@/components/layout/Sidebar";
import Topbar from "@/components/layout/Topbar";
import { CyberGrid, ParticleField } from "@/components/ui/backgrounds";
import { useEffect, useState } from "react";
import { api } from "@/lib/api";
import { motion, AnimatePresence } from "motion/react";
import { ShieldAlert, LogOut, Send, CheckCircle2 } from "lucide-react";
import GlobalCallModal from "@/components/ui/GlobalCallModal";

export default function AppLayout({ children }: { children: React.ReactNode }) {
  const [checkingAuth, setCheckingAuth] = useState(true);
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [profile, setProfile] = useState<any>(null);
  const [incomingCall, setIncomingCall] = useState<any>(null);
  const [hasNewNotification, setHasNewNotification] = useState(false);

  useEffect(() => {
    api.auth.getProfile()
      .then(p => {
        if (p) {
          setProfile(p);
        }
      })
      .catch(err => {
        console.error("Auth check failed in layout", err);
      })
      .finally(() => {
        setCheckingAuth(false);
      });
  }, []);

  useEffect(() => {
    const myId = profile?._id || profile?.id;
    if (!myId) return;

    const pusherKey = process.env.NEXT_PUBLIC_PUSHER_KEY || "90534c3c45de5357aa9a";
    const pusherCluster = process.env.NEXT_PUBLIC_PUSHER_CLUSTER || "ap2";
    let pusherInstance: any = null;
    let channel: any = null;

    import("pusher-js").then(({ default: Pusher }) => {
      pusherInstance = new Pusher(pusherKey, {
        cluster: pusherCluster,
        authEndpoint: `${process.env.NEXT_PUBLIC_API_URL || "https://arena-x-pn24.onrender.com/api"}/pusher/auth`,
        auth: {
          headers: {
            Authorization: `Bearer ${localStorage.getItem("token")}`
          }
        }
      });

      channel = pusherInstance.subscribe(`private-user-${myId}`);

      channel.bind("message-received", (data: any) => {
        const newMsg = data.message;

        // If we are currently on the messages page, the page level listener handles this message.
        if (typeof window !== "undefined" && window.location.pathname.startsWith("/messages")) {
          return;
        }

        import("@/lib/chatCacheSync").then(({ patchCacheWithIncomingMessage }) => {
          patchCacheWithIncomingMessage(newMsg, myId, null);
        });
      });

      channel.bind("call-initiated", (data: any) => {
        // If we're already on the messages page with this person, the page handles it
        if (typeof window !== "undefined" && window.location.pathname.startsWith("/messages")) {
          return;
        }
        setIncomingCall(data);
      });

      channel.bind("new-notification", () => {
        setHasNewNotification(true);
      });

      channel.bind("force-logout", (data: any) => {
        alert(data.reason || "Your session has been terminated by an administrator.");
        localStorage.removeItem("token");
        localStorage.removeItem("user");
        document.cookie = "access_token=; path=/; expires=Thu, 01 Jan 1970 00:00:00 GMT";
        window.location.href = "/auth";
      });
    });

    return () => {
      if (channel && pusherInstance) {
        channel.unbind_all();
        pusherInstance.unsubscribe(`private-user-${myId}`);
        pusherInstance.disconnect();
      }
    };
  }, [profile]);


  if (checkingAuth) {
    return (
      <div style={{
        minHeight: "100dvh",
        background: "var(--surface-base)",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        flexDirection: "column",
        gap: 16
      }}>
        <motion.div
          animate={{ rotate: 360 }}
          transition={{ duration: 1.2, repeat: Infinity, ease: "linear" }}
          style={{
            width: 48,
            height: 48,
            border: "4px solid rgba(188,19,254,0.15)",
            borderTopColor: "var(--purple)",
            borderRadius: "50%"
          }}
        />
        <span style={{ fontFamily: "var(--font-data)", fontSize: "0.8rem", color: "var(--outline)", letterSpacing: "0.1em" }}>
          VERIFYING ACCESS CRITICAL PATH...
        </span>
      </div>
    );
  }

  return (
    <div className="app-wrapper" style={{ position: "relative" }}>
      {/* Dynamic gamer backgrounds */}
      <CyberGrid />
      <ParticleField count={12} />

      {/* Sidebar */}
      <Sidebar isMobileOpen={isMobileMenuOpen} setIsMobileOpen={setIsMobileMenuOpen} />

      {/* Main Content Area */}
      <div className="arena-main" style={{ position: "relative", zIndex: 1, /* overflow: "hidden" */ }}>
        {/* Global 21st.dev Ambient Glow for all Protected Pages */}
        <div className="absolute top-0 left-1/2 -translate-x-1/2 w-[80vw] h-[600px] bg-primary-container/10 blur-[150px] rounded-full pointer-events-none -z-10 mix-blend-screen opacity-70"></div>

        <Topbar
          hasNewNotification={hasNewNotification}
          setHasNewNotification={setHasNewNotification}
          onMenuClick={() => setIsMobileMenuOpen(true)}
        />
        <main style={{ padding: "32px max(24px, 4vw)", minHeight: "calc(100dvh - 60px)" }}>
          {children}
        </main>
      </div>

      <GlobalCallModal incomingCall={incomingCall} onDismiss={() => setIncomingCall(null)} />


    </div>
  );
}
