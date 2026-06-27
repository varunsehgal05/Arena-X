// firebase-messaging-sw.js
importScripts("https://www.gstatic.com/firebasejs/10.8.0/firebase-app-compat.js");
importScripts("https://www.gstatic.com/firebasejs/10.8.0/firebase-messaging-compat.js");

// Initialize Firebase inside the Service Worker context
firebase.initializeApp({
  apiKey: "AIzaSyAcYGVLqMb4JSFvdFJMBMGGpjBbbSMWaMc",
  authDomain: "arenax-c91ba.firebaseapp.com",
  projectId: "arenax-c91ba",
  storageBucket: "arenax-c91ba.firebasestorage.app",
  messagingSenderId: "1007588535470",
  appId: "1:1007588535470:web:1059d846011bda13e5d13f",
});

const messaging = firebase.messaging();

messaging.onBackgroundMessage((payload) => {
  console.log("[firebase-messaging-sw.js] Received background message ", payload);
  const notificationTitle = payload.notification.title || "ARENA X Notification";
  const notificationOptions = {
    body: payload.notification.body || "",
    icon: payload.notification.image || "/favicon.ico",
  };

  self.registration.showNotification(notificationTitle, notificationOptions);
});
