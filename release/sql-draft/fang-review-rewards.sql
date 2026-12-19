-- DRAFT ONLY. Separate post-review rewards; no upload, PTS or rank changes.
BEGIN;
CREATE TABLE public.lw_fang_reward_policy(
 id boolean PRIMARY KEY DEFAULT true CHECK(id),
 enabled boolean NOT NULL DEFAULT false,
 starts_at timestamptz,
 unique_amount integer CHECK(unique_amount BETWEEN 1 AND 1000),
 joint_amount integer CHECK(joint_amount BETWEEN 1 AND 1000),
 CHECK(NOT enabled OR (starts_at IS NOT NULL AND unique_amount IS NOT NULL AND joint_amount IS NOT NULL))
);
INSERT INTO public.lw_fang_reward_policy(id) VALUES(true);
ALTER TABLE public.lw_fang_reward_policy ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.lw_fang_reward_policy FROM PUBLIC,anon,authenticated,service_role;
CREATE TABLE public.lw_fang_review_claim(
 event_key text PRIMARY KEY REFERENCES public.lw_fang_ledger(event_key),
 actor_id bigint NOT NULL REFERENCES public."Members"(id),
 source text NOT NULL CHECK(source IN ('single','compact')),
 report_id uuid NOT NULL,
 created_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE public.lw_fang_review_claim ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.lw_fang_review_claim FROM PUBLIC,anon,authenticated,service_role;
-- A declined decision is evidence-scoped, just like a granted reward.
CREATE TABLE lw_internal.fang_review_decline(
 event_key text PRIMARY KEY,
 actor_id bigint NOT NULL REFERENCES public."Members"(id),
 source text NOT NULL CHECK(source IN ('single','compact')),
 report_id uuid NOT NULL,
 created_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE lw_internal.fang_review_decline ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON lw_internal.fang_review_decline FROM PUBLIC,anon,authenticated,service_role;
CREATE FUNCTION lw_internal.confirm_review_fangs(p_actor bigint,p_source text,p_report uuid,p_kind text)
RETURNS boolean LANGUAGE plpgsql SECURITY INVOKER SET search_path='' AS $$
DECLARE policy public.lw_fang_reward_policy%ROWTYPE; recipient bigint; evidence text; report_status text; submitted_at timestamptz; amount integer; event_id text; actor_rank text; recipient_rank text; designated bigint; fortress_locked boolean; actor_telegram bigint; decision_kind text; decline boolean;
BEGIN
 IF p_source IS NULL OR p_source NOT IN ('single','compact') OR p_kind IS NULL OR p_kind NOT IN ('unique','joint','decline_unique','decline_joint') OR p_report IS NULL THEN RAISE EXCEPTION 'invalid_request'; END IF;
 SELECT * INTO policy FROM public.lw_fang_reward_policy WHERE id FOR SHARE;
 IF NOT FOUND OR NOT policy.enabled THEN RAISE EXCEPTION 'rewards_disabled'; END IF;
 SELECT locked INTO fortress_locked FROM public.fortress_state WHERE id=1 FOR SHARE;
 IF fortress_locked IS DISTINCT FROM false THEN RAISE EXCEPTION 'locked'; END IF;
 SELECT officer_id INTO designated FROM public.mlbb_review_config WHERE id=1 FOR SHARE;
 IF p_source='single' THEN
  SELECT member_id,evidence_sha256,status,created_at INTO recipient,evidence,report_status,submitted_at FROM public.mlbb_battles WHERE id=p_report FOR SHARE;
 ELSE
  SELECT member_id,evidence_sha256,status,created_at INTO recipient,evidence,report_status,submitted_at FROM public.mlbb_compact_report WHERE id=p_report FOR SHARE;
 END IF;
 IF NOT FOUND OR report_status IS DISTINCT FROM 'approved' OR evidence IS NULL OR evidence !~ '^[0-9a-f]{64}$' OR submitted_at IS NULL OR submitted_at<policy.starts_at THEN RAISE EXCEPTION 'ineligible_report'; END IF;
 -- Lock participants consistently; mirror existing command review permissions.
 PERFORM lw_internal.lock_wallet(least(p_actor,recipient));
 PERFORM lw_internal.lock_wallet(greatest(p_actor,recipient));
 PERFORM 1 FROM public."Members" WHERE id IN (p_actor,recipient) ORDER BY id FOR UPDATE;
 SELECT rank,telegram_id INTO actor_rank,actor_telegram FROM public."Members" WHERE id=p_actor AND is_active;
 IF NOT FOUND OR actor_rank IS NULL OR actor_rank NOT IN ('ALPHA','OFFICER') OR actor_telegram IS NULL OR p_actor=recipient THEN RAISE EXCEPTION 'reward_denied'; END IF;
 SELECT rank INTO recipient_rank FROM public."Members" WHERE id=recipient AND is_active;
 IF NOT FOUND THEN RAISE EXCEPTION 'inactive_member'; END IF;
 IF actor_rank='OFFICER' THEN
  IF p_source='compact' AND designated IS DISTINCT FROM p_actor THEN RAISE EXCEPTION 'reward_denied'; END IF;
  IF p_source='single' AND (recipient_rank IS NULL OR recipient_rank NOT IN ('ALPHA','ELITA','VÉTÉRAN','RECRUE') OR (recipient_rank='ALPHA' AND designated IS DISTINCT FROM p_actor)) THEN RAISE EXCEPTION 'reward_denied'; END IF;
  IF EXISTS(SELECT 1 FROM public.fortress_blocks WHERE member_id=p_actor AND until_at>now()) THEN RAISE EXCEPTION 'reward_denied'; END IF;
 END IF;
 decline:=p_kind IN ('decline_unique','decline_joint');
 decision_kind:=CASE p_kind WHEN 'decline_unique' THEN 'unique' WHEN 'decline_joint' THEN 'joint' ELSE p_kind END;
 amount:=CASE decision_kind WHEN 'unique' THEN policy.unique_amount ELSE policy.joint_amount END;
 -- Same member + evidence + reward kind, regardless of report category.
 event_id:='review:'||recipient||':'||evidence||':'||decision_kind;
 IF EXISTS(SELECT 1 FROM public.lw_fang_review_claim WHERE event_key=event_id) THEN
  IF decline THEN RAISE EXCEPTION 'already_awarded'; END IF;
  RETURN false;
 END IF;
 IF EXISTS(SELECT 1 FROM lw_internal.fang_review_decline WHERE event_key=event_id) THEN
  IF NOT decline THEN RAISE EXCEPTION 'already_declined'; END IF;
  RETURN false;
 END IF;
 IF decline THEN
  INSERT INTO lw_internal.fang_review_decline(event_key,actor_id,source,report_id) VALUES(event_id,p_actor,p_source,p_report);
  RETURN true;
 END IF;
 IF NOT lw_internal.award_fangs(recipient,event_id,amount,'review:'||p_kind) THEN RAISE EXCEPTION 'missing_claim'; END IF;
 INSERT INTO public.lw_fang_review_claim(event_key,actor_id,source,report_id) VALUES(event_id,p_actor,p_source,p_report);
 RETURN true;
END;
$$;
REVOKE ALL ON FUNCTION lw_internal.confirm_review_fangs(bigint,text,uuid,text) FROM PUBLIC,anon,authenticated,service_role;
-- No trigger, API grant, backfill, or production activation.
-- Joint confirmation is a human decision; a screenshot hash alone cannot establish a joint match.
ROLLBACK;
