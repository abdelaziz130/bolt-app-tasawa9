/*
# Replace is_kyc_required with 3-state kyc_mode

## Summary
Replaces the boolean `is_kyc_required` column on `platform_settings` with a new
`kyc_mode` TEXT column accepting three values: 'mandatory', 'optional', 'disabled'.
Also updates the products INSERT RLS policy to enforce publishing based on kyc_mode.

## Modified Tables
- `platform_settings`: added `kyc_mode` TEXT NOT NULL DEFAULT 'mandatory'
  with CHECK constraint limiting to ('mandatory', 'optional', 'disabled').
  Data migrated from existing `is_kyc_required` boolean: true → 'mandatory', false → 'disabled'.
  The old `is_kyc_required` column is kept (never drop columns) but is no longer
  the source of truth — `kyc_mode` is.

## Security Changes
- products INSERT policy (`products_insert_verified_merchant`) replaced.
  New logic: a merchant can insert a product if:
    1. They own the store (stores.owner_id = auth.uid())
    2. Their profile role is 'merchant' AND is_suspended = false
    3. EITHER platform_settings.kyc_mode is 'optional' or 'disabled'
       OR (kyc_mode is 'mandatory' AND profiles.kyc_status = 'approved')
  This allows unverified merchants to publish when mode is optional/disabled,
  but strictly requires approved KYC when mode is mandatory.

## Notes
1. The old `is_kyc_required` column remains for backwards compatibility but
   the frontend and RLS now use `kyc_mode` exclusively.
2. The CHECK constraint ensures only valid mode values can be stored.
3. Existing rows are migrated automatically based on their current boolean value.
*/

-- 1. Add kyc_mode column with default 'mandatory'
ALTER TABLE public.platform_settings
  ADD COLUMN IF NOT EXISTS kyc_mode TEXT NOT NULL DEFAULT 'mandatory'
  CHECK (kyc_mode IN ('mandatory', 'optional', 'disabled'));

-- 2. Migrate existing data from is_kyc_required
UPDATE public.platform_settings
  SET kyc_mode = CASE WHEN is_kyc_required THEN 'mandatory' ELSE 'disabled' END
  WHERE kyc_mode IS NULL OR kyc_mode = 'mandatory';

-- Ensure rows where is_kyc_required was false get 'disabled'
UPDATE public.platform_settings
  SET kyc_mode = 'disabled'
  WHERE is_kyc_required = false;

-- 3. Update products INSERT RLS policy
DROP POLICY IF EXISTS "products_insert_verified_merchant" ON public.products;

CREATE POLICY "products_insert_verified_merchant"
ON public.products FOR INSERT
TO authenticated
WITH CHECK (
  EXISTS (
    SELECT 1
    FROM stores
    JOIN profiles ON profiles.id = stores.owner_id
    WHERE stores.id = products.store_id
      AND stores.owner_id = auth.uid()
      AND profiles.role = 'merchant'
      AND profiles.is_suspended = false
      AND (
        (
          SELECT kyc_mode FROM public.platform_settings LIMIT 1
        ) IN ('optional', 'disabled')
        OR (
          (SELECT kyc_mode FROM public.platform_settings LIMIT 1) = 'mandatory'
          AND profiles.kyc_status = 'approved'
        )
      )
  )
);
