import { openDatabaseAsync, type SQLiteDatabase } from 'expo-sqlite';

import { migrateUserDatabase } from './migrations';

export { migrateUserDatabase };

export const USER_DB_NAME = 'verbum-user.db';

/** Abre (ou cria) o banco local do usuário e aplica as migrações. */
export async function openUserDatabase(): Promise<SQLiteDatabase> {
  const db = await openDatabaseAsync(USER_DB_NAME);
  await db.execAsync('PRAGMA journal_mode = WAL; PRAGMA foreign_keys = ON;');
  await migrateUserDatabase(db);
  return db;
}
