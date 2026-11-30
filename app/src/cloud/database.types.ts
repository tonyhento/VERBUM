/**
 * Tipos do banco remoto (Supabase / PostgreSQL), no formato de `supabase gen types`.
 *
 * Escritos à mão a partir de supabase/migrations (Etapa 6.1), porque o projeto remoto
 * ainda não existe. O teste tests/unit/remoteSchema.test.ts confere coluna por coluna
 * contra as migrações. Quando o projeto existir, regenere com:
 *   npx supabase gen types typescript --local > app/src/cloud/database.types.ts
 * (ou --project-id <id>) e rode os testes.
 *
 * Datas chegam como texto ISO 8601 (timestamptz) ou AAAA-MM-DD (date).
 */

type SyncColumns = {
  revision: number;
  server_version: number;
  server_updated_at: string;
};

/** Colunas preenchidas pelo servidor ou com valor padrão: opcionais ao incluir. */
type ServerFilled = 'owner_id' | 'revision' | 'server_version' | 'server_updated_at';

type Table<Row extends Record<string, unknown>, Optional extends keyof Row = never> = {
  Row: Row;
  Insert: Omit<Row, ServerFilled | Optional> &
    Partial<Pick<Row, Extract<ServerFilled, keyof Row> | Optional>>;
  Update: Partial<Row>;
  Relationships: [];
};

type Owned = { id: string; owner_id: string };
type Timestamps = { created_at: string; updated_at: string; deleted_at: string | null };
type VerseRef = { translation_id: string; book: string; chapter: number };
type ContentKind = 'journey' | 'study' | 'plan' | 'devotional';

export type ProfileRow = {
  owner_id: string;
  display_name: string;
  created_at: string;
  updated_at: string;
} & SyncColumns;

export type UserPreferenceRow = {
  owner_id: string;
  key: 'readerFontSize' | 'readerLineHeight' | 'readerFontFamily';
  value: string;
  updated_at: string;
} & SyncColumns;

export type HighlightRow = Owned &
  VerseRef & {
    verse: number;
    color: 'yellow' | 'green' | 'blue' | 'pink' | 'lavender';
  } & Timestamps &
  SyncColumns;

export type FavoriteRow = Owned & VerseRef & { verse: number } & Timestamps & SyncColumns;

export type VerseNoteRow = Owned &
  VerseRef & { verse_start: number; verse_end: number; body: string } & Timestamps &
  SyncColumns;

export type ChapterCompletionRow = Owned &
  VerseRef & { completed_at: string } & Timestamps &
  SyncColumns;

export type JournalEntryRow = Owned & {
  kind: 'reflection' | 'prayer';
  category: 'reflection' | 'prayer' | 'verse' | 'gratitude' | 'free';
  title: string | null;
  body: string;
  source: 'bible' | 'free' | 'devotional' | 'plan';
  source_ref: string | null;
  entry_date: string;
} & Timestamps &
  SyncColumns;

export type JournalEntryRefRow = Owned & { entry_id: string } & VerseRef & {
    verse_start: number;
    verse_end: number;
    quoted_text: string;
  } & Timestamps &
  SyncColumns;

type Step = 'word' | 'reading' | 'reflection' | 'prayer';

export type DevotionalSessionRow = Owned & {
  editorial_date: string;
  devotional_id: string;
  content_version: string;
  current_step: Step;
  furthest_step: Step;
  started_at: string;
  completed_at: string | null;
} & Timestamps &
  SyncColumns;

export type ContentEnrollmentRow = Owned & {
  content_kind: ContentKind;
  content_id: string;
  content_version: string;
  status: 'active' | 'paused' | 'completed' | 'ended';
  is_primary: boolean;
  current_step_id: string | null;
  started_at: string;
  last_activity_at: string;
  paused_at: string | null;
  completed_at: string | null;
  ended_at: string | null;
} & Timestamps &
  SyncColumns;

export type ContentStepCompletionRow = Owned & {
  content_kind: ContentKind;
  content_id: string;
  step_id: string;
  completed_at: string;
} & Timestamps &
  SyncColumns;

export type SavedContentRow = Owned & {
  content_kind: ContentKind;
  content_id: string;
} & Timestamps &
  SyncColumns;

export type ActivityLogRow = Owned & {
  occurred_at: string;
  action:
    | 'started'
    | 'paused'
    | 'resumed'
    | 'step_completed'
    | 'step_uncompleted'
    | 'completed'
    | 'ended'
    | 'restarted';
  content_kind: ContentKind;
  content_id: string;
  step_id: string | null;
} & SyncColumns;

type Nullables = 'deleted_at';

export type Database = {
  public: {
    Tables: {
      profiles: Table<ProfileRow, 'display_name' | 'created_at' | 'updated_at'>;
      user_preferences: Table<UserPreferenceRow, 'updated_at'>;
      highlights: Table<HighlightRow, Nullables>;
      favorites: Table<FavoriteRow, Nullables>;
      verse_notes: Table<VerseNoteRow, Nullables>;
      chapter_completions: Table<ChapterCompletionRow, Nullables>;
      journal_entries: Table<JournalEntryRow, Nullables | 'title' | 'source_ref' | 'body'>;
      journal_entry_refs: Table<JournalEntryRefRow, Nullables>;
      devotional_sessions: Table<DevotionalSessionRow, Nullables | 'completed_at'>;
      content_enrollments: Table<
        ContentEnrollmentRow,
        Nullables | 'is_primary' | 'current_step_id' | 'paused_at' | 'completed_at' | 'ended_at'
      >;
      content_step_completions: Table<ContentStepCompletionRow, Nullables>;
      saved_content: Table<SavedContentRow, Nullables>;
      activity_log: Table<ActivityLogRow, 'step_id'>;
    };
    Views: { [_ in never]: never };
    Functions: { [_ in never]: never };
    Enums: { [_ in never]: never };
    CompositeTypes: { [_ in never]: never };
  };
};

export type RemoteTableName = keyof Database['public']['Tables'];
export type RemoteRow<T extends RemoteTableName> = Database['public']['Tables'][T]['Row'];
