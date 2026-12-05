insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('admin-avatars', 'admin-avatars', false, 524288, array['image/webp'])
on conflict (id) do update set
  public = false,
  file_size_limit = excluded.file_size_limit,
  allowed_mime_types = excluded.allowed_mime_types;

-- Keep this bucket server-only even if a permissive policy exists for other media.
create policy admin_avatars_server_only on storage.objects
as restrictive for all to anon, authenticated
using (bucket_id <> 'admin-avatars')
with check (bucket_id <> 'admin-avatars');
