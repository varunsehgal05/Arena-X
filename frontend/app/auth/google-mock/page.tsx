"use client";
import { useEffect, useState } from "react";

export default function GoogleMockPage() {
  const [loadingEmail, setLoadingEmail] = useState<string | null>(null);

  const accounts = [
    { name: "ArenaX Commander", email: "varun@arenax.gg", avatar: "https://lh3.googleusercontent.com/a/default-user=s96-c" },
    { name: "ArenaX Support", email: "arenaxgamingworld@gmail.com", avatar: "https://lh3.googleusercontent.com/a/default-user=s96-c" },
    { name: "Guest Gamer", email: "guest@arenax.gg", avatar: "https://lh3.googleusercontent.com/a/default-user=s96-c" }
  ];

  const handleSelect = async (email: string, name: string) => {
    setLoadingEmail(email);
    try {
      const res = await fetch("https://arena-x-pn24.onrender.com/api/auth/google", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, name })
      });
      const data = await res.json();
      if (data.success && data.token) {
        if (window.opener) {
          window.opener.postMessage({ type: "google-success", token: data.token, user: data.user }, "*");
        }
        window.close();
      } else {
        alert(data.message || "Simulated Google Login failed.");
        setLoadingEmail(null);
      }
    } catch (err) {
      console.error(err);
      alert("Failed to connect to backend server.");
      setLoadingEmail(null);
    }
  };

  return (
    <div style={{
      minHeight: "100vh",
      background: "#fff",
      color: "#3c4043",
      fontFamily: "'Roboto', sans-serif",
      display: "flex",
      flexDirection: "column",
      alignItems: "center",
      justifyContent: "center",
      padding: 20
    }}>
      <div style={{
        width: "100%",
        maxWidth: 400,
        border: "1px solid #dadce0",
        borderRadius: 8,
        padding: "40px 30px",
        boxSizing: "border-box",
        textAlign: "center"
      }}>
        {/* Google Logo */}
        <div style={{ display: "flex", justifyContent: "center", marginBottom: 16 }}>
          <svg width="74" height="24" viewBox="0 0 74 24">
            <path fill="#4285F4" d="M12.24 10.285V14.4h6.887c-.648 2.41-2.519 4.114-6.887 4.114-4.907 0-8.868-4.004-8.868-8.914 0-4.91 3.961-8.914 8.868-8.914 2.14 0 4.07.76 5.587 2.19l3.14-3.14C18.847 1.847 15.772.8 12.24.8 5.617.8.2 6.217.2 12.8s5.417 12 12.04 12c6.907 0 11.488-4.852 11.488-11.714 0-.788-.088-1.536-.252-2.2H12.24z"/>
            <path fill="#EA4335" d="M30.74 7.6c-4.248 0-7.7 3.327-7.7 7.7 0 4.35 3.452 7.7 7.7 7.7s7.7-3.35 7.7-7.7c0-4.373-3.452-7.7-7.7-7.7zm0 11.428c-2.343 0-4.269-1.925-4.269-4.269s1.926-4.269 4.269-4.269c2.343 0 4.269 1.925 4.269 4.269s-1.926 4.269-4.269 4.269z"/>
            <path fill="#FBBC05" d="M47.74 7.6c-4.248 0-7.7 3.327-7.7 7.7 0 4.35 3.452 7.7 7.7 7.7s7.7-3.35 7.7-7.7c0-4.373-3.452-7.7-7.7-7.7zm0 11.428c-2.343 0-4.269-1.925-4.269-4.269s1.926-4.269 4.269-4.269c2.343 0 4.269 1.925 4.269 4.269s-1.926 4.269-4.269 4.269z"/>
            <path fill="#4285F4" d="M63.74 7.6c-4.05 0-7.373 3.393-7.373 7.7 0 4.288 3.323 7.7 7.373 7.7 2.451 0 4.223-1.006 5.251-2.21v1.86c0 2.932-1.575 4.507-4.113 4.507-2.079 0-3.369-1.488-3.9-2.735l-3.588 1.488c1.05 2.516 3.829 5.508 7.488 5.508 4.288 0 7.898-2.538 7.898-8.028V8.125h-3.916v1.553c-.94-1.072-2.713-2.078-5.251-2.078zm.35 11.428c-2.343 0-4.093-1.925-4.093-4.269s1.75-4.269 4.093-4.269c2.32 0 4.093 1.925 4.093 4.269s-1.773 4.269-4.093 4.269z"/>
            <path fill="#34A853" d="M72.24.8h4.025v23.2H72.24z"/>
          </svg>
        </div>

        <h1 style={{ fontSize: "1.5rem", fontWeight: 400, margin: "0 0 8px 0" }}>Sign in</h1>
        <p style={{ fontSize: "1rem", color: "#5f6368", margin: "0 0 28px 0" }}>to continue to Arena-X</p>

        <div style={{ textAlign: "left", marginBottom: 24 }}>
          {accounts.map(acc => (
            <button
              key={acc.email}
              disabled={loadingEmail !== null}
              onClick={() => handleSelect(acc.email, acc.name)}
              style={{
                width: "100%",
                background: "transparent",
                border: "none",
                borderBottom: "1px solid #dadce0",
                padding: "12px 0",
                display: "flex",
                alignItems: "center",
                gap: 12,
                cursor: loadingEmail !== null ? "default" : "pointer",
                textAlign: "left",
                outline: "none"
              }}
            >
              <img src={acc.avatar} alt={acc.name} style={{ width: 32, height: 32, borderRadius: "50%" }} />
              <div style={{ flex: 1 }}>
                <div style={{ fontSize: "0.875rem", fontWeight: 500, color: "#3c4043" }}>{acc.name}</div>
                <div style={{ fontSize: "0.75rem", color: "#5f6368" }}>{acc.email}</div>
              </div>
              {loadingEmail === acc.email && (
                <div style={{
                  width: 16, height: 16,
                  border: "2px solid #ccc",
                  borderTopColor: "#4285F4",
                  borderRadius: "50%",
                  animation: "googleSpin 0.8s linear infinite"
                }} />
              )}
            </button>
          ))}
        </div>

        <div style={{ fontSize: "0.75rem", color: "#5f6368", lineHeight: 1.5, textAlign: "left" }}>
          To continue, Google will share your name, email address, language preference, and profile picture with Arena-X.
        </div>
      </div>
      
      <style jsx global>{`
        @keyframes googleSpin {
          0% { transform: rotate(0deg); }
          100% { transform: rotate(360deg); }
        }
      `}</style>
    </div>
  );
}
