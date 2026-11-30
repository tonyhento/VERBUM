import type { SQLiteDatabase } from 'expo-sqlite';

import { localDateOf } from '@/features/progress/engine';
import type { ActivityEvent } from '@/features/progress/types';
import { TRANSLATION_ID, type JournalCategory } from '@/types/userData';

type Row = { type: string; id: string; at: string; a: string | null; b: string | number | null };

/**
 * Leitura (somente) dos dados de progresso de UMA identidade (5.5).
 * Nada é agregado em tabela própria: tudo é calculado a partir dos registros
 * de origem, com índices por data (migração v6).
 */
const UNION = `
  SELECT 'devotional' AS type, s.id AS id, s.completed_at AS at, s.devotional_id AS a, s.editorial_date AS b
    FROM devotional_sessions s
    WHERE s.owner_id = ?1 AND s.deleted_at IS NULL AND s.completed_at IS NOT NULL
      AND s.completed_at >= ?2 AND s.completed_at < ?3
  UNION ALL
  SELECT CASE c.content_kind WHEN 'devotional' THEN 'catalog_devotional' WHEN 'journey' THEN 'journey_step'
           WHEN 'study' THEN 'study_step' ELSE 'plan_chapter' END, c.id, c.completed_at, c.content_id, c.step_id
    FROM content_step_completions c
    WHERE c.owner_id = ?1 AND c.deleted_at IS NULL AND c.completed_at >= ?2 AND c.completed_at < ?3
  UNION ALL
  SELECT 'chapter', cc.id, cc.completed_at, cc.book, cc.chapter
    FROM chapter_completions cc
    WHERE cc.owner_id = ?1 AND cc.translation_id = ?4 AND cc.deleted_at IS NULL
      AND cc.completed_at >= ?2 AND cc.completed_at < ?3
  UNION ALL
  SELECT 'content_completed', en.id, en.completed_at, en.content_id, en.content_kind
    FROM content_enrollments en
    WHERE en.owner_id = ?1 AND en.deleted_at IS NULL AND en.status = 'completed' AND en.completed_at IS NOT NULL
      AND en.content_kind IN ('journey', 'study', 'plan') AND en.completed_at >= ?2 AND en.completed_at < ?3
  UNION ALL
  SELECT 'journal', j.id, j.created_at, j.category, j.entry_date
    FROM journal_entries j
    WHERE j.owner_id = ?1 AND j.deleted_at IS NULL AND j.created_at >= ?2 AND j.created_at < ?3`;

function toEvent(r: Row): ActivityEvent | null {
  const date = localDateOf(r.at);
  switch (r.type) {
    case 'devotional':
      return { type: 'devotional', id: r.id, at: r.at, date, devotionalId: String(r.a), editorialDate: r.b == null ? null : String(r.b), via: 'daily' };
    case 'catalog_devotional':
      return { type: 'devotional', id: r.id, at: r.at, date, devotionalId: String(r.a), editorialDate: null, via: 'catalog' };
    case 'journey_step':
    case 'study_step':
      return { type: r.type, id: r.id, at: r.at, date, contentId: String(r.a), stepId: String(r.b) };
    case 'plan_chapter':
      return { type: 'plan_chapter', id: r.id, at: r.at, date, contentId: String(r.a), stepId: String(r.b) };
    case 'chapter':
      return { type: 'chapter', id: r.id, at: r.at, date, book: String(r.a), chapter: Number(r.b) };
    case 'content_completed':
      return { type: 'content_completed', id: r.id, at: r.at, date, contentId: String(r.a), contentKind: r.b as 'journey' | 'study' | 'plan' };
    case 'journal':
      // A data do registro (escolhida no Diário) vale para o calendário.
      return { type: 'journal', id: r.id, at: r.at, date: r.b ? String(r.b) : date, entryId: r.id, category: r.a as JournalCategory };
    default:
      return null;
  }
}

export function createProgressRepository(db: SQLiteDatabase, ownerId: string, translationId: string = TRANSLATION_ID) {
  async function query(from: string, to: string, tail = '', extra: (string | number)[] = []) {
    const rows = await db.getAllAsync<Row>(`${UNION} ORDER BY at DESC, id DESC ${tail}`, [ownerId, from, to, translationId, ...extra]);
    return rows.map(toEvent).filter((e): e is ActivityEvent => e !== null);
  }

  return {
    ownerId,

    /** Atividades entre dois instantes ISO (início inclusive, fim exclusivo). */
    eventsBetween(fromIso: string, toIso: string): Promise<ActivityEvent[]> {
      return query(fromIso, toIso);
    },

    /** Histórico paginado, do mais recente ao mais antigo. */
    history(limit = 30, offset = 0): Promise<ActivityEvent[]> {
      return query('', '9999', 'LIMIT ?5 OFFSET ?6', [limit, offset]);
    },

    /** Capítulos marcados como lidos por livro (únicos; desmarcados não contam). */
    async completedByBook(): Promise<Map<string, number>> {
      const rows = await db.getAllAsync<{ book: string; n: number }>(
        `SELECT book, count(DISTINCT chapter) AS n FROM chapter_completions
         WHERE owner_id = ? AND translation_id = ? AND deleted_at IS NULL GROUP BY book`,
        [ownerId, translationId],
      );
      return new Map(rows.map((r) => [r.book, r.n]));
    },

    /** Capítulos abertos (visitados) e reabertos por livro. */
    async visitsByBook(): Promise<Map<string, { visited: number; revisited: number }>> {
      const rows = await db.getAllAsync<{ book: string; visited: number; revisited: number }>(
        `SELECT book, count(*) AS visited, sum(CASE WHEN open_count > 1 THEN 1 ELSE 0 END) AS revisited
         FROM chapter_visits WHERE owner_id = ? AND translation_id = ? GROUP BY book`,
        [ownerId, translationId],
      );
      return new Map(rows.map((r) => [r.book, { visited: r.visited, revisited: r.revisited ?? 0 }]));
    },

    /** Capítulos marcados num plano, com a data da marcação. */
    async planMarks(planId: string): Promise<Map<string, string>> {
      const rows = await db.getAllAsync<{ step_id: string; completed_at: string }>(
        `SELECT step_id, completed_at FROM content_step_completions
         WHERE owner_id = ? AND content_kind = 'plan' AND content_id = ? AND deleted_at IS NULL`,
        [ownerId, planId],
      );
      return new Map(rows.map((r) => [r.step_id, r.completed_at]));
    },
  };
}

export type ProgressRepository = ReturnType<typeof createProgressRepository>;
