-- DRAFT ONLY. Apply after 02-constraints.sql.
-- Constraint-owned indexes are created by constraints, not repeated here.
CREATE INDEX mlbb_rate_events_created_at_idx ON private.mlbb_rate_events USING btree (created_at);
CREATE INDEX mlbb_rate_events_member_id_created_at_idx ON private.mlbb_rate_events USING btree (member_id, created_at);
CREATE INDEX mlbb_upload_operations_recovery_idx ON private.mlbb_upload_operations USING btree (updated_at) WHERE (state = ANY (ARRAY['RESERVED'::text, 'UPLOADING'::text, 'STORED'::text, 'RECOVERY'::text]));
CREATE UNIQUE INDEX mlbb_registry_hash ON public.mlbb_battle_registry USING btree (member_id, evidence_sha256) WHERE (evidence_sha256 IS NOT NULL);
CREATE UNIQUE INDEX mlbb_battles_evidence_idx ON public.mlbb_battles USING btree (member_id, evidence_sha256) WHERE (evidence_sha256 IS NOT NULL);
CREATE INDEX mlbb_battles_review_idx ON public.mlbb_battles USING btree (status, created_at);
