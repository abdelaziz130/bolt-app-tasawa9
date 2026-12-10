/*
# Add KYC Master Switch and Theme Settings to platform_settings

1. Modified Tables
- `platform_settings`: added `is_kyc_required` (boolean, default true) — admin-controlled master switch for merchant identity verification.
- `platform_settings`: added `default_theme` (text, default 'emerald') — the global fallback theme applied to all visitors who haven't chosen their own.
- `platform_settings`: added `admin_theme` (text, default 'midnight') — a separate theme strictly for the /admin dashboard.

2. Security
- No new tables. Existing RLS policies on `platform_settings` (public SELECT, super_admin UPDATE) already cover the new columns.

3. Notes
- `is_kyc_required = false` means new merchants skip document upload and get `kyc_status = 'approved'` automatically.
- The existing seed row is updated in place; no data loss.
*/

ALTER TABLE public.platform_settings
  ADD COLUMN IF NOT EXISTS is_kyc_required BOOLEAN NOT NULL DEFAULT true;

ALTER TABLE public.platform_settings
  ADD COLUMN IF NOT EXISTS default_theme TEXT NOT NULL DEFAULT 'emerald';

ALTER TABLE public.platform_settings
  ADD COLUMN IF NOT EXISTS admin_theme TEXT NOT NULL DEFAULT 'midnight';
