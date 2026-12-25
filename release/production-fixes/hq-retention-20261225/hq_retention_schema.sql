-- Reconstructed from live catalog; no table data. Historical archive, not a deployment script.
BEGIN;
SET LOCAL search_path = public, pg_catalog;
CREATE SCHEMA hq_retention;
REVOKE ALL ON SCHEMA hq_retention FROM PUBLIC, anon, authenticated;
GRANT USAGE ON SCHEMA hq_retention TO service_role;
CREATE TABLE hq_retention.compact (id uuid PRIMARY KEY, decided timestamptz NOT NULL, removed timestamptz);
CREATE OR REPLACE FUNCTION hq_retention.track()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
begin
if tg_op='INSERT' or new.status is distinct from old.status then
insert into hq_retention.compact values(new.id,clock_timestamp(),null) on conflict(id) do update set decided=excluded.decided,removed=null;
end if;return new;end$function$
;
REVOKE ALL ON FUNCTION hq_retention.track() FROM PUBLIC, anon, authenticated, service_role;
CREATE TRIGGER hq_retention_track AFTER INSERT OR UPDATE OF status ON public.mlbb_compact_report FOR EACH ROW EXECUTE FUNCTION hq_retention.track();
CREATE VIEW hq_retention.due AS
 WITH reports(kind, ref, member, hash, path, state, decided, created) AS (
         SELECT 'single'::text AS "?column?",
            b.id::text AS id,
            b.member_id,
            b.evidence_sha256,
            o.object_path,
            b.status,
            b.reviewed_at,
            b.created_at
           FROM mlbb_battles b
             JOIN private.mlbb_upload_operations o ON o.match_id = b.id AND o.member_id = b.member_id AND o.state = 'COMPLETED'::text
          WHERE o.object_path = ((b.member_id::text || '/'::text) || o.id::text) AND b.evidence_deleted_at IS NULL AND (b.status = 'rejected'::text OR (EXISTS ( SELECT
                   FROM mlbb_award_ledger l
                  WHERE l.match_id = b.id)))
        UNION ALL
         SELECT 'history'::text,
            h.id::text AS id,
            h.member_id,
            h.evidence_sha256,
            h.evidence_path,
            h.review_status,
            h.reviewed_at,
            h.created_at
           FROM mlbb_history_batch h
          WHERE h.evidence_deleted_at IS NULL AND h.evidence_path = ((('history/'::text || h.member_id) || '/'::text) || h.evidence_sha256) AND NOT (EXISTS ( SELECT
                   FROM mlbb_compact_report r
                  WHERE r.legacy_batch_id = h.id OR r.evidence_path = h.evidence_path)) AND NOT (EXISTS ( SELECT
                   FROM mlbb_history_batch x
                  WHERE x.id <> h.id AND x.evidence_path = h.evidence_path))
        UNION ALL
         SELECT 'compact'::text,
            r.id::text AS id,
            r.member_id,
            r.evidence_sha256,
            r.evidence_path,
            r.status,
            c.decided,
            r.created_at
           FROM mlbb_compact_report r
             JOIN hq_retention.compact c USING (id)
          WHERE c.removed IS NULL AND r.legacy_batch_id IS NULL AND r.evidence_path = ((('compact/'::text || r.member_id) || '/'::text) || r.evidence_sha256) AND NOT (EXISTS ( SELECT
                   FROM mlbb_history_batch h
                  WHERE h.evidence_path = r.evidence_path)) AND NOT (EXISTS ( SELECT
                   FROM mlbb_compact_report x
                  WHERE x.id <> r.id AND x.evidence_path = r.evidence_path))
        )
 SELECT kind,
    ref,
    member,
    hash,
    path,
    state,
    decided,
    created,
        CASE
            WHEN state = 'approved'::text THEN '01:00:00'::interval
            ELSE '24:00:00'::interval
        END AS delay,
    state = 'approved'::text AND kind <> 'history'::text AND (EXISTS ( SELECT
           FROM lw_fang_reward_policy p
          WHERE p.id AND p.enabled AND GREATEST(reports.created, reports.decided) >= p.starts_at)) AND (EXISTS ( SELECT
           FROM ( VALUES ('unique'::text), ('joint'::text)) k(label)
          WHERE NOT (EXISTS ( SELECT
                   FROM lw_fang_review_claim u
                  WHERE u.event_key = ((((('review:'::text || reports.member) || ':'::text) || reports.hash) || ':'::text) || k.label))) AND NOT (EXISTS ( SELECT
                   FROM lw_internal.fang_review_decline d
                  WHERE d.event_key = ((((('review:'::text || reports.member) || ':'::text) || reports.hash) || ':'::text) || k.label))))) AS held
   FROM reports
  WHERE (state = ANY (ARRAY['approved'::text, 'rejected'::text])) AND decided IS NOT NULL AND hash ~ '^[0-9a-f]{64}$'::text;
COMMIT;
