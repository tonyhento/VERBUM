import type { SQLiteDatabase } from 'expo-sqlite';

import type { BookCode } from '@/types/bible';
import { TRANSLATION_ID, type ChapterVisit, type ReadingPosition } from '@/types/userData';
import { uuidv7 } from '@/utils/ids';

const now = () => new Date().toISOString();

/**
 * Posição, histórico e conclusão de leitura de UMA identidade (D-032).
 * Abrir um capítulo registra uma visita; só `markCompleted` conta como lido.
 */
export function createReadingRepository(
  db: SQLiteDatabase,
  ownerId: string,
  translationId: string = TRANSLATION_ID,
) {
  const scope = [ownerId, translationId] as const;

  return {
    ownerId,

    async getPosition(): Promise<ReadingPosition | null> {
      const row = await db.getFirstAsync<{
        book: string;
        chapter: number;
        verse: number;
        updated_at: string;
      }>(
        'SELECT book, chapter, verse, updated_at FROM reading_position WHERE owner_id = ? AND translation_id = ?',
        [...scope],
      );
      return row
        ? { book: row.book, chapter: row.chapter, verse: row.verse, updatedAt: row.updated_at }
        : null;
    },

    async savePosition(book: BookCode, chapter: number, verse: number): Promise<void> {
      await db.runAsync(
        `INSERT INTO reading_position (owner_id, translation_id, book, chapter, verse, updated_at)
         VALUES (?, ?, ?, ?, ?, ?)
         ON CONFLICT (owner_id) DO UPDATE SET translation_id = excluded.translation_id, book = excluded.book,
           chapter = excluded.chapter, verse = excluded.verse, updated_at = excluded.updated_at, sync_state = 'dirty'`,
        [...scope, book, chapter, Math.max(1, Math.round(verse)), now()],
      );
    },

    /** Registra a abertura de um capítulo (não o marca como lido). */
    async recordVisit(book: BookCode, chapter: number): Promise<void> {
      const t = now();
      await db.runAsync(
        `INSERT INTO chapter_visits (owner_id, translation_id, book, chapter, first_opened_at, last_opened_at)
         VALUES (?, ?, ?, ?, ?, ?)
         ON CONFLICT (owner_id, translation_id, book, chapter) DO UPDATE SET
           last_opened_at = excluded.last_opened_at, open_count = open_count + 1, sync_state = 'dirty'`,
        [...scope, book, chapter, t, t],
      );
    },

    async recentVisits(limit = 20): Promise<ChapterVisit[]> {
      const rows = await db.getAllAsync<{
        book: string;
        chapter: number;
        first_opened_at: string;
        last_opened_at: string;
        open_count: number;
      }>(
        `SELECT book, chapter, first_opened_at, last_opened_at, open_count FROM chapter_visits
         WHERE owner_id = ? AND translation_id = ? ORDER BY last_opened_at DESC LIMIT ?`,
        [...scope, limit],
      );
      return rows.map((r) => ({
        book: r.book,
        chapter: r.chapter,
        firstOpenedAt: r.first_opened_at,
        lastOpenedAt: r.last_opened_at,
        openCount: r.open_count,
      }));
    },

    async visitedChapters(book: BookCode): Promise<Set<number>> {
      const rows = await db.getAllAsync<{ chapter: number }>(
        'SELECT chapter FROM chapter_visits WHERE owner_id = ? AND translation_id = ? AND book = ?',
        [...scope, book],
      );
      return new Set(rows.map((r) => r.chapter));
    },

    async markCompleted(book: BookCode, chapter: number): Promise<void> {
      const t = now();
      await db.runAsync(
        `INSERT INTO chapter_completions (id, owner_id, translation_id, book, chapter, completed_at, created_at, updated_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?)
         ON CONFLICT (owner_id, translation_id, book, chapter) DO UPDATE SET
           completed_at = excluded.completed_at, updated_at = excluded.updated_at, deleted_at = NULL, sync_state = 'dirty'`,
        [uuidv7(), ...scope, book, chapter, t, t, t],
      );
    },

    async unmarkCompleted(book: BookCode, chapter: number): Promise<void> {
      const t = now();
      await db.runAsync(
        `UPDATE chapter_completions SET deleted_at = ?, updated_at = ?, sync_state = 'dirty'
         WHERE owner_id = ? AND translation_id = ? AND book = ? AND chapter = ? AND deleted_at IS NULL`,
        [t, t, ...scope, book, chapter],
      );
    },

    async completedChapters(book: BookCode): Promise<Set<number>> {
      const rows = await db.getAllAsync<{ chapter: number }>(
        `SELECT chapter FROM chapter_completions
         WHERE owner_id = ? AND translation_id = ? AND book = ? AND deleted_at IS NULL`,
        [...scope, book],
      );
      return new Set(rows.map((r) => r.chapter));
    },

    async completedCount(): Promise<number> {
      const row = await db.getFirstAsync<{ n: number }>(
        'SELECT count(*) AS n FROM chapter_completions WHERE owner_id = ? AND translation_id = ? AND deleted_at IS NULL',
        [...scope],
      );
      return row?.n ?? 0;
    },

    /** Data da última atividade de leitura (abertura, posição ou conclusão). */
    async lastActivity(): Promise<string | null> {
      const row = await db.getFirstAsync<{ t: string | null }>(
        `SELECT max(t) AS t FROM (
           SELECT max(last_opened_at) AS t FROM chapter_visits WHERE owner_id = ?1 AND translation_id = ?2
           UNION ALL SELECT max(updated_at) FROM reading_position WHERE owner_id = ?1 AND translation_id = ?2
           UNION ALL SELECT max(completed_at) FROM chapter_completions
             WHERE owner_id = ?1 AND translation_id = ?2 AND deleted_at IS NULL)`,
        [...scope],
      );
      return row?.t ?? null;
    },
  };
}

export type ReadingRepository = ReturnType<typeof createReadingRepository>;
