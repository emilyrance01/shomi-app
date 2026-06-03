-- Allow admins to view all hosts for analytics
CREATE POLICY "Admins can view all hosts"
ON public.hosts
FOR SELECT
TO authenticated
USING (is_admin(auth.uid()));