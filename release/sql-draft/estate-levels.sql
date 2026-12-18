-- Draft, not applied. Clan-wide levels, no spending or awards.
BEGIN;
CREATE TABLE public.lw_estate_levels (
 building_id text PRIMARY KEY CHECK (building_id IN ('alpha-throne','fang-barracks','hunters-den','pack-treasury','fang-forge','watchtower','wolf-supplies','brotherhood-hall')),
 level smallint NOT NULL DEFAULT 1 CHECK (level BETWEEN 1 AND 5),
 updated_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE public.lw_estate_levels ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.lw_estate_levels FROM PUBLIC, anon, authenticated;
GRANT SELECT ON public.lw_estate_levels TO service_role;
INSERT INTO public.lw_estate_levels(building_id) VALUES
 ('alpha-throne'),('fang-barracks'),('hunters-den'),('pack-treasury'),
 ('fang-forge'),('watchtower'),('wolf-supplies'),('brotherhood-hall');
-- Future upgrades must use an authorized atomic server operation.
-- No client writes and no currency deductions in this draft.
SELECT count(*) AS buildings, min(level) AS min_level,max(level) AS max_level FROM public.lw_estate_levels;
ROLLBACK;
