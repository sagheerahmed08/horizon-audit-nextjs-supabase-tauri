-- Sync SOP storage policies to work with custom authentication
-- Since the app uses custom auth (not Supabase Auth), we use anon policies
-- The bucket is public, so this allows all operations

-- Drop existing policies to avoid conflicts
drop policy if exists "Allow authenticated uploads to sop-files" on storage.objects;
drop policy if exists "Allow authenticated reads from sop-files" on storage.objects;
drop policy if exists "Allow public reads from sop-files" on storage.objects;
drop policy if exists "Allow authenticated deletes from sop-files" on storage.objects;
drop policy if exists "Allow authenticated updates to sop-files" on storage.objects;

-- Create policies for anonymous access (works with custom auth)
-- INSERT policies
create policy "Allow anon uploads to sop-files"
  on storage.objects for insert to anon
  with check (bucket_id = 'sop-files');

create policy "Allow authenticated uploads to sop-files"
  on storage.objects for insert to authenticated
  with check (bucket_id = 'sop-files');

-- SELECT policies  
create policy "Allow anon reads from sop-files"
  on storage.objects for select to anon
  using (bucket_id = 'sop-files');

create policy "Allow authenticated reads from sop-files"
  on storage.objects for select to authenticated
  using (bucket_id = 'sop-files');

-- DELETE policies
create policy "Allow anon deletes from sop-files"
  on storage.objects for delete to anon
  using (bucket_id = 'sop-files');

create policy "Allow authenticated deletes from sop-files"
  on storage.objects for delete to authenticated
  using (bucket_id = 'sop-files');

-- UPDATE policies
create policy "Allow anon updates to sop-files"
  on storage.objects for update to anon
  using (bucket_id = 'sop-files');

create policy "Allow authenticated updates to sop-files"
  on storage.objects for update to authenticated
  using (bucket_id = 'sop-files');

