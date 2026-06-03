
-- Drop the problematic restrictive policies on profiles for SELECT
DROP POLICY IF EXISTS "Block anonymous access to profiles" ON public.profiles;
DROP POLICY IF EXISTS "Users can view their own profile" ON public.profiles;
DROP POLICY IF EXISTS "Users can view profiles of people they follow" ON public.profiles;
DROP POLICY IF EXISTS "Admins can view all profiles" ON public.profiles;

-- Recreate as PERMISSIVE so they OR together (any one passing = access granted)
-- Block anonymous (not authenticated) access
CREATE POLICY "Authenticated users can search profiles"
ON public.profiles
FOR SELECT
TO authenticated
USING (true);

-- Keep admin access
CREATE POLICY "Admins can view all profiles"
ON public.profiles
FOR SELECT
TO authenticated
USING (is_admin(auth.uid()));
