-- Candidate atomic installation; rehearse before production.
-- Storage bucket and scheduler are separate operations.
BEGIN;
SET LOCAL lock_timeout = '5s';
SET LOCAL statement_timeout = '60s';
-- Source: 01-tables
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

-- Source: 02-constraints
-- DRAFT ONLY. Apply after 01-tables.sql in a rehearsal environment.
SET search_path = public, pg_catalog;
ALTER TABLE private.mlbb_upload_operations ADD CONSTRAINT "mlbb_upload_operations_match_id_key" UNIQUE (match_id);
ALTER TABLE private.mlbb_upload_operations ADD CONSTRAINT "mlbb_upload_operations_object_path_key" UNIQUE (object_path);
ALTER TABLE private.mlbb_upload_operations ADD CONSTRAINT "mlbb_upload_operations_pkey" PRIMARY KEY (id);
ALTER TABLE private.mlbb_upload_operations ADD CONSTRAINT "mlbb_upload_operations_reservation_id_key" UNIQUE (reservation_id);
ALTER TABLE private.mlbb_upload_operations ADD CONSTRAINT "mlbb_upload_operations_state_check" CHECK ((state = ANY (ARRAY['RESERVED'::text, 'UPLOADING'::text, 'STORED'::text, 'COMPLETED'::text, 'FAILED'::text, 'RECOVERY'::text])));
ALTER TABLE public.mlbb_award_ledger ADD CONSTRAINT "mlbb_award_ledger_pkey" PRIMARY KEY (match_id);
ALTER TABLE public.mlbb_award_ledger ADD CONSTRAINT "mlbb_award_ledger_points_check" CHECK ((points = ANY (ARRAY[0, 5, 10, 15])));
ALTER TABLE public.mlbb_battle_registry ADD CONSTRAINT "mlbb_battle_registry_battle_id_check" CHECK ((battle_id ~ '^[0-9]{1,30}$'::text));
ALTER TABLE public.mlbb_battle_registry ADD CONSTRAINT "mlbb_battle_registry_evidence_sha256_check" CHECK ((evidence_sha256 ~ '^[0-9a-f]{64}$'::text));
ALTER TABLE public.mlbb_battle_registry ADD CONSTRAINT "mlbb_battle_registry_member_id_battle_id_key" UNIQUE (member_id, battle_id);
ALTER TABLE public.mlbb_battle_registry ADD CONSTRAINT "mlbb_battle_registry_pkey" PRIMARY KEY (id);
ALTER TABLE public.mlbb_battles ADD CONSTRAINT "mlbb_battles_assists_check" CHECK (((assists >= 0) AND (assists <= 999)));
ALTER TABLE public.mlbb_battles ADD CONSTRAINT "mlbb_battles_battle_id_check" CHECK ((battle_id ~ '^[0-9]{1,30}$'::text));
ALTER TABLE public.mlbb_battles ADD CONSTRAINT "mlbb_battles_check" CHECK ((((status = 'pending'::text) AND (reviewed_at IS NULL) AND (reviewer_id IS NULL)) OR ((status = ANY (ARRAY['approved'::text, 'rejected'::text])) AND (reviewed_at IS NOT NULL) AND (reviewer_id IS NOT NULL))));
ALTER TABLE public.mlbb_battles ADD CONSTRAINT "mlbb_battles_deaths_check" CHECK (((deaths >= 0) AND (deaths <= 999)));
ALTER TABLE public.mlbb_battles ADD CONSTRAINT "mlbb_battles_evidence_sha256_check" CHECK ((evidence_sha256 ~ '^[0-9a-f]{64}$'::text));
ALTER TABLE public.mlbb_battles ADD CONSTRAINT "mlbb_battles_hero_check" CHECK (((length(btrim(hero)) >= 1) AND (length(btrim(hero)) <= 80)));
ALTER TABLE public.mlbb_battles ADD CONSTRAINT "mlbb_battles_kills_check" CHECK (((kills >= 0) AND (kills <= 999)));
ALTER TABLE public.mlbb_battles ADD CONSTRAINT "mlbb_battles_member_id_battle_id_key" UNIQUE (member_id, battle_id);
ALTER TABLE public.mlbb_battles ADD CONSTRAINT "mlbb_battles_pkey" PRIMARY KEY (id);
ALTER TABLE public.mlbb_battles ADD CONSTRAINT "mlbb_battles_status_check" CHECK ((status = ANY (ARRAY['pending'::text, 'approved'::text, 'rejected'::text])));
ALTER TABLE public.mlbb_guardian_state ADD CONSTRAINT "mlbb_guardian_state_budget_bytes_check" CHECK ((budget_bytes > 0));
ALTER TABLE public.mlbb_guardian_state ADD CONSTRAINT "mlbb_guardian_state_id_check" CHECK ((id = 1));
ALTER TABLE public.mlbb_guardian_state ADD CONSTRAINT "mlbb_guardian_state_notified_level_check" CHECK ((notified_level = ANY (ARRAY[0, 70, 80, 85, 90, 95])));
ALTER TABLE public.mlbb_guardian_state ADD CONSTRAINT "mlbb_guardian_state_pkey" PRIMARY KEY (id);
ALTER TABLE public.mlbb_guardian_state ADD CONSTRAINT "mlbb_guardian_state_used_bytes_check" CHECK ((used_bytes >= 0));
ALTER TABLE public.mlbb_monthly_archive ADD CONSTRAINT "mlbb_monthly_archive_assists_check" CHECK ((assists >= 0));
ALTER TABLE public.mlbb_monthly_archive ADD CONSTRAINT "mlbb_monthly_archive_check" CHECK (((mvp >= 0) AND (mvp <= games)));
ALTER TABLE public.mlbb_monthly_archive ADD CONSTRAINT "mlbb_monthly_archive_check1" CHECK ((games = (wins + losses)));
ALTER TABLE public.mlbb_monthly_archive ADD CONSTRAINT "mlbb_monthly_archive_deaths_check" CHECK ((deaths >= 0));
ALTER TABLE public.mlbb_monthly_archive ADD CONSTRAINT "mlbb_monthly_archive_games_check" CHECK ((games >= 0));
ALTER TABLE public.mlbb_monthly_archive ADD CONSTRAINT "mlbb_monthly_archive_kills_check" CHECK ((kills >= 0));
ALTER TABLE public.mlbb_monthly_archive ADD CONSTRAINT "mlbb_monthly_archive_losses_check" CHECK ((losses >= 0));
ALTER TABLE public.mlbb_monthly_archive ADD CONSTRAINT "mlbb_monthly_archive_pkey" PRIMARY KEY (member_id, month);
ALTER TABLE public.mlbb_monthly_archive ADD CONSTRAINT "mlbb_monthly_archive_wins_check" CHECK ((wins >= 0));
ALTER TABLE public.mlbb_review_config ADD CONSTRAINT "mlbb_review_config_id_check" CHECK ((id = 1));
ALTER TABLE public.mlbb_review_config ADD CONSTRAINT "mlbb_review_config_pkey" PRIMARY KEY (id);
ALTER TABLE public.mlbb_upload_reservations ADD CONSTRAINT "mlbb_upload_reservations_bytes_check" CHECK (((bytes >= 12) AND (bytes <= 5242880)));
ALTER TABLE public.mlbb_upload_reservations ADD CONSTRAINT "mlbb_upload_reservations_member_id_key" UNIQUE (member_id);
ALTER TABLE public.mlbb_upload_reservations ADD CONSTRAINT "mlbb_upload_reservations_pkey" PRIMARY KEY (id);
ALTER TABLE private.mlbb_upload_operations ADD CONSTRAINT "mlbb_upload_operations_member_id_fkey" FOREIGN KEY (member_id) REFERENCES "Members"(id);
ALTER TABLE public.mlbb_award_ledger ADD CONSTRAINT "mlbb_award_ledger_match_id_fkey" FOREIGN KEY (match_id) REFERENCES mlbb_battle_registry(id);
ALTER TABLE public.mlbb_battle_registry ADD CONSTRAINT "mlbb_battle_registry_member_id_fkey" FOREIGN KEY (member_id) REFERENCES "Members"(id);
ALTER TABLE public.mlbb_battles ADD CONSTRAINT "mlbb_battles_member_id_fkey" FOREIGN KEY (member_id) REFERENCES "Members"(id);
ALTER TABLE public.mlbb_battles ADD CONSTRAINT "mlbb_battles_reviewer_id_fkey" FOREIGN KEY (reviewer_id) REFERENCES "Members"(id);
ALTER TABLE public.mlbb_monthly_archive ADD CONSTRAINT "mlbb_monthly_archive_member_id_fkey" FOREIGN KEY (member_id) REFERENCES "Members"(id);
ALTER TABLE public.mlbb_review_config ADD CONSTRAINT "mlbb_review_config_officer_id_fkey" FOREIGN KEY (officer_id) REFERENCES "Members"(id);
ALTER TABLE public.mlbb_upload_reservations ADD CONSTRAINT "mlbb_upload_reservations_member_id_fkey" FOREIGN KEY (member_id) REFERENCES "Members"(id);
RESET search_path;


-- Source: 03-indexes
-- DRAFT ONLY. Apply after 02-constraints.sql.
-- Constraint-owned indexes are created by constraints, not repeated here.
CREATE INDEX mlbb_rate_events_created_at_idx ON private.mlbb_rate_events USING btree (created_at);
CREATE INDEX mlbb_rate_events_member_id_created_at_idx ON private.mlbb_rate_events USING btree (member_id, created_at);
CREATE INDEX mlbb_upload_operations_recovery_idx ON private.mlbb_upload_operations USING btree (updated_at) WHERE (state = ANY (ARRAY['RESERVED'::text, 'UPLOADING'::text, 'STORED'::text, 'RECOVERY'::text]));
CREATE UNIQUE INDEX mlbb_registry_hash ON public.mlbb_battle_registry USING btree (member_id, evidence_sha256) WHERE (evidence_sha256 IS NOT NULL);
CREATE UNIQUE INDEX mlbb_battles_evidence_idx ON public.mlbb_battles USING btree (member_id, evidence_sha256) WHERE (evidence_sha256 IS NOT NULL);
CREATE INDEX mlbb_battles_review_idx ON public.mlbb_battles USING btree (status, created_at);


-- Source: 04-functions
-- DRAFT ONLY. Requires tables, constraints and indexes. Rehearse before deployment.

SET LOCAL check_function_bodies = off;
CREATE OR REPLACE FUNCTION public.mlbb_archive_batch()
 RETURNS integer
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare b record; n integer:=0;
begin
 for b in select * from public.mlbb_battles where status in ('approved','rejected') and reviewed_at<=now()-interval '90 days' and evidence_deleted_at is not null order by reviewed_at,id limit 500 for update skip locked loop
 if b.status='approved' then
 if not exists(select 1 from public.mlbb_award_ledger where match_id=b.id) then raise exception 'missing ledger'; end if;
 insert into public.mlbb_monthly_archive as a values(b.member_id,date_trunc('month',b.reviewed_at at time zone 'UTC')::date,1,b.win::int,(not b.win)::int,b.kills,b.deaths,b.assists,b.mvp::int)
 on conflict(member_id,month) do update set games=a.games+excluded.games,wins=a.wins+excluded.wins,losses=a.losses+excluded.losses,kills=a.kills+excluded.kills,deaths=a.deaths+excluded.deaths,assists=a.assists+excluded.assists,mvp=a.mvp+excluded.mvp;
 end if;
 delete from public.mlbb_battles where id=b.id;
 n:=n+1;
 end loop;
 return n;
end $function$
;
REVOKE ALL ON FUNCTION public.mlbb_archive_batch() FROM PUBLIC, anon, authenticated;

CREATE OR REPLACE FUNCTION public.mlbb_begin_upload(p_member bigint, p_bytes bigint)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$ declare t uuid; o uuid; path text; begin t:=public.mlbb_reserve_upload(p_member,p_bytes); o:=gen_random_uuid(); path:=p_member::text||'/'||o::text; insert into private.mlbb_upload_operations(id,member_id,reservation_id,object_path) values(o,p_member,t,path); return jsonb_build_object('id',o,'reservation_id',t,'object_path',path,'state','RESERVED'); end $function$
;
REVOKE ALL ON FUNCTION public.mlbb_begin_upload(p_member bigint, p_bytes bigint) FROM PUBLIC, anon, authenticated;

CREATE OR REPLACE FUNCTION public.mlbb_cleanup_candidates()
 RETURNS TABLE(match_id uuid, object_path text)
 LANGUAGE sql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$ select b.id,o.object_path from public.mlbb_battles b join private.mlbb_upload_operations o on o.match_id=b.id and o.member_id=b.member_id where o.state='COMPLETED' and b.status in ('approved','rejected') and b.evidence_deleted_at is null and o.created_at<=now()-interval '48 hours' and b.created_at<=now()-interval '48 hours' order by b.created_at,b.id limit 100 $function$
;
REVOKE ALL ON FUNCTION public.mlbb_cleanup_candidates() FROM PUBLIC, anon, authenticated;

CREATE OR REPLACE FUNCTION public.mlbb_cleanup_confirm(p_match uuid)
 RETURNS boolean
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$ begin update public.mlbb_battles b set evidence_deleted_at=clock_timestamp() where b.id=p_match and b.evidence_deleted_at is null and b.status in ('approved','rejected') and b.created_at<=now()-interval '48 hours' and exists(select 1 from private.mlbb_upload_operations o where o.match_id=b.id and o.member_id=b.member_id and o.state='COMPLETED' and o.created_at<=now()-interval '48 hours' and not exists(select 1 from storage.objects s where s.bucket_id='mlbb-evidence' and s.name=o.object_path)); return found; end $function$
;
REVOKE ALL ON FUNCTION public.mlbb_cleanup_confirm(p_match uuid) FROM PUBLIC, anon, authenticated;

CREATE OR REPLACE FUNCTION public.mlbb_finalize_upload(p_member bigint, p_operation uuid, p_battle_id text, p_hero text, p_kills integer, p_deaths integer, p_assists integer, p_win boolean, p_mvp boolean, p_hash text)
 RETURNS uuid
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$ declare o private.mlbb_upload_operations%rowtype; r public.mlbb_upload_reservations%rowtype; m uuid; begin perform 1 from public.mlbb_guardian_state where id=1 for update; select * into o from private.mlbb_upload_operations where id=p_operation and member_id=p_member for update; if not found then raise exception 'invalid_operation'; end if; if o.state='COMPLETED' then return o.match_id; end if; if o.state<>'STORED' or o.recovery_token is not null then raise exception 'invalid_state'; end if; if p_hash is null or p_hash !~ '^[0-9a-f]{64}$' then raise exception 'invalid_hash'; end if; select * into r from public.mlbb_upload_reservations where id=o.reservation_id and member_id=p_member; if not found then raise exception 'missing_reservation'; end if; if not exists(select 1 from storage.objects where bucket_id='mlbb-evidence' and name=o.object_path and metadata->>'size'=r.bytes::text) then raise exception 'missing_evidence'; end if; if not exists(select 1 from public."Members" where id=p_member and is_active) then raise exception 'inactive_member'; end if; insert into public.mlbb_battles(member_id,battle_id,hero,kills,deaths,assists,win,mvp,evidence_sha256) values(p_member,p_battle_id,p_hero,p_kills,p_deaths,p_assists,p_win,p_mvp,p_hash) returning id into m; update private.mlbb_upload_operations set state='COMPLETED',match_id=m,updated_at=clock_timestamp() where id=o.id; if not public.mlbb_release_upload(p_member,o.reservation_id) then raise exception 'release_failed'; end if; return m; end $function$
;
REVOKE ALL ON FUNCTION public.mlbb_finalize_upload(p_member bigint, p_operation uuid, p_battle_id text, p_hero text, p_kills integer, p_deaths integer, p_assists integer, p_win boolean, p_mvp boolean, p_hash text) FROM PUBLIC, anon, authenticated;

CREATE OR REPLACE FUNCTION public.mlbb_guardian_health_claim()
 RETURNS uuid
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$ declare t uuid; begin update public.mlbb_guardian_state set delivery_token=gen_random_uuid(),delivery_until=clock_timestamp()+interval '2 minutes' where id=1 and (observed_level<>notified_level or paused<>notified_paused or (measured_at is not null)<>notified_measurement_ok) and (delivery_until is null or delivery_until<=clock_timestamp()) returning delivery_token into t; return t; end $function$
;
REVOKE ALL ON FUNCTION public.mlbb_guardian_health_claim() FROM PUBLIC, anon, authenticated;

CREATE OR REPLACE FUNCTION public.mlbb_guardian_health_finish(p_token uuid, p_revision bigint, p_level integer, p_paused boolean, p_measurement_ok boolean, p_success boolean)
 RETURNS boolean
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$ begin update public.mlbb_guardian_state set notified_level=case when p_success and alert_revision=p_revision and observed_level=p_level and paused=p_paused and (measured_at is not null)=p_measurement_ok then p_level else notified_level end,notified_paused=case when p_success and alert_revision=p_revision and observed_level=p_level and paused=p_paused and (measured_at is not null)=p_measurement_ok then p_paused else notified_paused end,notified_measurement_ok=case when p_success and alert_revision=p_revision and observed_level=p_level and paused=p_paused and (measured_at is not null)=p_measurement_ok then p_measurement_ok else notified_measurement_ok end,delivery_token=null,delivery_until=case when p_success then null else clock_timestamp()+interval '1 minute' end where id=1 and delivery_token=p_token; return found; end $function$
;
REVOKE ALL ON FUNCTION public.mlbb_guardian_health_finish(p_token uuid, p_revision bigint, p_level integer, p_paused boolean, p_measurement_ok boolean, p_success boolean) FROM PUBLIC, anon, authenticated;

CREATE OR REPLACE FUNCTION public.mlbb_guardian_health_pending()
 RETURNS boolean
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$ select observed_level<>notified_level or paused<>notified_paused or (measured_at is not null)<>notified_measurement_ok from public.mlbb_guardian_state where id=1 $function$
;
REVOKE ALL ON FUNCTION public.mlbb_guardian_health_pending() FROM PUBLIC, anon, authenticated;

CREATE OR REPLACE FUNCTION public.mlbb_guardian_refresh()
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare s public.mlbb_guardian_state%rowtype; m jsonb; u bigint; pct numeric; lvl integer;
begin
 select * into strict s from public.mlbb_guardian_state where id=1 for update;
 begin
 m:=public.mlbb_storage_measure();
 u:=(m->>'used')::bigint;
 if u is null or u<0 or (m->>'unknown_sizes')::bigint is distinct from 0 then raise exception 'invalid measurement'; end if;
 exception when others then
 update public.mlbb_guardian_state set paused=true,measured_at=null where id=1;
 return jsonb_build_object('ok',false,'paused',true);
 end;
 pct:=100::numeric*u/s.budget_bytes;
 lvl:=case when pct>=95 then 95 when pct>=90 then 90 when pct>=80 then 80 else 0 end;
 update public.mlbb_guardian_state set used_bytes=u,alert_revision=alert_revision+case when observed_level<>lvl then 1 else 0 end,observed_level=lvl,paused=(pct>=95 or (s.paused and pct>=85)),measured_at=clock_timestamp() where id=1 returning * into s;
 return to_jsonb(s)||jsonb_build_object('ok',true,'percent',pct,'level',lvl,'alert',case when lvl>s.notified_level then 'warning' when lvl<s.notified_level then 'recovery' end);
end $function$
;
REVOKE ALL ON FUNCTION public.mlbb_guardian_refresh() FROM PUBLIC, anon, authenticated;

CREATE OR REPLACE FUNCTION public.mlbb_late_file_candidates()
 RETURNS TABLE(operation_id uuid, object_path text)
 LANGUAGE sql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$ select o.id,o.object_path from private.mlbb_upload_operations o join storage.objects s on s.bucket_id='mlbb-evidence' and s.name=o.object_path where o.state='FAILED' and o.match_id is null and o.updated_at<statement_timestamp()-interval '10 minutes' and s.created_at<statement_timestamp()-interval '10 minutes' order by o.updated_at limit 100 $function$
;
REVOKE ALL ON FUNCTION public.mlbb_late_file_candidates() FROM PUBLIC, anon, authenticated;

CREATE OR REPLACE FUNCTION public.mlbb_lifetime_stats(p_member bigint)
 RETURNS jsonb
 LANGUAGE sql
 STABLE
 SET search_path TO ''
AS $function$
with counts as (
 select games,wins,losses,kills,deaths,assists,mvp from public.mlbb_monthly_archive where member_id=p_member
 union all
 select 1::bigint,win::int,(not win)::int,kills,deaths,assists,mvp::int from public.mlbb_battles where member_id=p_member and status='approved'
), t as (
 select coalesce(sum(games),0) games,coalesce(sum(wins),0) wins,coalesce(sum(losses),0) losses,coalesce(sum(kills),0) kills,coalesce(sum(deaths),0) deaths,coalesce(sum(assists),0) assists,coalesce(sum(mvp),0) mvp from counts
)
select to_jsonb(t)||jsonb_build_object('win_rate',100*wins/nullif(games,0),'kda',case when games>0 then (kills+assists)/greatest(deaths,1) end) from t;
$function$
;
REVOKE ALL ON FUNCTION public.mlbb_lifetime_stats(p_member bigint) FROM PUBLIC, anon, authenticated;

CREATE OR REPLACE FUNCTION public.mlbb_recovery_claim_expected(p_operation uuid, p_expected text)
 RETURNS uuid
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$ declare t uuid; begin if p_expected is null or p_expected not in ('RESERVED','UPLOADING','STORED','RECOVERY') then return null; end if; update private.mlbb_upload_operations set recovery_token=gen_random_uuid(),recovery_until=clock_timestamp()+interval '2 minutes' where id=p_operation and state=p_expected and match_id is null and updated_at<=clock_timestamp()-interval '10 minutes' and (recovery_until is null or recovery_until<=clock_timestamp()) returning recovery_token into t; return t; end $function$
;
REVOKE ALL ON FUNCTION public.mlbb_recovery_claim_expected(p_operation uuid, p_expected text) FROM PUBLIC, anon, authenticated;

CREATE OR REPLACE FUNCTION public.mlbb_recovery_finish(p_operation uuid, p_token uuid)
 RETURNS boolean
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$ declare o private.mlbb_upload_operations%rowtype; begin perform 1 from public.mlbb_guardian_state where id=1 for update; select * into o from private.mlbb_upload_operations where id=p_operation and state='RECOVERY' and match_id is null and recovery_token=p_token and recovery_until>clock_timestamp() for update; if not found then return false; end if; if exists(select 1 from storage.objects where bucket_id='mlbb-evidence' and name=o.object_path) then return false; end if; if not public.mlbb_release_upload(o.member_id,o.reservation_id) then raise exception 'missing reservation'; end if; update private.mlbb_upload_operations set state='FAILED',recovery_token=null,recovery_until=null,updated_at=clock_timestamp() where id=o.id; return true; end $function$
;
REVOKE ALL ON FUNCTION public.mlbb_recovery_finish(p_operation uuid, p_token uuid) FROM PUBLIC, anon, authenticated;

CREATE OR REPLACE FUNCTION public.mlbb_recovery_inspect()
 RETURNS TABLE(operation_id uuid, member_id bigint, state text, object_exists boolean, reservation_exists boolean)
 LANGUAGE sql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$ select o.operation_id,o.member_id,o.state,exists(select 1 from storage.objects s where s.bucket_id='mlbb-evidence' and s.name=o.object_path),exists(select 1 from public.mlbb_upload_reservations r join private.mlbb_upload_operations j on j.reservation_id=r.id where j.id=o.operation_id and r.member_id=o.member_id) from public.mlbb_stale_uploads() o $function$
;
REVOKE ALL ON FUNCTION public.mlbb_recovery_inspect() FROM PUBLIC, anon, authenticated;

CREATE OR REPLACE FUNCTION public.mlbb_recovery_mark(p_operation uuid, p_token uuid)
 RETURNS boolean
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$ begin update private.mlbb_upload_operations set state='RECOVERY',updated_at=clock_timestamp() where id=p_operation and recovery_token=p_token and recovery_until>clock_timestamp() and state in ('RESERVED','UPLOADING','STORED','RECOVERY'); return found; end $function$
;
REVOKE ALL ON FUNCTION public.mlbb_recovery_mark(p_operation uuid, p_token uuid) FROM PUBLIC, anon, authenticated;

CREATE OR REPLACE FUNCTION public.mlbb_recovery_unlock(p_operation uuid, p_token uuid)
 RETURNS boolean
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$ begin update private.mlbb_upload_operations set recovery_token=null,recovery_until=null where id=p_operation and recovery_token=p_token; return found; end $function$
;
REVOKE ALL ON FUNCTION public.mlbb_recovery_unlock(p_operation uuid, p_token uuid) FROM PUBLIC, anon, authenticated;

CREATE OR REPLACE FUNCTION public.mlbb_register_battle()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
begin
 insert into public.mlbb_battle_registry(id,member_id,battle_id,evidence_sha256) values(new.id,new.member_id,new.battle_id,new.evidence_sha256);
 return new;
end $function$
;
REVOKE ALL ON FUNCTION public.mlbb_register_battle() FROM PUBLIC, anon, authenticated;

CREATE OR REPLACE FUNCTION public.mlbb_release_upload(p_member bigint, p_ticket uuid)
 RETURNS boolean
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
begin
 perform 1 from public.mlbb_guardian_state where id=1 for update;
 delete from public.mlbb_upload_reservations where id=p_ticket and member_id=p_member;
 return found;
end $function$
;
REVOKE ALL ON FUNCTION public.mlbb_release_upload(p_member bigint, p_ticket uuid) FROM PUBLIC, anon, authenticated;

CREATE OR REPLACE FUNCTION public.mlbb_reserve_upload(p_member bigint, p_bytes bigint)
 RETURNS uuid
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare s public.mlbb_guardian_state%rowtype; m jsonb; reserved numeric; ticket uuid;
begin
 if p_bytes is null or p_bytes not between 12 and 5242880 then raise exception 'invalid_size'; end if;
 select * into strict s from public.mlbb_guardian_state where id=1 for update;
 if s.paused or s.measured_at is null or s.measured_at<now()-interval '2 hours' then raise exception 'storage_paused'; end if;
 if not exists(select 1 from public."Members" where id=p_member and is_active) then raise exception 'inactive_member'; end if;
 m:=public.mlbb_storage_measure();
 if (m->>'unknown_sizes')::bigint is distinct from 0 or (m->>'used')::bigint is null then raise exception 'unknown_capacity'; end if;
 select coalesce(sum(bytes),0) into reserved from public.mlbb_upload_reservations;
 if (m->>'used')::numeric+reserved+p_bytes>s.budget_bytes::numeric*0.95 then raise exception 'capacity_limit'; end if;
 delete from private.mlbb_rate_events where created_at <= clock_timestamp()-interval '1 hour';
 if (select count(*) from private.mlbb_rate_events where member_id=p_member and created_at>clock_timestamp()-interval '1 minute')>=10 or (select count(*) from private.mlbb_rate_events where member_id=p_member)>=100 then raise exception 'rate_limit'; end if;
 insert into private.mlbb_rate_events(member_id) values(p_member);
 insert into public.mlbb_upload_reservations(member_id,bytes) values(p_member,p_bytes) returning id into ticket;
 return ticket;
end $function$
;
REVOKE ALL ON FUNCTION public.mlbb_reserve_upload(p_member bigint, p_bytes bigint) FROM PUBLIC, anon, authenticated;

CREATE OR REPLACE FUNCTION public.mlbb_review_match(p_actor bigint, p_match uuid, p_decision text)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare
 b public.mlbb_battles%rowtype;
 a public."Members"%rowtype;
 m public."Members"%rowtype;
 designated bigint;
 locked boolean;
 delta integer;
begin
 if p_actor is null or p_match is null then raise exception 'invalid match'; end if;
 if p_decision is null or p_decision not in ('approved','rejected') then raise exception 'invalid decision'; end if;
 select f.locked into locked from public.fortress_state f where id=1 for share;
 if locked is distinct from false then raise exception 'locked'; end if;
 select officer_id into designated from public.mlbb_review_config where id=1 for share;
 select * into b from public.mlbb_battles where id=p_match for update;
 if not found or b.member_id=p_actor then raise exception 'invalid match'; end if;
 perform id from public."Members" where id in (p_actor,b.member_id) order by id for update;
 select * into a from public."Members" where id=p_actor;
 select * into m from public."Members" where id=b.member_id;
 if a.is_active is distinct from true or m.is_active is distinct from true or a.telegram_id is null then raise exception 'inactive'; end if;
 if a.rank is null or a.rank not in ('ALPHA','OFFICER') then raise exception 'forbidden'; end if;
 if a.rank='OFFICER' and (m.rank is null or m.rank not in ('ALPHA','ELITA','VÉTÉRAN','RECRUE') or (m.rank='ALPHA' and designated is distinct from a.id)) then raise exception 'forbidden'; end if;
 if a.rank<>'ALPHA' and exists(select 1 from public.fortress_blocks where member_id=a.id and until_at>now()) then raise exception 'blocked'; end if;
 if b.status<>'pending' then raise exception 'already reviewed'; end if;
 if p_decision='approved' then
 if b.evidence_sha256 is null then raise exception 'evidence required'; end if;
 delta := (case when b.win then 10 else 0 end)+(case when b.mvp then 5 else 0 end);
 insert into public.mlbb_award_ledger(match_id,points) values(b.id,delta);
 if delta>0 then
 if m.points is null or m.points<0 or m.points::bigint+delta>2147483647 then raise exception 'invalid balance'; end if;
 perform set_config('app.actor_id',a.telegram_id::text,true);
 perform set_config('app.actor_name',a.name,true);
 perform set_config('app.points_reason','MLBB match '||b.battle_id,true);
 update public."Members" set points=points+delta where id=m.id;
 end if;
 end if;
 update public.mlbb_battles set status=p_decision,reviewer_id=a.id,reviewed_at=now() where id=b.id;
 return jsonb_build_object('status',p_decision,'points',coalesce(delta,0));
end;
$function$
;
REVOKE ALL ON FUNCTION public.mlbb_review_match(p_actor bigint, p_match uuid, p_decision text) FROM PUBLIC, anon, authenticated;

CREATE OR REPLACE FUNCTION public.mlbb_stale_uploads()
 RETURNS TABLE(operation_id uuid, member_id bigint, object_path text, state text, updated_at timestamp with time zone)
 LANGUAGE sql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$ select o.id,o.member_id,o.object_path,o.state,o.updated_at from private.mlbb_upload_operations o where o.state in ('RESERVED','UPLOADING','STORED','RECOVERY') and o.updated_at <= statement_timestamp()-interval '10 minutes' order by o.updated_at,o.id limit 100 $function$
;
REVOKE ALL ON FUNCTION public.mlbb_stale_uploads() FROM PUBLIC, anon, authenticated;

CREATE OR REPLACE FUNCTION public.mlbb_storage_measure()
 RETURNS jsonb
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$
 select jsonb_build_object('used',coalesce(sum((metadata->>'size')::bigint),0),'objects',count(*),'unknown_sizes',count(*) filter(where metadata->>'size' is null)) from storage.objects;
$function$
;
REVOKE ALL ON FUNCTION public.mlbb_storage_measure() FROM PUBLIC, anon, authenticated;

CREATE OR REPLACE FUNCTION public.mlbb_upload_transition(p_member bigint, p_operation uuid, p_expected text, p_next text)
 RETURNS boolean
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$ begin if not coalesce((p_expected='RESERVED' and p_next in ('UPLOADING','RECOVERY')) or (p_expected='UPLOADING' and p_next in ('STORED','RECOVERY')) or (p_expected='STORED' and p_next='RECOVERY'),false) then raise exception 'invalid_transition'; end if; update private.mlbb_upload_operations set state=p_next,updated_at=clock_timestamp() where id=p_operation and member_id=p_member and state=p_expected and recovery_token is null; return found; end $function$
;
REVOKE ALL ON FUNCTION public.mlbb_upload_transition(p_member bigint, p_operation uuid, p_expected text, p_next text) FROM PUBLIC, anon, authenticated;


-- Source: 04b-triggers
-- DRAFT ONLY. Apply after 04-functions.sql and before any battle inserts.
CREATE TRIGGER mlbb_register_battle BEFORE INSERT ON public.mlbb_battles FOR EACH ROW EXECUTE FUNCTION public.mlbb_register_battle();


-- Source: 05-permissions
-- DRAFT ONLY. Reset privileges on new release objects before applying explicit grants.

REVOKE ALL PRIVILEGES ON TABLE private.mlbb_rate_events FROM service_role;
REVOKE ALL PRIVILEGES ON TABLE private.mlbb_upload_operations FROM service_role;
REVOKE ALL PRIVILEGES ON TABLE public.mlbb_award_ledger FROM service_role;
REVOKE ALL PRIVILEGES ON TABLE public.mlbb_battle_registry FROM service_role;
REVOKE ALL PRIVILEGES ON TABLE public.mlbb_battles FROM service_role;
REVOKE ALL PRIVILEGES ON TABLE public.mlbb_guardian_state FROM service_role;
REVOKE ALL PRIVILEGES ON TABLE public.mlbb_monthly_archive FROM service_role;
REVOKE ALL PRIVILEGES ON TABLE public.mlbb_review_config FROM service_role;
REVOKE ALL PRIVILEGES ON TABLE public.mlbb_upload_reservations FROM service_role;
REVOKE ALL PRIVILEGES ON FUNCTION public.mlbb_archive_batch() FROM service_role;
REVOKE ALL PRIVILEGES ON FUNCTION public.mlbb_begin_upload(p_member bigint, p_bytes bigint) FROM service_role;
REVOKE ALL PRIVILEGES ON FUNCTION public.mlbb_cleanup_candidates() FROM service_role;
REVOKE ALL PRIVILEGES ON FUNCTION public.mlbb_cleanup_confirm(p_match uuid) FROM service_role;
REVOKE ALL PRIVILEGES ON FUNCTION public.mlbb_finalize_upload(p_member bigint, p_operation uuid, p_battle_id text, p_hero text, p_kills integer, p_deaths integer, p_assists integer, p_win boolean, p_mvp boolean, p_hash text) FROM service_role;
REVOKE ALL PRIVILEGES ON FUNCTION public.mlbb_guardian_health_claim() FROM service_role;
REVOKE ALL PRIVILEGES ON FUNCTION public.mlbb_guardian_health_finish(p_token uuid, p_revision bigint, p_level integer, p_paused boolean, p_measurement_ok boolean, p_success boolean) FROM service_role;
REVOKE ALL PRIVILEGES ON FUNCTION public.mlbb_guardian_health_pending() FROM service_role;
REVOKE ALL PRIVILEGES ON FUNCTION public.mlbb_guardian_refresh() FROM service_role;
REVOKE ALL PRIVILEGES ON FUNCTION public.mlbb_late_file_candidates() FROM service_role;
REVOKE ALL PRIVILEGES ON FUNCTION public.mlbb_lifetime_stats(p_member bigint) FROM service_role;
REVOKE ALL PRIVILEGES ON FUNCTION public.mlbb_recovery_claim_expected(p_operation uuid, p_expected text) FROM service_role;
REVOKE ALL PRIVILEGES ON FUNCTION public.mlbb_recovery_finish(p_operation uuid, p_token uuid) FROM service_role;
REVOKE ALL PRIVILEGES ON FUNCTION public.mlbb_recovery_inspect() FROM service_role;
REVOKE ALL PRIVILEGES ON FUNCTION public.mlbb_recovery_mark(p_operation uuid, p_token uuid) FROM service_role;
REVOKE ALL PRIVILEGES ON FUNCTION public.mlbb_recovery_unlock(p_operation uuid, p_token uuid) FROM service_role;
REVOKE ALL PRIVILEGES ON FUNCTION public.mlbb_release_upload(p_member bigint, p_ticket uuid) FROM service_role;
REVOKE ALL PRIVILEGES ON FUNCTION public.mlbb_reserve_upload(p_member bigint, p_bytes bigint) FROM service_role;
REVOKE ALL PRIVILEGES ON FUNCTION public.mlbb_review_match(p_actor bigint, p_match uuid, p_decision text) FROM service_role;
REVOKE ALL PRIVILEGES ON FUNCTION public.mlbb_stale_uploads() FROM service_role;
REVOKE ALL PRIVILEGES ON FUNCTION public.mlbb_storage_measure() FROM service_role;
REVOKE ALL PRIVILEGES ON FUNCTION public.mlbb_upload_transition(p_member bigint, p_operation uuid, p_expected text, p_next text) FROM service_role;
REVOKE ALL PRIVILEGES ON FUNCTION public.mlbb_register_battle() FROM service_role;
-- DRAFT ONLY. Preserve effective service_role privileges from TEST LAB.
GRANT EXECUTE ON FUNCTION public.mlbb_archive_batch() TO service_role;
GRANT EXECUTE ON FUNCTION public.mlbb_begin_upload(p_member bigint, p_bytes bigint) TO service_role;
GRANT EXECUTE ON FUNCTION public.mlbb_cleanup_candidates() TO service_role;
GRANT EXECUTE ON FUNCTION public.mlbb_cleanup_confirm(p_match uuid) TO service_role;
GRANT EXECUTE ON FUNCTION public.mlbb_finalize_upload(p_member bigint, p_operation uuid, p_battle_id text, p_hero text, p_kills integer, p_deaths integer, p_assists integer, p_win boolean, p_mvp boolean, p_hash text) TO service_role;
GRANT EXECUTE ON FUNCTION public.mlbb_guardian_health_claim() TO service_role;
GRANT EXECUTE ON FUNCTION public.mlbb_guardian_health_finish(p_token uuid, p_revision bigint, p_level integer, p_paused boolean, p_measurement_ok boolean, p_success boolean) TO service_role;
GRANT EXECUTE ON FUNCTION public.mlbb_guardian_health_pending() TO service_role;
GRANT EXECUTE ON FUNCTION public.mlbb_guardian_refresh() TO service_role;
GRANT EXECUTE ON FUNCTION public.mlbb_late_file_candidates() TO service_role;
GRANT EXECUTE ON FUNCTION public.mlbb_lifetime_stats(p_member bigint) TO service_role;
GRANT EXECUTE ON FUNCTION public.mlbb_recovery_claim_expected(p_operation uuid, p_expected text) TO service_role;
GRANT EXECUTE ON FUNCTION public.mlbb_recovery_finish(p_operation uuid, p_token uuid) TO service_role;
GRANT EXECUTE ON FUNCTION public.mlbb_recovery_inspect() TO service_role;
GRANT EXECUTE ON FUNCTION public.mlbb_recovery_mark(p_operation uuid, p_token uuid) TO service_role;
GRANT EXECUTE ON FUNCTION public.mlbb_recovery_unlock(p_operation uuid, p_token uuid) TO service_role;
GRANT EXECUTE ON FUNCTION public.mlbb_release_upload(p_member bigint, p_ticket uuid) TO service_role;
GRANT EXECUTE ON FUNCTION public.mlbb_reserve_upload(p_member bigint, p_bytes bigint) TO service_role;
GRANT EXECUTE ON FUNCTION public.mlbb_review_match(p_actor bigint, p_match uuid, p_decision text) TO service_role;
GRANT EXECUTE ON FUNCTION public.mlbb_stale_uploads() TO service_role;
GRANT EXECUTE ON FUNCTION public.mlbb_storage_measure() TO service_role;
GRANT EXECUTE ON FUNCTION public.mlbb_upload_transition(p_member bigint, p_operation uuid, p_expected text, p_next text) TO service_role;
GRANT SELECT ON TABLE public.mlbb_award_ledger TO service_role;
GRANT SELECT ON TABLE public.mlbb_battle_registry TO service_role;
GRANT INSERT, SELECT ON TABLE public.mlbb_battles TO service_role;
GRANT SELECT ON TABLE public.mlbb_guardian_state TO service_role;
GRANT SELECT ON TABLE public.mlbb_monthly_archive TO service_role;
GRANT SELECT ON TABLE public.mlbb_review_config TO service_role;



-- Source: 06-initial-config
-- DRAFT ONLY. No test identities or runtime state.
-- Proposed budget: 500 MiB; confirm against production quota before deployment.
INSERT INTO public.mlbb_guardian_state (id,budget_bytes,paused,measured_at,notified_paused,notified_measurement_ok) VALUES (1,524288000,true,NULL,true,false);
INSERT INTO public.mlbb_review_config (id,officer_id) VALUES (1,NULL);
-- Set the real reviewer only after owner approval. Refresh guardian after storage setup.


-- Source: 10-rollout-gate
-- Draft: install before exposing any MLBB endpoint.

CREATE TABLE public.mlbb_rollout_control (
 id integer PRIMARY KEY CHECK (id = 1),
 mode text NOT NULL DEFAULT 'disabled' CHECK (mode IN ('disabled','alpha_only','enabled'))
);
ALTER TABLE public.mlbb_rollout_control ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.mlbb_rollout_control FROM PUBLIC, anon, authenticated, service_role;
GRANT SELECT ON public.mlbb_rollout_control TO service_role;
INSERT INTO public.mlbb_rollout_control(id,mode) VALUES (1,'disabled');

-- Owner-controlled SQL only. Never expose a public mutation endpoint.
-- Emergency stop: UPDATE public.mlbb_rollout_control SET mode='disabled' WHERE id=1;
-- All new user-facing endpoints must reject missing/invalid mode and enforce
-- alpha_only using the authenticated active member's database rank.
-- Recovery and cleanup workers must remain available while disabled.
-- This table alone does not enforce the gate; endpoint integration is required.


-- Source: 09-verification
-- DRAFT ONLY. Run after complete rehearsal; no mutations.
DO $$
DECLARE n integer;
BEGIN
 SELECT count(*) INTO n FROM pg_class c JOIN pg_namespace s ON s.oid=c.relnamespace WHERE (s.nspname||'.'||c.relname) IN ('private.mlbb_rate_events','private.mlbb_upload_operations','public.mlbb_award_ledger','public.mlbb_battle_registry','public.mlbb_battles','public.mlbb_guardian_state','public.mlbb_monthly_archive','public.mlbb_review_config','public.mlbb_upload_reservations') AND c.relkind='r' AND c.relrowsecurity;
 IF n<>9 THEN RAISE EXCEPTION 'Expected nine protected MLBB tables, found %',n; END IF;
 IF EXISTS (SELECT 1 FROM pg_class c JOIN pg_namespace s ON s.oid=c.relnamespace CROSS JOIN (VALUES ('anon'),('authenticated')) r(role_name) CROSS JOIN (VALUES ('SELECT'),('INSERT'),('UPDATE'),('DELETE'),('TRUNCATE'),('REFERENCES'),('TRIGGER')) v(priv) WHERE (s.nspname||'.'||c.relname) IN ('private.mlbb_rate_events','private.mlbb_upload_operations','public.mlbb_award_ledger','public.mlbb_battle_registry','public.mlbb_battles','public.mlbb_guardian_state','public.mlbb_monthly_archive','public.mlbb_review_config','public.mlbb_upload_reservations') AND c.relkind='r' AND has_table_privilege(r.role_name,c.oid,v.priv)) THEN RAISE EXCEPTION 'Unexpected client table privilege'; END IF;
 IF EXISTS (SELECT 1 FROM pg_proc p JOIN pg_namespace s ON s.oid=p.pronamespace WHERE s.nspname='public' AND p.proname IN ('mlbb_archive_batch','mlbb_begin_upload','mlbb_cleanup_candidates','mlbb_cleanup_confirm','mlbb_finalize_upload','mlbb_guardian_health_claim','mlbb_guardian_health_finish','mlbb_guardian_health_pending','mlbb_guardian_refresh','mlbb_late_file_candidates','mlbb_lifetime_stats','mlbb_recovery_claim_expected','mlbb_recovery_finish','mlbb_recovery_inspect','mlbb_recovery_mark','mlbb_recovery_unlock','mlbb_release_upload','mlbb_reserve_upload','mlbb_review_match','mlbb_stale_uploads','mlbb_storage_measure','mlbb_upload_transition','mlbb_register_battle') AND (has_function_privilege('anon',p.oid,'EXECUTE') OR has_function_privilege('authenticated',p.oid,'EXECUTE'))) THEN RAISE EXCEPTION 'Unexpected client function privilege'; END IF;
 IF NOT EXISTS (SELECT 1 FROM public.mlbb_guardian_state WHERE id=1 AND budget_bytes>0) THEN RAISE EXCEPTION 'Guardian configuration missing'; END IF;
 IF NOT EXISTS (SELECT 1 FROM pg_trigger t WHERE t.tgrelid='public.mlbb_battles'::regclass AND t.tgname='mlbb_register_battle' AND t.tgenabled IN ('O','A') AND NOT t.tgisinternal AND t.tgfoid='public.mlbb_register_battle()'::regprocedure) THEN RAISE EXCEPTION 'Registration trigger missing or disabled'; END IF;
 IF EXISTS (SELECT 1 FROM (VALUES ('private.mlbb_rate_events'),('private.mlbb_upload_operations'),('public.mlbb_award_ledger'),('public.mlbb_battle_registry'),('public.mlbb_battles'),('public.mlbb_guardian_state'),('public.mlbb_monthly_archive'),('public.mlbb_review_config'),('public.mlbb_upload_reservations')) AS t(name) CROSS JOIN (VALUES ('SELECT'),('INSERT'),('UPDATE'),('DELETE'),('TRUNCATE'),('REFERENCES'),('TRIGGER')) AS v(priv) WHERE has_table_privilege('service_role',t.name,v.priv) IS DISTINCT FROM ((v.priv='SELECT' AND t.name IN ('public.mlbb_award_ledger','public.mlbb_battle_registry','public.mlbb_battles','public.mlbb_guardian_state','public.mlbb_monthly_archive','public.mlbb_review_config')) OR (v.priv='INSERT' AND t.name='public.mlbb_battles'))) THEN RAISE EXCEPTION 'Unexpected service_role table grants'; END IF;
 IF EXISTS (SELECT 1 FROM (VALUES ('public.mlbb_archive_batch()',true),('public.mlbb_begin_upload(bigint,bigint)',true),('public.mlbb_cleanup_candidates()',true),('public.mlbb_cleanup_confirm(uuid)',true),('public.mlbb_finalize_upload(bigint,uuid,text,text,integer,integer,integer,boolean,boolean,text)',true),('public.mlbb_guardian_health_claim()',true),('public.mlbb_guardian_health_finish(uuid,bigint,integer,boolean,boolean,boolean)',true),('public.mlbb_guardian_health_pending()',true),('public.mlbb_guardian_refresh()',true),('public.mlbb_late_file_candidates()',true),('public.mlbb_lifetime_stats(bigint)',true),('public.mlbb_recovery_claim_expected(uuid,text)',true),('public.mlbb_recovery_finish(uuid,uuid)',true),('public.mlbb_recovery_inspect()',true),('public.mlbb_recovery_mark(uuid,uuid)',true),('public.mlbb_recovery_unlock(uuid,uuid)',true),('public.mlbb_release_upload(bigint,uuid)',true),('public.mlbb_reserve_upload(bigint,bigint)',true),('public.mlbb_review_match(bigint,uuid,text)',true),('public.mlbb_stale_uploads()',true),('public.mlbb_storage_measure()',true),('public.mlbb_upload_transition(bigint,uuid,text,text)',true),('public.mlbb_register_battle()',false)) AS f(signature,expected) WHERE to_regprocedure(f.signature) IS NULL OR has_function_privilege('service_role',to_regprocedure(f.signature),'EXECUTE') IS DISTINCT FROM f.expected) THEN RAISE EXCEPTION 'Missing function or unexpected service_role function grant'; END IF;
 IF EXISTS (SELECT 1 FROM (VALUES ('private.mlbb_upload_operations','mlbb_upload_operations_match_id_key'),('private.mlbb_upload_operations','mlbb_upload_operations_object_path_key'),('private.mlbb_upload_operations','mlbb_upload_operations_pkey'),('private.mlbb_upload_operations','mlbb_upload_operations_reservation_id_key'),('private.mlbb_upload_operations','mlbb_upload_operations_state_check'),('public.mlbb_award_ledger','mlbb_award_ledger_pkey'),('public.mlbb_award_ledger','mlbb_award_ledger_points_check'),('public.mlbb_battle_registry','mlbb_battle_registry_battle_id_check'),('public.mlbb_battle_registry','mlbb_battle_registry_evidence_sha256_check'),('public.mlbb_battle_registry','mlbb_battle_registry_member_id_battle_id_key'),('public.mlbb_battle_registry','mlbb_battle_registry_pkey'),('public.mlbb_battles','mlbb_battles_assists_check'),('public.mlbb_battles','mlbb_battles_battle_id_check'),('public.mlbb_battles','mlbb_battles_check'),('public.mlbb_battles','mlbb_battles_deaths_check'),('public.mlbb_battles','mlbb_battles_evidence_sha256_check'),('public.mlbb_battles','mlbb_battles_hero_check'),('public.mlbb_battles','mlbb_battles_kills_check'),('public.mlbb_battles','mlbb_battles_member_id_battle_id_key'),('public.mlbb_battles','mlbb_battles_pkey'),('public.mlbb_battles','mlbb_battles_status_check'),('public.mlbb_guardian_state','mlbb_guardian_state_budget_bytes_check'),('public.mlbb_guardian_state','mlbb_guardian_state_id_check'),('public.mlbb_guardian_state','mlbb_guardian_state_notified_level_check'),('public.mlbb_guardian_state','mlbb_guardian_state_pkey'),('public.mlbb_guardian_state','mlbb_guardian_state_used_bytes_check'),('public.mlbb_monthly_archive','mlbb_monthly_archive_assists_check'),('public.mlbb_monthly_archive','mlbb_monthly_archive_check'),('public.mlbb_monthly_archive','mlbb_monthly_archive_check1'),('public.mlbb_monthly_archive','mlbb_monthly_archive_deaths_check'),('public.mlbb_monthly_archive','mlbb_monthly_archive_games_check'),('public.mlbb_monthly_archive','mlbb_monthly_archive_kills_check'),('public.mlbb_monthly_archive','mlbb_monthly_archive_losses_check'),('public.mlbb_monthly_archive','mlbb_monthly_archive_pkey'),('public.mlbb_monthly_archive','mlbb_monthly_archive_wins_check'),('public.mlbb_review_config','mlbb_review_config_id_check'),('public.mlbb_review_config','mlbb_review_config_pkey'),('public.mlbb_upload_reservations','mlbb_upload_reservations_bytes_check'),('public.mlbb_upload_reservations','mlbb_upload_reservations_member_id_key'),('public.mlbb_upload_reservations','mlbb_upload_reservations_pkey'),('private.mlbb_upload_operations','mlbb_upload_operations_member_id_fkey'),('public.mlbb_award_ledger','mlbb_award_ledger_match_id_fkey'),('public.mlbb_battle_registry','mlbb_battle_registry_member_id_fkey'),('public.mlbb_battles','mlbb_battles_member_id_fkey'),('public.mlbb_battles','mlbb_battles_reviewer_id_fkey'),('public.mlbb_monthly_archive','mlbb_monthly_archive_member_id_fkey'),('public.mlbb_review_config','mlbb_review_config_officer_id_fkey'),('public.mlbb_upload_reservations','mlbb_upload_reservations_member_id_fkey')) AS e(tbl,nm) WHERE NOT EXISTS (SELECT 1 FROM pg_constraint c WHERE c.conrelid=to_regclass(e.tbl) AND c.conname=e.nm AND c.convalidated)) THEN RAISE EXCEPTION 'Missing or unvalidated release constraint'; END IF;
 IF EXISTS (SELECT 1 FROM (VALUES ('private.mlbb_rate_events','mlbb_rate_events_created_at_idx'),('private.mlbb_rate_events','mlbb_rate_events_member_id_created_at_idx'),('private.mlbb_upload_operations','mlbb_upload_operations_recovery_idx'),('public.mlbb_battle_registry','mlbb_registry_hash'),('public.mlbb_battles','mlbb_battles_evidence_idx'),('public.mlbb_battles','mlbb_battles_review_idx')) AS e(tbl,nm) WHERE NOT EXISTS (SELECT 1 FROM pg_index i JOIN pg_class c ON c.oid=i.indexrelid WHERE i.indrelid=to_regclass(e.tbl) AND c.relname=e.nm AND i.indisvalid AND i.indisready)) THEN RAISE EXCEPTION 'Missing or invalid release index'; END IF;
END $$;
-- Inspect runtime state without exposing credentials.
SELECT public.mlbb_storage_measure();
SELECT count(*) AS reservations FROM public.mlbb_upload_reservations;
SELECT count(*) AS unfinished FROM private.mlbb_upload_operations WHERE state NOT IN ('COMPLETED','FAILED');
-- Additional release gates: trigger installation, exact grants, storage policies,
-- real authenticated upload, recovery, archive, notification, backup and restore.

COMMIT;
