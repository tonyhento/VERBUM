import { useFocusEffect } from 'expo-router';
import { useCallback, useEffect, useRef, useState } from 'react';

import { useUserDataStore } from '@/state/userDataStore';

export interface PagedList<T> {
  items: T[];
  status: 'loading' | 'ready' | 'error';
  error: Error | null;
  hasMore: boolean;
  loadMore: () => void;
  reload: () => void;
}

/**
 * Lista paginada a partir do SQLite (sem carregar tudo na memória).
 * Recarrega a primeira página no foco e quando dados pessoais mudam.
 */
export function usePagedList<T>(
  fetchPage: (limit: number, offset: number) => Promise<T[]>,
  deps: unknown[],
  pageSize = 30,
): PagedList<T> {
  const revision = useUserDataStore((s) => s.revision);
  const [items, setItems] = useState<T[]>([]);
  const [status, setStatus] = useState<PagedList<T>['status']>('loading');
  const [error, setError] = useState<Error | null>(null);
  const [hasMore, setHasMore] = useState(true);
  const [nonce, setNonce] = useState(0);
  const fetchRef = useRef(fetchPage);
  const busy = useRef(false);
  useEffect(() => {
    fetchRef.current = fetchPage;
  });

  useEffect(() => {
    let active = true;
    busy.current = true;
    fetchRef
      .current(pageSize, 0)
      .then((page) => {
        if (!active) return;
        setItems(page);
        setHasMore(page.length === pageSize);
        setStatus('ready');
        setError(null);
      })
      .catch((e: unknown) => {
        if (!active) return;
        setError(e instanceof Error ? e : new Error(String(e)));
        setStatus('error');
      })
      .finally(() => {
        busy.current = false;
      });
    return () => {
      active = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [...deps, revision, nonce, pageSize]);

  const reload = useCallback(() => setNonce((n) => n + 1), []);
  useFocusEffect(reload);

  const loadMore = useCallback(() => {
    if (busy.current || !hasMore || status !== 'ready') return;
    busy.current = true;
    fetchRef
      .current(pageSize, items.length)
      .then((page) => {
        setItems((prev) => [...prev, ...page]);
        setHasMore(page.length === pageSize);
      })
      .catch(() => undefined)
      .finally(() => {
        busy.current = false;
      });
  }, [hasMore, status, pageSize, items.length]);

  return { items, status, error, hasMore, loadMore, reload };
}
