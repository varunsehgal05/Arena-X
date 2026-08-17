"use client";

import { useEffect } from "react";

export type HotkeyMap = Record<string, () => void>;

export function useHotkeys(map: HotkeyMap, enabled = true) {
  useEffect(() => {
    if (!enabled) return;

    const handler = (event: KeyboardEvent) => {
      const key =
        event.key === " " ? "Space" : String(event.key).toLowerCase();

      const combo = event.metaKey || event.ctrlKey
        ? `${event.metaKey || event.ctrlKey ? "meta+" : ""}${key}`
        : key;

      const action = map[combo];
      if (!action) return;

      const tag = event.target instanceof HTMLElement ? event.target.tagName : "";
      if (tag === "INPUT" || tag === "TEXTAREA" || (event.target as HTMLElement | null)?.isContentEditable) {
        return;
      }

      event.preventDefault();
      action();
    };

    window.addEventListener("keydown", handler);
    return () => window.removeEventListener("keydown", handler);
  }, [map, enabled]);
}