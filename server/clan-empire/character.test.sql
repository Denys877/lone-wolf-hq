\set ON_ERROR_STOP on
begin;
set local role service_role;
do $$
declare a uuid; p jsonb; w text:='dddddddd-dddd-4ddd-8ddd-dddddddddddd';
begin
  if clan_empire.read_verified_character('telegram','444111') is not null then raise exception 'unknown identity returned data'; end if;
  a:=clan_empire.register_verified_identity('telegram','444111','Snapshot Wolf');
  p:=clan_empire.read_verified_character('telegram','444111');
  if p is null or p->>'nickname'<>'Snapshot Wolf' or (p->>'energy')::int<>100 or (p->>'totalXp')::int<>0 or p->'rules'->>'regenMs'<>'300000' then raise exception 'invalid snapshot'; end if;
  if p ? 'accountId' or p ? 'subject' or p->>'gameId'=a::text then raise exception 'private identity exposed'; end if;
  perform clan_empire.link_verified_identities('444111',w);
  if clan_empire.read_verified_character('web',w)->>'gameId'<>p->>'gameId' then raise exception 'linked snapshot differs'; end if;
  perform clan_empire.register_verified_identity('telegram','444112','Other Wolf');
  if clan_empire.read_verified_character('telegram','444112')->>'gameId'=p->>'gameId' then raise exception 'wrong character'; end if;
end $$;
reset role;
do $$ begin
  if has_function_privilege('anon','clan_empire.read_verified_character(text,text)','EXECUTE') or has_function_privilege('authenticated','clan_empire.read_verified_character(text,text)','EXECUTE') then raise exception 'public read allowed'; end if;
end $$;
rollback;
