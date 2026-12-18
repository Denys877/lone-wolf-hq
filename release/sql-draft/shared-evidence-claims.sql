-- DRAFT ONLY. Requires staging integration and concurrency tests.
-- Existing claims are grandfathered; no historical points are changed.
BEGIN;
CREATE TABLE public.mlbb_shared_evidence_claim (
 member_id bigint NOT NULL,
 evidence_sha256 text NOT NULL CHECK (evidence_sha256 ~ '^[0-9a-f]{64}$'),
 category text NOT NULL CHECK (category IN ('single','compact','history','legacy')),
 claimed_at timestamptz NOT NULL DEFAULT now(),
 PRIMARY KEY (member_id,evidence_sha256)
);
ALTER TABLE public.mlbb_shared_evidence_claim ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.mlbb_shared_evidence_claim FROM PUBLIC, anon, authenticated;
GRANT SELECT, INSERT ON public.mlbb_shared_evidence_claim TO service_role;
-- Backfill only under coordinated write pause; existing duplicates collapse into one claim.
INSERT INTO public.mlbb_shared_evidence_claim(member_id,evidence_sha256,category)
SELECT member_id,evidence_sha256,'legacy' FROM (
 SELECT member_id,evidence_sha256 FROM public.mlbb_battle_registry
 UNION SELECT member_id,evidence_sha256 FROM public.mlbb_compact_report
 UNION SELECT member_id,evidence_sha256 FROM public.mlbb_history_batch
) AS e WHERE evidence_sha256 ~ '^[0-9a-f]{64}$'
ON CONFLICT DO NOTHING;
-- Integration requirement: each upload registration must INSERT its claim
-- in the SAME database transaction as its report, without ON CONFLICT DO NOTHING.
-- Unique violation rejects duplicate; failed report rolls back claim.
-- Do not deploy until all three registration paths are integrated.
ROLLBACK;
