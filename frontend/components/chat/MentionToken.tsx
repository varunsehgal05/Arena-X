"use client";

import { useState, useEffect, useRef } from "react";
import Link from "next/link";
import { api } from "@/lib/api";
import { createPortal } from "react-dom";

// Global cache to prevent duplicate fetches for the same username across multiple mentions
const mentionUserCache = new Map<string, any>();

export default function MentionToken({ token }: { token: string }) {
  const [user, setUser] = useState<any>(undefined); // undefined = loading, null = not found
  const [isHovering, setIsHovering] = useState(false);
  const [coords, setCoords] = useState({ top: 0, left: 0 });
  const linkRef = useRef<HTMLAnchorElement>(null);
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

    let isMounted = true;
    api.users.search(username, 5)
      .then(results => {
        if (!isMounted) return;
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

  const handleMouseEnter = () => {
    if (linkRef.current) {
      const rect = linkRef.current.getBoundingClientRect();
      setCoords({
        top: rect.top,
        left: rect.left + rect.width / 2,
      });
    }
    setIsHovering(true);
  };

  if (user === undefined) return <span style={{ opacity: 0.7 }}>{token}</span>;
  if (user === null) return <span>{token}</span>;

  return (
    <div 
      style={{ display: "inline-block" }}
      onMouseEnter={handleMouseEnter}
      onMouseLeave={() => setIsHovering(false)}
    >
      <Link 
        ref={linkRef}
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

      {isHovering && typeof window !== "undefined" && createPortal(
        <div style={{
          position: "fixed",
          top: coords.top - 8,
          left: coords.left,
          transform: "translate(-50%, -100%)",
          width: 220,
          background: "#12141a",
          border: "1px solid rgba(0, 238, 252, 0.4)",
          borderRadius: 12,
          padding: 12,
          boxShadow: "0 10px 25px rgba(0,0,0,0.8), 0 0 15px rgba(0,238,252,0.1)",
          zIndex: 999999,
          display: "flex",
          flexDirection: "column",
          gap: 10,
          pointerEvents: "none"
        }}>
          <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
            <img 
              src={user.avatar || `https://api.dicebear.com/7.x/initials/svg?seed=${encodeURIComponent(user.name || "User")}&background=bc13fe&color=fff`} 
              alt={user.name} 
              style={{ width: 44, height: 44, borderRadius: "50%", objectFit: "cover", border: "2px solid #00eefc" }}
              onError={(e) => {
                // Fallback if image fails to load
                (e.target as HTMLImageElement).src = `https://api.dicebear.com/7.x/initials/svg?seed=${encodeURIComponent(user.name || "User")}&background=bc13fe&color=fff`;
              }}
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
        </div>,
        document.body
      )}
    </div>
  );
}
