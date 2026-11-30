import type { SQLiteDatabase } from 'expo-sqlite';

import { exclusive } from '@/database/exclusive';

export const GUEST_OWNER_ID = 'guest';

export type OwnerKind = 'guest' | 'account';

export interface Owner {
  id: string;
  kind: OwnerKind;
}

/**
 * Identidades locais. O visitante ('guest') sempre existe. Contas serão
 * registradas aqui pela etapa de autenticação; trocar de conta nunca mistura
 * dados de identidades diferentes.
 */
export function createOwnerRepository(db: SQLiteDatabase) {
  return {
    async getActiveOwner(): Promise<Owner> {
      const row = await db.getFirstAsync<Owner>(
        `SELECT o.id AS id, o.kind AS kind FROM settings s
         JOIN owners o ON o.id = s.value
         WHERE s.key = 'activeOwnerId'`,
      );
      return row ?? { id: GUEST_OWNER_ID, kind: 'guest' };
    },

    /** Garante que a identidade existe e a torna ativa. */
    async activate(owner: Owner): Promise<void> {
      await exclusive(db, async (tx) => {
        const now = new Date().toISOString();
        await tx.runAsync('INSERT OR IGNORE INTO owners (id, kind, created_at) VALUES (?, ?, ?)', [
          owner.id,
          owner.kind,
          now,
        ]);
        await tx.runAsync(
          `INSERT INTO settings (key, value, updated_at) VALUES ('activeOwnerId', ?, ?)
           ON CONFLICT(key) DO UPDATE SET value = excluded.value, updated_at = excluded.updated_at`,
          [owner.id, now],
        );
      });
    },

    async list(): Promise<Owner[]> {
      return db.getAllAsync<Owner>('SELECT id, kind FROM owners ORDER BY created_at');
    },
  };
}

export type OwnerRepository = ReturnType<typeof createOwnerRepository>;
