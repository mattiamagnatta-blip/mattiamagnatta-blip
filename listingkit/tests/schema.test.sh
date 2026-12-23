#!/usr/bin/env bash
# Runs schema.sql and its rules on a throwaway local Postgres. Needs PostgreSQL 15+ installed.
set -euo pipefail
here="$(cd "$(dirname "$0")" && pwd)"
bin="${PG_BIN:-$(ls -d /usr/lib/postgresql/*/bin 2>/dev/null | sort -V | tail -1)}"
dir="$(mktemp -d)"; run=()
if [ "$(id -u)" = 0 ]; then chown postgres "$dir"; run=(runuser -u postgres --); fi
trap '"${run[@]}" "$bin/pg_ctl" -D "$dir/db" -m immediate stop >/dev/null 2>&1 || true; rm -rf "$dir"' EXIT
"${run[@]}" "$bin/initdb" -D "$dir/db" -U postgres -A trust >/dev/null
"${run[@]}" "$bin/pg_ctl" -D "$dir/db" -o "-c listen_addresses='' -k $dir" -w -l "$dir/log" start >/dev/null
for f in tests/supabase-stub.sql supabase/schema.sql tests/schema.test.sql; do
  psql -h "$dir" -U postgres -X -q -v ON_ERROR_STOP=1 < "$here/../$f"
done
