"use client";

import { useMemo, useRef } from "react";
import { useVirtualizer } from "@tanstack/react-virtual";
import { Trophy, TrendingUp } from "lucide-react";

type LeaderboardEntry = {
  points: number;
  wins?: number;
  losses?: number;
  rank?: number;
  user?: {
    _id?: string;
    name?: string;
    username?: string;
    avatar?: string;
    elo?: number;
    clan?: {
      _id?: string;
      id?: string;
      name?: string;
      tag?: string;
      logo?: string;
    };
  };
};

type Props = {
  leaderboard?: LeaderboardEntry[];
  myClanId?: string | null;
  getUserId?: (user?: LeaderboardEntry["user"]) => string | undefined;
  avatarUrl?: (seed: string, color?: string, size?: number) => string;
  onRowClick?: (entry: LeaderboardEntry) => void;
  maxRows?: number;
  rowHeight?: number;
};

const ROW_HEIGHT_DEFAULT = 56;

export default function VirtualizedLeaderboard({
  leaderboard = [],
  myClanId,
  getUserId,
  avatarUrl,
  onRowClick,
  maxRows = 200,
  rowHeight = ROW_HEIGHT_DEFAULT,
}: Props) {
  const parentRef = useRef<HTMLDivElement | null>(null);

  const items = useMemo(
    () => leaderboard.filter(Boolean).slice(0, maxRows),
    [leaderboard, maxRows]
  );

  const virtualizer = useVirtualizer({
    count: items.length,
    getScrollElement: () => parentRef.current,
    estimateSize: () => rowHeight,
    overscan: 8,
  });

  const totalHeight = virtualizer.getTotalSize();
  const virtualItems = virtualizer.getVirtualItems();

  if (!items.length) {
    return (
      <div className="glass-card overflow-hidden">
        <div className="p-8 text-center text-on-surface-variant text-sm uppercase tracking-widest">
          No leaderboard data found
        </div>
      </div>
    );
  }

  return (
    <div className="glass-card overflow-hidden">
      <div
        ref={parentRef}
        style={{
          maxHeight: Math.min(items.length * rowHeight, 520),
          overflowY: "auto",
          overscrollBehavior: "contain",
        }}
      >
        <div style={{ height: totalHeight, position: "relative", width: "100%" }}>
          <div className="w-full text-left text-sm">
            <div className="sticky top-0 z-10 bg-black/60 backdrop-blur supports-[backdrop-filter]:bg-black/40 border-b border-white/10 uppercase tracking-widest text-[10px] text-on-surface">
              <div
                className="grid items-center px-4"
                style={{
                  gridTemplateColumns: "56px minmax(0, 1fr) 96px 112px 136px",
                  gap: "16px",
                  height: rowHeight,
                }}
              >
                <div>Rank</div>
                <div>Competitor</div>
                <div>Tag</div>
                <div className="text-right">Points</div>
                <div className="text-right">Record</div>
              </div>
            </div>
          </div>

          {virtualItems.map((virtualRow) => {
            const raw = items[virtualRow.index];
            const item: LeaderboardEntry = typeof raw === "object" ? raw : ({} as LeaderboardEntry);
            const userObj = item.user ?? {};

            const rank =
              item.rank ??
              (typeof raw === "object" && raw !== null && "rank" in raw
                ? (raw as any).rank
                : virtualRow.index + 1);

            const wins = item.wins ?? userObj.stats?.wins ?? 0;
            const losses = item.losses ?? userObj.stats?.losses ?? 0;

            const name =
              userObj.clan?.name ||
              userObj.name ||
              userObj.username ||
              "Player";
            const tag =
              userObj.clan?.tag ||
              (userObj.tag as string | undefined) ||
              "";

            const logo =
              userObj.clan?.logo ||
              (userObj.avatar as string | undefined) ||
              "";

            const isMyTeam =
              Boolean(myClanId && getUserId && userObj._id
                ? getUserId(userObj) === myClanId
                : false);

            const rowTop = virtualRow.startLocation + (virtualRow.index === 0 ? rowHeight : 0);
            const imgSrc = logo?.startsWith?.("http")
              ? logo
              : avatarUrl
                ? avatarUrl(logo || name, isMyTeam ? "5cdda5" : "ffffff", 24)
                : "";

            const rankColorClass =
              rank === 1
                ? "text-[#FFD700]"
                : rank === 2
                  ? "text-[#C0C0C0]"
                  : rank === 3
                    ? "text-[#CD7F32]"
                    : "text-on-surface";

            return (
              <div
                key={virtualRow.key}
                role="row"
                aria-rowindex={virtualRow.index + 2}
                tabIndex={0}
                onClick={() => onRowClick?.(item)}
                onKeyDown={(event) => {
                  if (event.key === "Enter") onRowClick?.(item);
                }}
                className="border-b border-white/5 hover:bg-white/5 transition-colors"
                style={{
                  position: "absolute",
                  top: 0,
                  left: 0,
                  width: "100%",
                  transform: `translateY(${rowTop}px)`,
                  height: rowHeight,
                }}
              >
                <div
                  className="grid items-center px-4"
                  style={{
                    gridTemplateColumns: "56px minmax(0, 1fr) 96px 112px 136px",
                    gap: "16px",
                    height: "100%",
                  }}
                >
                  <div>
                    <span className={`font-stats-number text-lg ${rankColorClass}`}>
                      0{rank}
                    </span>
                  </div>
                  <div className="flex items-center gap-3 overflow-hidden">
                    {imgSrc ? (
                      <img
                        src={imgSrc}
                        alt={name}
                        className="w-6 h-6 border border-white/20 shrink-0"
                      />
                    ) : (
                      <span className="inline-flex w-6 h-6 border border-white/20 shrink-0 items-center justify-center text-[10px] font-bold uppercase text-on-surface">
                        {name?.[0]}
                      </span>
                    )}
                    <span
                      className={`font-bold uppercase truncate ${isMyTeam ? "text-primary-container" : "text-white"}`}
                      title={name}
                    >
                      {name}
                    </span>
                  </div>
                  <div className="text-xs font-bold uppercase tracking-widest text-on-surface truncate">
                    {tag || "---"}
                  </div>
                  <div className="text-right font-stats-number text-lg text-primary-container">
                    {Number(item.points ?? 0).toLocaleString("en-IN")}
                  </div>
                  <div className="text-right text-xs font-bold uppercase tracking-widest text-on-surface-variant">
                    {wins}W / {losses}L
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}