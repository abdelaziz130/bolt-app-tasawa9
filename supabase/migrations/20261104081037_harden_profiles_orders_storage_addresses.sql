/*
# Harden privileged columns, customer ownership, saved addresses and storage rules

## Plain-English summary
- Customers can no longer change their own role, suspension status or KYC approval.
- Signup creates the profile automatically with the correct role (customer or merchant only).
- Orders can be linked to the logged-in customer so customers see their order history.
- Customers can save delivery addresses.
- Products can only be created by merchants whose KYC is approved.
- Uploaded KYC documents and store images are only writable by their owner, and KYC documents are only readable by their owner or the super admin.
- Customers can only file complaints in their own name.

## Modified tables
1. profiles: trigger blocks non-admin changes to role, is_suspended and restricted KYC transitions. Client insert policy removed (profile is created by the signup trigger).
2. orders: new column customer_id (references profiles). Insert allowed for guests (null) or for the logged-in user themselves. Select allowed for the owning customer.
3. order_items: select allowed for the owning customer.
4. products: insert now also requires role = merchant.
5. complaints: insert must set complainant_id to the caller.

## New tables
- addresses: saved delivery addresses per user, owner-only access.

## Security
- RLS remains enabled on all tables.
- Storage policies added for marketplace-media (owner folder writes) and kyc-documents (owner writes, owner or super admin reads).

## Notes
1. Trigger functions run as the table owner so they can read profile data; they check auth.uid() and is_super_admin() before allowing changes.
2. Service role calls (edge functions) have no auth.uid() and are not restricted by the trigger.
*/

-- 1. PROFILE PRIVILEGE GUARD
CREATE OR REPLACE FUNCTION public.protect_profile_privileged_columns()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF auth.uid() IS NULL OR public.is_super_admin() THEN
    RETURN NEW;
  END IF;

  IF NEW.role IS DISTINCT FROM OLD.role OR NEW.is_suspended IS DISTINCT FROM OLD.is_suspended THEN
    RAISE EXCEPTION 'Not allowed to change this field';
  END IF;

  IF NEW.kyc_status IS DISTINCT FROM OLD.kyc_status
     AND NOT (NEW.kyc_status = 'pending' AND OLD.kyc_status IN ('unsubmitted', 'rejected')) THEN
    RAISE EXCEPTION 'Not allowed to change this field';
  END IF;

  IF NEW.kyc_rejection_reason IS DISTINCT FROM OLD.kyc_rejection_reason AND NEW.kyc_status <> 'pending' THEN
    RAISE EXCEPTION 'Not allowed to change this field';
  END IF;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS protect_profile_privileged_columns ON public.profiles;
CREATE TRIGGER protect_profile_privileged_columns
  BEFORE UPDATE ON public.profiles
  FOR EACH ROW EXECUTE FUNCTION public.protect_profile_privileged_columns();

DROP POLICY IF EXISTS "profiles_insert_self" ON public.profiles;

-- 2. SIGNUP PROFILE CREATION (role whitelisted)
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  INSERT INTO public.profiles (id, email, full_name, phone, role)
  VALUES (
    NEW.id,
    NEW.email,
    COALESCE(NEW.raw_user_meta_data->>'full_name', ''),
    COALESCE(NEW.raw_user_meta_data->>'phone', ''),
    CASE WHEN NEW.raw_user_meta_data->>'role' = 'merchant' THEN 'merchant'::public.user_role ELSE 'customer'::public.user_role END
  )
  ON CONFLICT (id) DO NOTHING;
  RETURN NEW;
END;
$$;

-- 3. ORDERS: customer ownership
ALTER TABLE public.orders ADD COLUMN IF NOT EXISTS customer_id UUID REFERENCES public.profiles(id) ON DELETE SET NULL;
CREATE INDEX IF NOT EXISTS idx_orders_customer_id ON public.orders(customer_id);

DROP POLICY IF EXISTS "orders_insert_public" ON public.orders;
CREATE POLICY "orders_insert_public"
ON public.orders FOR INSERT
TO anon, authenticated WITH CHECK (customer_id IS NULL OR customer_id = auth.uid());

DROP POLICY IF EXISTS "orders_select_owner_or_admin" ON public.orders;
CREATE POLICY "orders_select_owner_or_admin"
ON public.orders FOR SELECT
TO authenticated USING (
    customer_id = auth.uid() OR
    EXISTS (SELECT 1 FROM public.stores WHERE stores.id = orders.store_id AND stores.owner_id = auth.uid()) OR
    public.is_super_admin()
);

DROP POLICY IF EXISTS "order_items_select_owner_or_admin" ON public.order_items;
CREATE POLICY "order_items_select_owner_or_admin"
ON public.order_items FOR SELECT
TO authenticated USING (
    EXISTS (
        SELECT 1 FROM public.orders
        LEFT JOIN public.stores ON stores.id = orders.store_id
        WHERE orders.id = order_items.order_id
          AND (orders.customer_id = auth.uid() OR stores.owner_id = auth.uid())
    ) OR public.is_super_admin()
);

-- 4. PRODUCTS: merchant role AND approved KYC
DROP POLICY IF EXISTS "products_insert_verified_merchant" ON public.products;
CREATE POLICY "products_insert_verified_merchant"
ON public.products FOR INSERT
TO authenticated WITH CHECK (
    EXISTS (
        SELECT 1 FROM public.stores
        JOIN public.profiles ON profiles.id = stores.owner_id
        WHERE stores.id = products.store_id
          AND stores.owner_id = auth.uid()
          AND profiles.role = 'merchant'
          AND profiles.kyc_status = 'approved'
          AND profiles.is_suspended = false
    )
);

-- 5. COMPLAINTS: caller must be the complainant
DROP POLICY IF EXISTS "complaints_insert_auth" ON public.complaints;
CREATE POLICY "complaints_insert_auth"
ON public.complaints FOR INSERT
TO authenticated WITH CHECK (complainant_id = auth.uid());

-- 6. SAVED ADDRESSES
CREATE TABLE IF NOT EXISTS public.addresses (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL DEFAULT auth.uid() REFERENCES public.profiles(id) ON DELETE CASCADE,
    label TEXT NOT NULL DEFAULT '',
    full_name TEXT NOT NULL,
    phone TEXT NOT NULL,
    wilaya TEXT NOT NULL,
    commune TEXT NOT NULL,
    address TEXT NOT NULL DEFAULT '',
    is_default BOOLEAN NOT NULL DEFAULT false,
    created_at TIMESTAMPTZ DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_addresses_user_id ON public.addresses(user_id);
ALTER TABLE public.addresses ENABLE ROW LEVEL SECURITY;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.addresses TO authenticated;

DROP POLICY IF EXISTS "addresses_select_own" ON public.addresses;
CREATE POLICY "addresses_select_own" ON public.addresses FOR SELECT
TO authenticated USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "addresses_insert_own" ON public.addresses;
CREATE POLICY "addresses_insert_own" ON public.addresses FOR INSERT
TO authenticated WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "addresses_update_own" ON public.addresses;
CREATE POLICY "addresses_update_own" ON public.addresses FOR UPDATE
TO authenticated USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "addresses_delete_own" ON public.addresses;
CREATE POLICY "addresses_delete_own" ON public.addresses FOR DELETE
TO authenticated USING (auth.uid() = user_id);

-- 7. STORAGE POLICIES
DROP POLICY IF EXISTS "marketplace_media_insert_own_folder" ON storage.objects;
CREATE POLICY "marketplace_media_insert_own_folder" ON storage.objects FOR INSERT
TO authenticated WITH CHECK (bucket_id = 'marketplace-media' AND (storage.foldername(name))[1] = auth.uid()::text);

DROP POLICY IF EXISTS "marketplace_media_update_own_folder" ON storage.objects;
CREATE POLICY "marketplace_media_update_own_folder" ON storage.objects FOR UPDATE
TO authenticated USING (bucket_id = 'marketplace-media' AND (storage.foldername(name))[1] = auth.uid()::text)
WITH CHECK (bucket_id = 'marketplace-media' AND (storage.foldername(name))[1] = auth.uid()::text);

DROP POLICY IF EXISTS "marketplace_media_delete_own_folder" ON storage.objects;
CREATE POLICY "marketplace_media_delete_own_folder" ON storage.objects FOR DELETE
TO authenticated USING (bucket_id = 'marketplace-media' AND (storage.foldername(name))[1] = auth.uid()::text);

DROP POLICY IF EXISTS "kyc_documents_insert_own_folder" ON storage.objects;
CREATE POLICY "kyc_documents_insert_own_folder" ON storage.objects FOR INSERT
TO authenticated WITH CHECK (bucket_id = 'kyc-documents' AND (storage.foldername(name))[1] = auth.uid()::text);

DROP POLICY IF EXISTS "kyc_documents_update_own_folder" ON storage.objects;
CREATE POLICY "kyc_documents_update_own_folder" ON storage.objects FOR UPDATE
TO authenticated USING (bucket_id = 'kyc-documents' AND (storage.foldername(name))[1] = auth.uid()::text)
WITH CHECK (bucket_id = 'kyc-documents' AND (storage.foldername(name))[1] = auth.uid()::text);

DROP POLICY IF EXISTS "kyc_documents_select_own_or_admin" ON storage.objects;
CREATE POLICY "kyc_documents_select_own_or_admin" ON storage.objects FOR SELECT
TO authenticated USING (
  bucket_id = 'kyc-documents' AND (
    (storage.foldername(name))[1] = auth.uid()::text OR public.is_super_admin()
  )
);
