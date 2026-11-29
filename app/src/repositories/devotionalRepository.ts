import type { SQLiteDatabase } from 'expo-sqlite';

import { stepIndex, type DevotionalStep } from '@/features/devotional/content';
import { uuidv7 } from '@/utils/ids';

export interface DevotionalSession {
  id: string;
  editorialDate: string;
  devotionalId: string;
  contentVersion: string;
  currentStep: DevotionalStep;
  furthestStep: DevotionalStep;
  startedAt: string;
  completedAt: string | null;
  updatedAt: string;
}

/** Estado de um dia para o calendário e o cartão (não iniciado não tem sessão). */
export type DayStatus = 'not-started' | 'in-progress' | 'completed';

interface SessionRow {
  id: string;
  editorial_date: string;
  devotional_id: string;
  content_version: string;
  current_step: DevotionalStep;
  furthest_step: DevotionalStep;
  started_at: string;
  completed_at: string | null;
  updated_at: string;
}

const COLUMNS =
  'id, editorial_date, devotional_id, content_version, current_step, furthest_step, started_at, completed_at, updated_at';

const toSession = (r: SessionRow): DevotionalSession => ({
  id: r.id,
  editorialDate: r.editorial_date,
  devotionalId: r.devotional_id,
  contentVersion: r.content_version,
  currentStep: r.current_step,
  furthestStep: r.furthest_step,
  startedAt: r.started_at,
  completedAt: r.completed_at,
  updatedAt: r.updated_at,
});

export const statusOf = (session: DevotionalSession | null | undefined): DayStatus =>
  !session ? 'not-started' : session.completedAt ? 'completed' : 'in-progress';

/**
 * Sessões do devocional por identidade (D-040): uma por data editorial.
 * Todas as operações são idempotentes — abrir de novo, voltar etapas ou
 * revisitar um dia concluído nunca cria registros novos nem desfaz a conclusão.
 */
export function createDevotionalRepository(db: SQLiteDatabase, ownerId: string) {
  async function get(date: string): Promise<DevotionalSession | null> {
    const row = await db.getFirstAsync<SessionRow>(
      `SELECT ${COLUMNS} FROM devotional_sessions WHERE owner_id = ? AND editorial_date = ? AND deleted_at IS NULL`,
      [ownerId, date],
    );
    return row ? toSession(row) : null;
  }

  return {
    ownerId,
    get,

    /** Sessões entre duas datas (inclusive), para o calendário semanal. */
    async listBetween(from: string, to: string): Promise<DevotionalSession[]> {
      const rows = await db.getAllAsync<SessionRow>(
        `SELECT ${COLUMNS} FROM devotional_sessions
         WHERE owner_id = ? AND deleted_at IS NULL AND editorial_date BETWEEN ? AND ?
         ORDER BY editorial_date`,
        [ownerId, from, to],
      );
      return rows.map(toSession);
    },

    /** Começa (ou retoma) a sessão do dia. Não duplica: a data é única por identidade. */
    async open(date: string, devotionalId: string, contentVersion: string): Promise<DevotionalSession> {
      const t = new Date().toISOString();
      await db.runAsync(
        `INSERT INTO devotional_sessions
           (id, owner_id, editorial_date, devotional_id, content_version, current_step, furthest_step, started_at, created_at, updated_at)
         VALUES (?, ?, ?, ?, ?, 'word', 'word', ?, ?, ?)
         ON CONFLICT (owner_id, editorial_date) DO NOTHING`,
        [uuidv7(), ownerId, date, devotionalId, contentVersion, t, t, t],
      );
      const session = await get(date);
      if (!session) throw new Error('Sessão do devocional não encontrada após abrir');
      return session;
    },

    /** Vai para uma etapa; a etapa mais avançada só cresce. */
    async goTo(date: string, step: DevotionalStep): Promise<DevotionalSession | null> {
      const session = await get(date);
      if (!session) return null;
      const furthest =
        stepIndex(step) > stepIndex(session.furthestStep) ? step : session.furthestStep;
      if (session.currentStep === step && session.furthestStep === furthest) return session;
      await db.runAsync(
        `UPDATE devotional_sessions SET current_step = ?, furthest_step = ?, updated_at = ?, sync_state = 'dirty'
         WHERE id = ?`,
        [step, furthest, new Date().toISOString(), session.id],
      );
      return get(date);
    },

    /** Conclui o dia. Repetir não altera a data da primeira conclusão. */
    async complete(date: string): Promise<DevotionalSession | null> {
      const t = new Date().toISOString();
      const last: DevotionalStep = 'prayer';
      await db.runAsync(
        `UPDATE devotional_sessions
         SET completed_at = COALESCE(completed_at, ?), furthest_step = ?, updated_at = ?, sync_state = 'dirty'
         WHERE owner_id = ? AND editorial_date = ? AND deleted_at IS NULL AND completed_at IS NULL`,
        [t, last, t, ownerId, date],
      );
      return get(date);
    },

    /** Histórico de conclusões, mais recentes primeiro (base para a Caminhada). */
    async completedHistory(limit = 30, offset = 0): Promise<DevotionalSession[]> {
      const rows = await db.getAllAsync<SessionRow>(
        `SELECT ${COLUMNS} FROM devotional_sessions
         WHERE owner_id = ? AND deleted_at IS NULL AND completed_at IS NOT NULL
         ORDER BY editorial_date DESC LIMIT ? OFFSET ?`,
        [ownerId, limit, offset],
      );
      return rows.map(toSession);
    },

    async completedCount(): Promise<number> {
      const row = await db.getFirstAsync<{ n: number }>(
        'SELECT count(*) AS n FROM devotional_sessions WHERE owner_id = ? AND deleted_at IS NULL AND completed_at IS NOT NULL',
        [ownerId],
      );
      return row?.n ?? 0;
    },
  };
}

export type DevotionalRepository = ReturnType<typeof createDevotionalRepository>;
