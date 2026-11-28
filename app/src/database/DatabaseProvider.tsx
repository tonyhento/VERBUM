import type { SQLiteDatabase } from 'expo-sqlite';
import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';

import { openBibleDatabase } from './bibleDatabase';
import { openUserDatabase } from './userDatabase';

export interface Databases {
  bible: SQLiteDatabase;
  user: SQLiteDatabase;
}

type Status =
  | { state: 'loading' }
  | { state: 'ready'; databases: Databases }
  | { state: 'error'; error: Error };

const DatabaseContext = createContext<Databases | null>(null);

/**
 * Abre os dois bancos locais antes de renderizar o app. Enquanto carrega,
 * mostra `fallback`; se falhar, `renderError` com uma função para tentar de novo.
 */
export function DatabaseProvider({
  children,
  fallback,
  renderError,
  onReady,
}: {
  children: ReactNode;
  fallback: ReactNode;
  renderError: (error: Error, retry: () => void) => ReactNode;
  onReady?: (databases: Databases) => Promise<void> | void;
}) {
  const [status, setStatus] = useState<Status>({ state: 'loading' });
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const [bible, user] = await Promise.all([openBibleDatabase(), openUserDatabase()]);
        const databases = { bible, user };
        await onReady?.(databases);
        if (!cancelled) setStatus({ state: 'ready', databases });
      } catch (error) {
        if (!cancelled)
          setStatus({
            state: 'error',
            error: error instanceof Error ? error : new Error(String(error)),
          });
      }
    })();
    return () => {
      cancelled = true;
    };
    // Abre uma vez por tentativa (nova tentativa após erro).
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [attempt]);

  if (status.state === 'loading') return <>{fallback}</>;
  if (status.state === 'error') {
    const retry = () => {
      setStatus({ state: 'loading' });
      setAttempt((n) => n + 1);
    };
    return <>{renderError(status.error, retry)}</>;
  }
  return <DatabaseContext.Provider value={status.databases}>{children}</DatabaseContext.Provider>;
}

export function useDatabases(): Databases {
  const value = useContext(DatabaseContext);
  if (!value) throw new Error('useDatabases precisa estar dentro de <DatabaseProvider>.');
  return value;
}
