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
- O alias `jo` aparece duas vezes no protótipo (Jó e João). Resolução implementada: `jó` e `job` → Jó; `jo`, `joão` e `joao` → João; `jn` → Jonas (D-026).
- IDs de registros do usuário: UUID v7 (ordenável por tempo). Datas: ISO 8601 UTC. Datas editoriais: `YYYY-MM-DD`.

## 2. `bible-blivre-2018.db` (somente leitura, empacotado) — implementado, esquema 2

Gerado por `app/scripts/build-bible-db.mjs`. `PRAGMA user_version = 2`. Relatório: `app/scripts/reports/bible-validation-report.md`.

```sql
CREATE TABLE meta (key TEXT PRIMARY KEY, value TEXT NOT NULL);
-- schema_version, build_id, translation_id, translation_name, translation_edition, copyright,
-- origin, source_file, source_sha256, errata_file, errata_sha256, license_status,
-- official_comparison, errata_changes, books, chapters, verses

CREATE TABLE books (
  code TEXT PRIMARY KEY,                    -- 'JHN' (USFM)
  ordinal INTEGER NOT NULL UNIQUE,          -- 1..66
  name TEXT NOT NULL,                       -- 'João'
  abbrev TEXT NOT NULL,                     -- 'Jo'
  testament TEXT NOT NULL CHECK (testament IN ('OT','NT')),
  chapters INTEGER NOT NULL,
  legacy_code TEXT NOT NULL UNIQUE          -- 'JOH' (código do protótipo, compatibilidade)
);

CREATE TABLE book_aliases (                 -- resolução de nomes e abreviações digitados
  alias TEXT PRIMARY KEY,                   -- 'jó' (exato) · 'jo' · 'joao' (sem acento)
  book TEXT NOT NULL REFERENCES books(code),
  kind TEXT NOT NULL CHECK (kind IN ('exato','sem acento'))
) WITHOUT ROWID;

CREATE TABLE chapters (
  book TEXT NOT NULL REFERENCES books(code),
  chapter INTEGER NOT NULL,
  verse_count INTEGER NOT NULL,
  first_verse_id INTEGER NOT NULL,
  PRIMARY KEY (book, chapter)
) WITHOUT ROWID;

CREATE TABLE verses (
  id INTEGER PRIMARY KEY,                   -- ordem canônica 1..31102
  book TEXT NOT NULL REFERENCES books(code),
  chapter INTEGER NOT NULL,
  verse INTEGER NOT NULL,
  text TEXT NOT NULL,                       -- idêntico à fonte, com colchetes editoriais
  UNIQUE (book, chapter, verse)             -- índice de consulta por referência
);

CREATE TABLE legacy_ids (legacy_id TEXT PRIMARY KEY, canonical TEXT NOT NULL) WITHOUT ROWID;
-- salmo23 → PSA.23 · joao1 → JHN.1 · mateus6 → MAT.6

CREATE TABLE text_changes (                 -- errata auditável (D-018)
  id INTEGER PRIMARY KEY, ref TEXT NOT NULL, before TEXT NOT NULL, after TEXT NOT NULL, origin TEXT NOT NULL
);
CREATE INDEX idx_text_changes_ref ON text_changes(ref);

CREATE VIRTUAL TABLE verses_fts USING fts5(
  text,                                     -- sem colchetes, minúsculo (só no índice)
  content = '',                             -- sem cópia do texto; rowid = verses.id
  tokenize = 'unicode61 remove_diacritics 2' -- "graça" e "graca" encontram o mesmo resultado
);
```

Busca: `SELECT v.* FROM verses_fts f JOIN verses v ON v.id = f.rowid WHERE verses_fts MATCH ? ORDER BY v.id`. A consulta é montada por `buildFtsQuery()` (termos entre aspas com prefixo, operadores descartados).

Resolução de abreviações: forma exata primeiro (`jó` → JOB), depois sem acento (`jo` → JHN). `jn` → Jonas (D-026).

O app recopia o banco quando o `buildId` do manifesto muda.

## 3. `user.db` (local, gravável) — arquivo `verbum-user.db`

Migrações em `app/src/database/migrations.ts`, controladas por `PRAGMA user_version`, cada uma numa transação exclusiva.

**Implementado (versão 6):**

```sql
-- v1
CREATE TABLE settings (key TEXT PRIMARY KEY NOT NULL, value TEXT NOT NULL, updated_at TEXT NOT NULL);
-- configurações do aparelho: themePreference, activeOwnerId

-- v2 — isolamento por identidade (D-025)
CREATE TABLE owners (
  id TEXT PRIMARY KEY NOT NULL,            -- 'guest' ou UUID da conta
  kind TEXT NOT NULL CHECK (kind IN ('guest', 'account')),
  created_at TEXT NOT NULL
);
CREATE TABLE owner_settings (
  owner_id TEXT NOT NULL REFERENCES owners(id) ON DELETE CASCADE,
  key TEXT NOT NULL, value TEXT NOT NULL, updated_at TEXT NOT NULL,
  PRIMARY KEY (owner_id, key)
) WITHOUT ROWID;
-- preferências da identidade: displayName, readerFontSize
```

A v2 move `displayName` e `readerFontSize` existentes para o visitante e grava `activeOwnerId = 'guest'`.

**v3 — dados da Bíblia (D-032, Etapa 2), só aditiva.** Toda linha tem `owner_id` (identidade, `REFERENCES owners ON DELETE CASCADE`) e `translation_id` (`'BLIVRE-2018'`). As linhas sincronizáveis têm `id` UUID v7 (D-033), `created_at`, `updated_at`, `deleted_at` (exclusão lógica) e `sync_state` (`'clean' | 'dirty'`).

| Tabela | Chave e restrições | Observação |
| --- | --- | --- |
| `highlights` | `UNIQUE (owner_id, translation_id, book, chapter, verse)`; `color IN ('yellow','green','blue','pink','lavender')` | Um por versículo (D-030); trocar a cor atualiza a linha; remover marca `deleted_at`; regrifar reaproveita a linha |
| `favorites` | mesmo `UNIQUE` | Um por versículo |
| `verse_notes` | `verse_start ≤ verse_end`; `length(body) BETWEEN 1 AND 5000` | Intervalo contínuo (D-030) |
| `journal_entries` | `kind IN ('reflection','prayer')`; `source IN ('bible','free','devotional','plan')`; `length(body) ≤ 10000` | Na Etapa 2 só `source = 'bible'` é criado |
| `journal_entry_refs` | `entry_id REFERENCES journal_entries ON DELETE CASCADE` | Intervalo + `quoted_text` congelado no momento da citação |
| `reading_position` | `owner_id` PK | Último capítulo/versículo da leitura livre |
| `chapter_visits` | PK `(owner_id, translation_id, book, chapter)`, `WITHOUT ROWID` | Agregado: primeira e última abertura, `open_count` (não cresce sem limite) |
| `chapter_completions` | `UNIQUE (owner_id, translation_id, book, chapter)` | Capítulo **lido** só por ação explícita; abrir ≠ concluir |

Índices: `(owner_id, translation_id, book, chapter)` em grifos, favoritos e anotações (carregar um capítulo); `(owner_id, created_at)` no Diário; `entry_id` nas referências; última abertura em `chapter_visits`. Testes: `tests/data/userDatabase.test.ts` (migração v2 → v3 preserva dados) e `tests/data/userBibleData.test.ts`.

**v4 — devocional diário (D-040, Etapa 3), só aditiva.**

| Tabela / coluna | Chave e restrições | Observação |
| --- | --- | --- |
| `devotional_sessions` | `UNIQUE (owner_id, editorial_date)`; `editorial_date` no formato AAAA-MM-DD; `current_step` e `furthest_step IN ('word','reading','reflection','prayer')` | Uma sessão por identidade e dia; guarda `devotional_id` e `content_version` do dia; `completed_at` gravado uma vez; não iniciado = sem linha |
| `journal_entries.source_ref` | índice único parcial `(owner_id, source, source_ref, kind) WHERE source_ref IS NOT NULL AND deleted_at IS NULL` | `"<devocional>@<data>"`: no máximo uma reflexão e uma oração por devocional e dia |

Histórico de conclusões = sessões com `completed_at` (base da Caminhada). Testes: `tests/data/devotionalData.test.ts` (inclui migração v3 → v4).

**v5 — Explorar (D-044, Etapa 4), só aditiva.** `content_kind IN ('journey','study','plan','devotional')`.

| Tabela | Chave e restrições | Observação |
| --- | --- | --- |
| `content_enrollments` | `UNIQUE (owner_id, content_kind, content_id)`; `status IN ('active','paused','completed','ended')`; índice único parcial: uma `is_primary = 1` por identidade | Participação; `current_step_id` (retomada), `content_version`, datas de início, última atividade, pausa, conclusão e encerramento |
| `content_step_completions` | `UNIQUE (owner_id, content_kind, content_id, step_id)` | Conclusão explícita; desfazer marca `deleted_at`; refazer reaproveita a linha |
| `saved_content` | `UNIQUE (owner_id, content_kind, content_id)` | Salvos de Explorar (≠ favoritos de versículos) |
| `activity_log` | `action IN ('started','paused','resumed','step_completed','step_uncompleted','completed','ended','restarted')` | Só inclusão; histórico para a Caminhada |

Diário: registros de Explorar usam `source = 'plan'` e `source_ref = "<tipo>:<conteúdo>/<etapa>"` (D-047). Testes: `tests/data/contentData.test.ts` (inclui migração v4 → v5).

**v6 — Diário e Caminhada (D-048 a D-052, Etapa 5), só aditiva.**

| Tabela / coluna | Chave e restrições | Observação |
| --- | --- | --- |
| `journal_entries.category` | `IN ('reflection','prayer','verse','gratitude','free')` | Registros antigos preenchidos na migração: `bible` → `verse`, `kind = 'prayer'` → `prayer`, demais → `reflection` (o campo `kind` continua, por compatibilidade) |
| `journal_entries.title` | `length ≤ 120`, opcional | |
| `journal_entries.entry_date` | AAAA-MM-DD | Data local do registro; antigos recebem `date(created_at, 'localtime')` (D-049) |
| `journal_entries.revision` | inteiro, começa em 1 | +1 a cada edição; base para conflitos na sincronização (D-052) |
| `journal_entries.search_text` | texto normalizado (sem acentos, minúsculas) | Título, texto, referências e nome da origem; a busca usa `LIKE ? ESCAPE` com parâmetros |
| `journal_drafts` | PK `(owner_id, draft_key)`, `WITHOUT ROWID`; `payload ≤ 20000` | Rascunho local (novo registro ou edição de um registro); não sincroniza e não aparece na lista (D-050) |

Índices novos: `(owner_id, entry_date, created_at)` e `(owner_id, category, created_at)` no Diário; datas de conclusão em `chapter_completions`, `content_step_completions` e `devotional_sessions` (consultas da Caminhada por intervalo). Nenhuma tabela de agregados: os indicadores são calculados (ARCHITECTURE.md §14). Testes: `tests/data/journalData.test.ts` (inclui migração v5 → v6) e `tests/data/progressData.test.ts`.

O restante desta seção é a proposta para as próximas etapas; todas as tabelas de dados pessoais terão `owner_id`.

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
-- settings e owner_settings: ver acima (implementado)
-- previsto em settings: onboardingDone, reminderTime

-- highlights, favorites, verse_notes, journal_entries, journal_entry_refs e
-- reading_position: implementados na v3 (tabela acima). reading_history foi
-- substituído por chapter_visits + chapter_completions.
-- title, entry_date, category, revision e search_text: implementados na v6.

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

-- plan_progress: substituída por content_enrollments + content_step_completions (v5, implementada).

-- devotional_progress: substituída por devotional_sessions (v4, implementada).

CREATE TABLE sync_cursor (owner_id TEXT PRIMARY KEY, table_name TEXT, cursor TEXT);
```

Índices previstos: `(owner_id, sync_state)` em todas as sincronizáveis (Etapa 6).

Busca no diário: tabela FTS5 `journal_fts` mantida por triggers (somente local).

## 4. PostgreSQL (Supabase) — implementado nas migrações (Etapa 6.1, D-054, D-055)

As migrações versionadas ficam em `supabase/migrations/`:

- `20261130160000_sync_foundation.sql`: esquema `private`, sequência de versões e gatilho de carimbo.
- `20261130160100_personal_tables.sql`: 13 tabelas, RLS, permissões e limpeza de tombstones.

Classificação de cada tabela local: docs/reports/etapa-6-auditoria-entidades.md. **Situação: testadas em Postgres 16 com imitação do `auth`; ainda não aplicadas a um projeto Supabase real.**

**Tabelas (`public`):**

- **Perfil e preferências:** `profiles` (PK `owner_id`) e `user_preferences` (PK `owner_id, key`).
- **Bíblia:** `highlights`, `favorites`, `verse_notes`, `chapter_completions`.
- **Diário:** `journal_entries`, `journal_entry_refs`.
- **Devocional e Explorar:** `devotional_sessions`, `content_enrollments`, `content_step_completions`, `saved_content`, `activity_log` (só inclusão).

Colunas, limites e unicidades espelham o SQLite (v6), com estas diferenças:

- datas como `timestamptz`/`date`;
- `is_primary` como `boolean`, sem índice único;
- sem `sync_state` nem `search_text`.

Toda linha tem:

```sql
id                uuid primary key            -- gerado no aparelho (UUID v7), preservado
owner_id          uuid not null default auth.uid() references auth.users(id) on delete cascade
created_at, updated_at timestamptz            -- do aparelho (informativas)
deleted_at        timestamptz                 -- exclusão lógica (tombstone)
revision          integer                     -- precisa aumentar a cada alteração
server_version    bigint                      -- sequência global do servidor (checkpoint)
server_updated_at timestamptz                 -- hora do servidor
```

(`profiles` e `user_preferences` não têm `id` nem `deleted_at`; `activity_log` não tem datas de edição nem `deleted_at`.)

Gatilho `private.stamp_sync_row` (antes de inclusão e alteração), em toda tabela:

- carimba `server_version` e `server_updated_at`;
- recusa troca de `id` ou `owner_id` (42501);
- recusa revisão que não aumenta (`PT409` → HTTP 409).

**Segurança:**

- RLS ligada em todas as tabelas, com políticas de SELECT, INSERT e UPDATE para `authenticated` por `owner_id = (select auth.uid())`. `activity_log` não aceita UPDATE.
- `anon` sem nenhuma permissão; sem DELETE/TRUNCATE pela API.
- `journal_entry_refs` tem chave estrangeira composta `(entry_id, owner_id)`.
- Índice `(owner_id, server_version)` em cada tabela.
- Esquema `private` inacessível pela API.

**Exclusões:**

- **Lógicas:** o tombstone volta aos outros aparelhos pelo pull.
- **Definitivas:**
  - `private.purge_tombstones(retention default 180 days, mínimo 30)` apaga tombstones antigos. Ela só roda no servidor e o agendamento por pg_cron está pendente.
  - Excluir a conta remove tudo em cascata a partir de `auth.users`.

Testes: `supabase/rls-tests/rls_policies.sql` (175 verificações) e `tests/unit/remoteSchema.test.ts` (colunas tipadas = migrações; toda tabela local classificada).

## 5. Esquema existente do protótipo (referência)

`verbum_sync(user_id uuid pk, revision bigint, payload jsonb ≤ 4 MB)` com RLS por `auth.uid()` e controle otimista por `revision`. Campos do payload: `displayName, passage, size, draft, saved[], notes[], done{}, annualRead{}, devCompleted{}, highlights{}, verseDrafts{}, guestImports{}`. Se D-007 for rejeitada, o app nativo pode reaproveitar esta tabela.
