#!/usr/bin/env bash
# Roda as migrações e os testes de RLS num Postgres local descartável (sem Docker e sem
# a pilha do Supabase). Usa a imitação mínima do esquema auth em support/.
# Requer os binários do PostgreSQL (initdb, pg_ctl, psql). Uso:
#   supabase/rls-tests/run-local-postgres.sh
set -euo pipefail
HERE="$(cd "$(dirname "$0")" && pwd)"
ROOT="$(cd "$HERE/../.." && pwd)"
PGBIN="${PGBIN:-$(dirname "$(command -v pg_ctl 2>/dev/null || ls -d /usr/lib/postgresql/*/bin/pg_ctl | tail -1)")}"
PORT="${PGPORT_TEST:-54329}"
DATA="$(mktemp -d)"
SOCK="$(mktemp -d)"
cleanup() { "$PGBIN/pg_ctl" -D "$DATA" -m immediate stop >/dev/null 2>&1 || true; rm -rf "$DATA" "$SOCK"; }
trap cleanup EXIT

RUNAS=()
if [ "$(id -u)" = "0" ]; then
  # o Postgres não roda como root
  id postgres >/dev/null 2>&1 || useradd -r postgres
  chown -R postgres "$DATA" "$SOCK"
  RUNAS=(runuser -u postgres --)
fi

"${RUNAS[@]}" "$PGBIN/initdb" -D "$DATA" -U postgres --auth=trust -E UTF8 >/dev/null
"${RUNAS[@]}" "$PGBIN/pg_ctl" -D "$DATA" -o "-p $PORT -k $SOCK -c listen_addresses=''" -w start >/dev/null
PSQL=(psql -h "$SOCK" -p "$PORT" -U postgres -d postgres -X -q -v ON_ERROR_STOP=1)

echo "Postgres $("${PSQL[@]}" -tAc 'show server_version')"
"${PSQL[@]}" -f "$HERE/support/supabase_auth_shim.sql"
for m in "$ROOT"/supabase/migrations/*.sql; do
  echo "migração: $(basename "$m")"
  "${PSQL[@]}" -f "$m"
done
OUT="$("${PSQL[@]}" -f "$HERE/rls_policies.sql" 2>&1)" || { echo "$OUT" | grep -v 'NOTICE:  ok - ' ; exit 1; }
echo "$OUT" | grep -c 'NOTICE:  ok - ' | xargs -I{} echo "{} verificações aprovadas"
echo "$OUT" | grep -o "RLS: todas as verificações passaram" || { echo "resultado final não encontrado"; exit 1; }
