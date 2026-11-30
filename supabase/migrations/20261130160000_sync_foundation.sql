-- VERBUM · Etapa 6.1 · Fundação da sincronização (D-054, D-055)
--
-- Esquema `private`: nada aqui é exposto pela API (o Data API só publica `public`).
-- Contém a sequência de versões do servidor, o gatilho que carimba cada linha e a
-- rotina de limpeza de exclusões antigas (tombstones).

create schema if not exists private;
revoke all on schema private from public;

-- Versão global do servidor: cresce a cada inclusão ou alteração de qualquer linha
-- pessoal. É a base do checkpoint de sincronização ("me traga o que mudou depois da
-- versão N") e não depende do relógio dos aparelhos.
create sequence if not exists private.sync_version_seq as bigint;
revoke all on sequence private.sync_version_seq from public;

-- Carimba e protege cada linha pessoal antes de gravar:
--   * server_version: próxima versão global; server_updated_at: hora do servidor.
--   * id e owner_id não podem mudar depois de criados (além da RLS).
--   * revision precisa aumentar a cada alteração. Uma escrita baseada numa versão antiga
--     é recusada com o código PT409, que a API devolve como HTTP 409 (conflito): o app
--     nunca sobrescreve em silêncio uma alteração feita em outro aparelho.
-- SECURITY DEFINER para usar a sequência privada sem conceder acesso a ela; não lê
-- nem devolve dados de outras linhas.
create or replace function private.stamp_sync_row()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  new_row jsonb := to_jsonb(new);
  old_row jsonb;
begin
  if new.revision is null or new.revision < 1 then
    raise exception 'invalid_revision' using errcode = '22023';
  end if;

  if tg_op = 'UPDATE' then
    old_row := to_jsonb(old);
    if (new_row ->> 'id') is distinct from (old_row ->> 'id') then
      raise exception 'immutable_id' using errcode = '42501';
    end if;
    if (new_row ->> 'owner_id') is distinct from (old_row ->> 'owner_id') then
      raise exception 'immutable_owner' using errcode = '42501';
    end if;
    if new.revision <= old.revision then
      raise exception 'stale_revision'
        using errcode = 'PT409',
              detail = format('server_revision=%s', old.revision);
    end if;
  end if;

  new.server_version := nextval('private.sync_version_seq');
  new.server_updated_at := now();
  return new;
end;
$$;

revoke all on function private.stamp_sync_row() from public;
