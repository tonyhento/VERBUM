begin;

create table if not exists public.verbum_sync (
  user_id uuid primary key references auth.users(id) on delete cascade,
  revision bigint not null default 1 check (revision > 0),
  payload jsonb not null check (jsonb_typeof(payload) = 'object' and octet_length(payload::text) <= 4000000)
);

alter table public.verbum_sync enable row level security;
revoke all on public.verbum_sync from public, anon, authenticated;
grant select, insert on public.verbum_sync to authenticated;
grant update (revision, payload) on public.verbum_sync to authenticated;

drop policy if exists verbum_read_own on public.verbum_sync;
create policy verbum_read_own on public.verbum_sync for select to authenticated
  using ((select auth.uid()) = user_id);
drop policy if exists verbum_insert_own on public.verbum_sync;
create policy verbum_insert_own on public.verbum_sync for insert to authenticated
  with check ((select auth.uid()) = user_id);
drop policy if exists verbum_update_own on public.verbum_sync;
create policy verbum_update_own on public.verbum_sync for update to authenticated
  using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);

commit;
