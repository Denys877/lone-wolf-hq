-- Review draft only; apply after quests and wallet mutation in disposable CI.
begin;
create function clan_empire.claim_quest(p_account uuid,p_quest text)
returns jsonb language plpgsql security invoker set search_path='' as $$
declare
 t timestamptz; s timestamptz; e timestamptz;
 target integer; g bigint; c bigint; xp bigint; metric text;
 counts jsonb; reward jsonb; prior jsonb; k text;
begin
 -- Serialize with hunt and other character mutations.
 perform 1 from clan_empire.characters where account_id=p_account for update;
 if not found then raise exception 'unknown_character'; end if;
 t:=clock_timestamp();
 case p_quest
 when 'daily_hunts' then target:=3; g:=15; c:=0; xp:=30; metric:='hunts';
 when 'daily_wins' then target:=2; g:=20; c:=0; xp:=40; metric:='wins';
 when 'weekly_hunts' then target:=20; g:=100; c:=1; xp:=150; metric:='hunts';
 when 'weekly_wins' then target:=15; g:=150; c:=2; xp:=200; metric:='wins';
 else raise exception 'unknown_quest';
 end case;
 if p_quest like 'daily_%' then
 s:=date_trunc('day',t at time zone 'UTC') at time zone 'UTC'; e:=s+interval '24 hours';
 else
 s:=date_trunc('week',t at time zone 'UTC') at time zone 'UTC'; e:=s+interval '168 hours';
 end if;
 select q.reward into prior from clan_empire.quest_claims q where q.account_id=p_account and q.quest_id=p_quest and q.period_start=s;
 if found then return jsonb_build_object('alreadyClaimed',true,'reward',prior); end if;
 counts:=clan_empire.quest_counts(p_account,s,e);
 if (counts->>metric)::bigint<target then raise exception 'quest_incomplete'; end if;
 reward:=jsonb_build_object('gold',g,'crystals',c,'xp',xp);
 k:='quest:'||p_quest||':'||(extract(epoch from s)*1000)::bigint::text;
 insert into clan_empire.quest_claims(account_id,quest_id,period_start,reward) values(p_account,p_quest,s,reward);
 perform clan_empire.apply_wallet_event(p_account,k,g,c);
 update clan_empire.characters set total_xp=total_xp+xp where account_id=p_account;
 return jsonb_build_object('alreadyClaimed',false,'reward',reward);
end $$;
revoke all on function clan_empire.claim_quest(uuid,text) from public,anon,authenticated,service_role,clan_empire_runtime,clan_empire_hunt_runtime;
commit;
