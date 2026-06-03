-- Create proper admin user for Shomi staff
-- Add an admin user for one of the existing accounts
INSERT INTO public.admin_users (user_id, role, created_by)
SELECT 
  'f4d0ca65-769f-4734-810b-7094a9689c36'::uuid, -- emilyrance01+1@gmail.com
  'super_admin'::admin_role,
  'f4d0ca65-769f-4734-810b-7094a9689c36'::uuid
WHERE NOT EXISTS (
  SELECT 1 FROM public.admin_users WHERE user_id = 'f4d0ca65-769f-4734-810b-7094a9689c36'::uuid
);