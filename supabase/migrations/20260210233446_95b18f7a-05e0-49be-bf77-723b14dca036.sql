-- Remove the dangerous overly permissive policy
DROP POLICY IF EXISTS "System can manage subscriptions" ON public.subscriptions;