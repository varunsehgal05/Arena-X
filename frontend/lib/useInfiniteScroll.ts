"use client";

import { useCallback, useEffect, useRef, useState } from "react";

type FetchFn<T> = (page: number, pageSize: number) => Promise<T[]>;

type Options = {
  pageSize?: number;
  enabled?: boolean;
};

type State<T> = {
  items: T[];
  loading: boolean;
  hasMore: boolean;
  page: number;
  error: string | null;
};

type Return<T> = {
  items: T[];
  loading: boolean;
  hasMore: boolean;
  error: string | null;
  retry: () => void;
  containerRef: React.RefObject<HTMLDivElement | null>;
};

export function useInfiniteScroll<T>(
  fetchFn: FetchFn<T>,
  options: Options = {}
): Return<T> {
  const { pageSize = 20, enabled = true } = options;

  const [state, setState] = useState<State<T>>({
    items: [],
    loading: false,
    hasMore: true,
    page: 0,
    error: null,
  });

  const sentinelRef = useRef<HTMLDivElement | null>(null);
  const loadingRef = useRef(false);
  const abortRef = useRef(false);

  const loadPage = useCallback(
    async (page: number, replace = false) => {
      if (loadingRef.current) return;
      loadingRef.current = true;

      setState((prev) => ({ ...prev, loading: true, error: null }));

      try {
        const items = await fetchFn(page, pageSize);

        setState((prev) => ({
          items: replace ? items : [...prev.items, ...items],
          loading: false,
          hasMore: items.length >= pageSize,
          page,
          error: null,
        }));
      } catch (err) {
        setState((prev) => ({
          ...prev,
          loading: false,
          error: err instanceof Error ? err.message : "Failed to load data",
        }));
      } finally {
        loadingRef.current = false;
      }
    },
    [fetchFn, pageSize]
  );

  // Initial load
  useEffect(() => {
    if (!enabled) return;
    abortRef.current = false;
    setState((prev) => ({ ...prev, items: [], page: 0, hasMore: true }));
    loadPage(0, true);

    return () => {
      abortRef.current = true;
    };
  }, [enabled, loadPage]);

  // Infinite scroll observer
  useEffect(() => {
    if (!enabled || !state.hasMore || state.loading) return;

    const sentinel = sentinelRef.current;
    if (!sentinel) return;

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0].isIntersecting && !loadingRef.current) {
          loadPage(state.page + 1, false);
        }
      },
      { rootMargin: "200px" }
    );

    observer.observe(sentinel);
    return () => observer.disconnect();
  }, [enabled, state.hasMore, state.loading, state.page, loadPage]);

  const retry = useCallback(() => {
    const page = state.items.length === 0 ? 0 : state.page;
    loadPage(page, true);
  }, [state.items.length, state.page, loadPage]);

  return {
    items: state.items,
    loading: state.loading,
    hasMore: state.hasMore,
    error: state.error,
    retry,
    containerRef: sentinelRef,
  };
}
