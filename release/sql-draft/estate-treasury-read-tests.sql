BEGIN;
DO $$ BEGIN
 IF (public.lw_estate_snapshot_server(1)->'treasury') IS DISTINCT FROM '{"enabled":false}'::jsonb THEN RAISE EXCEPTION 'disabled treasury exposed'; END IF;
END $$;
UPDATE lw_internal.treasury_control SET enabled=true WHERE id;
SELECT lw_internal.award_fangs(1,'treasury-read-alpha',100,'test');
SELECT lw_internal.award_fangs(3,'treasury-read-member',100,'test');
SELECT lw_internal.contribute_fangs(1,20,'20000000-0000-4000-8000-000000000001');
SELECT lw_internal.contribute_fangs(3,60,'20000000-0000-4000-8000-000000000002');
SELECT lw_internal.upgrade_from_treasury(1,'alpha-throne',1,30,'20000000-0000-4000-8000-000000000003');
SET ROLE service_role;
DO $$ BEGIN
 IF (public.lw_estate_snapshot_server(1)->'treasury') IS DISTINCT FROM '{"enabled":true,"balance":50,"contributed":20}'::jsonb THEN RAISE EXCEPTION 'alpha snapshot mismatch'; END IF;
 IF (public.lw_estate_snapshot_server(3)->'treasury') IS DISTINCT FROM '{"enabled":true,"balance":50,"contributed":60}'::jsonb THEN RAISE EXCEPTION 'member snapshot mismatch'; END IF;
 IF has_table_privilege('service_role','lw_internal.treasury_ledger','INSERT') OR has_table_privilege('authenticated','lw_internal.treasury_ledger','SELECT') THEN RAISE EXCEPTION 'unexpected treasury privileges'; END IF;
END $$;
RESET ROLE;
ROLLBACK;
