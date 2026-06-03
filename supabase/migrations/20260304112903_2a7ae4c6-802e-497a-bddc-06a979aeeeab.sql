-- Fix is_admin() - add SET search_path = public
CREATE OR REPLACE FUNCTION public.is_admin(_user_id uuid DEFAULT auth.uid())
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.admin_users
    WHERE user_id = COALESCE(_user_id, auth.uid())
  );
$$;

-- Fix get_admin_role() - add SET search_path = public
CREATE OR REPLACE FUNCTION public.get_admin_role(_user_id uuid DEFAULT auth.uid())
RETURNS admin_role
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT role FROM public.admin_users
  WHERE user_id = COALESCE(_user_id, auth.uid())
  LIMIT 1;
$$;