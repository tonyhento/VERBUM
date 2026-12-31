import type { SQLiteDatabase } from 'expo-sqlite';

const queues = new WeakMap<SQLiteDatabase, Promise<unknown>>();

/**
 * Versão web de `exclusive`. O expo-sqlite não tem `withExclusiveTransactionAsync` no
 * navegador; como há uma única conexão por aba, a fila + BEGIN/COMMIT dá a mesma garantia
 * (uma transação por vez, tudo ou nada).
 */
export function exclusive<T>(
  db: SQLiteDatabase,
  task: (tx: SQLiteDatabase) => Promise<T>,
): Promise<T> {
  const previous = queues.get(db) ?? Promise.resolve();
  const run = previous
    .catch(() => undefined)
    .then(async () => {
      await db.execAsync('BEGIN IMMEDIATE');
      try {
        const result = await task(db);
        await db.execAsync('COMMIT');
        return result;
      } catch (error) {
        await db.execAsync('ROLLBACK').catch(() => undefined);
        throw error;
      }
    });
  queues.set(
    db,
    run.catch(() => undefined),
  );
  return run;
}
