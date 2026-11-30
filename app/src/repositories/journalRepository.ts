import type { SQLiteDatabase } from 'expo-sqlite';

import { TRANSLATION_ID, type JournalEntry, type VerseRange } from '@/types/userData';
import { exclusive } from '@/database/exclusive';
import { uuidv7 } from '@/utils/ids';

type EntryRow = {
  id: string;
  kind: 'reflection' | 'prayer';
  body: string;
  source_ref: string | null;
  source: JournalEntry['source'];
  created_at: string;
  updated_at: string;
};
type RefRow = {
  entry_id: string;
  translation_id: string;
  book: string;
  chapter: number;
  verse_start: number;
  verse_end: number;
  quoted_text: string;
};

/**
 * Diário de UMA identidade. Na Etapa 2 existe apenas o fluxo vindo da
 * Bíblia: criar, listar e consultar um registro com a citação congelada.
 */
export function createJournalRepository(db: SQLiteDatabase, ownerId: string) {
  async function attachRefs(rows: EntryRow[]): Promise<JournalEntry[]> {
    if (rows.length === 0) return [];
    const placeholders = rows.map(() => '?').join(',');
    const refs = await db.getAllAsync<RefRow>(
      `SELECT entry_id, translation_id, book, chapter, verse_start, verse_end, quoted_text
       FROM journal_entry_refs WHERE owner_id = ? AND deleted_at IS NULL AND entry_id IN (${placeholders})
       ORDER BY created_at`,
      [ownerId, ...rows.map((r) => r.id)],
    );
    return rows.map((r) => ({
      id: r.id,
      kind: r.kind,
      body: r.body,
      source: r.source,
      sourceRef: r.source_ref ?? null,
      createdAt: r.created_at,
      updatedAt: r.updated_at,
      refs: refs
        .filter((ref) => ref.entry_id === r.id)
        .map((ref) => ({
          translationId: ref.translation_id,
          book: ref.book,
          chapter: ref.chapter,
          verseStart: ref.verse_start,
          verseEnd: ref.verse_end,
          quotedText: ref.quoted_text,
        })),
    }));
  }

  async function findBySourceRef(
    sourceRef: string,
    kind: JournalEntry['kind'],
    source: JournalEntry['source'] = 'devotional',
  ): Promise<JournalEntry | null> {
    const rows = await db.getAllAsync<EntryRow>(
      `SELECT id, kind, body, source, source_ref, created_at, updated_at FROM journal_entries
       WHERE owner_id = ? AND source = ? AND source_ref = ? AND kind = ? AND deleted_at IS NULL`,
      [ownerId, source, sourceRef, kind],
    );
    return (await attachRefs(rows))[0] ?? null;
  }

  return {
    ownerId,
    findBySourceRef,

    /**
     * Registro do Diário vindo do devocional, de jornadas, estudos ou do
     * catálogo (reflexão ou oração). `source` = 'devotional' (devocional
     * diário) ou 'plan' (Explorar, D-047).
     * Idempotente: há no máximo um registro por devocional, data e tipo
     * (`source_ref` = "<devocional>@<data>"); salvar de novo atualiza o texto.
     */
    async upsertFromDevotional(input: {
      source?: 'devotional' | 'plan';
      sourceRef: string;
      kind: JournalEntry['kind'];
      body: string;
      range: VerseRange;
      quotedText: string;
    }): Promise<string> {
      const t = new Date().toISOString();
      const body = input.body.trim();
      let id = '';
      await exclusive(db, async (tx) => {
        const existing = await tx.getFirstAsync<{ id: string }>(
          `SELECT id FROM journal_entries
           WHERE owner_id = ? AND source = ? AND source_ref = ? AND kind = ? AND deleted_at IS NULL`,
          [ownerId, input.source ?? 'devotional', input.sourceRef, input.kind],
        );
        if (existing) {
          id = existing.id;
          await tx.runAsync(
            `UPDATE journal_entries SET body = ?, updated_at = ?, sync_state = 'dirty' WHERE id = ?`,
            [body, t, id],
          );
          return;
        }
        id = uuidv7();
        await tx.runAsync(
          `INSERT INTO journal_entries (id, owner_id, kind, body, source, source_ref, created_at, updated_at)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
          [id, ownerId, input.kind, body, input.source ?? 'devotional', input.sourceRef, t, t],
        );
        await tx.runAsync(
          `INSERT INTO journal_entry_refs (id, entry_id, owner_id, translation_id, book, chapter, verse_start, verse_end, quoted_text, created_at, updated_at)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
          [
            uuidv7(),
            id,
            ownerId,
            TRANSLATION_ID,
            input.range.book,
            input.range.chapter,
            input.range.verseStart,
            input.range.verseEnd,
            input.quotedText,
            t,
            t,
          ],
        );
      });
      return id;
    },

    /** Cria um registro com a referência, a edição, o texto citado e a reflexão (opcional). */
    async createFromBible(input: {
      range: VerseRange;
      quotedText: string;
      reflection?: string;
    }): Promise<string> {
      const id = uuidv7();
      const t = new Date().toISOString();
      await exclusive(db, async (tx) => {
        await tx.runAsync(
          `INSERT INTO journal_entries (id, owner_id, kind, body, source, created_at, updated_at)
           VALUES (?, ?, 'reflection', ?, 'bible', ?, ?)`,
          [id, ownerId, (input.reflection ?? '').trim(), t, t],
        );
        await tx.runAsync(
          `INSERT INTO journal_entry_refs (id, entry_id, owner_id, translation_id, book, chapter, verse_start, verse_end, quoted_text, created_at, updated_at)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
          [
            uuidv7(),
            id,
            ownerId,
            TRANSLATION_ID,
            input.range.book,
            input.range.chapter,
            input.range.verseStart,
            input.range.verseEnd,
            input.quotedText,
            t,
            t,
          ],
        );
      });
      return id;
    },

    async list(limit = 50, offset = 0): Promise<JournalEntry[]> {
      const rows = await db.getAllAsync<EntryRow>(
        `SELECT id, kind, body, source, source_ref, created_at, updated_at FROM journal_entries
         WHERE owner_id = ? AND deleted_at IS NULL ORDER BY created_at DESC, id DESC LIMIT ? OFFSET ?`,
        [ownerId, limit, offset],
      );
      return attachRefs(rows);
    },

    async get(id: string): Promise<JournalEntry | null> {
      const rows = await db.getAllAsync<EntryRow>(
        `SELECT id, kind, body, source, source_ref, created_at, updated_at FROM journal_entries
         WHERE id = ? AND owner_id = ? AND deleted_at IS NULL`,
        [id, ownerId],
      );
      return (await attachRefs(rows))[0] ?? null;
    },

    async count(): Promise<number> {
      const row = await db.getFirstAsync<{ n: number }>(
        'SELECT count(*) AS n FROM journal_entries WHERE owner_id = ? AND deleted_at IS NULL',
        [ownerId],
      );
      return row?.n ?? 0;
    },
  };
}

export type JournalRepository = ReturnType<typeof createJournalRepository>;
