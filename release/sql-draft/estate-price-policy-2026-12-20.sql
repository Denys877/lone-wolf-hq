-- Approved production price policy, 2026-12-20.
-- Supersedes the original rehearsal prices (30/75/150/300).
-- Safe to reapply: no balance or level changes. The one-time barracks rollback
-- was separately applied and audited in production; never repeat it on deploy.
BEGIN;
SELECT 1 FROM lw_internal.treasury_control WHERE id FOR UPDATE;
UPDATE public.lw_estate_upgrade_cost
SET cost = CASE target_level WHEN 2 THEN 1000 WHEN 3 THEN 5000
  WHEN 4 THEN 15000 WHEN 5 THEN 50000 END
WHERE target_level BETWEEN 2 AND 5;
DO $$ BEGIN
 IF (SELECT count(*) FROM public.lw_estate_upgrade_cost) <> 32
 OR (SELECT sum(cost) FROM public.lw_estate_upgrade_cost) <> 568000
 OR EXISTS (SELECT 1 FROM public.lw_estate_upgrade_cost
 WHERE cost IS DISTINCT FROM CASE target_level WHEN 2 THEN 1000 WHEN 3 THEN 5000 WHEN 4 THEN 15000 WHEN 5 THEN 50000 END)
 THEN RAISE EXCEPTION 'invalid estate price catalog'; END IF;
END $$;
COMMIT;
