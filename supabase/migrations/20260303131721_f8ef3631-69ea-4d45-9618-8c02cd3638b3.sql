
-- Fix 1: Drop the overly permissive "System can manage subscriptions" policy
DROP POLICY IF EXISTS "System can manage subscriptions" ON public.subscriptions;

-- Fix 2: Verify admin_users RLS is enabled (idempotent)
ALTER TABLE public.admin_users ENABLE ROW LEVEL SECURITY;
