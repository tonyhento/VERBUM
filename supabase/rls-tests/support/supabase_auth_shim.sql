-- SOMENTE PARA TESTES EM POSTGRES PURO (sem a pilha do Supabase).
-- NÃO é uma migração e nunca deve ser aplicado num projeto Supabase.
--
-- Reproduz o mínimo do Supabase de que as migrações e as políticas dependem:
--   * papéis anon, authenticated e service_role (service_role ignora RLS);
--   * esquema auth com auth.users e auth.uid(), que lê o "sub" do JWT a partir das
--     configurações request.jwt.claims / request.jwt.claim.sub, exatamente como o
--     PostgREST do Supabase faz a cada requisição;
--   * permissões padrão que o Supabase dá aos papéis da API em tabelas novas de public
--     (as migrações do VERBUM revogam e concedem o necessário explicitamente).

do $$
begin
  if not exists (select 1 from pg_roles where rolname = 'anon') then
    create role anon nologin noinherit;
  end if;
  if not exists (select 1 from pg_roles where rolname = 'authenticated') then
    create role authenticated nologin noinherit;
  end if;
  if not exists (select 1 from pg_roles where rolname = 'service_role') then
    create role service_role nologin noinherit bypassrls;
  end if;
end;
$$;

grant anon, authenticated, service_role to current_user;

create schema if not exists auth;
grant usage on schema auth to anon, authenticated, service_role;

create table if not exists auth.users (
  id uuid primary key,
  email text
);

create or replace function auth.uid()
returns uuid
language sql
stable
as $$
  select coalesce(
    nullif(current_setting('request.jwt.claim.sub', true), ''),
    (nullif(current_setting('request.jwt.claims', true), '')::jsonb ->> 'sub')
  )::uuid
$$;

grant usage on schema public to anon, authenticated, service_role;
alter default privileges in schema public grant all on tables to anon, authenticated, service_role;
alter default privileges in schema public grant all on sequences to anon, authenticated, service_role;
alter default privileges in schema public grant all on functions to anon, authenticated, service_role;
