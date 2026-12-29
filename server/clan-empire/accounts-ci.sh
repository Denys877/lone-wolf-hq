#!/usr/bin/env bash
# Disposable CI container only; never use against a hosted project.
set -euo pipefail
: "${PG_CONTAINER:?missing disposable container id}"
db=empire_ci
run() { docker exec -i "$PG_CONTAINER" psql -X -U postgres -d "$db" -v ON_ERROR_STOP=1 "$@"; }
run <<'SQL'
create role anon nologin;
create role authenticated nologin;
create role service_role nologin bypassrls;
create table public."Members"(id bigint primary key, points integer not null);
insert into public."Members" values(1,12345);
SQL
run < release/sql-draft/clan-empire-v01-accounts.sql
run < server/clan-empire/accounts.test.sql
run < release/sql-draft/clan-empire-v01-linking.sql
run < server/clan-empire/linking.test.sql
run < release/sql-draft/clan-empire-v01-challenges.sql
run < server/clan-empire/challenges.test.sql
run < release/sql-draft/clan-empire-v01-character.sql
run < server/clan-empire/character.test.sql
run < server/clan-empire/appearance.test.sql
run < release/sql-draft/clan-empire-v01-sessions.sql
run < server/clan-empire/sessions.test.sql
run < release/sql-draft/clan-empire-v01-runtime.sql
run < server/clan-empire/runtime.test.sql
run < release/sql-draft/clan-empire-v04-training-receipts.sql
run < release/sql-draft/clan-empire-v04-training-receipts.test.sql
run < release/sql-draft/clan-empire-v04-training-role.sql
run < release/sql-draft/clan-empire-v04-training-role.test.sql
# Compare SQL defaults to the existing pure rules module; the server turns the
# stored five minutes of energy into its own pace.
run -At -c "select json_build_object('maxEnergy',max_energy,'regenMs',regen_ms,'costs',json_build_object('hunt',hunt_cost,'pvp',pvp_cost,'training',training_cost),'xpBase',xp_base,'maxLevel',max_level,'baseStats',json_build_object('health',base_health,'strength',base_strength,'defense',base_defense,'endurance',base_endurance),'perLevel',json_build_object('health',health_per_level,'strength',strength_per_level,'defense',defense_per_level,'endurance',endurance_per_level)) from clan_empire.rules where active" | node --input-type=module -e 'import assert from "node:assert/strict"; import {DEFAULT_RULES,energyRules} from "./server/clan-empire/rules.mjs"; let s=""; for await(const chunk of process.stdin)s+=chunk; const r=JSON.parse(s); assert.deepEqual({...r,regenMs:energyRules(r).regenMs},DEFAULT_RULES);'
# Independent concurrent sessions must produce exactly one account/character.
tmp=$(mktemp -d)
trap 'rm -rf "$tmp"' EXIT
pids=()
for i in 1 2 3 4 5 6 7 8; do
  run -qAt -c "set role service_role; select clan_empire.register_verified_identity('telegram','987654','Concurrent Wolf');" > "$tmp/$i" &
  pids+=("$!")
done
for pid in "${pids[@]}"; do wait "$pid"; done
test "$(cat "$tmp"/[1-8] | sort -u | wc -l)" -eq 1
test "$(run -At -c 'select count(*) from clan_empire.accounts')" = 3
test "$(run -At -c 'select count(*) from clan_empire.characters')" = 3
test "$(run -At -c 'select points from public."Members" where id=1')" = 12345
# Synthetic backup/restore rehearsal; does not establish a production backup.
docker exec "$PG_CONTAINER" pg_dump -U postgres -Fc "$db" > "$tmp/fixture.dump"
docker exec "$PG_CONTAINER" createdb -U postgres empire_restore
docker exec -i "$PG_CONTAINER" pg_restore -U postgres -d empire_restore --exit-on-error < "$tmp/fixture.dump"
db=empire_restore
test "$(run -At -c 'select count(*) from clan_empire.accounts')" = 3
test "$(run -At -c 'select count(*) from clan_empire.characters')" = 3
test "$(run -At -c 'select points from public."Members" where id=1')" = 12345
test "$(run -At -c "select account_id from clan_empire.identities where provider='telegram' and subject='987654'")" = "$(cat "$tmp/1")"
test "$(run -At -c "select has_function_privilege('authenticated','clan_empire.register_verified_identity(text,text,text,text)','EXECUTE')")" = f
echo "PASS concurrent registration, legacy fixture and synthetic backup/restore"

# Run API integration after all backup/count checks; only synthetic rows in CI.
node server/clan-empire/character-api.integration.mjs
