-- Security fix: Restrict public access to subscriptions table by removing permissive policy
-- Ensure RLS is enabled
ALTER TABLE public.subscriptions ENABLE ROW LEVEL SECURITY;

-- Drop overly permissive policy that allowed ALL operations to everyone
DROP POLICY IF EXISTS "System can manage subscriptions" ON public.subscriptions;

-- Keep existing user-specific SELECT policy intact:
-- Policy: "Users can view their own subscription" enforces auth.uid() = user_id for SELECT
-- No INSERT/UPDATE/DELETE policies for regular users; writes should be performed via Edge Functions using the Service Role key (bypasses RLS)
