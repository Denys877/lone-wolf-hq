-- Draft only: install in TEST LAB before production.
BEGIN;
CREATE OR REPLACE FUNCTION public.mlbb_review_evidence_path(p_actor bigint,p_match uuid)
RETURNS text LANGUAGE sql STABLE SECURITY DEFINER SET search_path TO ''
AS $$
 SELECT o.object_path
 FROM public.mlbb_battles b
 JOIN private.mlbb_upload_operations o ON o.match_id=b.id AND o.member_id=b.member_id AND o.state='COMPLETED'
 JOIN public."Members" a ON a.id=p_actor
 JOIN public."Members" m ON m.id=b.member_id
 JOIN public.mlbb_review_config c ON c.id=1
 JOIN public.fortress_state f ON f.id=1
 JOIN public.mlbb_rollout_control g ON g.id=1
 WHERE b.id=p_match AND b.status='pending' AND b.evidence_deleted_at IS NULL
 AND a.id<>m.id AND a.is_active AND m.is_active AND a.telegram_id IS NOT NULL
 AND f.locked=false AND g.mode IN ('alpha_only','enabled')
 AND (a.rank='ALPHA' OR (a.rank='OFFICER'
 AND ((m.rank='ALPHA' AND c.officer_id=a.id) OR (g.mode='enabled' AND m.rank IN ('ELITA','VÉTÉRAN','RECRUE')))
 AND NOT EXISTS(SELECT 1 FROM public.fortress_blocks x WHERE x.member_id=a.id AND x.until_at>now())))
 AND o.object_path=o.member_id::text||'/'||o.id::text;
$$;
REVOKE ALL ON FUNCTION public.mlbb_review_evidence_path(bigint,uuid) FROM PUBLIC,anon,authenticated;
GRANT EXECUTE ON FUNCTION public.mlbb_review_evidence_path(bigint,uuid) TO service_role;
COMMIT;
