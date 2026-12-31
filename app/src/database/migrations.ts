import type { SQLiteDatabase } from 'expo-sqlite';

import { exclusive } from './exclusive';

/**
 * Migrações do banco do usuário (verbum-user.db).
 *
 * Versionamento: `PRAGMA user_version` guarda a última migração aplicada.
 * Cada migração roda uma única vez, em ordem, dentro de uma transação
 * exclusiva; se falhar, nada dela é gravado. Nunca altere uma migração já
 * publicada: crie uma nova com o número seguinte.
 *
 * Isolamento por identidade (a partir da v2): todo dado pessoal pertence a um
 * proprietário local (`owners.id`): 'guest' para o modo visitante ou o UUID da
 * conta, quando a autenticação existir. A tabela `settings` guarda apenas
 * configurações do aparelho (tema, proprietário ativo).
 */
export interface Migration {
  version: number;
  description: string;
  sql: string;
}

export const migrations: readonly Migration[] = [
  {
    version: 1,
    description: 'Configurações locais (chave/valor)',
    sql: `
      CREATE TABLE IF NOT EXISTS settings (
        key TEXT PRIMARY KEY NOT NULL,
        value TEXT NOT NULL,
        updated_at TEXT NOT NULL
      );
    `,
  },
  {
    version: 2,
    description:
      'Isolamento por identidade: proprietários locais (visitante ou conta) e preferências por proprietário',
    sql: `
      CREATE TABLE IF NOT EXISTS owners (
        id TEXT PRIMARY KEY NOT NULL,
        kind TEXT NOT NULL CHECK (kind IN ('guest', 'account')),
        created_at TEXT NOT NULL
      );
      INSERT OR IGNORE INTO owners (id, kind, created_at)
        VALUES ('guest', 'guest', strftime('%Y-%m-%dT%H:%M:%fZ', 'now'));

      CREATE TABLE IF NOT EXISTS owner_settings (
        owner_id TEXT NOT NULL REFERENCES owners(id) ON DELETE CASCADE,
        key TEXT NOT NULL,
        value TEXT NOT NULL,
        updated_at TEXT NOT NULL,
        PRIMARY KEY (owner_id, key)
      ) WITHOUT ROWID;

      INSERT OR IGNORE INTO owner_settings (owner_id, key, value, updated_at)
        SELECT 'guest', key, value, updated_at FROM settings
        WHERE key IN ('displayName', 'readerFontSize');
      DELETE FROM settings WHERE key IN ('displayName', 'readerFontSize');

      INSERT OR IGNORE INTO settings (key, value, updated_at)
        VALUES ('activeOwnerId', 'guest', strftime('%Y-%m-%dT%H:%M:%fZ', 'now'));
    `,
  },
  {
    version: 3,
    description:
      'Dados da Bíblia por identidade: grifos, favoritos, anotações, Diário (origem Bíblia), posição e histórico de leitura',
    sql: `
      CREATE TABLE IF NOT EXISTS highlights (
        id TEXT PRIMARY KEY NOT NULL,
        owner_id TEXT NOT NULL REFERENCES owners(id) ON DELETE CASCADE,
        translation_id TEXT NOT NULL,
        book TEXT NOT NULL,
        chapter INTEGER NOT NULL,
        verse INTEGER NOT NULL,
        color TEXT NOT NULL CHECK (color IN ('yellow', 'green', 'blue', 'pink', 'lavender')),
        created_at TEXT NOT NULL,
        updated_at TEXT NOT NULL,
        deleted_at TEXT,
        sync_state TEXT NOT NULL DEFAULT 'dirty' CHECK (sync_state IN ('clean', 'dirty')),
        UNIQUE (owner_id, translation_id, book, chapter, verse)
      );
      CREATE INDEX IF NOT EXISTS idx_highlights_chapter
        ON highlights (owner_id, translation_id, book, chapter);

      CREATE TABLE IF NOT EXISTS favorites (
        id TEXT PRIMARY KEY NOT NULL,
        owner_id TEXT NOT NULL REFERENCES owners(id) ON DELETE CASCADE,
        translation_id TEXT NOT NULL,
        book TEXT NOT NULL,
        chapter INTEGER NOT NULL,
        verse INTEGER NOT NULL,
        created_at TEXT NOT NULL,
        updated_at TEXT NOT NULL,
        deleted_at TEXT,
        sync_state TEXT NOT NULL DEFAULT 'dirty' CHECK (sync_state IN ('clean', 'dirty')),
        UNIQUE (owner_id, translation_id, book, chapter, verse)
      );
      CREATE INDEX IF NOT EXISTS idx_favorites_chapter
        ON favorites (owner_id, translation_id, book, chapter);

      CREATE TABLE IF NOT EXISTS verse_notes (
        id TEXT PRIMARY KEY NOT NULL,
        owner_id TEXT NOT NULL REFERENCES owners(id) ON DELETE CASCADE,
        translation_id TEXT NOT NULL,
        book TEXT NOT NULL,
        chapter INTEGER NOT NULL,
        verse_start INTEGER NOT NULL,
        verse_end INTEGER NOT NULL CHECK (verse_end >= verse_start),
        body TEXT NOT NULL CHECK (length(body) BETWEEN 1 AND 5000),
        created_at TEXT NOT NULL,
        updated_at TEXT NOT NULL,
        deleted_at TEXT,
        sync_state TEXT NOT NULL DEFAULT 'dirty' CHECK (sync_state IN ('clean', 'dirty'))
      );
      CREATE INDEX IF NOT EXISTS idx_verse_notes_chapter
        ON verse_notes (owner_id, translation_id, book, chapter);

      CREATE TABLE IF NOT EXISTS journal_entries (
        id TEXT PRIMARY KEY NOT NULL,
        owner_id TEXT NOT NULL REFERENCES owners(id) ON DELETE CASCADE,
        kind TEXT NOT NULL CHECK (kind IN ('reflection', 'prayer')),
        body TEXT NOT NULL DEFAULT '' CHECK (length(body) <= 10000),
        source TEXT NOT NULL CHECK (source IN ('bible', 'free', 'devotional', 'plan')),
        created_at TEXT NOT NULL,
        updated_at TEXT NOT NULL,
        deleted_at TEXT,
        sync_state TEXT NOT NULL DEFAULT 'dirty' CHECK (sync_state IN ('clean', 'dirty'))
      );
      CREATE INDEX IF NOT EXISTS idx_journal_entries_owner
        ON journal_entries (owner_id, created_at);

      CREATE TABLE IF NOT EXISTS journal_entry_refs (
        id TEXT PRIMARY KEY NOT NULL,
        entry_id TEXT NOT NULL REFERENCES journal_entries(id) ON DELETE CASCADE,
        owner_id TEXT NOT NULL REFERENCES owners(id) ON DELETE CASCADE,
        translation_id TEXT NOT NULL,
        book TEXT NOT NULL,
        chapter INTEGER NOT NULL,
        verse_start INTEGER NOT NULL,
        verse_end INTEGER NOT NULL CHECK (verse_end >= verse_start),
        quoted_text TEXT NOT NULL,
        created_at TEXT NOT NULL,
        updated_at TEXT NOT NULL,
        deleted_at TEXT,
        sync_state TEXT NOT NULL DEFAULT 'dirty' CHECK (sync_state IN ('clean', 'dirty'))
      );
      CREATE INDEX IF NOT EXISTS idx_journal_entry_refs_entry ON journal_entry_refs (entry_id);

      CREATE TABLE IF NOT EXISTS reading_position (
        owner_id TEXT PRIMARY KEY NOT NULL REFERENCES owners(id) ON DELETE CASCADE,
        translation_id TEXT NOT NULL,
        book TEXT NOT NULL,
        chapter INTEGER NOT NULL,
        verse INTEGER NOT NULL DEFAULT 1,
        updated_at TEXT NOT NULL,
        sync_state TEXT NOT NULL DEFAULT 'dirty' CHECK (sync_state IN ('clean', 'dirty'))
      );

      CREATE TABLE IF NOT EXISTS chapter_visits (
        owner_id TEXT NOT NULL REFERENCES owners(id) ON DELETE CASCADE,
        translation_id TEXT NOT NULL,
        book TEXT NOT NULL,
        chapter INTEGER NOT NULL,
        first_opened_at TEXT NOT NULL,
        last_opened_at TEXT NOT NULL,
        open_count INTEGER NOT NULL DEFAULT 1,
        sync_state TEXT NOT NULL DEFAULT 'dirty' CHECK (sync_state IN ('clean', 'dirty')),
        PRIMARY KEY (owner_id, translation_id, book, chapter)
      ) WITHOUT ROWID;
      CREATE INDEX IF NOT EXISTS idx_chapter_visits_recent
        ON chapter_visits (owner_id, last_opened_at);

      CREATE TABLE IF NOT EXISTS chapter_completions (
        id TEXT PRIMARY KEY NOT NULL,
        owner_id TEXT NOT NULL REFERENCES owners(id) ON DELETE CASCADE,
        translation_id TEXT NOT NULL,
        book TEXT NOT NULL,
        chapter INTEGER NOT NULL,
        completed_at TEXT NOT NULL,
        created_at TEXT NOT NULL,
        updated_at TEXT NOT NULL,
        deleted_at TEXT,
        sync_state TEXT NOT NULL DEFAULT 'dirty' CHECK (sync_state IN ('clean', 'dirty')),
        UNIQUE (owner_id, translation_id, book, chapter)
      );
    `,
  },
  {
    version: 4,
    description:
      'Devocional diário: uma sessão por identidade e data, com etapa atual, etapa mais avançada e conclusão; vínculo idempotente de registros do Diário com a origem',
    sql: `
      CREATE TABLE IF NOT EXISTS devotional_sessions (
        id TEXT PRIMARY KEY NOT NULL,
        owner_id TEXT NOT NULL REFERENCES owners(id) ON DELETE CASCADE,
        editorial_date TEXT NOT NULL CHECK (editorial_date GLOB '[0-9][0-9][0-9][0-9]-[0-9][0-9]-[0-9][0-9]'),
        devotional_id TEXT NOT NULL,
        content_version TEXT NOT NULL,
        current_step TEXT NOT NULL CHECK (current_step IN ('word', 'reading', 'reflection', 'prayer')),
        furthest_step TEXT NOT NULL CHECK (furthest_step IN ('word', 'reading', 'reflection', 'prayer')),
        started_at TEXT NOT NULL,
        completed_at TEXT,
        created_at TEXT NOT NULL,
        updated_at TEXT NOT NULL,
        deleted_at TEXT,
        sync_state TEXT NOT NULL DEFAULT 'dirty' CHECK (sync_state IN ('clean', 'dirty')),
        UNIQUE (owner_id, editorial_date)
      );

      ALTER TABLE journal_entries ADD COLUMN source_ref TEXT;
      CREATE UNIQUE INDEX IF NOT EXISTS idx_journal_entries_source_ref
        ON journal_entries (owner_id, source, source_ref, kind)
        WHERE source_ref IS NOT NULL AND deleted_at IS NULL;
    `,
  },
  {
    version: 5,
    description:
      'Explorar: participação em jornadas, estudos, planos e leituras do catálogo; etapas concluídas; conteúdos salvos; histórico de atividades',
    sql: `
      CREATE TABLE IF NOT EXISTS content_enrollments (
        id TEXT PRIMARY KEY NOT NULL,
        owner_id TEXT NOT NULL REFERENCES owners(id) ON DELETE CASCADE,
        content_kind TEXT NOT NULL CHECK (content_kind IN ('journey', 'study', 'plan', 'devotional')),
        content_id TEXT NOT NULL,
        content_version TEXT NOT NULL,
        status TEXT NOT NULL CHECK (status IN ('active', 'paused', 'completed', 'ended')),
        is_primary INTEGER NOT NULL DEFAULT 0 CHECK (is_primary IN (0, 1)),
        current_step_id TEXT,
        started_at TEXT NOT NULL,
        last_activity_at TEXT NOT NULL,
        paused_at TEXT,
        completed_at TEXT,
        ended_at TEXT,
        created_at TEXT NOT NULL,
        updated_at TEXT NOT NULL,
        deleted_at TEXT,
        sync_state TEXT NOT NULL DEFAULT 'dirty' CHECK (sync_state IN ('clean', 'dirty')),
        UNIQUE (owner_id, content_kind, content_id)
      );
      CREATE UNIQUE INDEX IF NOT EXISTS idx_content_enrollments_primary
        ON content_enrollments (owner_id) WHERE is_primary = 1 AND deleted_at IS NULL;
      CREATE INDEX IF NOT EXISTS idx_content_enrollments_status
        ON content_enrollments (owner_id, status, last_activity_at);

      CREATE TABLE IF NOT EXISTS content_step_completions (
        id TEXT PRIMARY KEY NOT NULL,
        owner_id TEXT NOT NULL REFERENCES owners(id) ON DELETE CASCADE,
        content_kind TEXT NOT NULL CHECK (content_kind IN ('journey', 'study', 'plan', 'devotional')),
        content_id TEXT NOT NULL,
        step_id TEXT NOT NULL,
        completed_at TEXT NOT NULL,
        created_at TEXT NOT NULL,
        updated_at TEXT NOT NULL,
        deleted_at TEXT,
        sync_state TEXT NOT NULL DEFAULT 'dirty' CHECK (sync_state IN ('clean', 'dirty')),
        UNIQUE (owner_id, content_kind, content_id, step_id)
      );
      CREATE INDEX IF NOT EXISTS idx_content_step_completions_content
        ON content_step_completions (owner_id, content_kind, content_id);

      CREATE TABLE IF NOT EXISTS saved_content (
        id TEXT PRIMARY KEY NOT NULL,
        owner_id TEXT NOT NULL REFERENCES owners(id) ON DELETE CASCADE,
        content_kind TEXT NOT NULL CHECK (content_kind IN ('journey', 'study', 'plan', 'devotional')),
        content_id TEXT NOT NULL,
        created_at TEXT NOT NULL,
        updated_at TEXT NOT NULL,
        deleted_at TEXT,
        sync_state TEXT NOT NULL DEFAULT 'dirty' CHECK (sync_state IN ('clean', 'dirty')),
        UNIQUE (owner_id, content_kind, content_id)
      );

      CREATE TABLE IF NOT EXISTS activity_log (
        id TEXT PRIMARY KEY NOT NULL,
        owner_id TEXT NOT NULL REFERENCES owners(id) ON DELETE CASCADE,
        occurred_at TEXT NOT NULL,
        action TEXT NOT NULL CHECK (action IN ('started', 'paused', 'resumed', 'step_completed', 'step_uncompleted', 'completed', 'ended', 'restarted')),
        content_kind TEXT NOT NULL CHECK (content_kind IN ('journey', 'study', 'plan', 'devotional')),
        content_id TEXT NOT NULL,
        step_id TEXT,
        sync_state TEXT NOT NULL DEFAULT 'dirty' CHECK (sync_state IN ('clean', 'dirty'))
      );
      CREATE INDEX IF NOT EXISTS idx_activity_log_owner ON activity_log (owner_id, occurred_at);
    `,
  },
  {
    version: 6,
    description:
      'Diário e Caminhada: categoria, título, data do registro, revisão e texto de busca nos registros; rascunhos locais; índices por data para os indicadores',
    sql: `
      ALTER TABLE journal_entries ADD COLUMN category TEXT
        CHECK (category IS NULL OR category IN ('reflection', 'prayer', 'verse', 'gratitude', 'free'));
      ALTER TABLE journal_entries ADD COLUMN title TEXT CHECK (title IS NULL OR length(title) <= 120);
      ALTER TABLE journal_entries ADD COLUMN entry_date TEXT
        CHECK (entry_date IS NULL OR entry_date GLOB '[0-9][0-9][0-9][0-9]-[0-9][0-9]-[0-9][0-9]');
      ALTER TABLE journal_entries ADD COLUMN revision INTEGER NOT NULL DEFAULT 1;
      ALTER TABLE journal_entries ADD COLUMN search_text TEXT;

      UPDATE journal_entries SET category = CASE
          WHEN source = 'bible' THEN 'verse'
          WHEN kind = 'prayer' THEN 'prayer'
          ELSE 'reflection' END
        WHERE category IS NULL;
      UPDATE journal_entries SET entry_date = date(created_at, 'localtime') WHERE entry_date IS NULL;

      CREATE INDEX IF NOT EXISTS idx_journal_entries_timeline
        ON journal_entries (owner_id, entry_date, created_at);
      CREATE INDEX IF NOT EXISTS idx_journal_entries_category
        ON journal_entries (owner_id, category, created_at);

      CREATE TABLE IF NOT EXISTS journal_drafts (
        owner_id TEXT NOT NULL REFERENCES owners(id) ON DELETE CASCADE,
        draft_key TEXT NOT NULL,
        payload TEXT NOT NULL CHECK (length(payload) <= 20000),
        updated_at TEXT NOT NULL,
        PRIMARY KEY (owner_id, draft_key)
      ) WITHOUT ROWID;

      CREATE INDEX IF NOT EXISTS idx_chapter_completions_time
        ON chapter_completions (owner_id, translation_id, completed_at);
      CREATE INDEX IF NOT EXISTS idx_content_step_completions_time
        ON content_step_completions (owner_id, completed_at);
      CREATE INDEX IF NOT EXISTS idx_devotional_sessions_completed
        ON devotional_sessions (owner_id, completed_at);
    `,
  },
];

export const LATEST_USER_DB_VERSION = migrations.reduce((max, m) => Math.max(max, m.version), 0);

/** Aplica as migrações pendentes usando PRAGMA user_version como controle. */
export async function migrateUserDatabase(db: SQLiteDatabase): Promise<number> {
  const row = await db.getFirstAsync<{ user_version: number }>('PRAGMA user_version');
  let current = row?.user_version ?? 0;
  for (const migration of migrations) {
    if (migration.version <= current) continue;
    await exclusive(db, async (tx) => {
      await tx.execAsync(migration.sql);
      await tx.execAsync(`PRAGMA user_version = ${migration.version}`);
    });
    current = migration.version;
  }
  return current;
}
