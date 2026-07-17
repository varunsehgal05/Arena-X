type CacheEntry<T> = { data: T; timestamp: number };

const CACHE_PREFIX = 'chat:';
const MAX_AGE_MS = 5 * 60 * 1000; // 5 minutes cache TTL

export function getCachedMessages<T>(channelId: string): T | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = sessionStorage.getItem(CACHE_PREFIX + channelId);
    if (!raw) return null;
    const entry: CacheEntry<T> = JSON.parse(raw);
    if (Date.now() - entry.timestamp > MAX_AGE_MS) {
      sessionStorage.removeItem(CACHE_PREFIX + channelId);
      return null;
    }
    return entry.data;
  } catch {
    return null; // Silent catch for malformed entries
  }
}

export function setCachedMessages<T>(channelId: string, data: T) {
  if (typeof window === 'undefined') return;
  try {
    sessionStorage.setItem(
      CACHE_PREFIX + channelId,
      JSON.stringify({ data, timestamp: Date.now() })
    );
  } catch (err) {
    // sessionStorage full or private browsing mode
  }
}

export function clearCachedMessages(channelId: string) {
  if (typeof window === 'undefined') return;
  sessionStorage.removeItem(CACHE_PREFIX + channelId);
}
