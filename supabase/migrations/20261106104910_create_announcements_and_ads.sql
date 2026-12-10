/*
# Create Announcements and Ads tables

1. New Tables
- `announcements`: admin-published messages targeted at specific user roles. Columns: id, message (text), target_audience (text: 'all' | 'merchants' | 'customers'), is_active (boolean), created_at.
- `ads`: promotional banner images with a target URL. Columns: id, title (text), image_url (text), target_url (text), placement (text: 'home' | 'reels' | 'both'), is_active (boolean), created_at.

2. Security
- `announcements`: public SELECT (so anon + authenticated can read active announcements for banner display), admin-only INSERT/UPDATE/DELETE via is_super_admin() RLS.
- `ads`: public SELECT (so anon + authenticated can read active ads for rendering), admin-only INSERT/UPDATE/DELETE via is_super_admin() RLS.
- Grants: SELECT to anon + authenticated on both tables; all CRUD to authenticated (RLS restricts writes to super_admin).

3. Notes
- Announcements are displayed as dismissible banners in the storefront. The frontend filters by target_audience matching the current user's role.
- Ads are rendered in the home feed and at the top of the reels section based on their placement field.
- Both tables use gen_random_uuid() for ids, so no sequence grants needed.
*/

CREATE TABLE IF NOT EXISTS public.announcements (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  message TEXT NOT NULL,
  target_audience TEXT NOT NULL DEFAULT 'all' CHECK (target_audience IN ('all', 'merchants', 'customers')),
  is_active BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.ads (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  title TEXT NOT NULL,
  image_url TEXT NOT NULL,
  target_url TEXT NOT NULL,
  placement TEXT NOT NULL DEFAULT 'home' CHECK (placement IN ('home', 'reels', 'both')),
  is_active BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

ALTER TABLE public.announcements ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.ads ENABLE ROW LEVEL SECURITY;

-- Announcements: public read, admin write
GRANT SELECT ON public.announcements TO anon, authenticated;
GRANT INSERT, UPDATE, DELETE ON public.announcements TO authenticated;

DROP POLICY IF EXISTS "announcements_select_public" ON public.announcements;
CREATE POLICY "announcements_select_public"
ON public.announcements FOR SELECT
TO anon, authenticated USING (true);

DROP POLICY IF EXISTS "announcements_insert_admin" ON public.announcements;
CREATE POLICY "announcements_insert_admin"
ON public.announcements FOR INSERT
TO authenticated WITH CHECK (public.is_super_admin());

DROP POLICY IF EXISTS "announcements_update_admin" ON public.announcements;
CREATE POLICY "announcements_update_admin"
ON public.announcements FOR UPDATE
TO authenticated USING (public.is_super_admin()) WITH CHECK (public.is_super_admin());

DROP POLICY IF EXISTS "announcements_delete_admin" ON public.announcements;
CREATE POLICY "announcements_delete_admin"
ON public.announcements FOR DELETE
TO authenticated USING (public.is_super_admin());

-- Ads: public read, admin write
GRANT SELECT ON public.ads TO anon, authenticated;
GRANT INSERT, UPDATE, DELETE ON public.ads TO authenticated;

DROP POLICY IF EXISTS "ads_select_public" ON public.ads;
CREATE POLICY "ads_select_public"
ON public.ads FOR SELECT
TO anon, authenticated USING (true);

DROP POLICY IF EXISTS "ads_insert_admin" ON public.ads;
CREATE POLICY "ads_insert_admin"
ON public.ads FOR INSERT
TO authenticated WITH CHECK (public.is_super_admin());

DROP POLICY IF EXISTS "ads_update_admin" ON public.ads;
CREATE POLICY "ads_update_admin"
ON public.ads FOR UPDATE
TO authenticated USING (public.is_super_admin()) WITH CHECK (public.is_super_admin());

DROP POLICY IF EXISTS "ads_delete_admin" ON public.ads;
CREATE POLICY "ads_delete_admin"
ON public.ads FOR DELETE
TO authenticated USING (public.is_super_admin());
