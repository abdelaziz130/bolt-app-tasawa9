/*
# Add Commission Percentage and Order Dispute System

1. Modified Tables
- `platform_settings`: added `commission_percentage` (numeric, default 5.0) — the platform's cut of each completed order, used in analytics to split GMV into merchant earnings vs net platform revenue.
- `orders`: added `is_disputed` (boolean, default false) — set to true when a customer flags the order.
- `orders`: added `dispute_reason` (text, nullable) — the customer's description of the problem.
- `orders`: added `dispute_status` (text, default 'none') — tracks the dispute lifecycle: none, open, frozen, resolved, refunded.
- `orders`: added `dispute_resolution` (text, nullable) — admin's notes on how the dispute was resolved.

2. Security
- No new tables. Existing RLS policies on `platform_settings` (public SELECT, super_admin UPDATE) cover the new column.
- Orders policies already allow authenticated users to read/insert. The new dispute columns are writable by the order owner via existing UPDATE policy.

3. Notes
- `commission_percentage` is a percentage (e.g., 5.0 means 5%). It is applied to the order total (excluding delivery fee) to compute the platform's cut.
- `dispute_status` lifecycle: none → open (customer flags) → frozen (admin freezes) → resolved/refunded (admin closes).
- Existing orders default to `is_disputed = false` and `dispute_status = 'none'`, so no data migration is needed.
*/

ALTER TABLE public.platform_settings
  ADD COLUMN IF NOT EXISTS commission_percentage NUMERIC(5,2) NOT NULL DEFAULT 5.0;

ALTER TABLE public.orders
  ADD COLUMN IF NOT EXISTS is_disputed BOOLEAN NOT NULL DEFAULT false;

ALTER TABLE public.orders
  ADD COLUMN IF NOT EXISTS dispute_reason TEXT;

ALTER TABLE public.orders
  ADD COLUMN IF NOT EXISTS dispute_status TEXT NOT NULL DEFAULT 'none';

ALTER TABLE public.orders
  ADD COLUMN IF NOT EXISTS dispute_resolution TEXT;
