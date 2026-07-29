"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { api } from "@/lib/api";

// Global cache to prevent duplicate fetches for the same username across multiple mentions
const mentionUserCache = new Map<string, any>();

export default function MentionToken({ token }: { token: string }) {
  const [user, setUser] = useState<any>(undefined); // undefined = loading, null = not found
  const [isHovering, setIsHovering] = useState(false);
  const username = token.slice(1);

  useEffect(() => {
    // If it's just "@" without a name, don't fetch
    if (token.length <= 1) {
      setUser(null);
      return;
    }

    const lowerUsername = username.toLowerCase();
    if (mentionUserCache.has(lowerUsername)) {
      setUser(mentionUserCache.get(lowerUsername));
      return;
    }

    // Debounce slightly or just fetch immediately
    let isMounted = true;
    api.users.search(username, 5)
      .then(results => {
        if (!isMounted) return;
        
        // Find exact match (case-insensitive) on username or name
        const exactMatch = results?.find((r: any) => 
          (r.username || "").toLowerCase() === lowerUsername || 
          (r.name || "").toLowerCase() === lowerUsername
        );

        if (exactMatch) {
          mentionUserCache.set(lowerUsername, exactMatch);
          setUser(exactMatch);
        } else {
          mentionUserCache.set(lowerUsername, null);
          setUser(null);
        }
      })
      .catch(() => {
        if (isMounted) setUser(null);
      });

    return () => { isMounted = false; };
  }, [token, username]);

  // While loading, render plain text with slight opacity
  if (user === undefined) {
    return <span style={{ opacity: 0.7 }}>{token}</span>;
  }

  // If user does not exist, return just the plain text (no mention format)
  if (user === null) {
    return <span>{token}</span>;
  }

  // If user exists, render the special Mention formatting + Hover Card
  return (
    <div 
      style={{ display: "inline-block", position: "relative" }}
      onMouseEnter={() => setIsHovering(true)}
      onMouseLeave={() => setIsHovering(false)}
    >
      <Link 
        href={`/profile?u=${user.username || user.name}`} 
        style={{ 
          color: "#00eefc", 
          fontWeight: 700, 
          background: "rgba(0, 238, 252, 0.12)", 
          padding: "1px 5px", 
          borderRadius: 4, 
          textDecoration: "none" 
        }}
      >
        {token}
      </Link>

      {/* Hover Card */}
      {isHovering && (
        <div style={{
          position: "absolute",
          bottom: "100%",
          left: "50%",
          transform: "translateX(-50%)",
          marginBottom: 8,
          width: 220,
          background: "#12141a",
          border: "1px solid rgba(0, 238, 252, 0.4)",
          borderRadius: 12,
          padding: 12,
          boxShadow: "0 10px 25px rgba(0,0,0,0.8), 0 0 15px rgba(0,238,252,0.1)",
          zIndex: 100,
          display: "flex",
          flexDirection: "column",
          gap: 10,
          pointerEvents: "none" // so hover doesn't get confused
        }}>
          <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
            <img 
              src={user.avatar || `https://ui-avatars.com/api/?name=${encodeURIComponent(user.name || "User")}&background=bc13fe&color=fff`} 
              alt={user.name} 
              style={{ width: 44, height: 44, borderRadius: "50%", objectFit: "cover", border: "2px solid #00eefc" }}
            />
            <div>
              <div style={{ fontSize: "0.9rem", fontWeight: 700, color: "#fff", lineHeight: 1.2 }}>{user.name}</div>
              <div style={{ fontSize: "0.7rem", color: "var(--outline)" }}>@{user.username || user.name}</div>
            </div>
          </div>
          
          <div style={{ display: "flex", gap: 8 }}>
            <div style={{ flex: 1, background: "rgba(255,255,255,0.04)", borderRadius: 6, padding: "6px", textAlign: "center" }}>
              <div style={{ fontSize: "0.6rem", color: "var(--outline)", textTransform: "uppercase" }}>Level</div>
              <div style={{ fontSize: "0.85rem", fontWeight: 700, color: "#fff" }}>{user.level || 1}</div>
            </div>
            <div style={{ flex: 1, background: "rgba(255,255,255,0.04)", borderRadius: 6, padding: "6px", textAlign: "center" }}>
              <div style={{ fontSize: "0.6rem", color: "var(--outline)", textTransform: "uppercase" }}>Rank</div>
              <div style={{ fontSize: "0.85rem", fontWeight: 700, color: "var(--purple-glow)" }}>{user.rank || "Player"}</div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
