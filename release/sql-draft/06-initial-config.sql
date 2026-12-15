-- DRAFT ONLY. No test identities or runtime state.
-- Proposed budget: 500 MiB; confirm against production quota before deployment.
INSERT INTO public.mlbb_guardian_state (id,budget_bytes,paused,measured_at,notified_paused,notified_measurement_ok) VALUES (1,524288000,true,NULL,true,false);
INSERT INTO public.mlbb_review_config (id,officer_id) VALUES (1,NULL);
-- Set the real reviewer only after owner approval. Refresh guardian after storage setup.
