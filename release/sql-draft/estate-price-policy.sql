-- Proposed economy, isolated rehearsal only. Do not activate in production.
-- All eight estates share the same progression; no PTS conversion.
BEGIN;
INSERT INTO public.lw_estate_upgrade_cost(building_id,target_level,cost)
SELECT b.building_id,p.target_level,p.cost
FROM public.lw_estate_levels b
CROSS JOIN (VALUES (2,30),(3,75),(4,150),(5,300)) AS p(target_level,cost);
DO $$ BEGIN
 IF (SELECT count(*) FROM public.lw_estate_upgrade_cost)<>32 THEN RAISE EXCEPTION 'incomplete price catalog'; END IF;
 IF (SELECT sum(cost) FROM public.lw_estate_upgrade_cost)<>4440 THEN RAISE EXCEPTION 'unexpected economy total'; END IF;
 IF EXISTS(SELECT 1 FROM public.lw_estate_upgrade_cost a JOIN public.lw_estate_upgrade_cost b ON a.building_id=b.building_id AND b.target_level=a.target_level+1 WHERE b.cost<=a.cost) THEN RAISE EXCEPTION 'non-increasing cost'; END IF;
END $$;
ROLLBACK;
