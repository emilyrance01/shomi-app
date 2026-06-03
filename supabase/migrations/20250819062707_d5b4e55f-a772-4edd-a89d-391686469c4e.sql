-- Create function to check if a user is an admin
CREATE OR REPLACE FUNCTION is_admin(_user_id uuid)
RETURNS boolean
LANGUAGE sql
SECURITY DEFINER
AS $$
  SELECT EXISTS (
    SELECT 1 
    FROM admin_users 
    WHERE user_id = _user_id
  );
$$;

-- Create function to get admin role
CREATE OR REPLACE FUNCTION get_admin_role(_user_id uuid)
RETURNS admin_role
LANGUAGE sql
SECURITY DEFINER
AS $$
  SELECT role 
  FROM admin_users 
  WHERE user_id = _user_id
  LIMIT 1;
$$;

-- Insert the current authenticated user as a super admin
INSERT INTO admin_users (user_id, role, created_by) 
VALUES ('bd768ad1-9934-48ac-bf9b-1ccd9df0a3db', 'super_admin', 'bd768ad1-9934-48ac-bf9b-1ccd9df0a3db')
ON CONFLICT (user_id) DO NOTHING;