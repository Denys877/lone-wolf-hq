-- Restores the exact previous functions.
begin;
do $undo$
declare c record; def text;
begin
 for c in select * from (values
  ('public.process_points_update(bigint,bigint,bigint,integer,text)','67cb9729bfe38ef5556f9a2ac6f53c8b','BEGIN PERFORM public.hq_assert_open(p_actor_id);','BEGIN'),
  ('public.process_admin_update(bigint,bigint,text,bigint,text,bigint)','76476286ccf59a52da674b12240506f8','BEGIN PERFORM public.hq_assert_open(p_actor_id);','BEGIN'),
  ('public.award_command(bigint,uuid,jsonb)','7a7263db8423761153481687e9316526','begin perform public.hq_assert_open(p_actor_id); select name','begin select name'),
  ('public.mlbb_compact_manual_review(uuid,bigint,boolean,integer)','c3c933d458d18123455376d8c5e95297','p_points<0 or p_points>500 then','p_points<0 then')
 ) v(sig,digest,new,old) loop
  def:=pg_get_functiondef(c.sig::regprocedure);
  execute replace(def,c.new,c.old);
  if (select md5(replace(prosrc,chr(13),'')) from pg_catalog.pg_proc where oid=c.sig::regprocedure)<>c.digest then raise exception 'unexpected definition: %',c.sig; end if;
 end loop;
end $undo$;
drop function public.hq_assert_open(bigint);
commit;
