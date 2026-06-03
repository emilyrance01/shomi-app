-- Add admin SELECT policy on hosts so admin analytics can count verified hosts
CREATE POLICY IF NOT EXISTS "Admins can view all hosts"
ON public.hosts
FOR SELECT
TO authenticated
USING (is_admin(auth.uid()));