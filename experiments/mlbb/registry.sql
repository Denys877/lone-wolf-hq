begin;
create table public.mlbb_battle_registry (
 id uuid primary key,
 member_id bigint not null references public."Members"(id),
 battle_id text not null check(battle_id ~ '^[0-9]{1,30}$'),
 evidence_sha256 text check(evidence_sha256 ~ '^[0-9a-f]{64}$'),
 unique(member_id,battle_id)
);
create unique index mlbb_registry_hash on public.mlbb_battle_registry(member_id,evidence_sha256) where evidence_sha256 is not null;
alter table public.mlbb_battle_registry enable row level security;
revoke all on public.mlbb_battle_registry from public,anon,authenticated,service_role;
grant select on public.mlbb_battle_registry to service_role;
lock table public.mlbb_battles in access exclusive mode;
insert into public.mlbb_battle_registry select id,member_id,battle_id,evidence_sha256 from public.mlbb_battles;
create function public.mlbb_register_battle() returns trigger language plpgsql security definer set search_path='' as $fn$
begin
 insert into public.mlbb_battle_registry(id,member_id,battle_id,evidence_sha256) values(new.id,new.member_id,new.battle_id,new.evidence_sha256);
 return new;
end $fn$;
revoke all on function public.mlbb_register_battle() from public,anon,authenticated,service_role;
create trigger mlbb_register_battle before insert on public.mlbb_battles for each row execute function public.mlbb_register_battle();
alter table public.mlbb_award_ledger drop constraint mlbb_award_ledger_match_id_fkey, add constraint mlbb_award_ledger_match_id_fkey foreign key(match_id) references public.mlbb_battle_registry(id);
alter table public.mlbb_battles add column evidence_deleted_at timestamptz;
commit;