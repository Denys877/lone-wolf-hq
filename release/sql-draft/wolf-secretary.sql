BEGIN;
SET LOCAL lock_timeout='3s';
ALTER TABLE public.mlbb_review_config ADD COLUMN secretary_id bigint REFERENCES public."Members"(id) ON DELETE SET NULL;
ALTER TABLE public.mlbb_review_config ADD CONSTRAINT distinct_command_delegates CHECK (secretary_id IS NULL OR secretary_id IS DISTINCT FROM officer_id);
GRANT SELECT(secretary_id) ON public.mlbb_review_config TO service_role;
-- Retain all original rank, recipient, lock and deduplication rules.
DO $$
DECLARE f record; d text; revised text; n integer:=0;
BEGIN
 FOR f IN SELECT p.oid,p.proname FROM pg_proc p JOIN pg_namespace ns ON ns.oid=p.pronamespace WHERE (ns.nspname,p.proname) IN (('lw_internal','confirm_review_fangs'),('public','lw_fang_queue_server'),('public','mlbb_review_match'),('public','mlbb_compact_manual_review'),('public','mlbb_compact_review'),('public','mlbb_history_manual_review')) LOOP
 d:=pg_get_functiondef(f.oid);
 revised:=replace(d,'SELECT officer_id INTO designated','SELECT CASE WHEN secretary_id=p_actor THEN secretary_id ELSE officer_id END INTO designated');
 revised:=replace(revised,'select officer_id into designated','select case when secretary_id=p_actor then secretary_id else officer_id end into designated');
 revised:=replace(revised,'and officer_id=p_actor','and (officer_id=p_actor or secretary_id=p_actor)');
 revised:=replace(revised,'and officer_id=p_reviewer','and (officer_id=p_reviewer or secretary_id=p_reviewer)');
 IF revised=d THEN RAISE EXCEPTION 'missing_delegate_anchor: %',f.proname; END IF;
 EXECUTE revised; n:=n+1;
 END LOOP;
 IF n<3 THEN RAISE EXCEPTION 'missing_review_functions'; END IF;
END $$;
CREATE FUNCTION public.lw_clear_secretary_on_role_loss() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path='' AS $$
BEGIN
 IF NEW.rank IS DISTINCT FROM 'OFFICER' OR NEW.is_active IS DISTINCT FROM true THEN
  UPDATE public.mlbb_review_config SET secretary_id=NULL WHERE secretary_id=NEW.id;
 END IF;
 RETURN NEW;
END $$;
REVOKE ALL ON FUNCTION public.lw_clear_secretary_on_role_loss() FROM PUBLIC,anon,authenticated,service_role;
CREATE TRIGGER lw_clear_secretary_on_role_loss AFTER UPDATE OF rank,is_active ON public."Members" FOR EACH ROW WHEN (OLD.rank IS DISTINCT FROM NEW.rank OR OLD.is_active IS DISTINCT FROM NEW.is_active) EXECUTE FUNCTION public.lw_clear_secretary_on_role_loss();
DO $$ BEGIN
 IF has_column_privilege('anon','public.mlbb_review_config','secretary_id','UPDATE') OR has_column_privilege('authenticated','public.mlbb_review_config','secretary_id','UPDATE') OR has_column_privilege('service_role','public.mlbb_review_config','secretary_id','UPDATE') THEN RAISE EXCEPTION 'unsafe_delegate_write'; END IF;
END $$;
COMMIT;