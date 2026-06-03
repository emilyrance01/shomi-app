-- Restrict sensitive host application data to admins only
-- 1) Remove applicant SELECT access
DROP POLICY IF EXISTS "Applicants can view their own applications" ON public.host_applications;

-- Note: Admins retain full access via existing policy
-- "Admins can manage all host applications" (USING is_admin(auth.uid())).
-- Inserts remain open via existing INSERT policy.
