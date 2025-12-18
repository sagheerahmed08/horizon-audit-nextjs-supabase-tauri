-- Add DELETE policy for sop-files storage bucket
-- This allows authenticated users to delete files from the sop-files bucket

CREATE POLICY "Allow authenticated users to delete SOP files"
ON storage.objects
FOR DELETE
TO authenticated
USING (bucket_id = 'sop-files');

-- If you want to restrict deletion to only founders and staff, use this instead:
-- CREATE POLICY "Allow founders and staff to delete SOP files"
-- ON storage.objects
-- FOR DELETE
-- TO authenticated
-- USING (
--   bucket_id = 'sop-files' AND
--   (SELECT role FROM public.users WHERE id = auth.uid()) IN ('founder', 'staff')
-- );
