import type { SQLiteDatabase } from 'expo-sqlite';

import { exclusive } from '@/database/exclusive';

import type { HighlightColor } from '@/theme';
import type { BookCode } from '@/types/bible';
import {
  TRANSLATION_ID,
  type ChapterAnnotations,
  type FavoriteRecord,
  type HighlightRecord,
  type NoteRecord,
  type VerseRange,
} from '@/types/userData';
import { uuidv7 } from '@/utils/ids';

const now = () => new Date().toISOString();
const versesOf = (r: VerseRange) =>
  Array.from({ length: r.verseEnd - r.verseStart + 1 }, (_, i) => r.verseStart + i);

type NoteRow = {
  id: string;
  book: string;
  chapter: number;
  verse_start: number;
  verse_end: number;
  body: string;
  created_at: string;
  updated_at: string;
};
const toNote = (r: NoteRow): NoteRecord => ({
  id: r.id,
  book: r.book,
  chapter: r.chapter,
  verseStart: r.verse_start,
  verseEnd: r.verse_end,
  body: r.body,
  createdAt: r.created_at,
  updatedAt: r.updated_at,
});

/**
 * Grifos, favoritos e anotações de UMA identidade, numa edição bíblica.
 * Cada tipo é independente: remover um grifo nunca toca favoritos,
 * anotações ou o Diário (D-032). Exclusões são lógicas (deleted_at).
 */
export function createAnnotationsRepository(
  db: SQLiteDatabase,
  ownerId: string,
  translationId: string = TRANSLATION_ID,
) {
  const scope = [ownerId, translationId] as const;

  return {
    ownerId,

    async getChapter(book: BookCode, chapter: number): Promise<ChapterAnnotations> {
      const [hl, fav, notes] = await Promise.all([
        db.getAllAsync<{ verse: number; color: HighlightColor }>(
          `SELECT verse, color FROM highlights
           WHERE owner_id = ? AND translation_id = ? AND book = ? AND chapter = ? AND deleted_at IS NULL`,
          [...scope, book, chapter],
        ),
        db.getAllAsync<{ verse: number }>(
          `SELECT verse FROM favorites
           WHERE owner_id = ? AND translation_id = ? AND book = ? AND chapter = ? AND deleted_at IS NULL`,
          [...scope, book, chapter],
        ),
        db.getAllAsync<NoteRow>(
          `SELECT id, book, chapter, verse_start, verse_end, body, created_at, updated_at FROM verse_notes
           WHERE owner_id = ? AND translation_id = ? AND book = ? AND chapter = ? AND deleted_at IS NULL
           ORDER BY verse_start, created_at`,
          [...scope, book, chapter],
        ),
      ]);
      return {
        highlights: new Map(hl.map((h) => [h.verse, h.color])),
        favorites: new Set(fav.map((f) => f.verse)),
        notes: notes.map(toNote),
      };
    },

    /** Grifa (ou troca a cor de) cada versículo do intervalo. Idempotente. */
    async setHighlight(range: VerseRange, color: HighlightColor): Promise<void> {
      const t = now();
      await exclusive(db, async (tx) => {
        for (const verse of versesOf(range)) {
          await tx.runAsync(
            `INSERT INTO highlights (id, owner_id, translation_id, book, chapter, verse, color, created_at, updated_at)
             VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
             ON CONFLICT (owner_id, translation_id, book, chapter, verse) DO UPDATE SET
               color = excluded.color, updated_at = excluded.updated_at, deleted_at = NULL, sync_state = 'dirty'`,
            [uuidv7(), ...scope, range.book, range.chapter, verse, color, t, t],
          );
        }
      });
    },

    async removeHighlight(range: VerseRange): Promise<void> {
      const t = now();
      await db.runAsync(
        `UPDATE highlights SET deleted_at = ?, updated_at = ?, sync_state = 'dirty'
         WHERE owner_id = ? AND translation_id = ? AND book = ? AND chapter = ?
           AND verse BETWEEN ? AND ? AND deleted_at IS NULL`,
        [t, t, ...scope, range.book, range.chapter, range.verseStart, range.verseEnd],
      );
    },

    async addFavorite(range: VerseRange): Promise<void> {
      const t = now();
      await exclusive(db, async (tx) => {
        for (const verse of versesOf(range)) {
          await tx.runAsync(
            `INSERT INTO favorites (id, owner_id, translation_id, book, chapter, verse, created_at, updated_at)
             VALUES (?, ?, ?, ?, ?, ?, ?, ?)
             ON CONFLICT (owner_id, translation_id, book, chapter, verse) DO UPDATE SET
               updated_at = excluded.updated_at, deleted_at = NULL, sync_state = 'dirty'`,
            [uuidv7(), ...scope, range.book, range.chapter, verse, t, t],
          );
        }
      });
    },

    async removeFavorite(range: VerseRange): Promise<void> {
      const t = now();
      await db.runAsync(
        `UPDATE favorites SET deleted_at = ?, updated_at = ?, sync_state = 'dirty'
         WHERE owner_id = ? AND translation_id = ? AND book = ? AND chapter = ?
           AND verse BETWEEN ? AND ? AND deleted_at IS NULL`,
        [t, t, ...scope, range.book, range.chapter, range.verseStart, range.verseEnd],
      );
    },

    async createNote(range: VerseRange, body: string): Promise<string> {
      const text = body.trim();
      if (!text) throw new Error('A anotação não pode ficar vazia.');
      const id = uuidv7();
      const t = now();
      await db.runAsync(
        `INSERT INTO verse_notes (id, owner_id, translation_id, book, chapter, verse_start, verse_end, body, created_at, updated_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [id, ...scope, range.book, range.chapter, range.verseStart, range.verseEnd, text, t, t],
      );
      return id;
    },

    async updateNote(id: string, body: string): Promise<void> {
      const text = body.trim();
      if (!text) throw new Error('A anotação não pode ficar vazia.');
      await db.runAsync(
        `UPDATE verse_notes SET body = ?, updated_at = ?, sync_state = 'dirty'
         WHERE id = ? AND owner_id = ? AND deleted_at IS NULL`,
        [text, now(), id, ownerId],
      );
    },

    async deleteNote(id: string): Promise<void> {
      const t = now();
      await db.runAsync(
        `UPDATE verse_notes SET deleted_at = ?, updated_at = ?, sync_state = 'dirty'
         WHERE id = ? AND owner_id = ? AND deleted_at IS NULL`,
        [t, t, id, ownerId],
      );
    },

    async getNote(id: string): Promise<NoteRecord | null> {
      const row = await db.getFirstAsync<NoteRow>(
        `SELECT id, book, chapter, verse_start, verse_end, body, created_at, updated_at FROM verse_notes
         WHERE id = ? AND owner_id = ? AND deleted_at IS NULL`,
        [id, ownerId],
      );
      return row ? toNote(row) : null;
    },

    async listHighlights(limit: number, offset = 0): Promise<HighlightRecord[]> {
      const rows = await db.getAllAsync<{
        id: string;
        book: string;
        chapter: number;
        verse: number;
        color: HighlightColor;
        updated_at: string;
      }>(
        `SELECT id, book, chapter, verse, color, updated_at FROM highlights
         WHERE owner_id = ? AND translation_id = ? AND deleted_at IS NULL
         ORDER BY updated_at DESC, id DESC LIMIT ? OFFSET ?`,
        [...scope, limit, offset],
      );
      return rows.map((r) => ({ ...r, updatedAt: r.updated_at }));
    },

    async listFavorites(limit: number, offset = 0): Promise<FavoriteRecord[]> {
      const rows = await db.getAllAsync<{
        id: string;
        book: string;
        chapter: number;
        verse: number;
        created_at: string;
      }>(
        `SELECT id, book, chapter, verse, created_at FROM favorites
         WHERE owner_id = ? AND translation_id = ? AND deleted_at IS NULL
         ORDER BY updated_at DESC, id DESC LIMIT ? OFFSET ?`,
        [...scope, limit, offset],
      );
      return rows.map((r) => ({ ...r, createdAt: r.created_at }));
    },

    async listNotes(limit: number, offset = 0): Promise<NoteRecord[]> {
      const rows = await db.getAllAsync<NoteRow>(
        `SELECT id, book, chapter, verse_start, verse_end, body, created_at, updated_at FROM verse_notes
         WHERE owner_id = ? AND translation_id = ? AND deleted_at IS NULL
         ORDER BY updated_at DESC, id DESC LIMIT ? OFFSET ?`,
        [...scope, limit, offset],
      );
      return rows.map(toNote);
    },

    async counts(): Promise<{ highlights: number; favorites: number; notes: number }> {
      const row = await db.getFirstAsync<{ highlights: number; favorites: number; notes: number }>(
        `SELECT
           (SELECT count(*) FROM highlights WHERE owner_id = ?1 AND translation_id = ?2 AND deleted_at IS NULL) AS highlights,
           (SELECT count(*) FROM favorites WHERE owner_id = ?1 AND translation_id = ?2 AND deleted_at IS NULL) AS favorites,
           (SELECT count(*) FROM verse_notes WHERE owner_id = ?1 AND translation_id = ?2 AND deleted_at IS NULL) AS notes`,
        [...scope],
      );
      return row ?? { highlights: 0, favorites: 0, notes: 0 };
    },
  };
}

export type AnnotationsRepository = ReturnType<typeof createAnnotationsRepository>;
