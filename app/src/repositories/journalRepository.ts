import type { SQLiteDatabase } from 'expo-sqlite';

import { exclusive } from '@/database/exclusive';
import {
  TRANSLATION_ID,
  type JournalCategory,
  type JournalEntry,
  type JournalRef,
  type VerseRange,
} from '@/types/userData';
import { toLocalIsoDate } from '@/utils/dates';
import { uuidv7 } from '@/utils/ids';
import { normalizeForSearch } from '@/utils/text';

type EntryRow = {
  id: string;
  kind: 'reflection' | 'prayer';
  category: JournalCategory | null;
  title: string | null;
  body: string;
  entry_date: string | null;
  revision: number;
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

const ENTRY_COLUMNS =
  'e.id, e.kind, e.category, e.title, e.body, e.entry_date, e.revision, e.source, e.source_ref, e.created_at, e.updated_at';

export const JOURNAL_LIMITS = { title: 120, body: 10000 } as const;

/** Filtro da listagem: categoria e busca já interpretada (features/journal/search.ts). */
export interface JournalFilter {
  category?: JournalCategory;
  search?: {
    /** Texto normalizado (minúsculas, sem acentos). */
    text: string;
    /** Categorias cujo nome corresponde ao texto ("oração" → prayer). */
    categories: JournalCategory[];
    /** Passagem citada (livro, capítulo e versículo opcionais). */
    ref?: { book: string; chapter?: number; verse?: number };
    /** Padrões LIKE de `source_ref` dos conteúdos cujo título corresponde. */
    sourcePatterns: string[];
  };
}

export interface JournalDraft {
  category: JournalCategory;
  title: string;
  body: string;
  refs: JournalRef[];
  /** Data da última gravação do rascunho. */
  savedAt: string;
}

export const searchTextOf = (title: string | null, body: string) =>
  normalizeForSearch(`${title ?? ''} ${body}`);

const likeEscape = (value: string) => value.replace(/[\\%_]/g, (c) => `\\${c}`);

function cleanTitle(title: string | null | undefined): string | null {
  const t = (title ?? '').trim().replace(/\s+/g, ' ');
  return t ? t.slice(0, JOURNAL_LIMITS.title) : null;
}

/**
 * Diário de UMA identidade (D-048). Toda consulta é limitada ao `ownerId`.
 * Registros vêm da Bíblia, do devocional, de Explorar ou da escrita livre;
 * excluir é exclusão lógica e nunca toca grifos, favoritos ou anotações.
 */
export function createJournalRepository(db: SQLiteDatabase, ownerId: string) {
  async function attachRefs(rows: EntryRow[]): Promise<JournalEntry[]> {
    if (rows.length === 0) return [];
    const placeholders = rows.map(() => '?').join(',');
    const refs = await db.getAllAsync<RefRow>(
      `SELECT entry_id, translation_id, book, chapter, verse_start, verse_end, quoted_text
       FROM journal_entry_refs WHERE owner_id = ? AND deleted_at IS NULL AND entry_id IN (${placeholders})
       ORDER BY created_at, id`,
      [ownerId, ...rows.map((r) => r.id)],
    );
    return rows.map((r) => ({
      id: r.id,
      kind: r.kind,
      category: r.category ?? (r.source === 'bible' ? 'verse' : r.kind),
      title: r.title,
      body: r.body,
      entryDate: r.entry_date ?? toLocalIsoDate(new Date(r.created_at)),
      revision: r.revision,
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

  async function insertRef(
    tx: SQLiteDatabase,
    entryId: string,
    ref: VerseRange & { quotedText: string; translationId?: string },
    t: string,
  ) {
    await tx.runAsync(
      `INSERT INTO journal_entry_refs (id, entry_id, owner_id, translation_id, book, chapter, verse_start, verse_end, quoted_text, created_at, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        uuidv7(),
        entryId,
        ownerId,
        ref.translationId ?? TRANSLATION_ID,
        ref.book,
        ref.chapter,
        ref.verseStart,
        ref.verseEnd,
        ref.quotedText,
        t,
        t,
      ],
    );
  }

  async function findBySourceRef(
    sourceRef: string,
    kind: JournalEntry['kind'],
    source: JournalEntry['source'] = 'devotional',
  ): Promise<JournalEntry | null> {
    const rows = await db.getAllAsync<EntryRow>(
      `SELECT ${ENTRY_COLUMNS} FROM journal_entries e
       WHERE e.owner_id = ? AND e.source = ? AND e.source_ref = ? AND e.kind = ? AND e.deleted_at IS NULL`,
      [ownerId, source, sourceRef, kind],
    );
    return (await attachRefs(rows))[0] ?? null;
  }

  /** Preenche o texto de busca de registros antigos (criados antes da v6). */
  async function ensureSearchText() {
    const rows = await db.getAllAsync<{ id: string; title: string | null; body: string }>(
      'SELECT id, title, body FROM journal_entries WHERE owner_id = ? AND search_text IS NULL LIMIT 500',
      [ownerId],
    );
    if (rows.length === 0) return;
    await exclusive(db, async (tx) => {
      for (const r of rows) {
        await tx.runAsync('UPDATE journal_entries SET search_text = ? WHERE id = ? AND owner_id = ?', [
          searchTextOf(r.title, r.body),
          r.id,
          ownerId,
        ]);
      }
    });
  }

  function whereFor(filter: JournalFilter | undefined): { sql: string; params: (string | number)[] } {
    const parts = ['e.owner_id = ?', 'e.deleted_at IS NULL'];
    const params: (string | number)[] = [ownerId];
    if (filter?.category) {
      parts.push('e.category = ?');
      params.push(filter.category);
    }
    const s = filter?.search;
    if (s && (s.text || s.ref)) {
      const or: string[] = [];
      if (s.text) {
        or.push("e.search_text LIKE ? ESCAPE '\\'");
        params.push(`%${likeEscape(s.text)}%`);
      }
      if (s.categories.length) {
        or.push(`e.category IN (${s.categories.map(() => '?').join(',')})`);
        params.push(...s.categories);
      }
      if (s.ref) {
        let refSql = 'r.book = ?';
        params.push(s.ref.book);
        if (s.ref.chapter != null) {
          refSql += ' AND r.chapter = ?';
          params.push(s.ref.chapter);
        }
        if (s.ref.verse != null) {
          refSql += ' AND r.verse_start <= ? AND r.verse_end >= ?';
          params.push(s.ref.verse, s.ref.verse);
        }
        or.push(
          `EXISTS (SELECT 1 FROM journal_entry_refs r WHERE r.entry_id = e.id AND r.owner_id = e.owner_id AND r.deleted_at IS NULL AND ${refSql})`,
        );
      }
      for (const pattern of s.sourcePatterns) {
        or.push('e.source_ref LIKE ?');
        params.push(pattern);
      }
      parts.push(`(${or.join(' OR ')})`);
    }
    return { sql: parts.join(' AND '), params };
  }

  return {
    ownerId,
    findBySourceRef,

    /**
     * Registro do Diário vindo do devocional, de jornadas, estudos ou do
     * catálogo (reflexão ou oração). `source` = 'devotional' (devocional
     * diário) ou 'plan' (Explorar, D-047).
     * Idempotente: há no máximo um registro por origem e tipo; salvar de novo
     * atualiza o texto (é uma edição: não cria atividade nova).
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
      const source = input.source ?? 'devotional';
      let id = '';
      await exclusive(db, async (tx) => {
        const existing = await tx.getFirstAsync<{ id: string; title: string | null }>(
          `SELECT id, title FROM journal_entries
           WHERE owner_id = ? AND source = ? AND source_ref = ? AND kind = ? AND deleted_at IS NULL`,
          [ownerId, source, input.sourceRef, input.kind],
        );
        if (existing) {
          id = existing.id;
          await tx.runAsync(
            `UPDATE journal_entries SET body = ?, search_text = ?, revision = revision + 1, updated_at = ?, sync_state = 'dirty'
             WHERE id = ? AND owner_id = ?`,
            [body, searchTextOf(existing.title, body), t, id, ownerId],
          );
          return;
        }
        id = uuidv7();
        await tx.runAsync(
          `INSERT INTO journal_entries (id, owner_id, kind, category, body, source, source_ref, entry_date, search_text, created_at, updated_at)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
          [id, ownerId, input.kind, input.kind, body, source, input.sourceRef, toLocalIsoDate(new Date(t)), searchTextOf(null, body), t, t],
        );
        await insertRef(tx, id, { ...input.range, quotedText: input.quotedText }, t);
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
      const body = (input.reflection ?? '').trim();
      await exclusive(db, async (tx) => {
        await tx.runAsync(
          `INSERT INTO journal_entries (id, owner_id, kind, category, body, source, entry_date, search_text, created_at, updated_at)
           VALUES (?, ?, 'reflection', 'verse', ?, 'bible', ?, ?, ?, ?)`,
          [id, ownerId, body, toLocalIsoDate(new Date(t)), searchTextOf(null, body), t, t],
        );
        await insertRef(tx, id, { ...input.range, quotedText: input.quotedText }, t);
      });
      return id;
    },

    /** Registro escrito no Diário (origem livre), com passagens opcionais. */
    async create(input: {
      category: JournalCategory;
      title?: string | null;
      body: string;
      refs?: JournalRef[];
      entryDate?: string;
    }): Promise<string> {
      const body = input.body.trim();
      const title = cleanTitle(input.title);
      if (!body && !title) throw new Error('Registro vazio');
      if (body.length > JOURNAL_LIMITS.body) throw new Error('Registro longo demais');
      const id = uuidv7();
      const t = new Date().toISOString();
      await exclusive(db, async (tx) => {
        await tx.runAsync(
          `INSERT INTO journal_entries (id, owner_id, kind, category, title, body, source, entry_date, search_text, created_at, updated_at)
           VALUES (?, ?, ?, ?, ?, ?, 'free', ?, ?, ?, ?)`,
          [
            id,
            ownerId,
            input.category === 'prayer' ? 'prayer' : 'reflection',
            input.category,
            title,
            body,
            input.entryDate ?? toLocalIsoDate(new Date(t)),
            searchTextOf(title, body),
            t,
            t,
          ],
        );
        for (const ref of input.refs ?? []) await insertRef(tx, id, ref, t);
      });
      return id;
    },

    /**
     * Edita título, texto e categoria. As passagens só mudam em registros
     * livres; o texto citado nunca é reescrito (D-049).
     */
    async update(
      id: string,
      input: { category: JournalCategory; title?: string | null; body: string; refs?: JournalRef[] },
    ): Promise<boolean> {
      const body = input.body.trim();
      const title = cleanTitle(input.title);
      if (body.length > JOURNAL_LIMITS.body) throw new Error('Registro longo demais');
      let ok = false;
      await exclusive(db, async (tx) => {
        const row = await tx.getFirstAsync<{ source: string }>(
          'SELECT source FROM journal_entries WHERE id = ? AND owner_id = ? AND deleted_at IS NULL',
          [id, ownerId],
        );
        if (!row) return;
        if (row.source === 'free' && !body && !title) throw new Error('Registro vazio');
        const t = new Date().toISOString();
        await tx.runAsync(
          `UPDATE journal_entries SET category = ?, title = ?, body = ?, search_text = ?, revision = revision + 1,
             updated_at = ?, sync_state = 'dirty' WHERE id = ? AND owner_id = ?`,
          [input.category, title, body, searchTextOf(title, body), t, id, ownerId],
        );
        if (row.source === 'free' && input.refs) {
          const current = await tx.getAllAsync<RefRow & { id: string }>(
            `SELECT id, entry_id, translation_id, book, chapter, verse_start, verse_end, quoted_text
             FROM journal_entry_refs WHERE entry_id = ? AND owner_id = ? AND deleted_at IS NULL`,
            [id, ownerId],
          );
          const key = (r: { book: string; chapter: number; verseStart: number; verseEnd: number }) =>
            `${r.book}.${r.chapter}.${r.verseStart}-${r.verseEnd}`;
          const wanted = new Set(input.refs.map(key));
          const have = new Set<string>();
          for (const r of current) {
            const k = key({ book: r.book, chapter: r.chapter, verseStart: r.verse_start, verseEnd: r.verse_end });
            have.add(k);
            if (!wanted.has(k)) {
              await tx.runAsync(
                `UPDATE journal_entry_refs SET deleted_at = ?, updated_at = ?, sync_state = 'dirty' WHERE id = ? AND owner_id = ?`,
                [t, t, r.id, ownerId],
              );
            }
          }
          for (const ref of input.refs) if (!have.has(key(ref))) await insertRef(tx, id, ref, t);
        }
        ok = true;
      });
      return ok;
    },

    /** Exclusão lógica do registro e de suas citações; grifos, favoritos e anotações ficam. */
    async remove(id: string): Promise<boolean> {
      let ok = false;
      await exclusive(db, async (tx) => {
        const t = new Date().toISOString();
        const res = await tx.runAsync(
          `UPDATE journal_entries SET deleted_at = ?, updated_at = ?, revision = revision + 1, sync_state = 'dirty'
           WHERE id = ? AND owner_id = ? AND deleted_at IS NULL`,
          [t, t, id, ownerId],
        );
        ok = res.changes > 0;
        if (ok) {
          await tx.runAsync(
            `UPDATE journal_entry_refs SET deleted_at = ?, updated_at = ?, sync_state = 'dirty'
             WHERE entry_id = ? AND owner_id = ? AND deleted_at IS NULL`,
            [t, t, id, ownerId],
          );
          await tx.runAsync('DELETE FROM journal_drafts WHERE owner_id = ? AND draft_key = ?', [ownerId, `edit:${id}`]);
        }
      });
      return ok;
    },

    /** Lista do mais recente ao mais antigo (data do registro, depois criação), paginada. */
    async list(limit = 50, offset = 0, filter?: JournalFilter): Promise<JournalEntry[]> {
      if (filter?.search?.text) await ensureSearchText();
      const where = whereFor(filter);
      const rows = await db.getAllAsync<EntryRow>(
        `SELECT ${ENTRY_COLUMNS} FROM journal_entries e WHERE ${where.sql}
         ORDER BY e.entry_date DESC, e.created_at DESC, e.id DESC LIMIT ? OFFSET ?`,
        [...where.params, limit, offset],
      );
      return attachRefs(rows);
    },

    async get(id: string): Promise<JournalEntry | null> {
      const rows = await db.getAllAsync<EntryRow>(
        `SELECT ${ENTRY_COLUMNS} FROM journal_entries e WHERE e.id = ? AND e.owner_id = ? AND e.deleted_at IS NULL`,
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

    async countByCategory(): Promise<Record<JournalCategory, number>> {
      const rows = await db.getAllAsync<{ category: JournalCategory; n: number }>(
        `SELECT category, count(*) AS n FROM journal_entries WHERE owner_id = ? AND deleted_at IS NULL GROUP BY category`,
        [ownerId],
      );
      const out: Record<JournalCategory, number> = { reflection: 0, prayer: 0, verse: 0, gratitude: 0, free: 0 };
      for (const r of rows) if (r.category in out) out[r.category] = r.n;
      return out;
    },

    // ── Rascunhos locais (D-050): nunca sincronizados, um por chave ("novo" ou "edit:<id>").

    async getDraft(key: string): Promise<JournalDraft | null> {
      const row = await db.getFirstAsync<{ payload: string }>(
        'SELECT payload FROM journal_drafts WHERE owner_id = ? AND draft_key = ?',
        [ownerId, key],
      );
      if (!row) return null;
      try {
        return JSON.parse(row.payload) as JournalDraft;
      } catch {
        return null;
      }
    },

    async saveDraft(key: string, draft: Omit<JournalDraft, 'savedAt'>): Promise<string> {
      const savedAt = new Date().toISOString();
      const payload = JSON.stringify({ ...draft, body: draft.body.slice(0, JOURNAL_LIMITS.body), savedAt });
      await db.runAsync(
        `INSERT INTO journal_drafts (owner_id, draft_key, payload, updated_at) VALUES (?, ?, ?, ?)
         ON CONFLICT (owner_id, draft_key) DO UPDATE SET payload = excluded.payload, updated_at = excluded.updated_at`,
        [ownerId, key, payload, savedAt],
      );
      return savedAt;
    },

    async deleteDraft(key: string): Promise<void> {
      await db.runAsync('DELETE FROM journal_drafts WHERE owner_id = ? AND draft_key = ?', [ownerId, key]);
    },
  };
}

export type JournalRepository = ReturnType<typeof createJournalRepository>;
