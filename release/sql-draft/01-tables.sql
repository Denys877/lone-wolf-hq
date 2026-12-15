-- DRAFT ONLY: column definitions; constraints, indexes, functions and grants pending.
-- Do not deploy.
CREATE SCHEMA IF NOT EXISTS private;
CREATE TABLE private.mlbb_rate_events (
  member_id bigint NOT NULL,
  created_at timestamp with time zone DEFAULT clock_timestamp() NOT NULL
);
ALTER TABLE private.mlbb_rate_events ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON TABLE private.mlbb_rate_events FROM PUBLIC, anon, authenticated;

CREATE TABLE private.mlbb_upload_operations (
  id uuid DEFAULT gen_random_uuid() NOT NULL,
  member_id bigint NOT NULL,
  reservation_id uuid NOT NULL,
  object_path text NOT NULL,
  state text DEFAULT 'RESERVED'::text NOT NULL,
  created_at timestamp with time zone DEFAULT now() NOT NULL,
  updated_at timestamp with time zone DEFAULT now() NOT NULL,
  recovery_token uuid,
  recovery_until timestamp with time zone,
  match_id uuid
);
ALTER TABLE private.mlbb_upload_operations ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON TABLE private.mlbb_upload_operations FROM PUBLIC, anon, authenticated;

CREATE TABLE public.mlbb_award_ledger (
  match_id uuid NOT NULL,
  points integer NOT NULL,
  created_at timestamp with time zone DEFAULT now() NOT NULL
);
ALTER TABLE public.mlbb_award_ledger ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON TABLE public.mlbb_award_ledger FROM PUBLIC, anon, authenticated;

CREATE TABLE public.mlbb_battle_registry (
  id uuid NOT NULL,
  member_id bigint NOT NULL,
  battle_id text NOT NULL,
  evidence_sha256 text
);
ALTER TABLE public.mlbb_battle_registry ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON TABLE public.mlbb_battle_registry FROM PUBLIC, anon, authenticated;

CREATE TABLE public.mlbb_battles (
  id uuid DEFAULT gen_random_uuid() NOT NULL,
  member_id bigint NOT NULL,
  battle_id text NOT NULL,
  hero text NOT NULL,
  kills integer NOT NULL,
  deaths integer NOT NULL,
  assists integer NOT NULL,
  win boolean NOT NULL,
  mvp boolean DEFAULT false NOT NULL,
  status text DEFAULT 'pending'::text NOT NULL,
  evidence_sha256 text,
  created_at timestamp with time zone DEFAULT now() NOT NULL,
  reviewed_at timestamp with time zone,
  reviewer_id bigint,
  evidence_deleted_at timestamp with time zone
);
ALTER TABLE public.mlbb_battles ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON TABLE public.mlbb_battles FROM PUBLIC, anon, authenticated;

CREATE TABLE public.mlbb_guardian_state (
  id integer NOT NULL,
  budget_bytes bigint NOT NULL,
  used_bytes bigint DEFAULT 0 NOT NULL,
  paused boolean DEFAULT true NOT NULL,
  notified_level integer DEFAULT 0 NOT NULL,
  measured_at timestamp with time zone,
  alert_revision bigint DEFAULT 0 NOT NULL,
  observed_level integer DEFAULT 0 NOT NULL,
  delivery_token uuid,
  delivery_until timestamp with time zone,
  notified_paused boolean DEFAULT false NOT NULL,
  notified_measurement_ok boolean DEFAULT true NOT NULL
);
ALTER TABLE public.mlbb_guardian_state ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON TABLE public.mlbb_guardian_state FROM PUBLIC, anon, authenticated;

CREATE TABLE public.mlbb_monthly_archive (
  member_id bigint NOT NULL,
  month date NOT NULL,
  games bigint NOT NULL,
  wins bigint NOT NULL,
  losses bigint NOT NULL,
  kills bigint NOT NULL,
  deaths bigint NOT NULL,
  assists bigint NOT NULL,
  mvp bigint NOT NULL
);
ALTER TABLE public.mlbb_monthly_archive ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON TABLE public.mlbb_monthly_archive FROM PUBLIC, anon, authenticated;

CREATE TABLE public.mlbb_review_config (
  id integer NOT NULL,
  officer_id bigint
);
ALTER TABLE public.mlbb_review_config ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON TABLE public.mlbb_review_config FROM PUBLIC, anon, authenticated;

CREATE TABLE public.mlbb_upload_reservations (
  id uuid DEFAULT gen_random_uuid() NOT NULL,
  member_id bigint NOT NULL,
  bytes bigint NOT NULL,
  created_at timestamp with time zone DEFAULT now() NOT NULL
);
ALTER TABLE public.mlbb_upload_reservations ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON TABLE public.mlbb_upload_reservations FROM PUBLIC, anon, authenticated;