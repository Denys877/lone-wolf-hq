-- Isolated staging rehearsal. NULL = legacy report / declaration unknown.
-- A declaration is not a reward or proof. Command must independently confirm.
BEGIN;
ALTER TABLE public.mlbb_battles ADD COLUMN joint_match_declared boolean;
ALTER TABLE public.mlbb_compact_report ADD COLUMN joint_match_declared boolean;
DO $$ BEGIN
 IF EXISTS(SELECT 1 FROM public.mlbb_battles WHERE joint_match_declared IS NOT NULL)
 OR EXISTS(SELECT 1 FROM public.mlbb_compact_report WHERE joint_match_declared IS NOT NULL)
 THEN RAISE EXCEPTION 'legacy_reports_changed'; END IF;
 IF has_column_privilege('anon','public.mlbb_battles','joint_match_declared','UPDATE')
 OR has_column_privilege('authenticated','public.mlbb_battles','joint_match_declared','UPDATE')
 OR has_column_privilege('anon','public.mlbb_compact_report','joint_match_declared','UPDATE')
 OR has_column_privilege('authenticated','public.mlbb_compact_report','joint_match_declared','UPDATE')
 THEN RAISE EXCEPTION 'untrusted_update'; END IF;
END $$;
SELECT table_name,column_name,data_type,is_nullable FROM information_schema.columns WHERE table_schema='public' AND table_name IN ('mlbb_battles','mlbb_compact_report') AND column_name='joint_match_declared' ORDER BY table_name;
ROLLBACK;
