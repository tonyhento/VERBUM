import type { SQLiteDatabase } from 'expo-sqlite';

const queues = new WeakMap<SQLiteDatabase, Promise<unknown>>();

/**
 * Executa uma transação exclusiva por vez em cada conexão. Duas telas (ou um
 * recarregamento no foco) podem pedir escrita ao mesmo tempo; sem fila, a
 * segunda transação falha ("transaction within a transaction" / banco ocupado).
 */
export function exclusive<T>(db: SQLiteDatabase, task: (tx: SQLiteDatabase) => Promise<T>): Promise<T> {
  const previous = queues.get(db) ?? Promise.resolve();
  let result!: T;
  const run = previous
    .catch(() => undefined)
    .then(() =>
      db.withExclusiveTransactionAsync(async (tx) => {
        result = await task(tx as unknown as SQLiteDatabase);
      }),
    );
  queues.set(db, run.catch(() => undefined));
  return run.then(() => result);
}
