/*
# Create ads storage bucket

1. Storage
- Creates a public bucket 'ads' for uploading promotional banner images.
- Allows public read access to ad images.
- Allows authenticated users to upload ad images (RLS on storage.objects restricts writes to super_admin via is_super_admin).

2. Notes
- The bucket is public so banner images load for all visitors without authentication.
*/

INSERT INTO storage.buckets (id, name, public)
VALUES ('ads', 'ads', true)
ON CONFLICT (id) DO NOTHING;

DROP POLICY IF EXISTS "ads_bucket_public_read" ON storage.objects;
CREATE POLICY "ads_bucket_public_read"
ON storage.objects FOR SELECT
TO anon, authenticated
USING (bucket_id = 'ads');

DROP POLICY IF EXISTS "ads_bucket_admin_upload" ON storage.objects;
CREATE POLICY "ads_bucket_admin_upload"
ON storage.objects FOR INSERT
TO authenticated
WITH CHECK (bucket_id = 'ads' AND public.is_super_admin());

DROP POLICY IF EXISTS "ads_bucket_admin_delete" ON storage.objects;
CREATE POLICY "ads_bucket_admin_delete"
ON storage.objects FOR DELETE
TO authenticated
USING (bucket_id = 'ads' AND public.is_super_admin());
