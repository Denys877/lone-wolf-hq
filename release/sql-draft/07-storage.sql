-- DRAFT ONLY. Create the bucket via Supabase Storage API or dashboard before running this verification.
-- Bucket ID/name: mlbb-evidence; private; file size limit 5242880 bytes;
-- allowed MIME types: image/png, image/jpeg, image/webp.
-- Do not create or delete storage objects via SQL.
DO $$ BEGIN
 IF NOT EXISTS (SELECT 1 FROM storage.buckets WHERE id='mlbb-evidence' AND public=false AND file_size_limit=5242880 AND allowed_mime_types @> ARRAY['image/png','image/jpeg','image/webp']::text[] AND cardinality(allowed_mime_types)=3) THEN
 RAISE EXCEPTION 'Private evidence bucket missing or misconfigured';
 END IF;
END $$;
-- Review storage.objects policies separately; do not allow direct client access to evidence.
