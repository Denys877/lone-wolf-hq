#!/usr/bin/env bash
# Synthetic PostgREST gateway only, on the service container already created by Actions.
set -euo pipefail
test "${GITHUB_ACTIONS:-}" = true
: "${PG_CONTAINER:?missing disposable CI container}"
[[ "$PG_CONTAINER" =~ ^[0-9a-f]{12,64}$ ]]
unset DOCKER_HOST DOCKER_CONTEXT DOCKER_TLS_VERIFY DOCKER_CERT_PATH
docker() { command docker --host unix:///var/run/docker.sock "$@"; }
run() { docker exec -i "$PG_CONTAINER" psql -X -U postgres -d empire_ci -v ON_ERROR_STOP=1 "$@"; }
test "$(run -Atc 'select current_database()')" = empire_ci
net=$(docker inspect --format '{{range $k,$v := .NetworkSettings.Networks}}{{$k}}{{end}}' "$PG_CONTAINER")
[[ "$net" == github_network_* ]]
name=$(docker inspect --format '{{.Name}}' "$PG_CONTAINER")
name=${name#/}
[[ "$name" =~ ^[A-Za-z0-9_-]+$ ]]
password=$(node -e 'process.stdout.write(require("node:crypto").randomBytes(32).toString("hex"))')
export PGRST_JWT_SECRET=$(node -e 'process.stdout.write(require("node:crypto").randomBytes(32).toString("hex"))')
run -v pass="$password" <<'SQL'
CREATE ROLE ci_data_authenticator LOGIN NOINHERIT NOSUPERUSER NOCREATEDB NOCREATEROLE NOREPLICATION NOBYPASSRLS PASSWORD :'pass';
GRANT anon,authenticated TO ci_data_authenticator;
INSERT INTO clan_empire.data_api_actor(actor_id) VALUES('10000000-0000-4000-8000-000000000001');
INSERT INTO clan_empire.data_api_testers(subject) VALUES ('990092000001'),('990092000002'),('990093000001'),('990093000002');
SET ROLE clan_empire_runtime;
SELECT clan_empire.register_verified_identity('telegram','990092000001','HTTP Test One','black');
SELECT clan_empire.register_verified_identity('telegram','990092000002','HTTP Test Two','silver');
SELECT clan_empire.issue_telegram_session(repeat('d',64),repeat('4',64),'990092000001',extract(epoch from clock_timestamp())::bigint);
SELECT clan_empire.issue_telegram_session(repeat('e',64),repeat('5',64),'990092000001',extract(epoch from clock_timestamp())::bigint);
SELECT clan_empire.issue_telegram_session(repeat('f',64),repeat('6',64),'990092000002',extract(epoch from clock_timestamp())::bigint);
SELECT clan_empire.revoke_telegram_session(repeat('f',64));
RESET ROLE;
SQL
export PGRST_DB_URI="postgres://ci_data_authenticator:$password@$name:5432/empire_ci"
gateway=$(docker run --detach --rm --network "$net" -p 127.0.0.1::3000 \
  -e PGRST_DB_URI -e PGRST_JWT_SECRET -e PGRST_DB_SCHEMAS=clan_empire_data_api \
  -e PGRST_DB_ANON_ROLE=anon -e PGRST_JWT_AUD=authenticated postgrest/postgrest:v14.17)
trap 'docker stop "$gateway" >/dev/null 2>&1 || true' EXIT
unset password PGRST_DB_URI
port=$(docker port "$gateway" 3000/tcp)
[[ "$port" =~ ^127\.0\.0\.1:[0-9]+$ ]]
export DATA_API_CI_ORIGIN="http://$port"
node server/clan-empire/data-api-gateway.integration.mjs
