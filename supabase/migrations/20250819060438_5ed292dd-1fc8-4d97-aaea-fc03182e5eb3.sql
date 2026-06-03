-- Grant admin role to ask@shomievents.com (now that the user exists)
INSERT INTO public.admin_users (user_id, role, created_by)
SELECT u.id, 'super_admin'::admin_role, u.id
FROM auth.users u
WHERE u.email = 'ask@shomievents.com'
  AND NOT EXISTS (
    SELECT 1 FROM public.admin_users a WHERE a.user_id = u.id
  );