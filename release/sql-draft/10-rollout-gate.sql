-- Draft: install before exposing any MLBB endpoint.
BEGIN;
CREATE TABLE public.mlbb_rollout_control (
 id integer PRIMARY KEY CHECK (id = 1),
 mode text NOT NULL DEFAULT 'disabled' CHECK (mode IN ('disabled','alpha_only','enabled'))
);
ALTER TABLE public.mlbb_rollout_control ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.mlbb_rollout_control FROM PUBLIC, anon, authenticated, service_role;
GRANT SELECT ON public.mlbb_rollout_control TO service_role;
INSERT INTO public.mlbb_rollout_control(id,mode) VALUES (1,'disabled');
COMMIT;
-- Owner-controlled SQL only. Never expose a public mutation endpoint.
-- Emergency stop: UPDATE public.mlbb_rollout_control SET mode='disabled' WHERE id=1;
-- All new user-facing endpoints must reject missing/invalid mode and enforce
-- alpha_only using the authenticated active member's database rank.
-- Recovery and cleanup workers must remain available while disabled.
-- This table alone does not enforce the gate; endpoint integration is required.
