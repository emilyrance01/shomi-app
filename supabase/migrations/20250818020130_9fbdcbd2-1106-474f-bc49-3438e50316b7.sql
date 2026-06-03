-- SECURITY FIXES - Phase 1 and recursion fix

-- 1) Profiles: remove public access and allow self + followers
DROP POLICY IF EXISTS "Profiles are viewable by everyone" ON public.profiles;
CREATE POLICY "Users can view their own profile"
ON public.profiles
FOR SELECT
USING (auth.uid() = user_id);
CREATE POLICY "Users can view profiles of people they follow"
ON public.profiles
FOR SELECT
USING (
  EXISTS (
    SELECT 1 FROM public.user_follows f
    WHERE f.follower_id = auth.uid()
      AND f.following_id = profiles.user_id
  )
);

-- 2) Profile gallery: remove public access and allow self + followers
DROP POLICY IF EXISTS "Gallery is viewable by everyone" ON public.profile_gallery;
CREATE POLICY "Users can view their own gallery"
ON public.profile_gallery
FOR SELECT
USING (auth.uid() = user_id);
CREATE POLICY "Users can view gallery of people they follow"
ON public.profile_gallery
FOR SELECT
USING (
  EXISTS (
    SELECT 1 FROM public.user_follows f
    WHERE f.follower_id = auth.uid()
      AND f.following_id = profile_gallery.user_id
  )
);

-- 3) Shomi Login: enable RLS and deny by default
ALTER TABLE "Shomi Login" ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Only admins can access Shomi Login" ON "Shomi Login";
CREATE POLICY "Deny all access for now"
ON "Shomi Login"
FOR ALL
USING (false);

-- 4) Fix infinite recursion for event_group_members SELECT policy
-- Create helper function that bypasses RLS using SECURITY DEFINER
CREATE OR REPLACE FUNCTION public.is_member_of_group(_group_id uuid, _user_id uuid DEFAULT auth.uid())
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.event_group_members egm
    WHERE egm.group_id = _group_id
      AND egm.user_id = COALESCE(_user_id, auth.uid())
  );
$$;

-- Replace the problematic SELECT policy on event_group_members
DROP POLICY IF EXISTS "Users can view group members for groups they're in" ON public.event_group_members;
CREATE POLICY "Users can view group members for groups they're in"
ON public.event_group_members
FOR SELECT
USING (
  public.is_member_of_group(event_group_members.group_id, auth.uid())
);

-- Also fix event_groups SELECT policy to use the helper function
DROP POLICY IF EXISTS "Users can view groups they're members of" ON public.event_groups;
CREATE POLICY "Users can view groups they're members of"
ON public.event_groups
FOR SELECT
USING (
  auth.uid() = creator_id OR public.is_member_of_group(event_groups.id, auth.uid())
);

-- 5) Harden functions search_path (no drop needed)
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  INSERT INTO public.profiles (user_id, email, display_name)
  VALUES (
    NEW.id,
    NEW.email,
    COALESCE(NEW.raw_user_meta_data->>'display_name', split_part(NEW.email, '@', 1))
  );
  RETURN NEW;
END;
$$;

CREATE OR REPLACE FUNCTION public.calculate_distance(lat1 numeric, lon1 numeric, lat2 numeric, lon2 numeric)
RETURNS numeric
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
    dlat numeric;
    dlon numeric;
    a numeric;
    c numeric;
    r numeric := 6371; -- km
BEGIN
    dlat := radians(lat2 - lat1);
    dlon := radians(lon2 - lon1);
    a := sin(dlat/2) * sin(dlat/2) + cos(radians(lat1)) * cos(radians(lat2)) * sin(dlon/2) * sin(dlon/2);
    c := 2 * atan2(sqrt(a), sqrt(1-a));
    RETURN r * c;
END;
$$;