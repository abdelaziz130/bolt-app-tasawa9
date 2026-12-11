/*
# Create reel_likes and reel_comments tables

## Summary
Adds social engagement for the Reels feed: likes and comments on reels,
persisted in Supabase so counts and threads survive across devices.

## New Tables
- `reel_likes`: one row per user per reel (unique on reel_id + user_id).
  - reel_id (uuid, FK → reels, cascade delete)
  - user_id (uuid, NOT NULL, DEFAULT auth.uid(), FK → profiles, cascade delete)
  - created_at
- `reel_comments`: threaded-free flat comment list per reel.
  - reel_id (uuid, FK → reels, cascade delete)
  - user_id (uuid, NOT NULL, DEFAULT auth.uid(), FK → profiles, cascade delete)
  - author_name (text, NOT NULL, default '') — display-name snapshot taken at
    post time. The profiles table is not publicly readable (own-or-admin only),
    so guests viewing the feed could not resolve author names through a join.
    Storing the display name on the comment exposes nothing else about the user.
  - comment (text, NOT NULL)
  - created_at

## Security Changes
- RLS enabled on both tables.
- Likes: public SELECT (like counts are public social data), INSERT and DELETE
  scoped to the signed-in owner (auth.uid() = user_id). Anonymous visitors can
  neither like nor unlike.
- Comments: public SELECT, INSERT scoped to the signed-in owner. No UPDATE or
  DELETE policies — comments are immutable from the client.
- Grants: SELECT to anon + authenticated; INSERT/DELETE on reel_likes and
  INSERT on reel_comments to authenticated only.

## Notes
1. Indexes on reel_id support the per-reel count/list queries the feed runs.
2. The unique constraint on (reel_id, user_id) makes double-like a no-op error
   the client handles by toggling to DELETE.
*/

CREATE TABLE IF NOT EXISTS public.reel_likes (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  reel_id UUID NOT NULL REFERENCES public.reels(id) ON DELETE CASCADE,
  user_id UUID NOT NULL DEFAULT auth.uid() REFERENCES public.profiles(id) ON DELETE CASCADE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (reel_id, user_id)
);

CREATE INDEX IF NOT EXISTS idx_reel_likes_reel_id ON public.reel_likes(reel_id);

CREATE TABLE IF NOT EXISTS public.reel_comments (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  reel_id UUID NOT NULL REFERENCES public.reels(id) ON DELETE CASCADE,
  user_id UUID NOT NULL DEFAULT auth.uid() REFERENCES public.profiles(id) ON DELETE CASCADE,
  author_name TEXT NOT NULL DEFAULT '',
  comment TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_reel_comments_reel_id ON public.reel_comments(reel_id);

ALTER TABLE public.reel_likes ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.reel_comments ENABLE ROW LEVEL SECURITY;

GRANT SELECT ON public.reel_likes TO anon, authenticated;
GRANT INSERT, DELETE ON public.reel_likes TO authenticated;
GRANT SELECT ON public.reel_comments TO anon, authenticated;
GRANT INSERT ON public.reel_comments TO authenticated;

-- Likes: public read, owner-scoped writes
DROP POLICY IF EXISTS "reel_likes_select_public" ON public.reel_likes;
CREATE POLICY "reel_likes_select_public"
ON public.reel_likes FOR SELECT
TO anon, authenticated USING (true);

DROP POLICY IF EXISTS "reel_likes_insert_own" ON public.reel_likes;
CREATE POLICY "reel_likes_insert_own"
ON public.reel_likes FOR INSERT
TO authenticated WITH CHECK (user_id = auth.uid());

DROP POLICY IF EXISTS "reel_likes_delete_own" ON public.reel_likes;
CREATE POLICY "reel_likes_delete_own"
ON public.reel_likes FOR DELETE
TO authenticated USING (user_id = auth.uid());

-- Comments: public read, owner-scoped insert
DROP POLICY IF EXISTS "reel_comments_select_public" ON public.reel_comments;
CREATE POLICY "reel_comments_select_public"
ON public.reel_comments FOR SELECT
TO anon, authenticated USING (true);

DROP POLICY IF EXISTS "reel_comments_insert_own" ON public.reel_comments;
CREATE POLICY "reel_comments_insert_own"
ON public.reel_comments FOR INSERT
TO authenticated WITH CHECK (user_id = auth.uid());
