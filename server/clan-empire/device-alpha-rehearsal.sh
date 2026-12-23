#!/usr/bin/env bash
# Fresh, disposable, offline database only. Never accepts an external DB or container.
set -euo pipefail
cd "$(dirname "$0")/../.."
# Bind explicitly to the local engine, regardless of inherited context/host.
unset DOCKER_HOST DOCKER_CONTEXT DOCKER_TLS_VERIFY DOCKER_CERT_PATH
docker() { command docker --host unix:///var/run/docker.sock "$@"; }
password=$(node -e 'process.stdout.write(require("node:crypto").randomBytes(32).toString("hex"))')
container=$(docker run --detach --rm --network none --env POSTGRES_DB=empire_device_alpha --env POSTGRES_PASSWORD="$password" postgres:17)
trap 'docker stop "$container" >/dev/null 2>&1 || true' EXIT
unset password
run() { docker exec -i "$container" psql -X -U postgres -d empire_device_alpha -v ON_ERROR_STOP=1 "$@"; }
for i in {1..60}; do
  if docker exec "$container" pg_isready -U postgres -d empire_device_alpha >/dev/null 2>&1; then
    # The temporary init server can accept local sockets before final restart.
    if docker exec "$container" pg_isready -h 127.0.0.1 -U postgres -d empire_device_alpha >/dev/null 2>&1; then break; fi
  fi
  sleep 1
done
docker exec "$container" pg_isready -h 127.0.0.1 -U postgres -d empire_device_alpha
test "$(docker inspect --format '{{.HostConfig.NetworkMode}}' "$container")" = none
test "$(docker port "$container")" = ""
run <<'SQL'
do $$ begin
  if current_database() <> 'empire_device_alpha' or exists (select 1 from pg_tables where schemaname='public') or to_regnamespace('clan_empire') is not null or to_regnamespace('net') is not null then
    raise exception 'not a fresh isolated database';
  end if;
end $$;
create role anon nologin;
create role authenticated nologin;
create role service_role nologin bypassrls;
SQL
# Explicit reviewed order; no glob, production dump, user fixtures, or login creation.
for file in \
  release/sql-draft/clan-empire-v01-accounts.sql \
  release/sql-draft/clan-empire-v01-linking.sql \
  release/sql-draft/clan-empire-v01-challenges.sql \
  release/sql-draft/clan-empire-v01-character.sql \
  release/sql-draft/clan-empire-v01-sessions.sql \
  release/sql-draft/clan-empire-v01-runtime.sql \
  release/sql-draft/clan-empire-v04-training-receipts.sql \
  release/sql-draft/clan-empire-v04-training-role.sql \
  release/sql-draft/clan-empire-v02-hunt-receipts.sql \
  release/sql-draft/clan-empire-v02-health-clock.sql \
  release/sql-draft/clan-empire-v02-hunt-role.sql \
  release/sql-draft/clan-empire-v02-wallet.sql \
  release/sql-draft/clan-empire-v02-wallet-mutation.sql \
  release/sql-draft/clan-empire-v02-wallet-read.sql \
  release/sql-draft/clan-empire-v02-quests.sql \
  release/sql-draft/clan-empire-v02-quest-claim.sql \
  release/sql-draft/clan-empire-v03-inventory-staging.sql \
  release/sql-draft/clan-empire-v03-inventory-seed-staging.sql \
  release/sql-draft/clan-empire-v03-loot-receipts-staging.sql \
  release/sql-draft/clan-empire-v03-hunt-equipment-access.sql \
  release/sql-draft/clan-empire-v03-shop-receipts-staging.sql \
  release/sql-draft/clan-empire-v03-shop-role.sql \
  release/sql-draft/clan-empire-v03-shop-purchase.sql \
  release/sql-draft/clan-empire-v03-shop-owner.sql \
  release/sql-draft/clan-empire-v03-shop-debit.sql \
  release/sql-draft/clan-empire-v03-shop-purchase-rules.sql \
  release/sql-draft/clan-empire-v03-shop-owner-rules-access.sql \
  release/sql-draft/clan-empire-v03-shop-activation-gate.sql \
  release/sql-draft/clan-empire-v03-shop-runtime-access.sql \
  release/sql-draft/clan-empire-v04-daily-login.sql \
  release/sql-draft/clan-empire-v04-daily-receipts.sql \
  release/sql-draft/clan-empire-v04-forge.sql \
  release/sql-draft/clan-empire-v04-potions.sql \
  release/sql-draft/clan-empire-v04-materials.sql \
  release/sql-draft/clan-empire-v04-achievements.sql \
  release/sql-draft/clan-empire-v04-chronicle.sql \
  release/sql-draft/clan-empire-v04-boss.sql \
  release/sql-draft/clan-empire-v04-snapshot.sql \
  release/sql-draft/clan-empire-v04-snapshot-v2.sql \
  release/sql-draft/clan-empire-private-alpha-network-gate.sql; do
  run < "$file"
done
run < server/clan-empire/device-alpha-preflight.sql
# Fail closed when an unexpected network schema exists, even without public grants.
run -c 'create schema net'
if run < server/clan-empire/device-alpha-preflight.sql; then
  echo 'ERROR: unsafe network schema accepted' >&2; exit 1
fi
run -c 'drop schema net'
run -c 'create table public."Members"(id bigint)'
if run < server/clan-empire/device-alpha-preflight.sql; then
  echo 'ERROR: HQ table accepted' >&2; exit 1
fi
run -c 'drop table public."Members"'
run < server/clan-empire/device-alpha-preflight.sql
run < server/clan-empire/device-alpha-rehearsal.sql
echo 'PASS fresh disconnected RPG schema, no HQ, no pg_net, no runtime logins, separate accounts and shared snapshot'
