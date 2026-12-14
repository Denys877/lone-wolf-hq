-- Bucket creation only; object operations must use Storage API.
insert into storage.buckets(id,name,public,file_size_limit,allowed_mime_types) values ('mlbb-evidence','mlbb-evidence',false,5242880,array['image/png','image/jpeg','image/webp']);
