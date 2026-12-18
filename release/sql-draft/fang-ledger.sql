-- DRAFT ONLY. Separate currency; no changes to PTS or existing uploads.
BEGIN;
CREATE TABLE public.lw_fang_ledger (
 id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
 member_id bigint NOT NULL REFERENCES public."Members"(id),
 event_key text NOT NULL UNIQUE CHECK(length(event_key) BETWEEN 1 AND 200),
 delta integer NOT NULL CHECK(delta<>0),
 reason text NOT NULL CHECK(length(reason) BETWEEN 1 AND 200),
 created_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE public.lw_fang_ledger ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.lw_fang_ledger FROM PUBLIC, anon, authenticated;
GRANT SELECT ON public.lw_fang_ledger TO service_role;
CREATE INDEX lw_fang_ledger_member_idx ON public.lw_fang_ledger(member_id);
-- Read balance using SUM(delta) for authenticated member on trusted server.
-- Future spending RPC must serialize per member, check sufficient funds,
-- authorize actor, and atomically insert debit and update estate level.
-- Unique event_key prevents replay of the same award or debit.
-- No write grants until authorized server RPC and concurrency tests exist.
ROLLBACK;
