/*
# Mode-aware store creation + verified badge helper

## Summary
Completes the 3-state KYC system: store creation now follows the same dynamic
`kyc_mode` rules as product publishing, and a safe server-side helper lets the
public store page show the "Verified Merchant" badge only for KYC-approved owners.

## Modified Tables
- `stores`: the INSERT policy `stores_insert_verified_merchant` previously
  hard-required `kyc_status = 'approved'` for every new store, which locked out
  new merchants whenever the global mode was 'optional' or 'disabled'.
  New logic: the owner can create a store if they own it (auth.uid() = owner_id),
  their profile role is 'merchant', they are not suspended, AND either
  platform_settings.kyc_mode is 'optional' or 'disabled', OR the mode is
  'mandatory' and their kyc_status is 'approved'.

## New Functions
- `is_store_verified(p_store_id uuid) RETURNS boolean` (SECURITY DEFINER, STABLE):
  returns true only when the store's owner profile has kyc_status = 'approved'.
  The public `profiles` SELECT policy hides owner profiles from anonymous
  visitors, so the store page cannot read the owner's KYC status directly.
  This definer function exposes exactly one bit — verified or not — and nothing
  else about the profile. The verified badge is decoupled from kyc_mode: a
  pending merchant publishing in optional/disabled mode is NOT verified until
  an admin approves their KYC.

## Security Changes
- stores INSERT policy replaced with the mode-aware version above.
- is_store_verified: EXECUTE revoked from PUBLIC and anon by default, then
  granted to anon and authenticated (read-only, one boolean, no table access).

## Notes
1. The products INSERT policy already implements the same publishing rule and
   is unchanged.
2. The verified badge intentionally ignores kyc_mode: only manual admin
   approval of KYC documents makes a merchant verified.
*/

-- 1. Mode-aware store creation policy
DROP POLICY IF EXISTS "stores_insert_verified_merchant" ON public.stores;

CREATE POLICY "stores_insert_verified_merchant"
ON public.stores FOR INSERT
TO authenticated
WITH CHECK (
  auth.uid() = owner_id
  AND EXISTS (
    SELECT 1
    FROM public.profiles
    WHERE profiles.id = auth.uid()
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

-- 2. Verified badge helper (exposes exactly one bit about the owner)
CREATE OR REPLACE FUNCTION public.is_store_verified(p_store_id uuid)
RETURNS boolean
LANGUAGE sql
SECURITY DEFINER
STABLE
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.stores s
    JOIN public.profiles p ON p.id = s.owner_id
    WHERE s.id = p_store_id
      AND p.kyc_status = 'approved'
  );
$$;

REVOKE EXECUTE ON FUNCTION public.is_store_verified(uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.is_store_verified(uuid) TO anon, authenticated;
