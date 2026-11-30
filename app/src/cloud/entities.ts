/**
 * Classificação das entidades locais para a sincronização (Etapa 6.1, D-054).
 *
 * Toda tabela do SQLite do usuário precisa estar aqui, como sincronizável (com a tabela
 * remota correspondente) ou somente local (com o motivo). O teste
 * tests/unit/remoteSchema.test.ts falha se uma migração local criar uma tabela nova sem
 * classificá-la, e confere as colunas remotas contra supabase/migrations.
 */
import type { RemoteRow, RemoteTableName } from './database.types';

export type EntityClassification =
  | {
      sync: true;
      remote: RemoteTableName;
      /** Estratégia de conflito (ARCHITECTURE.md §15, matriz completa na Etapa 6.6). */
      conflict: 'text-copy' | 'natural-key' | 'merge-progress' | 'last-confirmed' | 'append-only';
    }
  | { sync: false; reason: string };

export const LOCAL_ENTITIES = {
  settings: { sync: false, reason: 'Configurações do aparelho (tema, identidade ativa).' },
  owners: { sync: false, reason: 'Identidades locais deste aparelho (visitante e contas).' },
  owner_settings: { sync: true, remote: 'user_preferences', conflict: 'last-confirmed' },
  highlights: { sync: true, remote: 'highlights', conflict: 'natural-key' },
  favorites: { sync: true, remote: 'favorites', conflict: 'natural-key' },
  verse_notes: { sync: true, remote: 'verse_notes', conflict: 'text-copy' },
  journal_entries: { sync: true, remote: 'journal_entries', conflict: 'text-copy' },
  journal_entry_refs: { sync: true, remote: 'journal_entry_refs', conflict: 'text-copy' },
  journal_drafts: {
    sync: false,
    reason: 'Rascunho em andamento: pertence ao aparelho e não é registro (D-050).',
  },
  reading_position: {
    sync: false,
    reason: 'Último capítulo aberto neste aparelho; minimização de dados.',
  },
  chapter_visits: {
    sync: false,
    reason: 'Rastro de navegação (capítulos abertos); não é leitura concluída; minimização.',
  },
  chapter_completions: { sync: true, remote: 'chapter_completions', conflict: 'merge-progress' },
  devotional_sessions: { sync: true, remote: 'devotional_sessions', conflict: 'merge-progress' },
  content_enrollments: { sync: true, remote: 'content_enrollments', conflict: 'merge-progress' },
  content_step_completions: {
    sync: true,
    remote: 'content_step_completions',
    conflict: 'merge-progress',
  },
  saved_content: { sync: true, remote: 'saved_content', conflict: 'natural-key' },
  activity_log: { sync: true, remote: 'activity_log', conflict: 'append-only' },
} as const satisfies Record<string, EntityClassification>;

export type LocalEntityName = keyof typeof LOCAL_ENTITIES;

/**
 * Colunas de cada tabela remota. `satisfies` + a checagem abaixo garantem, em tempo de
 * compilação, que a lista é exatamente a das linhas tipadas em database.types.ts.
 */
export const REMOTE_COLUMNS = {
  profiles: [
    'owner_id',
    'display_name',
    'created_at',
    'updated_at',
    'revision',
    'server_version',
    'server_updated_at',
  ],
  user_preferences: [
    'owner_id',
    'key',
    'value',
    'updated_at',
    'revision',
    'server_version',
    'server_updated_at',
  ],
  highlights: [
    'id',
    'owner_id',
    'translation_id',
    'book',
    'chapter',
    'verse',
    'color',
    'created_at',
    'updated_at',
    'deleted_at',
    'revision',
    'server_version',
    'server_updated_at',
  ],
  favorites: [
    'id',
    'owner_id',
    'translation_id',
    'book',
    'chapter',
    'verse',
    'created_at',
    'updated_at',
    'deleted_at',
    'revision',
    'server_version',
    'server_updated_at',
  ],
  verse_notes: [
    'id',
    'owner_id',
    'translation_id',
    'book',
    'chapter',
    'verse_start',
    'verse_end',
    'body',
    'created_at',
    'updated_at',
    'deleted_at',
    'revision',
    'server_version',
    'server_updated_at',
  ],
  chapter_completions: [
    'id',
    'owner_id',
    'translation_id',
    'book',
    'chapter',
    'completed_at',
    'created_at',
    'updated_at',
    'deleted_at',
    'revision',
    'server_version',
    'server_updated_at',
  ],
  journal_entries: [
    'id',
    'owner_id',
    'kind',
    'category',
    'title',
    'body',
    'source',
    'source_ref',
    'entry_date',
    'created_at',
    'updated_at',
    'deleted_at',
    'revision',
    'server_version',
    'server_updated_at',
  ],
  journal_entry_refs: [
    'id',
    'entry_id',
    'owner_id',
    'translation_id',
    'book',
    'chapter',
    'verse_start',
    'verse_end',
    'quoted_text',
    'created_at',
    'updated_at',
    'deleted_at',
    'revision',
    'server_version',
    'server_updated_at',
  ],
  devotional_sessions: [
    'id',
    'owner_id',
    'editorial_date',
    'devotional_id',
    'content_version',
    'current_step',
    'furthest_step',
    'started_at',
    'completed_at',
    'created_at',
    'updated_at',
    'deleted_at',
    'revision',
    'server_version',
    'server_updated_at',
  ],
  content_enrollments: [
    'id',
    'owner_id',
    'content_kind',
    'content_id',
    'content_version',
    'status',
    'is_primary',
    'current_step_id',
    'started_at',
    'last_activity_at',
    'paused_at',
    'completed_at',
    'ended_at',
    'created_at',
    'updated_at',
    'deleted_at',
    'revision',
    'server_version',
    'server_updated_at',
  ],
  content_step_completions: [
    'id',
    'owner_id',
    'content_kind',
    'content_id',
    'step_id',
    'completed_at',
    'created_at',
    'updated_at',
    'deleted_at',
    'revision',
    'server_version',
    'server_updated_at',
  ],
  saved_content: [
    'id',
    'owner_id',
    'content_kind',
    'content_id',
    'created_at',
    'updated_at',
    'deleted_at',
    'revision',
    'server_version',
    'server_updated_at',
  ],
  activity_log: [
    'id',
    'owner_id',
    'occurred_at',
    'action',
    'content_kind',
    'content_id',
    'step_id',
    'revision',
    'server_version',
    'server_updated_at',
  ],
} as const satisfies { [T in RemoteTableName]: readonly (keyof RemoteRow<T>)[] };

// Falha a compilação se faltar alguma coluna tipada na lista acima.
type MissingColumns = {
  [T in RemoteTableName]: Exclude<keyof RemoteRow<T>, (typeof REMOTE_COLUMNS)[T][number]>;
}[RemoteTableName];
const noMissingColumns: [MissingColumns] extends [never] ? true : MissingColumns = true;
void noMissingColumns;
