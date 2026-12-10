/*
# Multi-Vendor Marketplace Schema

## Overview
Transforms the database from single-store to a multi-vendor SaaS marketplace
with KYC merchant verification (RedotPay-style) and super admin control.

## New Tables
1. profiles — extends auth.users with phone, full_name, KYC status, role
2. stores — merchant stores with owner_id FK to profiles
3. categories — global marketplace categories
4. products — merchant products linked to stores
5. orders — customer orders linked to stores
6. order_items — line items for each order
7. delivery_fees — per-wilaya home/desk delivery fees (69 wilayas)

## Security
- RLS enabled on profiles, stores, products, orders, order_items
- is_super_admin() SECURITY DEFINER function for admin checks
- Public can read active stores/products and create orders
- Only verified merchants (kyc_status='approved') can create stores/products
- Store owners manage their own orders/products
- Super admin has full access to everything

## Notes
1. Storage buckets: kyc-documents (private), marketplace-media (public)
2. user_role enum: customer, merchant, super_admin
3. kyc_status enum: unsubmitted, pending, approved, rejected
4. Orders are public-write (anyone can checkout), store-scoped read
*/

-- 1. EXTENSIONS
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- 2. STORAGE BUCKETS
INSERT INTO storage.buckets (id, name, public) 
VALUES ('kyc-documents', 'kyc-documents', false)
ON CONFLICT (id) DO NOTHING;

INSERT INTO storage.buckets (id, name, public) 
VALUES ('marketplace-media', 'marketplace-media', true)
ON CONFLICT (id) DO NOTHING;

-- 3. ENUMS
DO $$ BEGIN
  CREATE TYPE user_role AS ENUM ('customer', 'merchant', 'super_admin');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  CREATE TYPE kyc_status_enum AS ENUM ('unsubmitted', 'pending', 'approved', 'rejected');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

-- 4. PROFILES TABLE
CREATE TABLE IF NOT EXISTS public.profiles (
    id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
    email TEXT,
    phone TEXT NOT NULL DEFAULT '',
    full_name TEXT NOT NULL DEFAULT '',
    date_of_birth DATE,
    national_id_number TEXT,
    role user_role NOT NULL DEFAULT 'customer',
    kyc_status kyc_status_enum NOT NULL DEFAULT 'unsubmitted',
    id_card_front_url TEXT,
    id_card_back_url TEXT,
    selfie_url TEXT,
    kyc_rejection_reason TEXT,
    is_suspended BOOLEAN NOT NULL DEFAULT false,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- 5. STORES TABLE
CREATE TABLE IF NOT EXISTS public.stores (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    owner_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
    name TEXT NOT NULL,
    slug TEXT NOT NULL UNIQUE,
    description TEXT,
    logo_url TEXT,
    wilaya TEXT NOT NULL DEFAULT '',
    commune TEXT NOT NULL DEFAULT '',
    is_active BOOLEAN NOT NULL DEFAULT true,
    theme_color TEXT DEFAULT '#10b981',
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- 6. CATEGORIES TABLE (global marketplace categories)
CREATE TABLE IF NOT EXISTS public.categories (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name TEXT NOT NULL,
    slug TEXT NOT NULL UNIQUE,
    image_url TEXT,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 7. PRODUCTS TABLE
CREATE TABLE IF NOT EXISTS public.products (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    store_id UUID NOT NULL REFERENCES public.stores(id) ON DELETE CASCADE,
    category_id UUID REFERENCES public.categories(id) ON DELETE SET NULL,
    title TEXT NOT NULL,
    description TEXT,
    price NUMERIC(12, 2) NOT NULL DEFAULT 0 CHECK (price >= 0),
    old_price NUMERIC(12, 2),
    stock INTEGER NOT NULL DEFAULT 0 CHECK (stock >= 0),
    images TEXT[] DEFAULT ARRAY[]::TEXT[],
    is_free_shipping BOOLEAN NOT NULL DEFAULT false,
    is_featured BOOLEAN NOT NULL DEFAULT false,
    is_active BOOLEAN NOT NULL DEFAULT true,
    offer_end_time TIMESTAMPTZ,
    rating NUMERIC(2,1) DEFAULT 0,
    sold_count INTEGER DEFAULT 0,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- 8. ORDERS TABLE
CREATE TABLE IF NOT EXISTS public.orders (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    store_id UUID NOT NULL REFERENCES public.stores(id) ON DELETE CASCADE,
    order_number TEXT NOT NULL UNIQUE,
    customer_name TEXT NOT NULL,
    customer_phone TEXT NOT NULL,
    wilaya TEXT NOT NULL,
    commune TEXT NOT NULL,
    address TEXT,
    delivery_type TEXT NOT NULL DEFAULT 'home' CHECK (delivery_type IN ('home', 'desk')),
    subtotal NUMERIC(12, 2) NOT NULL DEFAULT 0,
    delivery_fee NUMERIC(10, 2) NOT NULL DEFAULT 0,
    total_amount NUMERIC(12, 2) NOT NULL DEFAULT 0,
    status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'approved', 'rejected', 'delivered', 'cancelled')),
    notes TEXT,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- 9. ORDER ITEMS TABLE
CREATE TABLE IF NOT EXISTS public.order_items (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    order_id UUID NOT NULL REFERENCES public.orders(id) ON DELETE CASCADE,
    product_id UUID REFERENCES public.products(id) ON DELETE SET NULL,
    product_title TEXT NOT NULL,
    product_image TEXT,
    unit_price NUMERIC(12, 2) NOT NULL,
    quantity INTEGER NOT NULL CHECK (quantity > 0),
    total_price NUMERIC(12, 2) NOT NULL
);

-- 10. DELIVERY FEES TABLE
CREATE TABLE IF NOT EXISTS public.delivery_fees (
    wilaya_code TEXT PRIMARY KEY,
    home_fee NUMERIC(10, 2) NOT NULL DEFAULT 0,
    desk_fee NUMERIC(10, 2) NOT NULL DEFAULT 0
);

-- 11. SETTINGS TABLE (marketplace-wide)
CREATE TABLE IF NOT EXISTS public.settings (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    store_name TEXT NOT NULL DEFAULT 'تسوق | Tasawa9',
    announcement_enabled BOOLEAN NOT NULL DEFAULT true,
    announcement_text TEXT NOT NULL DEFAULT 'توصيل سريع لجميع الولايات الـ69',
    default_theme TEXT DEFAULT 'emerald',
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 12. ROW LEVEL SECURITY
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.stores ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.categories ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.products ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.orders ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.order_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.delivery_fees ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.settings ENABLE ROW LEVEL SECURITY;

-- 13. HELPER FUNCTION: is_super_admin
CREATE OR REPLACE FUNCTION public.is_super_admin()
RETURNS BOOLEAN
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
BEGIN
    RETURN EXISTS (SELECT 1 FROM public.profiles WHERE id = auth.uid() AND role = 'super_admin');
END;
$$;

-- 14. PROFILES POLICIES
DROP POLICY IF EXISTS "profiles_select_own_or_admin" ON public.profiles;
CREATE POLICY "profiles_select_own_or_admin"
ON public.profiles FOR SELECT
TO authenticated USING (auth.uid() = id OR public.is_super_admin());

DROP POLICY IF EXISTS "profiles_update_own_or_admin" ON public.profiles;
CREATE POLICY "profiles_update_own_or_admin"
ON public.profiles FOR UPDATE
TO authenticated USING (auth.uid() = id OR public.is_super_admin())
WITH CHECK (auth.uid() = id OR public.is_super_admin());

DROP POLICY IF EXISTS "profiles_insert_self" ON public.profiles;
CREATE POLICY "profiles_insert_self"
ON public.profiles FOR INSERT
TO authenticated WITH CHECK (auth.uid() = id);

-- 15. STORES POLICIES
DROP POLICY IF EXISTS "stores_select_public" ON public.stores;
CREATE POLICY "stores_select_public"
ON public.stores FOR SELECT
TO anon, authenticated USING (is_active = true OR owner_id = auth.uid() OR public.is_super_admin());

DROP POLICY IF EXISTS "stores_insert_verified_merchant" ON public.stores;
CREATE POLICY "stores_insert_verified_merchant"
ON public.stores FOR INSERT
TO authenticated WITH CHECK (
    auth.uid() = owner_id AND
    EXISTS (SELECT 1 FROM public.profiles WHERE id = auth.uid() AND kyc_status = 'approved' AND is_suspended = false)
);

DROP POLICY IF EXISTS "stores_update_owner_or_admin" ON public.stores;
CREATE POLICY "stores_update_owner_or_admin"
ON public.stores FOR UPDATE
TO authenticated USING (owner_id = auth.uid() OR public.is_super_admin())
WITH CHECK (owner_id = auth.uid() OR public.is_super_admin());

DROP POLICY IF EXISTS "stores_delete_owner_or_admin" ON public.stores;
CREATE POLICY "stores_delete_owner_or_admin"
ON public.stores FOR DELETE
TO authenticated USING (owner_id = auth.uid() OR public.is_super_admin());

-- 16. CATEGORIES POLICIES (public read, admin write)
DROP POLICY IF EXISTS "categories_select_public" ON public.categories;
CREATE POLICY "categories_select_public"
ON public.categories FOR SELECT
TO anon, authenticated USING (true);

DROP POLICY IF EXISTS "categories_insert_admin" ON public.categories;
CREATE POLICY "categories_insert_admin"
ON public.categories FOR INSERT
TO authenticated WITH CHECK (public.is_super_admin());

DROP POLICY IF EXISTS "categories_update_admin" ON public.categories;
CREATE POLICY "categories_update_admin"
ON public.categories FOR UPDATE
TO authenticated USING (public.is_super_admin());

DROP POLICY IF EXISTS "categories_delete_admin" ON public.categories;
CREATE POLICY "categories_delete_admin"
ON public.categories FOR DELETE
TO authenticated USING (public.is_super_admin());

-- 17. PRODUCTS POLICIES
DROP POLICY IF EXISTS "products_select_public" ON public.products;
CREATE POLICY "products_select_public"
ON public.products FOR SELECT
TO anon, authenticated USING (
    is_active = true OR
    EXISTS (SELECT 1 FROM public.stores WHERE stores.id = products.store_id AND stores.owner_id = auth.uid()) OR
    public.is_super_admin()
);

DROP POLICY IF EXISTS "products_insert_verified_merchant" ON public.products;
CREATE POLICY "products_insert_verified_merchant"
ON public.products FOR INSERT
TO authenticated WITH CHECK (
    EXISTS (
        SELECT 1 FROM public.stores
        JOIN public.profiles ON profiles.id = stores.owner_id
        WHERE stores.id = products.store_id
          AND stores.owner_id = auth.uid()
          AND profiles.kyc_status = 'approved'
          AND profiles.is_suspended = false
    )
);

DROP POLICY IF EXISTS "products_update_owner_or_admin" ON public.products;
CREATE POLICY "products_update_owner_or_admin"
ON public.products FOR UPDATE
TO authenticated USING (
    EXISTS (SELECT 1 FROM public.stores WHERE stores.id = products.store_id AND stores.owner_id = auth.uid()) OR
    public.is_super_admin()
);

DROP POLICY IF EXISTS "products_delete_owner_or_admin" ON public.products;
CREATE POLICY "products_delete_owner_or_admin"
ON public.products FOR DELETE
TO authenticated USING (
    EXISTS (SELECT 1 FROM public.stores WHERE stores.id = products.store_id AND stores.owner_id = auth.uid()) OR
    public.is_super_admin()
);

-- 18. ORDERS POLICIES
DROP POLICY IF EXISTS "orders_insert_public" ON public.orders;
CREATE POLICY "orders_insert_public"
ON public.orders FOR INSERT
TO anon, authenticated WITH CHECK (true);

DROP POLICY IF EXISTS "orders_select_owner_or_admin" ON public.orders;
CREATE POLICY "orders_select_owner_or_admin"
ON public.orders FOR SELECT
TO authenticated USING (
    EXISTS (SELECT 1 FROM public.stores WHERE stores.id = orders.store_id AND stores.owner_id = auth.uid()) OR
    public.is_super_admin()
);

DROP POLICY IF EXISTS "orders_update_owner_or_admin" ON public.orders;
CREATE POLICY "orders_update_owner_or_admin"
ON public.orders FOR UPDATE
TO authenticated USING (
    EXISTS (SELECT 1 FROM public.stores WHERE stores.id = orders.store_id AND stores.owner_id = auth.uid()) OR
    public.is_super_admin()
);

DROP POLICY IF EXISTS "orders_delete_owner_or_admin" ON public.orders;
CREATE POLICY "orders_delete_owner_or_admin"
ON public.orders FOR DELETE
TO authenticated USING (
    EXISTS (SELECT 1 FROM public.stores WHERE stores.id = orders.store_id AND stores.owner_id = auth.uid()) OR
    public.is_super_admin()
);

-- 19. ORDER ITEMS POLICIES (via parent order)
DROP POLICY IF EXISTS "order_items_select_owner_or_admin" ON public.order_items;
CREATE POLICY "order_items_select_owner_or_admin"
ON public.order_items FOR SELECT
TO authenticated USING (
    EXISTS (
        SELECT 1 FROM public.orders
        JOIN public.stores ON stores.id = orders.store_id
        WHERE orders.id = order_items.order_id AND stores.owner_id = auth.uid()
    ) OR public.is_super_admin()
);

DROP POLICY IF EXISTS "order_items_insert_public" ON public.order_items;
CREATE POLICY "order_items_insert_public"
ON public.order_items FOR INSERT
TO anon, authenticated WITH CHECK (true);

DROP POLICY IF EXISTS "order_items_delete_owner_or_admin" ON public.order_items;
CREATE POLICY "order_items_delete_owner_or_admin"
ON public.order_items FOR DELETE
TO authenticated USING (
    EXISTS (
        SELECT 1 FROM public.orders
        JOIN public.stores ON stores.id = orders.store_id
        WHERE orders.id = order_items.order_id AND stores.owner_id = auth.uid()
    ) OR public.is_super_admin()
);

-- 20. DELIVERY FEES POLICIES (public read, admin write)
DROP POLICY IF EXISTS "delivery_fees_select_public" ON public.delivery_fees;
CREATE POLICY "delivery_fees_select_public"
ON public.delivery_fees FOR SELECT
TO anon, authenticated USING (true);

DROP POLICY IF EXISTS "delivery_fees_upsert_admin" ON public.delivery_fees;
CREATE POLICY "delivery_fees_upsert_admin"
ON public.delivery_fees FOR INSERT
TO authenticated WITH CHECK (public.is_super_admin());

DROP POLICY IF EXISTS "delivery_fees_update_admin" ON public.delivery_fees;
CREATE POLICY "delivery_fees_update_admin"
ON public.delivery_fees FOR UPDATE
TO authenticated USING (public.is_super_admin());

-- 21. SETTINGS POLICIES (public read, admin write)
DROP POLICY IF EXISTS "settings_select_public" ON public.settings;
CREATE POLICY "settings_select_public"
ON public.settings FOR SELECT
TO anon, authenticated USING (true);

DROP POLICY IF EXISTS "settings_update_admin" ON public.settings;
CREATE POLICY "settings_update_admin"
ON public.settings FOR UPDATE
TO authenticated USING (public.is_super_admin());

-- 22. INDEXES
CREATE INDEX IF NOT EXISTS idx_products_store_id ON public.products(store_id);
CREATE INDEX IF NOT EXISTS idx_products_category_id ON public.products(category_id);
CREATE INDEX IF NOT EXISTS idx_products_is_active ON public.products(is_active);
CREATE INDEX IF NOT EXISTS idx_orders_store_id ON public.orders(store_id);
CREATE INDEX IF NOT EXISTS idx_orders_status ON public.orders(status);
CREATE INDEX IF NOT EXISTS idx_order_items_order_id ON public.order_items(order_id);
CREATE INDEX IF NOT EXISTS idx_stores_owner_id ON public.stores(owner_id);
CREATE INDEX IF NOT EXISTS idx_profiles_kyc_status ON public.profiles(kyc_status);

-- 23. TRIGGER: auto-create profile on signup
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
BEGIN
    INSERT INTO public.profiles (id, email, full_name, phone)
    VALUES (NEW.id, NEW.email, COALESCE(NEW.raw_user_meta_data->>'full_name', ''), COALESCE(NEW.raw_user_meta_data->>'phone', ''));
    RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
    AFTER INSERT ON auth.users
    FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- 24. SEED: default categories
INSERT INTO public.categories (name, slug, image_url) VALUES
  ('إلكترونيات', 'electronics', 'https://images.pexels.com/photos/356056/pexels-photo-356056.jpeg?auto=compress&cs=tinysrgb&w=400'),
  ('ملابس رجالية', 'men-fashion', 'https://images.pexels.com/photos/1300550/pexels-photo-1300550.jpeg?auto=compress&cs=tinysrgb&w=400'),
  ('ملابس نسائية', 'women-fashion', 'https://images.pexels.com/photos/996329/pexels-photo-996329.jpeg?auto=compress&cs=tinysrgb&w=400'),
  ('منزل ومطبخ', 'home-kitchen', 'https://images.pexels.com/photos/3734688/pexels-photo-3734688.jpeg?auto=compress&cs=tinysrgb&w=400'),
  ('جمال وعناية', 'beauty-care', 'https://images.pexels.com/photos/3373736/pexels-photo-3373736.jpeg?auto=compress&cs=tinysrgb&w=400'),
  ('هواتف وملحقات', 'phones', 'https://images.pexels.com/photos/47261/pexels-photo-47261.jpeg?auto=compress&cs=tinysrgb&w=400'),
  ('أحذية', 'shoes', 'https://images.pexels.com/photos/2529148/pexels-photo-2529148.jpeg?auto=compress&cs=tinysrgb&w=400'),
  ('ألعاب أطفال', 'kids-toys', 'https://images.pexels.com/photos/3661193/pexels-photo-3661193.jpeg?auto=compress&cs=tinysrgb&w=400')
ON CONFLICT (slug) DO NOTHING;

-- 25. SEED: default settings
INSERT INTO public.settings (store_name, announcement_text)
VALUES ('تسوق | Tasawa9', 'توصيل سريع لجميع الولايات الـ69 - الدفع عند الاستلام')
ON CONFLICT DO NOTHING;

-- 26. SEED: delivery fees for 69 wilayas (placeholder fees, admin can adjust)
INSERT INTO public.delivery_fees (wilaya_code, home_fee, desk_fee) VALUES
  ('01', 400, 250), ('02', 400, 250), ('03', 450, 300), ('04', 500, 350), ('05', 400, 250),
  ('06', 450, 300), ('07', 500, 350), ('08', 450, 300), ('09', 500, 350), ('10', 400, 250),
  ('11', 400, 250), ('12', 450, 300), ('13', 500, 350), ('14', 500, 350), ('15', 450, 300),
  ('16', 400, 250), ('17', 400, 250), ('18', 500, 350), ('19', 550, 400), ('20', 500, 350),
  ('21', 450, 300), ('22', 400, 250), ('23', 450, 300), ('24', 400, 250), ('25', 400, 250),
  ('26', 450, 300), ('27', 500, 350), ('28', 500, 350), ('29', 450, 300), ('30', 400, 250),
  ('31', 600, 450), ('32', 600, 450), ('33', 600, 450), ('34', 700, 500), ('35', 700, 500),
  ('36', 800, 600), ('37', 800, 600), ('38', 700, 500), ('39', 800, 600), ('40', 600, 450),
  ('41', 700, 500), ('42', 800, 600), ('43', 800, 600), ('44', 700, 500), ('45', 600, 450),
  ('46', 700, 500), ('47', 800, 600), ('48', 800, 600), ('49', 600, 450), ('50', 700, 500),
  ('51', 800, 600), ('52', 700, 500), ('53', 600, 450), ('54', 700, 500), ('55', 600, 450),
  ('56', 700, 500), ('57', 600, 450), ('58', 600, 450), ('59', 600, 450), ('60', 700, 500),
  ('61', 800, 600), ('62', 600, 450), ('63', 600, 450), ('64', 700, 500), ('65', 600, 450),
  ('66', 700, 500), ('67', 700, 500), ('68', 800, 600), ('69', 800, 600)
ON CONFLICT (wilaya_code) DO NOTHING;
