-- VERBUM · Etapa 6.1 · Tabelas pessoais sincronizáveis (D-054)
--
-- Espelham as tabelas locais do SQLite (app/src/database/migrations.ts, versão 6) que
-- foram classificadas como sincronizáveis (docs/reports/etapa-6-auditoria-entidades.md).
-- O texto bíblico NÃO vai para o servidor: só as referências (edição, livro, capítulo,
-- versículo) e, no Diário, o trecho citado pelo usuário.
--
-- Colunas comuns:
--   id                 uuid estável gerado no aparelho (UUID v7), preservado na sincronização
--   owner_id           dono autenticado; padrão auth.uid(); imutável; apagado com a conta
--   created_at/updated_at  datas do aparelho (informativas; não ordenam a sincronização)
--   deleted_at         exclusão lógica (tombstone), propagada aos outros aparelhos
--   revision           revisão da linha; precisa aumentar a cada alteração (D-055)
--   server_version     versão global do servidor (checkpoint de sincronização)
--   server_updated_at  hora do servidor da última gravação
--
-- Nenhuma tabela guarda agregados (progresso, contagens): tudo é recalculado no app.

-- ---------------------------------------------------------------------------
-- Perfil e preferências
-- ---------------------------------------------------------------------------

create table public.profiles (
  owner_id uuid primary key default auth.uid() references auth.users (id) on delete cascade,
  display_name text not null default '' check (char_length(display_name) <= 30),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  revision integer not null default 1,
  server_version bigint not null default 0,
  server_updated_at timestamptz not null default now()
);
comment on table public.profiles is 'Nome exibido da conta. E-mail e provedor ficam em auth.users.';

create table public.user_preferences (
  owner_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  key text not null check (key in ('readerFontSize', 'readerLineHeight', 'readerFontFamily')),
  value text not null check (char_length(value) between 1 and 32),
  updated_at timestamptz not null default now(),
  revision integer not null default 1,
  server_version bigint not null default 0,
  server_updated_at timestamptz not null default now(),
  primary key (owner_id, key)
);
comment on table public.user_preferences is 'Preferências de leitura da conta. O tema é do aparelho e não sincroniza.';

-- ---------------------------------------------------------------------------
-- Bíblia: grifos, favoritos, anotações, capítulos lidos
-- ---------------------------------------------------------------------------

create table public.highlights (
  id uuid primary key,
  owner_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  translation_id text not null check (char_length(translation_id) between 1 and 32),
  book text not null check (char_length(book) between 1 and 8),
  chapter smallint not null check (chapter between 1 and 150),
  verse smallint not null check (verse between 1 and 200),
  color text not null check (color in ('yellow', 'green', 'blue', 'pink', 'lavender')),
  created_at timestamptz not null,
  updated_at timestamptz not null,
  deleted_at timestamptz,
  revision integer not null default 1,
  server_version bigint not null default 0,
  server_updated_at timestamptz not null default now(),
  unique (owner_id, translation_id, book, chapter, verse)
);

create table public.favorites (
  id uuid primary key,
  owner_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  translation_id text not null check (char_length(translation_id) between 1 and 32),
  book text not null check (char_length(book) between 1 and 8),
  chapter smallint not null check (chapter between 1 and 150),
  verse smallint not null check (verse between 1 and 200),
  created_at timestamptz not null,
  updated_at timestamptz not null,
  deleted_at timestamptz,
  revision integer not null default 1,
  server_version bigint not null default 0,
  server_updated_at timestamptz not null default now(),
  unique (owner_id, translation_id, book, chapter, verse)
);

create table public.verse_notes (
  id uuid primary key,
  owner_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  translation_id text not null check (char_length(translation_id) between 1 and 32),
  book text not null check (char_length(book) between 1 and 8),
  chapter smallint not null check (chapter between 1 and 150),
  verse_start smallint not null check (verse_start between 1 and 200),
  verse_end smallint not null check (verse_end between 1 and 200),
  body text not null check (char_length(body) between 1 and 5000),
  created_at timestamptz not null,
  updated_at timestamptz not null,
  deleted_at timestamptz,
  revision integer not null default 1,
  server_version bigint not null default 0,
  server_updated_at timestamptz not null default now(),
  check (verse_end >= verse_start)
);

create table public.chapter_completions (
  id uuid primary key,
  owner_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  translation_id text not null check (char_length(translation_id) between 1 and 32),
  book text not null check (char_length(book) between 1 and 8),
  chapter smallint not null check (chapter between 1 and 150),
  completed_at timestamptz not null,
  created_at timestamptz not null,
  updated_at timestamptz not null,
  deleted_at timestamptz,
  revision integer not null default 1,
  server_version bigint not null default 0,
  server_updated_at timestamptz not null default now(),
  unique (owner_id, translation_id, book, chapter)
);

-- ---------------------------------------------------------------------------
-- Diário
-- ---------------------------------------------------------------------------

create table public.journal_entries (
  id uuid primary key,
  owner_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  -- "vaga de origem" (reflexão ou oração de um devocional ou etapa), imutável no app (D-048)
  kind text not null check (kind in ('reflection', 'prayer')),
  category text not null check (category in ('reflection', 'prayer', 'verse', 'gratitude', 'free')),
  title text check (title is null or char_length(title) <= 120),
  body text not null default '' check (char_length(body) <= 10000),
  source text not null check (source in ('bible', 'free', 'devotional', 'plan')),
  source_ref text check (source_ref is null or char_length(source_ref) <= 200),
  entry_date date not null,
  created_at timestamptz not null,
  updated_at timestamptz not null,
  deleted_at timestamptz,
  revision integer not null default 1,
  server_version bigint not null default 0,
  server_updated_at timestamptz not null default now(),
  -- alvo da chave estrangeira composta das passagens (mesmo dono)
  unique (id, owner_id)
);
comment on column public.journal_entries.body is 'Texto pessoal. Nunca vai para logs, análise ou IA.';

-- Um registro por origem e tipo (devocional do dia, etapa de jornada), como no aparelho.
create unique index journal_entries_source_ref_key
  on public.journal_entries (owner_id, source, source_ref, kind)
  where source_ref is not null and deleted_at is null;

create table public.journal_entry_refs (
  id uuid primary key,
  entry_id uuid not null,
  owner_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  translation_id text not null check (char_length(translation_id) between 1 and 32),
  book text not null check (char_length(book) between 1 and 8),
  chapter smallint not null check (chapter between 1 and 150),
  verse_start smallint not null check (verse_start between 1 and 200),
  verse_end smallint not null check (verse_end between 1 and 200),
  -- trecho citado pelo usuário, congelado no momento da citação (nunca alterado pelo servidor)
  quoted_text text not null check (char_length(quoted_text) between 1 and 20000),
  created_at timestamptz not null,
  updated_at timestamptz not null,
  deleted_at timestamptz,
  revision integer not null default 1,
  server_version bigint not null default 0,
  server_updated_at timestamptz not null default now(),
  check (verse_end >= verse_start),
  -- a passagem só pode apontar para um registro do mesmo dono
  foreign key (entry_id, owner_id) references public.journal_entries (id, owner_id) on delete cascade
);

-- ---------------------------------------------------------------------------
-- Devocional diário e Explorar
-- ---------------------------------------------------------------------------

create table public.devotional_sessions (
  id uuid primary key,
  owner_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  editorial_date date not null,
  devotional_id text not null check (char_length(devotional_id) between 1 and 100),
  content_version text not null check (char_length(content_version) between 1 and 40),
  current_step text not null check (current_step in ('word', 'reading', 'reflection', 'prayer')),
  furthest_step text not null check (furthest_step in ('word', 'reading', 'reflection', 'prayer')),
  started_at timestamptz not null,
  completed_at timestamptz,
  created_at timestamptz not null,
  updated_at timestamptz not null,
  deleted_at timestamptz,
  revision integer not null default 1,
  server_version bigint not null default 0,
  server_updated_at timestamptz not null default now(),
  unique (owner_id, editorial_date)
);

create table public.content_enrollments (
  id uuid primary key,
  owner_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  content_kind text not null check (content_kind in ('journey', 'study', 'plan', 'devotional')),
  content_id text not null check (char_length(content_id) between 1 and 100),
  content_version text not null check (char_length(content_version) between 1 and 40),
  status text not null check (status in ('active', 'paused', 'completed', 'ended')),
  -- "jornada principal": a unicidade é resolvida no aparelho (D-044), não aqui, para que
  -- duas escolhas feitas offline em aparelhos diferentes não bloqueiem a sincronização.
  is_primary boolean not null default false,
  current_step_id text check (current_step_id is null or char_length(current_step_id) <= 100),
  started_at timestamptz not null,
  last_activity_at timestamptz not null,
  paused_at timestamptz,
  completed_at timestamptz,
  ended_at timestamptz,
  created_at timestamptz not null,
  updated_at timestamptz not null,
  deleted_at timestamptz,
  revision integer not null default 1,
  server_version bigint not null default 0,
  server_updated_at timestamptz not null default now(),
  unique (owner_id, content_kind, content_id)
);

create table public.content_step_completions (
  id uuid primary key,
  owner_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  content_kind text not null check (content_kind in ('journey', 'study', 'plan', 'devotional')),
  content_id text not null check (char_length(content_id) between 1 and 100),
  step_id text not null check (char_length(step_id) between 1 and 100),
  completed_at timestamptz not null,
  created_at timestamptz not null,
  updated_at timestamptz not null,
  deleted_at timestamptz,
  revision integer not null default 1,
  server_version bigint not null default 0,
  server_updated_at timestamptz not null default now(),
  unique (owner_id, content_kind, content_id, step_id)
);

create table public.saved_content (
  id uuid primary key,
  owner_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  content_kind text not null check (content_kind in ('journey', 'study', 'plan', 'devotional')),
  content_id text not null check (char_length(content_id) between 1 and 100),
  created_at timestamptz not null,
  updated_at timestamptz not null,
  deleted_at timestamptz,
  revision integer not null default 1,
  server_version bigint not null default 0,
  server_updated_at timestamptz not null default now(),
  unique (owner_id, content_kind, content_id)
);

-- Histórico de participação em conteúdos: só inclusão (sem edição nem exclusão pela API).
create table public.activity_log (
  id uuid primary key,
  owner_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  occurred_at timestamptz not null,
  action text not null check (action in ('started', 'paused', 'resumed', 'step_completed', 'step_uncompleted', 'completed', 'ended', 'restarted')),
  content_kind text not null check (content_kind in ('journey', 'study', 'plan', 'devotional')),
  content_id text not null check (char_length(content_id) between 1 and 100),
  step_id text check (step_id is null or char_length(step_id) <= 100),
  revision integer not null default 1,
  server_version bigint not null default 0,
  server_updated_at timestamptz not null default now()
);

-- ---------------------------------------------------------------------------
-- Gatilhos, índices de sincronização, RLS e permissões (iguais para todas)
-- ---------------------------------------------------------------------------

do $$
declare
  t text;
  personal_tables text[] := array[
    'profiles', 'user_preferences', 'highlights', 'favorites', 'verse_notes',
    'chapter_completions', 'journal_entries', 'journal_entry_refs', 'devotional_sessions',
    'content_enrollments', 'content_step_completions', 'saved_content', 'activity_log'
  ];
begin
  foreach t in array personal_tables loop
    -- carimbo do servidor e proteção de id, dono e revisão
    execute format(
      'create trigger stamp_sync_row before insert or update on public.%I
         for each row execute function private.stamp_sync_row()', t);

    -- consultas de sincronização: "o que mudou desta conta depois da versão N"
    execute format(
      'create index %I on public.%I (owner_id, server_version)', t || '_sync_idx', t);

    -- Row Level Security: cada conta só vê e altera as próprias linhas
    execute format('alter table public.%I enable row level security', t);

    execute format(
      'create policy "dono le as proprias linhas" on public.%I
         for select to authenticated using (owner_id = (select auth.uid()))', t);
    execute format(
      'create policy "dono inclui as proprias linhas" on public.%I
         for insert to authenticated with check (owner_id = (select auth.uid()))', t);

    -- Permissões da API: visitantes (anon) não acessam nada. Contas podem ler, incluir e
    -- alterar; não há DELETE pela API: a exclusão é lógica (deleted_at), para que o item
    -- excluído não volte por outro aparelho. A remoção definitiva acontece ao excluir a
    -- conta (cascata) ou na limpeza de tombstones (private.purge_tombstones).
    execute format('revoke all on table public.%I from anon, authenticated', t);
    execute format('grant select, insert on table public.%I to authenticated', t);

    if t <> 'activity_log' then
      execute format(
        'create policy "dono altera as proprias linhas" on public.%I
           for update to authenticated
           using (owner_id = (select auth.uid()))
           with check (owner_id = (select auth.uid()))', t);
      execute format('grant update on table public.%I to authenticated', t);
    end if;
  end loop;
end;
$$;

-- ---------------------------------------------------------------------------
-- Limpeza de exclusões antigas (tombstones)
-- ---------------------------------------------------------------------------
-- Remove de vez as linhas excluídas há mais tempo que a retenção (padrão: 180 dias).
-- Não é exposta pela API; deve ser agendada no servidor (pg_cron) — pendente.
-- Um aparelho que ficar sem sincronizar por mais que a retenção precisa fazer uma
-- reconciliação completa (regra do motor de sincronização, Etapa 6.6).
create or replace function private.purge_tombstones(retention interval default interval '180 days')
returns integer
language plpgsql
security definer
set search_path = ''
as $$
declare
  t text;
  removed integer := 0;
  n integer;
begin
  if retention < interval '30 days' then
    raise exception 'retention_too_short' using errcode = '22023';
  end if;
  -- passagens antes dos registros (chave estrangeira)
  foreach t in array array[
    'journal_entry_refs', 'journal_entries', 'highlights', 'favorites', 'verse_notes',
    'chapter_completions', 'devotional_sessions', 'content_enrollments',
    'content_step_completions', 'saved_content'
  ] loop
    execute format('delete from public.%I where deleted_at < now() - $1', t) using retention;
    get diagnostics n = row_count;
    removed := removed + n;
  end loop;
  return removed;
end;
$$;

revoke all on function private.purge_tombstones(interval) from public;
