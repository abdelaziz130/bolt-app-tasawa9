/*
# Shoppable reels feed

1. New Tables
- `reels`: short vertical videos posted by a signed-in user, optionally tagged with one product.
  - `id` (uuid, primary key)
  - `uploader_id` (uuid, defaults to the signed-in user, references profiles)
  - `video_url` (text, public URL of the uploaded video)
  - `caption` (text, optional, max 280 characters)
  - `product_id` (uuid, optional product tag, cleared if the product is deleted)
  - `created_at` (timestamp)

2. New Storage
- `reels` bucket: public (feed videos are public content), 50 MB limit, mp4 / webm / quicktime only.
- Uploads are only allowed inside a folder named after the uploader's user id.

3. Security
- RLS enabled on `reels`.
- Anyone (including signed-out visitors) can read reels, because the feed is public.
- Only the signed-in uploader can insert, edit caption/product tag, or delete their own reels.
- Client cannot set `uploader_id`; the database fills it from the session and rejects forged values.
- Storage: uploads restricted to the owner's folder; no listing permission for the bucket.
*/

CREATE TABLE IF NOT EXISTS reels (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  uploader_id uuid NOT NULL DEFAULT auth.uid() REFERENCES profiles(id) ON DELETE CASCADE,
  video_url text NOT NULL,
  caption text CHECK (caption IS NULL OR char_length(caption) <= 280),
  product_id uuid REFERENCES products(id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS reels_created_at_idx ON reels (created_at DESC);
CREATE INDEX IF NOT EXISTS reels_uploader_id_idx ON reels (uploader_id);
CREATE INDEX IF NOT EXISTS reels_product_id_idx ON reels (product_id);

ALTER TABLE reels ENABLE ROW LEVEL SECURITY;

GRANT SELECT ON reels TO anon, authenticated;
GRANT INSERT (video_url, caption, product_id) ON reels TO authenticated;
GRANT UPDATE (caption, product_id) ON reels TO authenticated;
GRANT DELETE ON reels TO authenticated;

DROP POLICY IF EXISTS "reels_select_public" ON reels;
CREATE POLICY "reels_select_public" ON reels FOR SELECT
  TO anon, authenticated USING (true);

DROP POLICY IF EXISTS "reels_insert_own" ON reels;
CREATE POLICY "reels_insert_own" ON reels FOR INSERT
  TO authenticated WITH CHECK (uploader_id = auth.uid());

DROP POLICY IF EXISTS "reels_update_own" ON reels;
CREATE POLICY "reels_update_own" ON reels FOR UPDATE
  TO authenticated USING (uploader_id = auth.uid()) WITH CHECK (uploader_id = auth.uid());

DROP POLICY IF EXISTS "reels_delete_own" ON reels;
CREATE POLICY "reels_delete_own" ON reels FOR DELETE
  TO authenticated USING (uploader_id = auth.uid());

INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES ('reels', 'reels', true, 52428800, ARRAY['video/mp4', 'video/webm', 'video/quicktime'])
ON CONFLICT (id) DO UPDATE SET
  public = EXCLUDED.public,
  file_size_limit = EXCLUDED.file_size_limit,
  allowed_mime_types = EXCLUDED.allowed_mime_types;

DROP POLICY IF EXISTS "reels_storage_insert_own_folder" ON storage.objects;
CREATE POLICY "reels_storage_insert_own_folder" ON storage.objects FOR INSERT
  TO authenticated
  WITH CHECK (bucket_id = 'reels' AND (storage.foldername(name))[1] = auth.uid()::text);

DROP POLICY IF EXISTS "reels_storage_delete_own_folder" ON storage.objects;
CREATE POLICY "reels_storage_delete_own_folder" ON storage.objects FOR DELETE
  TO authenticated
  USING (bucket_id = 'reels' AND (storage.foldername(name))[1] = auth.uid()::text);
