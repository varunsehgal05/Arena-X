"use client";

import { useEffect } from "react";

export default function PusherGlobalInit() {
  useEffect(() => {
    const initPusher = async () => {
      const token = typeof window !== "undefined" ? localStorage.getItem("token") : null;
      const storedUser = typeof window !== "undefined" ? localStorage.getItem("user") : null;
      if (!token || !storedUser) return;

      let user: any = null;
      try {
        user = JSON.parse(storedUser);
      } catch {
        return;
      }

      const myId = user?._id || user?.id;
      if (!myId) return;

      const pusherKey = process.env.NEXT_PUBLIC_PUSHER_KEY || "90534c3c45de5357aa9a";
      const pusherCluster = process.env.NEXT_PUBLIC_PUSHER_CLUSTER || "ap2";

      try {
        const { default: Pusher } = await import("pusher-js");
        const pusherInstance = new Pusher(pusherKey, {
          cluster: pusherCluster,
          authEndpoint: `${process.env.NEXT_PUBLIC_API_URL || "https://arena-x-pn24.onrender.com/api"}/pusher/auth`,
          auth: {
            headers: {
              Authorization: `Bearer ${localStorage.getItem("token")}`
            }
          }
        });

        const channel = pusherInstance.subscribe(`private-user-${myId}`);

        channel.bind("force-logout", (data: any) => {
          alert(data.reason || "Your session has been terminated by an administrator.");
          localStorage.removeItem("token");
          localStorage.removeItem("user");
          document.cookie = "access_token=; path=/; expires=Thu, 01 Jan 1970 00:00:00 GMT";
          window.location.href = "/auth";
        });

        return () => {
          channel.unbind_all();
          pusherInstance.unsubscribe(`private-user-${myId}`);
        };
      } catch (err) {
        console.error("Failed to load pusher-js globally:", err);
      }
    };

    let cleanupFn: any = null;
    initPusher().then(cleanup => {
      cleanupFn = cleanup;
    });

    return () => {
      if (cleanupFn) cleanupFn();
    };
  }, []);

  return null;
}
