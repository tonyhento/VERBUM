import type { SQLiteDatabase } from 'expo-sqlite';

import type { ContentKind } from '@/features/explore/catalog';
import { uuidv7 } from '@/utils/ids';

export type EnrollmentStatus = 'active' | 'paused' | 'completed' | 'ended';
export type ActivityAction =
  | 'started'
  | 'paused'
  | 'resumed'
  | 'step_completed'
  | 'step_uncompleted'
  | 'completed'
  | 'ended'
  | 'restarted';

export interface Enrollment {
  id: string;
  contentKind: ContentKind;
  contentId: string;
  contentVersion: string;
  status: EnrollmentStatus;
  isPrimary: boolean;
  currentStepId: string | null;
  startedAt: string;
  lastActivityAt: string;
  pausedAt: string | null;
  completedAt: string | null;
  endedAt: string | null;
}

export interface Activity {
  id: string;
  occurredAt: string;
  action: ActivityAction;
  contentKind: ContentKind;
  contentId: string;
  stepId: string | null;
}

export interface SavedItem {
  contentKind: ContentKind;
  contentId: string;
  createdAt: string;
}

interface EnrollmentRow {
  id: string;
  content_kind: ContentKind;
  content_id: string;
  content_version: string;
  status: EnrollmentStatus;
  is_primary: number;
  current_step_id: string | null;
  started_at: string;
  last_activity_at: string;
  paused_at: string | null;
  completed_at: string | null;
  ended_at: string | null;
}

const COLS =
  'id, content_kind, content_id, content_version, status, is_primary, current_step_id, started_at, last_activity_at, paused_at, completed_at, ended_at';

const toEnrollment = (r: EnrollmentRow): Enrollment => ({
  id: r.id,
  contentKind: r.content_kind,
  contentId: r.content_id,
  contentVersion: r.content_version,
  status: r.status,
  isPrimary: r.is_primary === 1,
  currentStepId: r.current_step_id,
  startedAt: r.started_at,
  lastActivityAt: r.last_activity_at,
  pausedAt: r.paused_at,
  completedAt: r.completed_at,
  endedAt: r.ended_at,
});

const now = () => new Date().toISOString();

/**
 * Participação em jornadas, estudos, planos e leituras do catálogo (D-044).
 * O catálogo é só leitura (JSON versionado); aqui fica apenas o progresso
 * pessoal, por identidade, com operações idempotentes e histórico.
 */
export function createContentRepository(db: SQLiteDatabase, ownerId: string) {
  type Tx = Pick<SQLiteDatabase, 'runAsync' | 'getFirstAsync' | 'getAllAsync'>;

  async function log(tx: Tx, action: ActivityAction, kind: ContentKind, id: string, stepId: string | null = null) {
    await tx.runAsync(
      `INSERT INTO activity_log (id, owner_id, occurred_at, action, content_kind, content_id, step_id)
       VALUES (?, ?, ?, ?, ?, ?, ?)`,
      [uuidv7(), ownerId, now(), action, kind, id, stepId],
    );
  }

  async function get(kind: ContentKind, id: string, tx: Tx = db): Promise<Enrollment | null> {
    const row = await tx.getFirstAsync<EnrollmentRow>(
      `SELECT ${COLS} FROM content_enrollments
       WHERE owner_id = ? AND content_kind = ? AND content_id = ? AND deleted_at IS NULL`,
      [ownerId, kind, id],
    );
    return row ? toEnrollment(row) : null;
  }

  /** Se não houver jornada principal ativa, promove a jornada ativa mais recente. */
  async function ensurePrimary(tx: Tx) {
    const current = await tx.getFirstAsync<{ id: string }>(
      `SELECT id FROM content_enrollments
       WHERE owner_id = ? AND is_primary = 1 AND deleted_at IS NULL AND status IN ('active', 'paused')`,
      [ownerId],
    );
    if (current) return;
    await tx.runAsync(
      `UPDATE content_enrollments SET is_primary = 0 WHERE owner_id = ? AND is_primary = 1`,
      [ownerId],
    );
    const next = await tx.getFirstAsync<{ id: string }>(
      `SELECT id FROM content_enrollments
       WHERE owner_id = ? AND content_kind = 'journey' AND status = 'active' AND deleted_at IS NULL
       ORDER BY last_activity_at DESC LIMIT 1`,
      [ownerId],
    );
    if (next) {
      await tx.runAsync(`UPDATE content_enrollments SET is_primary = 1, updated_at = ? WHERE id = ?`, [now(), next.id]);
    }
  }

  async function completedCount(kind: ContentKind, id: string, tx: Tx = db): Promise<number> {
    const row = await tx.getFirstAsync<{ n: number }>(
      `SELECT count(*) AS n FROM content_step_completions
       WHERE owner_id = ? AND content_kind = ? AND content_id = ? AND deleted_at IS NULL`,
      [ownerId, kind, id],
    );
    return row?.n ?? 0;
  }

  async function setStatus(kind: ContentKind, id: string, status: EnrollmentStatus, action: ActivityAction) {
    await db.withExclusiveTransactionAsync(async (tx) => {
      const e = await get(kind, id, tx);
      if (!e || e.status === status) return;
      const t = now();
      await tx.runAsync(
        `UPDATE content_enrollments SET status = ?,
           paused_at = CASE WHEN ? = 'paused' THEN ? ELSE NULL END,
           ended_at = CASE WHEN ? = 'ended' THEN ? ELSE ended_at END,
           is_primary = CASE WHEN ? IN ('ended', 'completed') THEN 0 ELSE is_primary END,
           last_activity_at = ?, updated_at = ?, sync_state = 'dirty'
         WHERE id = ?`,
        [status, status, t, status, t, status, t, t, e.id],
      );
      await log(tx, action, kind, id);
      await ensurePrimary(tx);
    });
  }

  return {
    ownerId,
    get,
    completedCount,

    /** Inicia (ou recomeça uma participação encerrada). Nunca duplica e nunca apaga etapas concluídas. */
    async start(kind: ContentKind, id: string, version: string, firstStepId: string | null): Promise<Enrollment> {
      await db.withExclusiveTransactionAsync(async (tx) => {
        const existing = await get(kind, id, tx);
        const t = now();
        if (!existing) {
          await tx.runAsync(
            `INSERT INTO content_enrollments
               (id, owner_id, content_kind, content_id, content_version, status, current_step_id,
                started_at, last_activity_at, created_at, updated_at)
             VALUES (?, ?, ?, ?, ?, 'active', ?, ?, ?, ?, ?)`,
            [uuidv7(), ownerId, kind, id, version, firstStepId, t, t, t, t],
          );
          await log(tx, 'started', kind, id);
        } else if (existing.status === 'ended') {
          await tx.runAsync(
            `UPDATE content_enrollments SET status = 'active', ended_at = NULL, paused_at = NULL,
               last_activity_at = ?, updated_at = ?, sync_state = 'dirty' WHERE id = ?`,
            [t, t, existing.id],
          );
          await log(tx, 'restarted', kind, id);
        } else if (existing.status === 'paused') {
          await tx.runAsync(
            `UPDATE content_enrollments SET status = 'active', paused_at = NULL,
               last_activity_at = ?, updated_at = ?, sync_state = 'dirty' WHERE id = ?`,
            [t, t, existing.id],
          );
          await log(tx, 'resumed', kind, id);
        }
        if (kind === 'journey') await ensurePrimary(tx);
      });
      const e = await get(kind, id);
      if (!e) throw new Error('Participação não encontrada após iniciar');
      return e;
    },

    pause: (kind: ContentKind, id: string) => setStatus(kind, id, 'paused', 'paused'),
    resume: (kind: ContentKind, id: string) => setStatus(kind, id, 'active', 'resumed'),
    /** Encerra a participação. Etapas concluídas e registros do Diário são mantidos. */
    end: (kind: ContentKind, id: string) => setStatus(kind, id, 'ended', 'ended'),

    /** Define a jornada principal (destaque na Home). */
    async setPrimary(kind: ContentKind, id: string) {
      await db.withExclusiveTransactionAsync(async (tx) => {
        const e = await get(kind, id, tx);
        if (!e || kind !== 'journey' || (e.status !== 'active' && e.status !== 'paused')) return;
        await tx.runAsync('UPDATE content_enrollments SET is_primary = 0 WHERE owner_id = ? AND is_primary = 1', [ownerId]);
        await tx.runAsync('UPDATE content_enrollments SET is_primary = 1, updated_at = ? WHERE id = ?', [now(), e.id]);
      });
    },

    /** Etapa onde o usuário está (retomada). Abrir uma etapa NÃO a conclui. */
    async setCurrentStep(kind: ContentKind, id: string, stepId: string) {
      const t = now();
      await db.runAsync(
        `UPDATE content_enrollments SET current_step_id = ?, last_activity_at = ?, updated_at = ?, sync_state = 'dirty'
         WHERE owner_id = ? AND content_kind = ? AND content_id = ? AND deleted_at IS NULL`,
        [stepId, t, t, ownerId, kind, id],
      );
    },

    /**
     * Conclusão explícita de uma etapa. Idempotente. Quando todas as etapas
     * (`allSteps`) estão concluídas, a participação passa a "concluída".
     */
    async completeStep(kind: ContentKind, id: string, stepId: string, allSteps: string[]): Promise<Enrollment | null> {
      await db.withExclusiveTransactionAsync(async (tx) => {
        const e = await get(kind, id, tx);
        if (!e) return;
        const t = now();
        const already = await tx.getFirstAsync<{ deleted_at: string | null }>(
          `SELECT deleted_at FROM content_step_completions
           WHERE owner_id = ? AND content_kind = ? AND content_id = ? AND step_id = ?`,
          [ownerId, kind, id, stepId],
        );
        if (already && already.deleted_at === null) return;
        await tx.runAsync(
          `INSERT INTO content_step_completions (id, owner_id, content_kind, content_id, step_id, completed_at, created_at, updated_at)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?)
           ON CONFLICT (owner_id, content_kind, content_id, step_id)
           DO UPDATE SET deleted_at = NULL, completed_at = excluded.completed_at, updated_at = excluded.updated_at, sync_state = 'dirty'`,
          [uuidv7(), ownerId, kind, id, stepId, t, t, t],
        );
        await tx.runAsync(
          `UPDATE content_enrollments SET last_activity_at = ?, updated_at = ?, sync_state = 'dirty' WHERE id = ?`,
          [t, t, e.id],
        );
        await log(tx, 'step_completed', kind, id, stepId);
        const done = await completedCount(kind, id, tx);
        const total = new Set(allSteps).size;
        if (total > 0 && done >= total && e.status !== 'completed') {
          await tx.runAsync(
            `UPDATE content_enrollments SET status = 'completed', completed_at = COALESCE(completed_at, ?),
               is_primary = 0, paused_at = NULL, updated_at = ? WHERE id = ?`,
            [t, t, e.id],
          );
          await log(tx, 'completed', kind, id);
          await ensurePrimary(tx);
        }
      });
      return get(kind, id);
    },

    /** Desfaz a conclusão de uma etapa (usado nos capítulos do plano). */
    async uncompleteStep(kind: ContentKind, id: string, stepId: string) {
      await db.withExclusiveTransactionAsync(async (tx) => {
        const t = now();
        const res = await tx.runAsync(
          `UPDATE content_step_completions SET deleted_at = ?, updated_at = ?, sync_state = 'dirty'
           WHERE owner_id = ? AND content_kind = ? AND content_id = ? AND step_id = ? AND deleted_at IS NULL`,
          [t, t, ownerId, kind, id, stepId],
        );
        if (!res.changes) return;
        await log(tx, 'step_uncompleted', kind, id, stepId);
        await tx.runAsync(
          `UPDATE content_enrollments SET status = CASE WHEN status = 'completed' THEN 'active' ELSE status END,
             completed_at = NULL, last_activity_at = ?, updated_at = ?, sync_state = 'dirty'
           WHERE owner_id = ? AND content_kind = ? AND content_id = ? AND deleted_at IS NULL AND status = 'completed'`,
          [t, t, ownerId, kind, id],
        );
      });
    },

    async completedSteps(kind: ContentKind, id: string): Promise<Map<string, string>> {
      const rows = await db.getAllAsync<{ step_id: string; completed_at: string }>(
        `SELECT step_id, completed_at FROM content_step_completions
         WHERE owner_id = ? AND content_kind = ? AND content_id = ? AND deleted_at IS NULL`,
        [ownerId, kind, id],
      );
      return new Map(rows.map((r) => [r.step_id, r.completed_at]));
    },

    /** Participações (todas ou por estado), mais recentes primeiro. Contrato para a Caminhada. */
    async list(filter?: { kind?: ContentKind; status?: EnrollmentStatus[] }): Promise<(Enrollment & { completedSteps: number })[]> {
      const where = ['e.owner_id = ?', 'e.deleted_at IS NULL'];
      const args: (string | number)[] = [ownerId];
      if (filter?.kind) {
        where.push('e.content_kind = ?');
        args.push(filter.kind);
      }
      if (filter?.status?.length) {
        where.push(`e.status IN (${filter.status.map(() => '?').join(', ')})`);
        args.push(...filter.status);
      }
      const rows = await db.getAllAsync<EnrollmentRow & { done: number }>(
        `SELECT ${COLS.split(', ').map((c) => `e.${c}`).join(', ')},
           (SELECT count(*) FROM content_step_completions c
             WHERE c.owner_id = e.owner_id AND c.content_kind = e.content_kind AND c.content_id = e.content_id
               AND c.deleted_at IS NULL) AS done
         FROM content_enrollments e WHERE ${where.join(' AND ')}
         ORDER BY e.last_activity_at DESC`,
        args,
      );
      return rows.map((r) => ({ ...toEnrollment(r), completedSteps: r.done }));
    },

    async primaryJourney(): Promise<(Enrollment & { completedSteps: number }) | null> {
      const rows = await db.getAllAsync<EnrollmentRow & { done: number }>(
        `SELECT ${COLS.split(', ').map((c) => `e.${c}`).join(', ')},
           (SELECT count(*) FROM content_step_completions c
             WHERE c.owner_id = e.owner_id AND c.content_kind = e.content_kind AND c.content_id = e.content_id
               AND c.deleted_at IS NULL) AS done
         FROM content_enrollments e
         WHERE e.owner_id = ? AND e.is_primary = 1 AND e.deleted_at IS NULL AND e.status IN ('active', 'paused')`,
        [ownerId],
      );
      const r = rows[0];
      return r ? { ...toEnrollment(r), completedSteps: r.done } : null;
    },

    async activity(limit = 50, offset = 0): Promise<Activity[]> {
      const rows = await db.getAllAsync<{
        id: string;
        occurred_at: string;
        action: ActivityAction;
        content_kind: ContentKind;
        content_id: string;
        step_id: string | null;
      }>(
        `SELECT id, occurred_at, action, content_kind, content_id, step_id FROM activity_log
         WHERE owner_id = ? ORDER BY occurred_at DESC, id DESC LIMIT ? OFFSET ?`,
        [ownerId, limit, offset],
      );
      return rows.map((r) => ({
        id: r.id,
        occurredAt: r.occurred_at,
        action: r.action,
        contentKind: r.content_kind,
        contentId: r.content_id,
        stepId: r.step_id,
      }));
    },

    // Conteúdos salvos (diferentes dos favoritos de versículos).
    async isSaved(kind: ContentKind, id: string): Promise<boolean> {
      const row = await db.getFirstAsync(
        'SELECT 1 FROM saved_content WHERE owner_id = ? AND content_kind = ? AND content_id = ? AND deleted_at IS NULL',
        [ownerId, kind, id],
      );
      return !!row;
    },

    async save(kind: ContentKind, id: string) {
      const t = now();
      await db.runAsync(
        `INSERT INTO saved_content (id, owner_id, content_kind, content_id, created_at, updated_at)
         VALUES (?, ?, ?, ?, ?, ?)
         ON CONFLICT (owner_id, content_kind, content_id)
         DO UPDATE SET deleted_at = NULL, created_at = CASE WHEN saved_content.deleted_at IS NULL THEN saved_content.created_at ELSE excluded.created_at END,
           updated_at = excluded.updated_at, sync_state = 'dirty'`,
        [uuidv7(), ownerId, kind, id, t, t],
      );
    },

    async unsave(kind: ContentKind, id: string) {
      const t = now();
      await db.runAsync(
        `UPDATE saved_content SET deleted_at = ?, updated_at = ?, sync_state = 'dirty'
         WHERE owner_id = ? AND content_kind = ? AND content_id = ? AND deleted_at IS NULL`,
        [t, t, ownerId, kind, id],
      );
    },

    async listSaved(): Promise<SavedItem[]> {
      const rows = await db.getAllAsync<{ content_kind: ContentKind; content_id: string; created_at: string }>(
        `SELECT content_kind, content_id, created_at FROM saved_content
         WHERE owner_id = ? AND deleted_at IS NULL ORDER BY created_at DESC`,
        [ownerId],
      );
      return rows.map((r) => ({ contentKind: r.content_kind, contentId: r.content_id, createdAt: r.created_at }));
    },
  };
}

export type ContentRepository = ReturnType<typeof createContentRepository>;
