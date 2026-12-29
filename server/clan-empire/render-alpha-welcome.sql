-- Old survey answers reserved both gifts without crediting the wallet.
-- Repair those rows lazily, under the same lock as the normal gift claim.
begin;
alter table clan_empire.referral_answers add column gifts_opened_at timestamptz;
alter function clan_empire.claim_referral_v1(uuid,text,integer) rename to claim_recorded_referral_v1;
revoke all on function clan_empire.claim_recorded_referral_v1(uuid,text,integer) from public,render_alpha_hunt;
create function clan_empire.claim_referral_v1(p_account uuid,p_key text,p_level integer)
returns jsonb language plpgsql volatile security definer set search_path='' as $$
begin
 if p_account is null or p_account::text is distinct from pg_catalog.current_setting('clan_empire.alpha_account',true)
 then raise exception 'account_scope_denied' using errcode='42501'; end if;
 if p_key is null and p_level in (1,5) then
  update clan_empire.referral_answers a set gifts_opened_at=pg_catalog.clock_timestamp()
   where a.account_id=p_account and a.gifts_opened_at is null
   and exists(select 1 from clan_empire.identities i join clan_empire.referrals f on f.subject=i.subject
    where i.provider='telegram' and i.account_id=p_account and f.gift1_at is not null and f.gift5_at is not null);
  if found then
   update clan_empire.referrals f set gift1_at=null,gift5_at=null
    from clan_empire.identities i where i.provider='telegram' and i.account_id=p_account and i.subject=f.subject;
  end if;
 end if;
 return clan_empire.claim_recorded_referral_v1(p_account,p_key,p_level);
end $$;
revoke all on function clan_empire.claim_referral_v1(uuid,text,integer) from public;
grant execute on function clan_empire.claim_referral_v1(uuid,text,integer) to render_alpha_hunt;

-- A hint for the authenticated snapshot only. The claim checks eligibility again.
create or replace function clan_empire.read_lair_state_v1(p_token_hash text,p_subject text)
returns jsonb language sql stable security definer set search_path='' as $$
 select case when c.lair_state is null then '{}'::jsonb
  when f.subject is not null and (f.gift1_at is null or
    (f.gift5_at is null and clan_empire.reached_level_v1(c.account_id,5)) or
    (a.account_id is not null and a.gifts_opened_at is null))
   then c.lair_state || '{"welcomeDue":true}'::jsonb
  else c.lair_state end
 from clan_empire.telegram_sessions s
 join clan_empire.identities i on i.provider='telegram' and i.subject=s.subject
 join clan_empire.characters c on c.account_id=i.account_id
 left join clan_empire.referrals f on f.subject=i.subject
 left join clan_empire.referral_answers a on a.account_id=c.account_id
 where s.token_hash=p_token_hash and s.subject=p_subject
  and s.revoked_at is null and s.expires_at>pg_catalog.clock_timestamp();
$$;
commit;
