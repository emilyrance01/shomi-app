-- Fix over-permissive SELECT on user_follows
-- 1) Drop the public SELECT policy
DROP POLICY IF EXISTS "Users can view all follows" ON public.user_follows;

-- 2) Allow users to view only follow relationships that involve them
CREATE POLICY "Users can view their own follow relationships"
ON public.user_follows
FOR SELECT
USING (
  auth.uid() = follower_id
  OR auth.uid() = following_id
);
