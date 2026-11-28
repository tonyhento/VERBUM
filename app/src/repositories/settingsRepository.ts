import type { SQLiteDatabase } from 'expo-sqlite';

/** Chave/valor de preferências locais no banco do usuário. */
export function createSettingsRepository(db: SQLiteDatabase) {
  return {
    async getAll(): Promise<Record<string, string>> {
      const rows = await db.getAllAsync<{ key: string; value: string }>(
        'SELECT key, value FROM settings',
      );
      return Object.fromEntries(rows.map((row) => [row.key, row.value]));
    },

    async set(key: string, value: string): Promise<void> {
      await db.runAsync(
        `INSERT INTO settings (key, value, updated_at) VALUES (?, ?, ?)
         ON CONFLICT(key) DO UPDATE SET value = excluded.value, updated_at = excluded.updated_at`,
        [key, value, new Date().toISOString()],
      );
    },
  };
}

export type SettingsRepository = ReturnType<typeof createSettingsRepository>;
