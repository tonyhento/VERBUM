import { useFocusEffect } from 'expo-router';
import { useCallback, useEffect, useRef, useState } from 'react';

import { useUserDataStore } from '@/state/userDataStore';

export type AsyncState<T> =
  | { status: 'loading'; data: T | null; error: null }
  | { status: 'ready'; data: T; error: null }
  | { status: 'error'; data: T | null; error: Error };

/**
 * Carrega dados do SQLite e recarrega quando a tela volta ao foco, quando
 * dados pessoais mudam (userDataStore) ou quando `deps` mudam.
 */
export function useAsyncData<T>(
  load: () => Promise<T>,
  deps: unknown[],
  options: { reloadOnFocus?: boolean; reloadOnDataChange?: boolean } = {},
): AsyncState<T> & { reload: () => void } {
  const { reloadOnFocus = true, reloadOnDataChange = true } = options;
  const storeRevision = useUserDataStore((s) => s.revision);
  const revision = reloadOnDataChange ? storeRevision : 0;
  const [state, setState] = useState<AsyncState<T>>({ status: 'loading', data: null, error: null });
  const [nonce, setNonce] = useState(0);
  const loadRef = useRef(load);
  useEffect(() => {
    loadRef.current = load;
  });

  useEffect(() => {
    let active = true;
    loadRef
      .current()
      .then((data) => {
        if (active) setState({ status: 'ready', data, error: null });
      })
      .catch((e: unknown) => {
        if (active)
          setState((prev) => ({
            status: 'error',
            data: prev.data,
            error: e instanceof Error ? e : new Error(String(e)),
          }));
      });
    return () => {
      active = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [...deps, revision, nonce]);

  const reload = useCallback(() => setNonce((n) => n + 1), []);
  const onFocus = useCallback(() => {
    if (reloadOnFocus) setNonce((n) => n + 1);
  }, [reloadOnFocus]);
  useFocusEffect(onFocus);

  return { ...state, reload };
}
