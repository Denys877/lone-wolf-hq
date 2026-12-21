begin;
create function clan_empire.read_verified_wallet(p_provider text,p_subject text)
returns jsonb language sql stable security invoker set search_path='' as $$
 select jsonb_build_object('gold',coalesce(w.gold,0),'crystals',coalesce(w.crystals,0))
 from clan_empire.identities i join clan_empire.characters c on c.account_id=i.account_id
 left join clan_empire.wallets w on w.account_id=c.account_id
 where i.provider=p_provider and i.subject=p_subject
$$;
revoke all on function clan_empire.read_verified_wallet(text,text) from public,anon,authenticated,service_role,clan_empire_runtime,clan_empire_hunt_runtime;
commit;
