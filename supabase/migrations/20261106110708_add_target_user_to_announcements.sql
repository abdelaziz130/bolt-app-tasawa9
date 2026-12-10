/*
# Add target_user_id to announcements for direct user notifications

1. Modified Tables
- `announcements`: added `target_user_id` (uuid, nullable) — when set, the announcement is a direct notification visible only to that specific user. When null, it's a global announcement visible to the target_audience.

2. Security
- No new tables. Existing RLS policies on announcements remain valid: public SELECT, admin-only writes.
- The new column is nullable and defaults to null, so existing announcements are unaffected.

3. Notes
- Direct notifications are fetched by the frontend with a filter: `or(target_user_id.is.null,target_user_id.eq.<user_id>)`.
- For unauthenticated users, only announcements with `target_user_id IS NULL` are shown.
*/

ALTER TABLE public.announcements
  ADD COLUMN IF NOT EXISTS target_user_id UUID;
