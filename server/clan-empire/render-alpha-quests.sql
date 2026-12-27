-- Apply once as the table owner on the isolated Render alpha database,
-- after render-alpha-looks.sql.
-- The notes of the camp board pay gold and experience, once per quest and
-- period. No table and no row changes here. The earlier claim_quest function
-- also pays crystals; it stays closed to every game role.
begin;
set local lock_timeout='5s';
do $$ begin
 if to_regclass('clan_empire.quest_claims') is null or to_regprocedure('clan_empire.quest_counts(uuid,timestamptz,timestamptz)') is null
 then raise exception 'quest tables required'; end if;
end $$;

create function clan_empire.claim_quest_v1(p_account uuid,p_quest text)
returns jsonb language plpgsql volatile security definer set search_path='' as $$
declare
 v_now timestamptz; v_start timestamptz; v_end timestamptz;
 v_target integer; v_gold bigint; v_xp bigint; v_metric text; v_reward jsonb; v_ms bigint;
begin
 if p_account is null or p_account::text is distinct from pg_catalog.current_setting('clan_empire.alpha_account',true)
 then raise exception 'account_scope_denied' using errcode='42501'; end if;
 case p_quest
  when 'daily_hunts' then v_target:=3; v_gold:=15; v_xp:=30; v_metric:='hunts';
  when 'daily_wins' then v_target:=2; v_gold:=20; v_xp:=40; v_metric:='wins';
  when 'weekly_hunts' then v_target:=20; v_gold:=100; v_xp:=150; v_metric:='hunts';
  when 'weekly_wins' then v_target:=15; v_gold:=150; v_xp:=200; v_metric:='wins';
  else raise exception 'unknown_quest';
 end case;
 -- Serialize with hunts and with the other device of the same player.
 perform 1 from clan_empire.characters where account_id=p_account for update;
 if not found then raise exception 'unknown_character'; end if;
 v_now:=pg_catalog.clock_timestamp();
 if p_quest like 'daily%' then
  v_start:=pg_catalog.date_trunc('day',v_now at time zone 'UTC') at time zone 'UTC'; v_end:=v_start+interval '24 hours';
 else
  v_start:=pg_catalog.date_trunc('week',v_now at time zone 'UTC') at time zone 'UTC'; v_end:=v_start+interval '168 hours';
 end if;
 v_ms:=(extract(epoch from v_start)*1000)::bigint;
 select q.reward into v_reward from clan_empire.quest_claims q where q.account_id=p_account and q.quest_id=p_quest and q.period_start=v_start;
 if found then return pg_catalog.jsonb_build_object('alreadyClaimed',true,'reward',v_reward,'startMs',v_ms); end if;
 if (clan_empire.quest_counts(p_account,v_start,v_end)->>v_metric)::bigint<v_target then raise exception 'quest_incomplete'; end if;
 v_reward:=pg_catalog.jsonb_build_object('gold',v_gold,'crystals',0,'xp',v_xp);
 insert into clan_empire.quest_claims(account_id,quest_id,period_start,reward) values(p_account,p_quest,v_start,v_reward);
 perform clan_empire.apply_wallet_event(p_account,'quest:'||p_quest||':'||v_ms::text,v_gold,0);
 update clan_empire.characters set total_xp=total_xp+v_xp where account_id=p_account;
 return pg_catalog.jsonb_build_object('alreadyClaimed',false,'reward',v_reward,'startMs',v_ms);
end $$;
revoke all on function clan_empire.claim_quest_v1(uuid,text) from public;
grant execute on function clan_empire.claim_quest_v1(uuid,text) to render_alpha_training;
commit;
