"use client";

import { useEffect } from "react";
import { requestForToken } from "../lib/messaging";

export default function NotificationInit() {
  useEffect(() => {
    const checkAndInit = async () => {
      // Wait for localStorage token to exist (indicating the user is logged in)
      const token = typeof window !== "undefined" ? localStorage.getItem("token") : null;
      if (!token) return;

      // Small delay to let page mount and settle
      await new Promise((resolve) => setTimeout(resolve, 2500));
      try {
        console.log("Initializing push notifications registration...");
        await requestForToken();
      } catch (err) {
        console.error("Failed to initialize push notifications:", err);
      }
    };

    checkAndInit();

    // Listen for custom login events if there are any, or just check periodically/on storage change
    const handleStorageChange = () => {
      checkAndInit();
    };
    window.addEventListener("storage", handleStorageChange);
    return () => window.removeEventListener("storage", handleStorageChange);
  }, []);

  return null;
}
