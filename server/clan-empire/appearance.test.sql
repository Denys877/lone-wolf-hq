\set ON_ERROR_STOP on
begin;
set local role service_role;
do $$
declare a uuid; b uuid; x jsonb; y jsonb;
begin
 a:=clan_empire.register_verified_identity('telegram','654321','Black Wolf','black');
 b:=clan_empire.register_verified_identity('telegram','654322','Silver Wolf','silver');
 x:=clan_empire.read_verified_character('telegram','654321');
 y:=clan_empire.read_verified_character('telegram','654322');
 if x->>'form' is distinct from 'black' or y->>'form' is distinct from 'silver' then raise exception 'wrong form'; end if;
 if (x-'form'-'gameId'-'nickname'-'energyAt'-'now') is distinct from (y-'form'-'gameId'-'nickname'-'energyAt'-'now') then raise exception 'unequal stats'; end if;
 if clan_empire.register_verified_identity('telegram','654322','Other','black') is distinct from b then raise exception 'duplicate account'; end if;
 if clan_empire.read_verified_character('telegram','654322')->>'form' is distinct from 'silver' then raise exception 'form overwritten'; end if;
 begin
  perform clan_empire.register_verified_identity('telegram','654323','Invalid','dragon');
  raise exception 'invalid form accepted';
 exception when invalid_parameter_value then null; end;
 if clan_empire.read_verified_character('telegram','654323') is not null then raise exception 'invalid form created account'; end if;
end $$;
rollback;
