DO $patch$
DECLARE r record; d text; updated text; n integer:=0;
BEGIN
 FOR r IN SELECT p.oid,n.nspname,p.proname FROM pg_proc p JOIN pg_namespace n ON n.oid=p.pronamespace WHERE (n.nspname,p.proname) IN (('public','mlbb_review_match'),('lw_internal','confirm_review_fangs'),('public','lw_fang_queue_server'),('public','mlbb_history_manual_review')) LOOP
 d:=pg_get_functiondef(r.oid); updated:=d;
 CASE r.proname
 WHEN 'mlbb_review_match' THEN
 updated:=replace(d,'m.rank not in (''ALPHA'',''ELITA'',''VÉTÉRAN'',''RECRUE'')','(m.rank not in (''ALPHA'',''ELITA'',''VÉTÉRAN'',''RECRUE'') and not (m.rank=''OFFICER'' and exists(select 1 from public.mlbb_review_config where id=1 and secretary_id=a.id)))');
 WHEN 'confirm_review_fangs' THEN
 updated:=replace(d,'recipient_rank NOT IN (''ALPHA'',''ELITA'',''VÉTÉRAN'',''RECRUE'')','(recipient_rank NOT IN (''ALPHA'',''ELITA'',''VÉTÉRAN'',''RECRUE'') AND NOT (recipient_rank=''OFFICER'' AND EXISTS(SELECT 1 FROM public.mlbb_review_config WHERE id=1 AND secretary_id=p_actor)))');
 WHEN 'lw_fang_queue_server' THEN
 updated:=replace(d,'m.rank IN (''ALPHA'',''ELITA'',''VÉTÉRAN'',''RECRUE'')','(m.rank IN (''ALPHA'',''ELITA'',''VÉTÉRAN'',''RECRUE'') OR (m.rank=''OFFICER'' AND EXISTS(SELECT 1 FROM public.mlbb_review_config WHERE id=1 AND secretary_id=p_actor)))');
 WHEN 'mlbb_history_manual_review' THEN
 updated:=replace(d,'ar<>''OFFICER''','(ar<>''OFFICER'' OR exists(select 1 from public.mlbb_review_config where id=1 and secretary_id=p_reviewer))');
 END CASE;
 IF updated=d THEN RAISE EXCEPTION 'missing patch anchor %',r.proname; END IF;
 EXECUTE updated; n:=n+1;
 END LOOP;
 IF n<3 OR n>4 THEN RAISE EXCEPTION 'unexpected function count %',n; END IF;
END $patch$;