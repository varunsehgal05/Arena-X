"use client";

import { useCallback, useEffect, useRef, useState } from "react";

type UseLiveDataOptions = {
  /** Poll interval in ms. Default 30s. Set 0 to disable polling. */
  interval?: number;
  /** Fetch immediately on mount. Default true. */
  enabled?: boolean;
};

type UseLiveDataResult<T> = {
  data: T | undefined;
  loading: boolean;
  error: string | null;
  refresh: () => Promise<void>;
};

export function useLiveData<T>(
  fetcher: () => Promise<T>,
  options: UseLiveDataOptions = {}
): UseLiveDataResult<T> {
  const { interval = 30000, enabled = true } = options;
  const [data, setData] = useState<T | undefined>(undefined);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const fetcherRef = useRef(fetcher);
  fetcherRef.current = fetcher;

  const refresh = useCallback(async () => {
    try {
      setError(null);
      const result = await fetcherRef.current();
      setData(result);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load data");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (!enabled) {
      setLoading(false);
      return;
    }

    refresh();

    if (interval <= 0) return;

    const timer = setInterval(refresh, interval);
    return () => clearInterval(timer);
  }, [enabled, interval, refresh]);

  return { data, loading, error, refresh };
}
