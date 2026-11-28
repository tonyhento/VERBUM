# VERBUM — Esquema de dados

**Status:** banco bíblico e tabela `settings` implementados na Etapa 1. Demais tabelas do usuário e o espelho no Postgres: proposta, alinhada à D-007 (aprovada). O esquema do protótipo está em `prototype/supabase/sync.sql`.

## 1. Convenções

- **Referência canônica:** `BOOK.C.V` com códigos USFM de 3 caracteres. Intervalos: `BOOK.C.V1-V2`.
- O protótipo usa 11 códigos fora do padrão USFM. O script de construção do banco normaliza para:

| Protótipo | USFM | Livro |
| --- | --- | --- |
| SOL | SNG | Cânticos |
| EZE | EZK | Ezequiel |
| JOE | JOL | Joel |
| NAH | NAM | Naum |
| MAR | MRK | Marcos |
| JOH | JHN | João |
| PHI | PHP | Filipenses |
| JAM | JAS | Tiago |
| 1JO / 2JO / 3JO | 1JN / 2JN / 3JN | 1, 2 e 3 João |

- O protótipo também usa as chaves legadas `salmo23`, `joao1` e `mateus6` para três capítulos; elas são convertidas na migração de conteúdo.
- O alias `jo` aparece duas vezes no protótipo (Jó e João). Na busca nativa: `jó`/`job` → Jó; `jo`/`joão`/`jn` → João (proposta).
- IDs de registros do usuário: UUID v7 (ordenável por tempo). Datas: ISO 8601 UTC. Datas editoriais: `YYYY-MM-DD`.

## 2. `bible-blivre-2018.db` (somente leitura, empacotado) — implementado

Gerado por `app/scripts/build-bible-db.mjs`. `PRAGMA user_version = 1`.

```sql
CREATE TABLE meta (key TEXT PRIMARY KEY, value TEXT NOT NULL);
-- schema_version, build_id, translation_id, translation_name, translation_edition,
-- copyright, source, source_sha256, license_status, errata_changes, books, chapters, verses

CREATE TABLE books (
  code TEXT PRIMARY KEY,                 -- 'GEN' (USFM)
  ordinal INTEGER NOT NULL UNIQUE,       -- 1..66
  name TEXT NOT NULL,                    -- 'Gênesis'
  abbrev TEXT NOT NULL,                  -- 'Gn'
  testament TEXT NOT NULL CHECK (testament IN ('OT','NT')),
  chapters INTEGER NOT NULL,
  aliases TEXT NOT NULL                  -- 'genesis,gn,gen'
);

CREATE TABLE verses (
  id INTEGER PRIMARY KEY,                -- ordem canônica 1..31102
  book TEXT NOT NULL REFERENCES books(code),
  chapter INTEGER NOT NULL,
  verse INTEGER NOT NULL,
  text TEXT NOT NULL,                    -- texto da fonte, com colchetes editoriais
  UNIQUE (book, chapter, verse)
);

CREATE TABLE text_changes (              -- errata auditável (D-018)
  id INTEGER PRIMARY KEY,
  ref TEXT NOT NULL,                     -- 'GEN.17.17'
  before TEXT NOT NULL,
  after TEXT NOT NULL,
  origin TEXT NOT NULL
);

CREATE VIRTUAL TABLE verses_fts USING fts5(
  text,                                  -- sem colchetes, minúsculo
  content = '',                          -- índice sem cópia do texto; rowid = verses.id
  tokenize = 'unicode61 remove_diacritics 2'
);
```

Busca por palavra: `SELECT v.* FROM verses_fts f JOIN verses v ON v.id = f.rowid WHERE verses_fts MATCH ?`.

Manifesto `app/src/database/bible-db-manifest.json`: `buildId` (hash da versão do esquema + fonte + errata + livros) e SHA-256 do arquivo. O app recopia o banco quando o `buildId` muda.

## 3. `user.db` (local, gravável) — arquivo `verbum-user.db`

Migrações em `app/src/database/migrations.ts`, controladas por `PRAGMA user_version`. **Implementado:** migração 1 (`settings`). O restante desta seção é a proposta para as próximas etapas.

Toda tabela sincronizável tem:

```sql
id          TEXT PRIMARY KEY,   -- UUID v7
owner_id    TEXT NOT NULL,      -- 'guest' ou UUID do usuário Supabase
created_at  TEXT NOT NULL,
updated_at  TEXT NOT NULL,
deleted_at  TEXT,               -- exclusão lógica
sync_state  TEXT NOT NULL DEFAULT 'dirty'  -- 'clean' | 'dirty'
```

### Tabelas

```sql
CREATE TABLE settings (key TEXT PRIMARY KEY NOT NULL, value TEXT NOT NULL, updated_at TEXT NOT NULL);
-- implementado: displayName, themePreference ('light'|'dark'|'system'), readerFontSize
-- previsto: onboardingDone, reminderTime, activeOwnerId

CREATE TABLE highlights (
  ...comuns,
  ref         TEXT NOT NULL,      -- 'GEN.41.5'
  color       TEXT NOT NULL DEFAULT 'yellow',
  UNIQUE (owner_id, ref)
);

CREATE TABLE favorites (
  ...comuns,
  ref         TEXT NOT NULL,
  UNIQUE (owner_id, ref)
);

CREATE TABLE verse_notes (        -- anotação curta presa ao versículo, visível no leitor
  ...comuns,
  ref         TEXT NOT NULL,      -- versículo ou intervalo
  body        TEXT NOT NULL CHECK (length(body) <= 2000)
);

CREATE TABLE journal_entries (
  ...comuns,
  kind        TEXT NOT NULL CHECK (kind IN ('reflection','prayer')),
  title       TEXT,
  body        TEXT NOT NULL CHECK (length(body) <= 10000),
  source      TEXT,               -- 'bible' | 'devotional' | 'plan' | 'free'
  source_id   TEXT,               -- ex.: data do devocional ou id da leitura
  entry_date  TEXT NOT NULL       -- data local do registro
);

CREATE TABLE journal_entry_refs (  -- versículos citados no registro (texto congelado)
  ...comuns,
  entry_id    TEXT NOT NULL REFERENCES journal_entries(id),
  ref         TEXT NOT NULL,
  quoted_text TEXT NOT NULL,      -- texto do versículo no momento da citação
  translation TEXT NOT NULL DEFAULT 'BLIVRE-2018'
);

CREATE TABLE drafts (              -- rascunhos não sincronizados
  key         TEXT PRIMARY KEY,   -- 'journal:new' | 'journal:ref:GEN.41.5'
  owner_id    TEXT NOT NULL,
  body        TEXT NOT NULL,
  updated_at  TEXT NOT NULL
);

CREATE TABLE reading_position (
  owner_id    TEXT PRIMARY KEY,
  ref         TEXT NOT NULL,      -- último capítulo/versículo da leitura livre
  updated_at  TEXT NOT NULL,
  sync_state  TEXT NOT NULL DEFAULT 'dirty'
);

CREATE TABLE reading_history (
  ...comuns,
  book        TEXT NOT NULL,
  chapter     INTEGER NOT NULL,
  read_on     TEXT NOT NULL       -- data local
);

CREATE TABLE plan_progress (       -- jornadas, estudos e plano anual
  ...comuns,
  plan_id     TEXT NOT NULL,      -- 'conhecendo-jesus' | 'biblia-em-um-ano'
  item_id     TEXT NOT NULL,      -- 'leitura-3' | 'MRK.4'
  completed_at TEXT NOT NULL,
  UNIQUE (owner_id, plan_id, item_id)
);

CREATE TABLE devotional_progress (
  ...comuns,
  editorial_date TEXT NOT NULL,   -- '2026-11-28'
  devotional_id  TEXT NOT NULL,
  current_step   TEXT NOT NULL CHECK (current_step IN ('word','reading','reflection','prayer')),
  completed_at   TEXT,
  seconds_spent  INTEGER NOT NULL DEFAULT 0,
  UNIQUE (owner_id, editorial_date)
);

CREATE TABLE sync_cursor (owner_id TEXT PRIMARY KEY, table_name TEXT, cursor TEXT);
```

Índices: `(owner_id, ref)` em highlights/favorites/verse_notes; `(owner_id, entry_date DESC)` em journal_entries; `(owner_id, sync_state)` em todas as sincronizáveis.

Busca no diário: tabela FTS5 `journal_fts` mantida por triggers (somente local).

## 4. PostgreSQL (Supabase) — espelho por entidade

Para cada tabela sincronizável: mesmas colunas, com `user_id uuid not null references auth.users(id) on delete cascade` no lugar de `owner_id`, mais `server_updated_at timestamptz not null default now()` mantido por trigger.

Modelo de segurança (igual em todas):

```sql
alter table public.journal_entries enable row level security;
revoke all on public.journal_entries from anon, public;
grant select, insert, update on public.journal_entries to authenticated;

create policy own_select on public.journal_entries for select to authenticated
  using ((select auth.uid()) = user_id);
create policy own_insert on public.journal_entries for insert to authenticated
  with check ((select auth.uid()) = user_id);
create policy own_update on public.journal_entries for update to authenticated
  using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
-- sem DELETE para o cliente: exclusão é lógica; purga física por job no servidor
```

Limites de tamanho por `check` (mesmos do SQLite). Índices em `(user_id, server_updated_at)`.

Exclusão de conta: Edge Function apaga `auth.users` (cascade remove todas as linhas).

## 5. Esquema existente do protótipo (referência)

`verbum_sync(user_id uuid pk, revision bigint, payload jsonb ≤ 4 MB)` com RLS por `auth.uid()` e controle otimista por `revision`. Campos do payload: `displayName, passage, size, draft, saved[], notes[], done{}, annualRead{}, devCompleted{}, highlights{}, verseDrafts{}, guestImports{}`. Se D-007 for rejeitada, o app nativo pode reaproveitar esta tabela.
