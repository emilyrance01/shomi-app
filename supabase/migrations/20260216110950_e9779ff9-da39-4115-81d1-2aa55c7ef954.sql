-- The existing SELECT policy on user_follows is RESTRICTIVE which means it denies by default.
-- We need a PERMISSIVE SELECT policy for it to work.
-- Drop the restrictive one and recreate as permissive.

DROP POLICY IF EXISTS "Users can view follow relationships" ON public.user_follows;

CREATE POLICY "Users can view follow relationships"
ON public.user_follows
FOR SELECT
TO authenticated
USING ((auth.uid() = follower_id) OR (auth.uid() = following_id));