import type { SQLiteDatabase } from 'expo-sqlite';

const now = () => new Date().toISOString();

/** Configurações do aparelho (tabela `settings`), comuns a qualquer identidade. */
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
        [key, value, now()],
      );
    },
  };
}

/** Preferências de uma identidade (tabela `owner_settings`), isoladas por `owner_id`. */
export function createOwnerSettingsRepository(db: SQLiteDatabase, ownerId: string) {
  return {
    ownerId,

    async getAll(): Promise<Record<string, string>> {
      const rows = await db.getAllAsync<{ key: string; value: string }>(
        'SELECT key, value FROM owner_settings WHERE owner_id = ?',
        [ownerId],
      );
      return Object.fromEntries(rows.map((row) => [row.key, row.value]));
    },

    async set(key: string, value: string): Promise<void> {
      await db.runAsync(
        `INSERT INTO owner_settings (owner_id, key, value, updated_at) VALUES (?, ?, ?, ?)
         ON CONFLICT(owner_id, key) DO UPDATE SET value = excluded.value, updated_at = excluded.updated_at`,
        [ownerId, key, value, now()],
      );
    },
  };
}

export type SettingsRepository = ReturnType<typeof createSettingsRepository>;
export type OwnerSettingsRepository = ReturnType<typeof createOwnerSettingsRepository>;
