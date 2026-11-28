import { openDatabaseAsync, type SQLiteDatabase } from 'expo-sqlite';

import { migrations } from './migrations';

export const USER_DB_NAME = 'verbum-user.db';

/** Aplica as migrações pendentes usando PRAGMA user_version como controle. */
export async function migrateUserDatabase(db: SQLiteDatabase): Promise<number> {
  const row = await db.getFirstAsync<{ user_version: number }>('PRAGMA user_version');
  let current = row?.user_version ?? 0;
  for (const migration of migrations) {
    if (migration.version <= current) continue;
    await db.withExclusiveTransactionAsync(async (tx) => {
      await tx.execAsync(migration.sql);
      await tx.execAsync(`PRAGMA user_version = ${migration.version}`);
    });
    current = migration.version;
  }
  return current;
}

/** Abre (ou cria) o banco local do usuário e aplica as migrações. */
export async function openUserDatabase(): Promise<SQLiteDatabase> {
  const db = await openDatabaseAsync(USER_DB_NAME);
  await db.execAsync('PRAGMA journal_mode = WAL; PRAGMA foreign_keys = ON;');
  await migrateUserDatabase(db);
  return db;
}
