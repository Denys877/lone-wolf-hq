-- Read-only preflight for shared evidence registry. No balance or report changes.
WITH evidence AS (
 SELECT member_id, evidence_sha256, 'single' AS category FROM public.mlbb_battle_registry
 UNION ALL
 SELECT member_id, evidence_sha256, 'compact' FROM public.mlbb_compact_report
 UNION ALL
 SELECT member_id, evidence_sha256, 'history' FROM public.mlbb_history_batch
)
SELECT member_id, evidence_sha256, array_agg(DISTINCT category) AS categories,
 count(*) AS records
FROM evidence
WHERE evidence_sha256 IS NOT NULL
GROUP BY member_id,evidence_sha256
HAVING count(DISTINCT category)>1;

-- Verify existing unique indexes before introducing shared claims.
SELECT tablename,indexname,indexdef FROM pg_indexes
WHERE schemaname='public' AND tablename IN
 ('mlbb_battle_registry','mlbb_compact_report','mlbb_history_batch')
ORDER BY tablename,indexname;
