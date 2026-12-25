-- HQ production. Changes functions only; no member, point or history row is touched.
-- Lockdown and personal blocks now also cover the Telegram bot, not only the Mini App.
-- A five-match report cannot grant more than 500 PTS.
-- Aborts without any change if a function differs from the reviewed version.
create function public.hq_assert_open(p_actor_id bigint) returns void
 language plpgsql stable security definer set search_path='' as $$
begin
 if not exists(select 1 from public.fortress_state where id=1 and locked is false) then
  raise exception 'Access denied: HQ lockdown';
 end if;
 if exists(select 1 from public."Members" m join public.fortress_blocks b on b.member_id=m.id
  where m.telegram_id=p_actor_id and m.rank<>'ALPHA' and b.until_at>now()) then
  raise exception 'Access denied: temporarily blocked';
 end if;
end $$;
revoke all on function public.hq_assert_open(bigint) from public,anon,authenticated,service_role;
do $guard$
declare c record; src text; def text; changed text;
begin
 for c in select * from (values
  ('public.process_points_update(bigint,bigint,bigint,integer,text)','67cb9729bfe38ef5556f9a2ac6f53c8b','BEGIN','BEGIN PERFORM public.hq_assert_open(p_actor_id);'),
  ('public.process_admin_update(bigint,bigint,text,bigint,text,bigint)','76476286ccf59a52da674b12240506f8','BEGIN','BEGIN PERFORM public.hq_assert_open(p_actor_id);'),
  ('public.award_command(bigint,uuid,jsonb)','7a7263db8423761153481687e9316526','begin select name','begin perform public.hq_assert_open(p_actor_id); select name'),
  ('public.mlbb_compact_manual_review(uuid,bigint,boolean,integer)','c3c933d458d18123455376d8c5e95297','p_points<0 then','p_points<0 or p_points>500 then')
 ) v(sig,digest,old,new) loop
  select prosrc,pg_get_functiondef(oid) into strict src,def from pg_catalog.pg_proc where oid=c.sig::regprocedure;
  if md5(replace(src,chr(13),''))<>c.digest then raise exception 'definition changed: %',c.sig; end if;
  if (length(def)-length(replace(def,c.old,'')))/length(c.old)<>1 then raise exception 'ambiguous edit: %',c.sig; end if;
  changed:=replace(def,c.old,c.new);
  execute changed;
 end loop;
end $guard$;
