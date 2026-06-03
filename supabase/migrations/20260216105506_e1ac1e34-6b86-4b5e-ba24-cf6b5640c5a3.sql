
-- Add status column to user_follows for follow request system
ALTER TABLE public.user_follows 
ADD COLUMN status text NOT NULL DEFAULT 'pending';

-- Update existing follows to 'accepted' so current relationships are preserved
UPDATE public.user_follows SET status = 'accepted';

-- Drop existing RLS policies
DROP POLICY IF EXISTS "Users can manage their own follows" ON public.user_follows;
DROP POLICY IF EXISTS "Users can view their own follow relationships" ON public.user_follows;

-- New policies for follow request system
-- Users can send follow requests
CREATE POLICY "Users can send follow requests"
ON public.user_follows FOR INSERT TO authenticated
WITH CHECK (auth.uid() = follower_id AND status = 'pending');

-- Users can view their own follow relationships (sent or received)
CREATE POLICY "Users can view follow relationships"
ON public.user_follows FOR SELECT TO authenticated
USING (auth.uid() = follower_id OR auth.uid() = following_id);

-- Users can update requests they received (accept/decline)
CREATE POLICY "Users can respond to follow requests"
ON public.user_follows FOR UPDATE TO authenticated
USING (auth.uid() = following_id);

-- Users can delete their own follows (unfollow or cancel request)
CREATE POLICY "Users can cancel or remove follows"
ON public.user_follows FOR DELETE TO authenticated
USING (auth.uid() = follower_id OR auth.uid() = following_id);
