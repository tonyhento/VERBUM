-- VERBUM · Testes de segurança das políticas RLS (Etapa 6.1)
--
-- Executa SELECT, INSERT, UPDATE e DELETE com duas contas (A e B), sem conta (anon) e
-- com uma sessão sem identidade, incluindo tentativas de acesso indevido.
-- Tudo roda numa transação desfeita no final (ROLLBACK): nada fica gravado.
--
-- SQL puro (sem comandos do psql), para rodar por qualquer cliente:
--   * Postgres puro (sem Supabase): supabase/rls-tests/run-local-postgres.sh
--   * Projeto Supabase de desenvolvimento (sem dados reais), na pasta VERBUM:
--       npx supabase@3.4.0 db query --remote -f supabase/rls-tests/rls_policies.sql
--   * Pilha local do Supabase (Docker): npx supabase@3.4.0 start && npx supabase@3.4.0 db reset &&
--       npx supabase@3.4.0 db query -f supabase/rls-tests/rls_policies.sql
--   Nunca rode contra um projeto de produção com usuários reais.
-- Qualquer verificação que falhar interrompe o script com "FALHOU: ...".
-- O PostgREST do Supabase identifica o usuário pelas mesmas configurações usadas aqui
-- (role + request.jwt.claims), então as políticas avaliadas são exatamente as reais.

set client_min_messages = notice;

begin;

-- ---------------------------------------------------------------------------
-- Auxiliares (criados dentro da transação e desfeitos no final)
-- ---------------------------------------------------------------------------
create schema verbum_rls_test;
grant usage on schema verbum_rls_test to anon, authenticated;

create function verbum_rls_test.ok(condition boolean, label text) returns void
language plpgsql as $$
begin
  if condition is distinct from true then
    raise exception 'FALHOU: %', label;
  end if;
  raise notice 'ok - %', label;
end;
$$;

-- SQLSTATE produzido pelo comando, ou 'ok' se não houve erro. Roda com o papel atual.
create function verbum_rls_test.err(sql text) returns text
language plpgsql as $$
begin
  execute sql;
  return 'ok';
exception when others then
  return sqlstate;
end;
$$;

create function verbum_rls_test.affected(sql text) returns integer
language plpgsql as $$
declare n integer;
begin
  execute sql;
  get diagnostics n = row_count;
  return n;
end;
$$;

-- 'rows:N' (linhas afetadas) ou o SQLSTATE do erro.
create function verbum_rls_test.outcome(sql text) returns text
language plpgsql as $$
declare n integer;
begin
  execute sql;
  get diagnostics n = row_count;
  return 'rows:' || n;
exception when others then
  return sqlstate;
end;
$$;

create function verbum_rls_test.num(sql text) returns bigint
language plpgsql as $$
declare n bigint;
begin
  execute sql into n;
  return n;
end;
$$;

-- Define a identidade da "requisição", como o PostgREST faz a partir do JWT.
create function verbum_rls_test.claims(sub text) returns void
language plpgsql as $$
begin
  if sub is null then
    perform set_config('request.jwt.claims', '', true);
    perform set_config('request.jwt.claim.sub', '', true);
  else
    perform set_config('request.jwt.claims', json_build_object('sub', sub, 'role', 'authenticated')::text, true);
    perform set_config('request.jwt.claim.sub', sub, true);
  end if;
end;
$$;

grant execute on all functions in schema verbum_rls_test to anon, authenticated;

-- ---------------------------------------------------------------------------
-- Estrutura: RLS ligada e permissões da API em todas as tabelas pessoais
-- ---------------------------------------------------------------------------
do $$
declare
  t text;
  personal text[] := array[
    'profiles', 'user_preferences', 'highlights', 'favorites', 'verse_notes',
    'chapter_completions', 'journal_entries', 'journal_entry_refs', 'devotional_sessions',
    'content_enrollments', 'content_step_completions', 'saved_content', 'activity_log'];
begin
  -- toda tabela de public é pessoal e está na lista (nenhuma tabela esquecida sem RLS)
  perform verbum_rls_test.ok(
    (select count(*) from pg_tables where schemaname = 'public') = array_length(personal, 1),
    'public só contém as 13 tabelas pessoais');
  foreach t in array personal loop
    perform verbum_rls_test.ok(
      (select relrowsecurity from pg_class where oid = format('public.%I', t)::regclass),
      t || ': RLS ligada');
    perform verbum_rls_test.ok(
      not has_table_privilege('anon', format('public.%I', t), 'select')
      and not has_table_privilege('anon', format('public.%I', t), 'insert')
      and not has_table_privilege('anon', format('public.%I', t), 'update')
      and not has_table_privilege('anon', format('public.%I', t), 'delete'),
      t || ': sem acesso para anon');
    perform verbum_rls_test.ok(
      not has_table_privilege('authenticated', format('public.%I', t), 'delete')
      and not has_table_privilege('authenticated', format('public.%I', t), 'truncate'),
      t || ': sem DELETE/TRUNCATE pela API');
    perform verbum_rls_test.ok(
      (select count(*) from pg_policies where schemaname = 'public' and tablename = t
         and (roles @> array['anon']::name[] or roles @> array['public']::name[])) = 0,
      t || ': nenhuma política para anon/public');
  end loop;
  perform verbum_rls_test.ok(
    not has_schema_privilege('authenticated', 'private', 'usage')
    and not has_schema_privilege('anon', 'private', 'usage'),
    'esquema private inacessível pela API');
end;
$$;

-- ---------------------------------------------------------------------------
-- Duas contas
-- ---------------------------------------------------------------------------
insert into auth.users (id, email) values
  ('aaaaaaaa-0000-4000-8000-000000000001', 'conta-a@example.test'),
  ('bbbbbbbb-0000-4000-8000-000000000002', 'conta-b@example.test');

-- ===== Conta A cria uma linha em cada tabela =====
select verbum_rls_test.claims('aaaaaaaa-0000-4000-8000-000000000001');
set local role authenticated;

insert into public.profiles (display_name) values ('Ana');
insert into public.user_preferences (key, value) values ('readerFontSize', '19');
insert into public.highlights (id, translation_id, book, chapter, verse, color, created_at, updated_at)
  values ('0193a000-0000-7000-8000-00000000a001', 'BLIVRE-2018', 'JHN', 3, 16, 'yellow', now(), now());
insert into public.favorites (id, translation_id, book, chapter, verse, created_at, updated_at)
  values ('0193a000-0000-7000-8000-00000000a002', 'BLIVRE-2018', 'PSA', 23, 1, now(), now());
insert into public.verse_notes (id, translation_id, book, chapter, verse_start, verse_end, body, created_at, updated_at)
  values ('0193a000-0000-7000-8000-00000000a003', 'BLIVRE-2018', 'ROM', 8, 28, 28, 'anotação privada de A', now(), now());
insert into public.chapter_completions (id, translation_id, book, chapter, completed_at, created_at, updated_at)
  values ('0193a000-0000-7000-8000-00000000a004', 'BLIVRE-2018', 'GEN', 1, now(), now(), now());
insert into public.journal_entries (id, kind, category, title, body, source, entry_date, created_at, updated_at)
  values ('0193a000-0000-7000-8000-00000000a005', 'prayer', 'prayer', 'Pela família', 'oração privada de A', 'free', current_date, now(), now());
insert into public.journal_entry_refs (id, entry_id, translation_id, book, chapter, verse_start, verse_end, quoted_text, created_at, updated_at)
  values ('0193a000-0000-7000-8000-00000000a006', '0193a000-0000-7000-8000-00000000a005', 'BLIVRE-2018', 'JHN', 3, 16, 16, 'Porque Deus amou o mundo…', now(), now());
insert into public.devotional_sessions (id, editorial_date, devotional_id, content_version, current_step, furthest_step, started_at, created_at, updated_at)
  values ('0193a000-0000-7000-8000-00000000a007', current_date, 'dev-001-exemplo', '2026.11', 'word', 'word', now(), now(), now());
insert into public.content_enrollments (id, content_kind, content_id, content_version, status, started_at, last_activity_at, created_at, updated_at)
  values ('0193a000-0000-7000-8000-00000000a008', 'journey', 'jornada-conhecendo-jesus', '2026.11', 'active', now(), now(), now(), now());
insert into public.content_step_completions (id, content_kind, content_id, step_id, completed_at, created_at, updated_at)
  values ('0193a000-0000-7000-8000-00000000a009', 'journey', 'jornada-conhecendo-jesus', 'jornada-conhecendo-jesus/01', now(), now(), now());
insert into public.saved_content (id, content_kind, content_id, created_at, updated_at)
  values ('0193a000-0000-7000-8000-00000000a010', 'study', 'estudo-como-ler-a-biblia', now(), now());
insert into public.activity_log (id, occurred_at, action, content_kind, content_id)
  values ('0193a000-0000-7000-8000-00000000a011', now(), 'started', 'journey', 'jornada-conhecendo-jesus');

do $$
declare
  t text;
begin
  foreach t in array array[
    'profiles', 'user_preferences', 'highlights', 'favorites', 'verse_notes',
    'chapter_completions', 'journal_entries', 'journal_entry_refs', 'devotional_sessions',
    'content_enrollments', 'content_step_completions', 'saved_content', 'activity_log'] loop
    perform verbum_rls_test.ok(
      verbum_rls_test.num(format('select count(*) from public.%I', t)) = 1,
      'A: INSERT e SELECT da própria linha em ' || t);
    perform verbum_rls_test.ok(
      verbum_rls_test.num(format(
        'select count(*) from public.%I where owner_id = ''aaaaaaaa-0000-4000-8000-000000000001'' and server_version > 0', t)) = 1,
      'A: dono preenchido por auth.uid() e versão do servidor carimbada em ' || t);
  end loop;
end;
$$;

-- UPDATE com revisão nova: aceito e com versão do servidor maior
select set_config('verbum_rls_test.before_version', server_version::text, true)
  from public.highlights where id = '0193a000-0000-7000-8000-00000000a001';
select verbum_rls_test.ok(
  verbum_rls_test.affected($$update public.highlights set color = 'green', revision = 2, updated_at = now()
                              where id = '0193a000-0000-7000-8000-00000000a001'$$) = 1,
  'A: UPDATE da própria linha com revisão nova');
select verbum_rls_test.ok(
  (select color = 'green' and revision = 2 and server_version > current_setting('verbum_rls_test.before_version')::bigint
     from public.highlights where id = '0193a000-0000-7000-8000-00000000a001'),
  'A: alteração gravada com versão do servidor maior');

-- Revisão antiga ou igual: conflito (HTTP 409 no PostgREST), nada é sobrescrito
select verbum_rls_test.ok(
  verbum_rls_test.err($$update public.highlights set color = 'pink', revision = 2
                         where id = '0193a000-0000-7000-8000-00000000a001'$$) = 'PT409',
  'A: escrita com revisão antiga é recusada como conflito (PT409)');
select verbum_rls_test.ok(
  verbum_rls_test.err($$update public.journal_entries set body = 'versão velha', revision = 1
                         where id = '0193a000-0000-7000-8000-00000000a005'$$) = 'PT409',
  'A: Diário não aceita sobrescrita silenciosa com revisão antiga');
select verbum_rls_test.ok(
  (select body = 'oração privada de A' from public.journal_entries where id = '0193a000-0000-7000-8000-00000000a005'),
  'A: texto do Diário preservado após o conflito');

-- Exclusão lógica (tombstone): continua visível ao dono para propagar aos aparelhos
select verbum_rls_test.ok(
  verbum_rls_test.affected($$update public.favorites set deleted_at = now(), revision = 2, updated_at = now()
                              where id = '0193a000-0000-7000-8000-00000000a002'$$) = 1,
  'A: exclusão lógica da própria linha');
select verbum_rls_test.ok(
  (select deleted_at is not null from public.favorites where id = '0193a000-0000-7000-8000-00000000a002'),
  'A: tombstone visível para sincronizar a exclusão');

-- O dono e o id não podem ser trocados
select verbum_rls_test.ok(
  verbum_rls_test.err($$update public.highlights set owner_id = 'bbbbbbbb-0000-4000-8000-000000000002', revision = 3
                         where id = '0193a000-0000-7000-8000-00000000a001'$$) = '42501',
  'A: não transfere a própria linha para a conta B');
select verbum_rls_test.ok(
  verbum_rls_test.err($$update public.highlights set id = '0193a000-0000-7000-8000-00000000ffff', revision = 3
                         where id = '0193a000-0000-7000-8000-00000000a001'$$) = '42501',
  'A: não troca o id de uma linha');
select verbum_rls_test.ok(
  verbum_rls_test.err($$update public.profiles set owner_id = 'bbbbbbbb-0000-4000-8000-000000000002', revision = 2$$) = '42501',
  'A: não transfere o próprio perfil');

-- Não cria linhas em nome de outra conta
select verbum_rls_test.ok(
  verbum_rls_test.err($$insert into public.highlights (id, owner_id, translation_id, book, chapter, verse, color, created_at, updated_at)
                         values (gen_random_uuid(), 'bbbbbbbb-0000-4000-8000-000000000002', 'BLIVRE-2018', 'JHN', 1, 1, 'blue', now(), now())$$) = '42501',
  'A: INSERT com owner_id da conta B é recusado');
select verbum_rls_test.ok(
  verbum_rls_test.err($$insert into public.profiles (owner_id, display_name)
                         values ('bbbbbbbb-0000-4000-8000-000000000002', 'Intrusa')$$) = '42501',
  'A: não cria o perfil da conta B');

-- DELETE pela API não existe, nem para o dono
select verbum_rls_test.ok(
  verbum_rls_test.err($$delete from public.highlights where id = '0193a000-0000-7000-8000-00000000a001'$$) = '42501',
  'A: DELETE pela API é recusado (exclusão é lógica)');

-- Histórico de atividades: só inclusão
select verbum_rls_test.ok(
  verbum_rls_test.err($$update public.activity_log set action = 'completed', revision = 2$$) = '42501',
  'A: histórico de atividades não pode ser editado');

-- Nada de esquema privado
select verbum_rls_test.ok(
  verbum_rls_test.err($$select private.purge_tombstones()$$) = '42501',
  'A: não executa a limpeza de tombstones');
select verbum_rls_test.ok(
  verbum_rls_test.err($$select nextval('private.sync_version_seq')$$) = '42501',
  'A: não manipula a sequência de versões');

reset role;

-- ===== Conta B =====
select verbum_rls_test.claims('bbbbbbbb-0000-4000-8000-000000000002');
set local role authenticated;

insert into public.journal_entries (id, kind, category, body, source, entry_date, created_at, updated_at)
  values ('0193b000-0000-7000-8000-00000000b005', 'reflection', 'reflection', 'reflexão privada de B', 'free', current_date, now(), now());

do $$
declare
  t text;
begin
  foreach t in array array[
    'profiles', 'user_preferences', 'highlights', 'favorites', 'verse_notes',
    'chapter_completions', 'journal_entry_refs', 'devotional_sessions',
    'content_enrollments', 'content_step_completions', 'saved_content', 'activity_log'] loop
    perform verbum_rls_test.ok(
      verbum_rls_test.num(format('select count(*) from public.%I', t)) = 0,
      'B: SELECT não vê nada da conta A em ' || t);
    perform verbum_rls_test.ok(
      verbum_rls_test.outcome(format(
        'update public.%I set revision = revision + 1 where owner_id = ''aaaaaaaa-0000-4000-8000-000000000001''', t))
        in ('rows:0', '42501'),
      'B: UPDATE não alcança linhas da conta A em ' || t);
    perform verbum_rls_test.ok(
      verbum_rls_test.err(format(
        'delete from public.%I where owner_id = ''aaaaaaaa-0000-4000-8000-000000000001''', t)) = '42501',
      'B: DELETE recusado em ' || t);
  end loop;
end;
$$;

select verbum_rls_test.ok(
  verbum_rls_test.num($$select count(*) from public.journal_entries$$) = 1
  and verbum_rls_test.num($$select count(*) from public.journal_entries where body like '%privada de A%'$$) = 0,
  'B: vê só o próprio registro do Diário');
select verbum_rls_test.ok(
  verbum_rls_test.num($$select count(*) from public.journal_entries
                         where id = '0193a000-0000-7000-8000-00000000a005'$$) = 0,
  'B: buscar pelo id de um registro de A não devolve nada');
select verbum_rls_test.ok(
  verbum_rls_test.affected($$update public.journal_entries set body = 'invadido', revision = 99
                              where id = '0193a000-0000-7000-8000-00000000a005'$$) = 0,
  'B: UPDATE pelo id de um registro de A não altera nada');

-- "upsert" com o id de uma linha de A: não pode sobrescrever
select verbum_rls_test.ok(
  verbum_rls_test.err($$insert into public.highlights (id, translation_id, book, chapter, verse, color, created_at, updated_at)
                         values ('0193a000-0000-7000-8000-00000000a001', 'BLIVRE-2018', 'JHN', 3, 16, 'pink', now(), now())
                         on conflict (id) do update set color = excluded.color, revision = public.highlights.revision + 1$$) <> 'ok',
  'B: upsert com o id de uma linha de A é recusado');

-- passagem de B apontando para um registro de A: a chave estrangeira exige o mesmo dono
select verbum_rls_test.ok(
  verbum_rls_test.err($$insert into public.journal_entry_refs (id, entry_id, translation_id, book, chapter, verse_start, verse_end, quoted_text, created_at, updated_at)
                         values (gen_random_uuid(), '0193a000-0000-7000-8000-00000000a005', 'BLIVRE-2018', 'JHN', 1, 1, 1, 'x', now(), now())$$) = '23503',
  'B: não liga uma passagem a um registro de A');
select verbum_rls_test.ok(
  verbum_rls_test.err($$insert into public.journal_entry_refs (id, entry_id, owner_id, translation_id, book, chapter, verse_start, verse_end, quoted_text, created_at, updated_at)
                         values (gen_random_uuid(), '0193a000-0000-7000-8000-00000000a005', 'aaaaaaaa-0000-4000-8000-000000000001', 'BLIVRE-2018', 'JHN', 1, 1, 1, 'x', now(), now())$$) = '42501',
  'B: não cria passagem em nome de A');

reset role;

-- A confirma que nada dela mudou
select verbum_rls_test.claims('aaaaaaaa-0000-4000-8000-000000000001');
set local role authenticated;
select verbum_rls_test.ok(
  (select color = 'green' and revision = 2 from public.highlights where id = '0193a000-0000-7000-8000-00000000a001'),
  'A: grifo intacto depois das tentativas de B');
select verbum_rls_test.ok(
  (select body = 'oração privada de A' and revision = 1 from public.journal_entries
    where id = '0193a000-0000-7000-8000-00000000a005'),
  'A: registro do Diário intacto depois das tentativas de B');
select verbum_rls_test.ok(
  verbum_rls_test.num($$select count(*) from public.journal_entries$$) = 1,
  'A: não vê o registro de B');
reset role;

-- ===== Sem conta (anon) =====
select verbum_rls_test.claims(null);
set local role anon;
do $$
declare
  t text;
begin
  foreach t in array array[
    'profiles', 'user_preferences', 'highlights', 'favorites', 'verse_notes',
    'chapter_completions', 'journal_entries', 'journal_entry_refs', 'devotional_sessions',
    'content_enrollments', 'content_step_completions', 'saved_content', 'activity_log'] loop
    perform verbum_rls_test.ok(
      verbum_rls_test.err(format('select count(*) from public.%I', t)) = '42501',
      'anon: SELECT recusado em ' || t);
  end loop;
end;
$$;
select verbum_rls_test.ok(
  verbum_rls_test.err($$insert into public.highlights (id, owner_id, translation_id, book, chapter, verse, color, created_at, updated_at)
                         values (gen_random_uuid(), 'aaaaaaaa-0000-4000-8000-000000000001', 'BLIVRE-2018', 'JHN', 1, 1, 'blue', now(), now())$$) = '42501',
  'anon: INSERT recusado');
select verbum_rls_test.ok(
  verbum_rls_test.err($$update public.journal_entries set body = 'x', revision = 5$$) = '42501',
  'anon: UPDATE recusado');
reset role;

-- ===== Papel authenticated sem identidade (token sem "sub") =====
select verbum_rls_test.claims(null);
set local role authenticated;
select verbum_rls_test.ok(
  verbum_rls_test.num($$select count(*) from public.journal_entries$$) = 0,
  'sem identidade: não vê registros');
select verbum_rls_test.ok(
  verbum_rls_test.err($$insert into public.saved_content (id, content_kind, content_id, created_at, updated_at)
                         values (gen_random_uuid(), 'study', 'x', now(), now())$$) <> 'ok',
  'sem identidade: não inclui linhas');
reset role;

-- ===== Limpeza de tombstones (só servidor) =====
select verbum_rls_test.ok(
  verbum_rls_test.err($$select private.purge_tombstones(interval '1 day')$$) = '22023',
  'limpeza recusa retenção menor que 30 dias');
update public.favorites set deleted_at = now() - interval '200 days', revision = revision + 1
 where id = '0193a000-0000-7000-8000-00000000a002';
select verbum_rls_test.ok(private.purge_tombstones() = 1, 'limpeza remove só a exclusão com mais de 180 dias');
select verbum_rls_test.ok(
  (select count(*) from public.highlights where id = '0193a000-0000-7000-8000-00000000a001') = 1,
  'limpeza mantém linhas não excluídas');

-- ===== Exclusão da conta remove os dados em cascata =====
delete from auth.users where id = 'aaaaaaaa-0000-4000-8000-000000000001';
do $$
declare
  t text;
begin
  foreach t in array array[
    'profiles', 'user_preferences', 'highlights', 'favorites', 'verse_notes',
    'chapter_completions', 'journal_entries', 'journal_entry_refs', 'devotional_sessions',
    'content_enrollments', 'content_step_completions', 'saved_content', 'activity_log'] loop
    perform verbum_rls_test.ok(
      verbum_rls_test.num(format(
        'select count(*) from public.%I where owner_id = ''aaaaaaaa-0000-4000-8000-000000000001''', t)) = 0,
      'conta A excluída: nada resta em ' || t);
  end loop;
end;
$$;
select verbum_rls_test.ok(
  (select count(*) from public.journal_entries where owner_id = 'bbbbbbbb-0000-4000-8000-000000000002') = 1,
  'conta B não é afetada pela exclusão de A');

select 'RLS: todas as verificações passaram (nada foi gravado: a transação é desfeita a seguir)' as resultado;
rollback;
