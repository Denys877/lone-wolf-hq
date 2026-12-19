BEGIN;
DO $$ BEGIN
 IF (public.lw_estate_snapshot_server(3)->'cosmetics') IS DISTINCT FROM '{"enabled":false}'::jsonb THEN RAISE EXCEPTION 'disabled shop exposed'; END IF;
END $$;
UPDATE lw_internal.cosmetic_control SET enabled=true;
SELECT lw_internal.award_fangs(3,'cosmetic-read-fixture',100,'test');
SELECT lw_internal.buy_cosmetic(3,'frame-bronze',25,'40000000-0000-4000-8000-000000000001');
SELECT lw_internal.equip_cosmetic(3,'frame','frame-bronze');
UPDATE lw_internal.cosmetic_catalog SET enabled=false WHERE item_id='frame-bronze';
SET ROLE service_role;
DO $$
DECLARE own jsonb; other jsonb;
BEGIN
 own:=public.lw_estate_snapshot_server(3)->'cosmetics';
 other:=public.lw_estate_snapshot_server(1)->'cosmetics';
 IF own->'owned' IS DISTINCT FROM '["frame-bronze"]'::jsonb OR own->'equipped' IS DISTINCT FROM '{"frame":"frame-bronze"}'::jsonb THEN RAISE EXCEPTION 'inventory mismatch'; END IF;
 IF other->'owned' IS DISTINCT FROM '[]'::jsonb OR other->'equipped' IS DISTINCT FROM '{}'::jsonb THEN RAISE EXCEPTION 'other inventory leaked'; END IF;
 IF jsonb_array_length(own->'catalog')<>6 OR jsonb_array_length(other->'catalog')<>5 THEN RAISE EXCEPTION 'catalog visibility mismatch'; END IF;
 IF has_table_privilege('service_role','lw_internal.cosmetic_inventory','INSERT') OR has_table_privilege('authenticated','lw_internal.cosmetic_inventory','SELECT') THEN RAISE EXCEPTION 'inventory exposed'; END IF;
END $$;
RESET ROLE;
ROLLBACK;
