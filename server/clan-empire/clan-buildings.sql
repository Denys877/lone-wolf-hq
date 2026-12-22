-- Review-only. No changes to legacy HQ buildings or balances.
BEGIN;
CREATE TABLE clan_empire.building_catalog (
 building_key text PRIMARY KEY,
 CHECK(building_key IN ('alpha_throne','fang_barracks','hunters_den','pack_treasury','fang_forge','watchtower','wolf_supplies','brotherhood_hall'))
);
INSERT INTO clan_empire.building_catalog(building_key) VALUES ('alpha_throne'),('fang_barracks'),('hunters_den'),('pack_treasury'),('fang_forge'),('watchtower'),('wolf_supplies'),('brotherhood_hall');
CREATE TABLE clan_empire.building_upgrade_rules (
 building_key text NOT NULL REFERENCES clan_empire.building_catalog(building_key),
 target_level integer NOT NULL CHECK(target_level BETWEEN 2 AND 5),
 required_clan_level integer NOT NULL CHECK(required_clan_level BETWEEN 1 AND 5),
 gold_cost bigint NOT NULL CHECK(gold_cost BETWEEN 1 AND 2147483647),
 PRIMARY KEY(building_key,target_level)
);
-- No prices seeded until RPG balance is approved.
CREATE TABLE clan_empire.clan_buildings (
 clan_id uuid NOT NULL REFERENCES clan_empire.clans(id),
 building_key text NOT NULL REFERENCES clan_empire.building_catalog(building_key),
 level integer NOT NULL DEFAULT 1 CHECK(level BETWEEN 1 AND 5),
 updated_at timestamptz NOT NULL DEFAULT clock_timestamp(),
 PRIMARY KEY(clan_id,building_key)
);
CREATE TABLE clan_empire.clan_building_upgrades (
 expenditure_id uuid PRIMARY KEY REFERENCES clan_empire.clan_expenditures(id),
 clan_id uuid NOT NULL,
 building_key text NOT NULL,
 from_level integer NOT NULL CHECK(from_level BETWEEN 1 AND 4),
 to_level integer NOT NULL CHECK(to_level=from_level+1),
 created_at timestamptz NOT NULL DEFAULT clock_timestamp(),
 FOREIGN KEY(clan_id,building_key) REFERENCES clan_empire.clan_buildings(clan_id,building_key),
 UNIQUE(clan_id,building_key,to_level)
);
ALTER TABLE clan_empire.building_catalog ENABLE ROW LEVEL SECURITY;
ALTER TABLE clan_empire.building_upgrade_rules ENABLE ROW LEVEL SECURITY;
ALTER TABLE clan_empire.clan_buildings ENABLE ROW LEVEL SECURITY;
ALTER TABLE clan_empire.clan_building_upgrades ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON clan_empire.building_catalog,clan_empire.building_upgrade_rules,clan_empire.clan_buildings,clan_empire.clan_building_upgrades FROM PUBLIC,anon,authenticated,service_role;
COMMIT;
