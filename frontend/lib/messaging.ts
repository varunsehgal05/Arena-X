import { getToken } from "firebase/messaging";
import { getFirebaseMessaging } from "./firebase";
import { api } from "./api";

export async function requestForToken() {
  if (typeof window === "undefined" || !("Notification" in window)) {
    console.warn("Notifications not supported in this environment");
    return null;
  }

  try {
    const permission = await Notification.requestPermission();
    if (permission === "granted") {
      const messaging = getFirebaseMessaging();
      if (!messaging) {
        console.warn("Firebase messaging could not be initialized");
        return null;
      }

      const token = await getToken(messaging, {
        vapidKey: process.env.NEXT_PUBLIC_FIREBASE_VAPID_KEY,
      });

      if (token) {
        console.log("FCM Token obtained:", token);
        // Save token to backend user profile
        try {
          await api.users.updateMe({ pushToken: token });
          console.log("FCM Token successfully synced to user profile in backend.");
        } catch (apiErr) {
          console.error("Failed to sync FCM Token to backend user profile:", apiErr);
        }
        return token;
      } else {
        console.warn("No registration token available. Request permission to generate one.");
        return null;
      }
    } else {
      console.log("Notification permission not granted:", permission);
      return null;
    }
  } catch (err) {
    console.error("An error occurred while retrieving token:", err);
    return null;
  }
}
