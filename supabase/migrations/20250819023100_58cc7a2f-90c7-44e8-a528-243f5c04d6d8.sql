-- Secure host_applications RLS: restrict read/update to admins, keep insert open
BEGIN;

-- Remove overly permissive policies
DROP POLICY IF EXISTS "Admins can update applications" ON public.host_applications;
DROP POLICY IF EXISTS "Admins can view all applications" ON public.host_applications;

-- Ensure an admin-only policy exists for all operations (defensive)
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies 
    WHERE schemaname='public' AND tablename='host_applications' AND policyname='Admins can manage all host applications'
  ) THEN
    CREATE POLICY "Admins can manage all host applications"
    ON public.host_applications
    FOR ALL
    USING (is_admin(auth.uid()))
    WITH CHECK (is_admin(auth.uid()));
  END IF;
END $$;

-- Ensure submit remains open to anyone (anon/auth)
DROP POLICY IF EXISTS "Anyone can submit applications" ON public.host_applications;
CREATE POLICY "Anyone can submit applications"
ON public.host_applications
FOR INSERT
WITH CHECK (true);

COMMIT;