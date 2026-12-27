-- Apply once as the table owner on the isolated Render alpha database,
-- after render-alpha-wilds.sql.
-- A hero may take another name or look. No table and no row changes here: one
-- function lets a player's own transaction change these two columns only.
begin;
set local lock_timeout='5s';
do $$ begin
 if to_regprocedure('clan_empire.read_wild_state_v1(text,text)') is null
 then raise exception 'wilds migration required'; end if;
end $$;

-- False when nothing would change, so that nobody pays for the same name.
create function clan_empire.change_hero_v1(p_account uuid,p_nickname text,p_form text)
returns boolean language plpgsql volatile security definer set search_path='' as $$
begin
 if p_account is null or p_account::text is distinct from pg_catalog.current_setting('clan_empire.alpha_account',true)
 then raise exception 'account_scope_denied' using errcode='42501'; end if;
 if (p_nickname is null)=(p_form is null) then raise exception 'one_change_expected' using errcode='22023'; end if;
 update clan_empire.characters c set nickname=coalesce(p_nickname,c.nickname),form=coalesce(p_form,c.form)
  where c.account_id=p_account and (c.nickname is distinct from coalesce(p_nickname,c.nickname) or c.form is distinct from coalesce(p_form,c.form));
 return found;
end $$;
revoke all on function clan_empire.change_hero_v1(uuid,text,text) from public;
grant execute on function clan_empire.change_hero_v1(uuid,text,text) to render_alpha_hunt;
commit;
