// eslint-disable-next-line import/no-unresolved
import { DatabaseSync } from 'node:sqlite';

import type { SQLiteDatabase } from 'expo-sqlite';

type Params = unknown[] | [Record<string, unknown>];

const plain = <T>(row: unknown): T => (row ? ({ ...(row as object) } as T) : (row as T));

function normalizeParams(params: unknown[]): unknown[] {
  if (params.length === 1 && Array.isArray(params[0])) return params[0];
  return params;
}

/**
 * Adaptador de teste: expõe a mesma API assíncrona usada do expo-sqlite
 * (getAllAsync, getFirstAsync, runAsync, execAsync, transações), mas sobre o
 * SQLite nativo do Node. Assim os repositórios e migrações reais são testados
 * contra arquivos SQLite de verdade.
 */
export function openNodeDatabase(
  path: string,
  options: { readOnly?: boolean } = {},
): SQLiteDatabase {
  const db = new DatabaseSync(path, { readOnly: options.readOnly ?? false });
  const api = {
    databasePath: path,
    async execAsync(sql: string) {
      db.exec(sql);
    },
    async runAsync(sql: string, ...params: Params) {
      const result = db.prepare(sql).run(...(normalizeParams(params) as never[]));
      return { changes: Number(result.changes), lastInsertRowId: Number(result.lastInsertRowid) };
    },
    async getAllAsync<T>(sql: string, ...params: Params) {
      return db
        .prepare(sql)
        .all(...(normalizeParams(params) as never[]))
        .map((row) => plain<T>(row));
    },
    async getFirstAsync<T>(sql: string, ...params: Params) {
      const row = db.prepare(sql).get(...(normalizeParams(params) as never[]));
      return row === undefined ? null : plain<T>(row);
    },
    async withTransactionAsync(task: () => Promise<void>) {
      db.exec('BEGIN');
      try {
        await task();
        db.exec('COMMIT');
      } catch (error) {
        db.exec('ROLLBACK');
        throw error;
      }
    },
    async withExclusiveTransactionAsync(task: (tx: SQLiteDatabase) => Promise<void>) {
      db.exec('BEGIN EXCLUSIVE');
      try {
        await task(api as unknown as SQLiteDatabase);
        db.exec('COMMIT');
      } catch (error) {
        db.exec('ROLLBACK');
        throw error;
      }
    },
    async closeAsync() {
      db.close();
    },
  };
  return api as unknown as SQLiteDatabase;
}
