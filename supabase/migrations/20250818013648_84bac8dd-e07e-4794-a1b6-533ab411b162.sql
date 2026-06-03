-- CRITICAL SECURITY FIXES - Phase 1: Protect User Data

-- 1. Fix Profiles Table - Remove public access policy
DROP POLICY IF EXISTS "Profiles are viewable by everyone" ON public.profiles;

-- Create secure profile viewing policies
CREATE POLICY "Users can view their own profile" 
ON public.profiles 
FOR SELECT 
USING (auth.uid() = user_id);

CREATE POLICY "Users can view profiles of people they follow" 
ON public.profiles 
FOR SELECT 
USING (
  EXISTS (
    SELECT 1 FROM public.user_follows 
    WHERE follower_id = auth.uid() 
    AND following_id = profiles.user_id
  )
);

-- 2. Fix Profile Gallery - Remove public access policy
DROP POLICY IF EXISTS "Gallery is viewable by everyone" ON public.profile_gallery;

-- Create secure gallery viewing policies  
CREATE POLICY "Users can view their own gallery" 
ON public.profile_gallery 
FOR SELECT 
USING (auth.uid() = user_id);

CREATE POLICY "Users can view gallery of people they follow" 
ON public.profile_gallery 
FOR SELECT 
USING (
  EXISTS (
    SELECT 1 FROM public.user_follows 
    WHERE follower_id = auth.uid() 
    AND following_id = profile_gallery.user_id
  )
);

-- 3. Add missing RLS policy for Shomi Login table
ALTER TABLE "Shomi Login" ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Only admins can access Shomi Login" 
ON "Shomi Login" 
FOR ALL 
USING (false); -- Completely restrict access until proper admin roles are defined

-- 4. Secure user-created events location data
DROP POLICY IF EXISTS "Users can view public events" ON public.user_created_events;

-- More restrictive event viewing policy
CREATE POLICY "Users can view public event basic info" 
ON public.user_created_events 
FOR SELECT 
USING (
  is_private = false AND (
    -- Hide precise location unless user is attending or invited
    CASE 
      WHEN auth.uid() IS NULL THEN latitude IS NULL AND longitude IS NULL
      WHEN creator_id = auth.uid() THEN true
      WHEN EXISTS (
        SELECT 1 FROM public.event_attendees 
        WHERE event_id = user_created_events.event_id 
        AND user_id = auth.uid()
      ) THEN true
      WHEN EXISTS (
        SELECT 1 FROM public.event_invitations 
        WHERE event_id = user_created_events.event_id 
        AND invited_user_id = auth.uid() 
        AND status IN ('accepted', 'pending')
      ) THEN true
      ELSE latitude IS NULL AND longitude IS NULL
    END
  )
);

-- 5. Update database functions for security
DROP FUNCTION IF EXISTS public.handle_new_user();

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

DROP FUNCTION IF EXISTS public.calculate_distance(numeric, numeric, numeric, numeric);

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
    r numeric := 6371; -- Earth's radius in kilometers
BEGIN
    dlat := radians(lat2 - lat1);
    dlon := radians(lon2 - lon1);
    a := sin(dlat/2) * sin(dlat/2) + cos(radians(lat1)) * cos(radians(lat2)) * sin(dlon/2) * sin(dlon/2);
    c := 2 * atan2(sqrt(a), sqrt(1-a));
    RETURN r * c;
END;
$$;