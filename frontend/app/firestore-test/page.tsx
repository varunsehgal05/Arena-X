"use client";
import { useEffect, useState } from "react";
import { db } from "@/lib/firebase";
import { collection, addDoc, getDocs, query, orderBy, limit, serverTimestamp, onSnapshot } from "firebase/firestore";

export default function FirestoreTestPage() {
  const [status, setStatus] = useState<string>("Checking Firestore connection...");
  const [messages, setMessages] = useState<any[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [input, setInput] = useState("");
  const [sending, setSending] = useState(false);

  // Real-time listener on test_messages collection
  useEffect(() => {
    const q = query(
      collection(db, "test_messages"),
      orderBy("createdAt", "asc")
    );

    const unsubscribe = onSnapshot(q, (snapshot) => {
      const msgs = snapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data(),
        createdAt: doc.data().createdAt?.toDate?.()?.toISOString() || "pending..."
      }));
      setMessages(msgs);
      setStatus(`✅ Firestore connected! ${msgs.length} messages loaded in real-time.`);
      setError(null);
    }, (err) => {
      console.error("Firestore error:", err);
      setError(`❌ Firestore Error: ${err.message}`);
      setStatus("Connection failed");

      // Check for common issues
      if (err.message.includes("PERMISSION_DENIED")) {
        setError(`❌ PERMISSION_DENIED — Firestore security rules are blocking access. Go to Firebase Console → Firestore → Rules and allow read/write on your collections.`);
      } else if (err.message.includes("FAILED_PRECONDITION") || err.message.includes("index")) {
        setError(`❌ Missing composite index — Click the link in the browser console (F12) to auto-create it.`);
      }
    });

    return () => unsubscribe();
  }, []);

  const sendTestMessage = async () => {
    if (!input.trim() || sending) return;
    setSending(true);
    try {
      await addDoc(collection(db, "test_messages"), {
        content: input.trim(),
        sender: "test_user_" + Math.random().toString(36).slice(2, 6),
        createdAt: serverTimestamp()
      });
      setInput("");
    } catch (err: any) {
      setError(`❌ Write error: ${err.message}`);
    }
    setSending(false);
  };

  return (
    <div style={{ padding: 40, maxWidth: 600, margin: "0 auto", fontFamily: "monospace", color: "#fff", background: "#0a0a0f", minHeight: "100vh" }}>
      <h1 style={{ color: "#a855f7", marginBottom: 8 }}>🔥 Firestore Connection Test</h1>
      <p style={{ color: "#888", marginBottom: 20 }}>
        Project: <strong>arenax-c91ba</strong>
      </p>

      <div style={{ padding: 16, borderRadius: 8, background: error ? "rgba(239,68,68,0.1)" : "rgba(34,197,94,0.1)", border: `1px solid ${error ? "#ef4444" : "#22c55e"}`, marginBottom: 20 }}>
        <p style={{ margin: 0, color: error ? "#ef4444" : "#22c55e" }}>{error || status}</p>
      </div>

      <div style={{ display: "flex", gap: 8, marginBottom: 20 }}>
        <input
          value={input}
          onChange={e => setInput(e.target.value)}
          onKeyDown={e => e.key === "Enter" && sendTestMessage()}
          placeholder="Type a test message..."
          style={{ flex: 1, padding: "8px 12px", borderRadius: 6, background: "#1a1a2e", border: "1px solid #333", color: "#fff" }}
        />
        <button
          onClick={sendTestMessage}
          disabled={!input.trim() || sending}
          style={{ padding: "8px 16px", borderRadius: 6, background: "#a855f7", color: "#fff", border: "none", cursor: "pointer", opacity: sending ? 0.5 : 1 }}
        >
          {sending ? "..." : "Send"}
        </button>
      </div>

      <div style={{ border: "1px solid #222", borderRadius: 8, overflow: "hidden" }}>
        <div style={{ padding: "8px 12px", background: "#111", borderBottom: "1px solid #222", fontSize: 12, color: "#888" }}>
          Real-time messages ({messages.length})
        </div>
        {messages.length === 0 ? (
          <div style={{ padding: 20, textAlign: "center", color: "#555" }}>No messages yet. Send one above!</div>
        ) : (
          messages.map(m => (
            <div key={m.id} style={{ padding: "8px 12px", borderBottom: "1px solid #1a1a2e", fontSize: 13 }}>
              <span style={{ color: "#06b6d4" }}>{m.sender}</span>
              <span style={{ color: "#666", margin: "0 8px" }}>·</span>
              <span style={{ color: "#ccc" }}>{m.content}</span>
              <span style={{ color: "#555", marginLeft: 8, fontSize: 11 }}>{m.createdAt}</span>
            </div>
          ))
        )}
      </div>

      <div style={{ marginTop: 30, padding: 16, background: "#111", borderRadius: 8, fontSize: 12, color: "#888" }}>
        <strong style={{ color: "#fff" }}>Diagnostics:</strong>
        <ul style={{ margin: "8px 0 0", paddingLeft: 16 }}>
          <li>Firebase API Key: {process.env.NEXT_PUBLIC_FIREBASE_API_KEY ? "✅ Set" : "❌ Missing"}</li>
          <li>Firebase Project ID: {process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID ? `✅ ${process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID}` : "❌ Missing"}</li>
          <li>Firebase App ID: {process.env.NEXT_PUBLIC_FIREBASE_APP_ID ? "✅ Set" : "❌ Missing"}</li>
        </ul>
      </div>
    </div>
  );
}
