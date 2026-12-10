-- Add platform_settings table for dynamic contact info
CREATE TABLE IF NOT EXISTS public.platform_settings (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    whatsapp_number TEXT NOT NULL DEFAULT '+213555000000',
    contact_email TEXT NOT NULL DEFAULT 'contact@tasawa9.dz',
    platform_name TEXT NOT NULL DEFAULT 'تسوق | Tasawa9',
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Add complaints table for fraud/dispute center
CREATE TABLE IF NOT EXISTS public.complaints (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    complainant_id UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
    store_id UUID REFERENCES public.stores(id) ON DELETE CASCADE,
    subject TEXT NOT NULL,
    description TEXT NOT NULL,
    status TEXT NOT NULL DEFAULT 'open' CHECK (status IN ('open', 'reviewing', 'resolved', 'dismissed')),
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Add cover_url and return_policy to stores
ALTER TABLE public.stores ADD COLUMN IF NOT EXISTS cover_url TEXT;
ALTER TABLE public.stores ADD COLUMN IF NOT EXISTS return_policy TEXT;

-- RLS on new tables
ALTER TABLE public.platform_settings ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.complaints ENABLE ROW LEVEL SECURITY;

-- platform_settings: public read, admin update
DROP POLICY IF EXISTS "platform_settings_select_public" ON public.platform_settings;
CREATE POLICY "platform_settings_select_public"
ON public.platform_settings FOR SELECT
TO anon, authenticated USING (true);

DROP POLICY IF EXISTS "platform_settings_update_admin" ON public.platform_settings;
CREATE POLICY "platform_settings_update_admin"
ON public.platform_settings FOR UPDATE
TO authenticated USING (public.is_super_admin());

-- complaints: authenticated can insert, admin can read/delete
DROP POLICY IF EXISTS "complaints_insert_auth" ON public.complaints;
CREATE POLICY "complaints_insert_auth"
ON public.complaints FOR INSERT
TO authenticated WITH CHECK (true);

DROP POLICY IF EXISTS "complaints_select_admin" ON public.complaints;
CREATE POLICY "complaints_select_admin"
ON public.complaints FOR SELECT
TO authenticated USING (public.is_super_admin());

DROP POLICY IF EXISTS "complaints_delete_admin" ON public.complaints;
CREATE POLICY "complaints_delete_admin"
ON public.complaints FOR DELETE
TO authenticated USING (public.is_super_admin());

DROP POLICY IF EXISTS "complaints_update_admin" ON public.complaints;
CREATE POLICY "complaints_update_admin"
ON public.complaints FOR UPDATE
TO authenticated USING (public.is_super_admin());

-- Seed default platform settings
INSERT INTO public.platform_settings (whatsapp_number, contact_email, platform_name)
VALUES ('+213555000000', 'contact@tasawa9.dz', 'تسوق | Tasawa9')
ON CONFLICT DO NOTHING;