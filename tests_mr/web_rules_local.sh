#!/bin/bash
# Server rules of the online version on a PostgreSQL 16 of its own, on this computer only (no network, a folder that is removed at the end).
#   tests_mr/web_rules_local.sh           migrations 1, 3 and 4: every line must say PASS
#   tests_mr/web_rules_local.sh without4  as the server is before migration 4: the lines about another person's address must FAIL
W="$(cd "$(dirname "$0")/.." && pwd)"; BIN=/usr/lib/postgresql/16/bin; D="$W/pgtmp.$$"; WITH=true; [ "$1" = without4 ] && WITH=false
# PostgreSQL refuses to run as root: as user postgres, who may still read this folder
as(){ if [ "$(id -u)" = 0 ]; then setpriv --reuid=postgres --regid=postgres --clear-groups --inh-caps=+dac_override,+dac_read_search --ambient-caps=+dac_override,+dac_read_search "$@"; else "$@"; fi; }
cleanup(){ as "$BIN/pg_ctl" -D "$D/data" -m immediate -w stop >/dev/null 2>&1; rm -rf "$D"; }
mkdir -m 700 "$D" || exit 1; [ "$(id -u)" = 0 ] && chown postgres:postgres "$D"; trap cleanup EXIT; trap 'exit 130' INT TERM
cd "$D"
as "$BIN/initdb" -D "$D/data" -U postgres -A trust -E UTF8 --no-sync >"$D/log" 2>&1 || { cat "$D/log"; exit 1; }
SOCK="@baby_rules_$$"   # a socket without a file: the address of a file may have 107 letters only
as "$BIN/pg_ctl" -D "$D/data" -w -t 60 -l "$D/log" -o "-c listen_addresses='' -c unix_socket_directories='$SOCK' -c fsync=off" start >/dev/null 2>&1 || { tail -5 "$D/log"; exit 1; }
timeout 100 "$BIN/psql" -X -h "$SOCK" -U postgres -v migrations="$W/supabase/migrations" -v with4=$WITH -f "$W/tests_mr/web_rules_local.sql" 2>&1 | sed -e '/^$/d' -e '/current transaction is aborted/d' | tee "$D/out"
grep -q '^ALL PASS web_rules_local' "$D/out"
