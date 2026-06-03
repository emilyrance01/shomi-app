-- Create user_preferences table for per-user recommendation settings
CREATE TABLE IF NOT EXISTS public.user_preferences (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  -- Core preference fields
  genres text[] DEFAULT '{}',
  interests text[] DEFAULT '{}',
  location text,
  latitude numeric,
  longitude numeric,
  max_distance_km integer DEFAULT 25,
  budget_min numeric DEFAULT 0,
  budget_max numeric DEFAULT 0,
  days text[] DEFAULT '{}',              -- e.g. ['mon','tue','fri']
  time_of_day text[] DEFAULT '{}',       -- e.g. ['morning','evening']
  crowd_size text[] DEFAULT '{}',        -- e.g. ['intimate','medium','large']
  accessibility text[] DEFAULT '{}',     -- e.g. ['wheelchair','hearing','visual']
  notifications jsonb DEFAULT jsonb_build_object(
    'email_recommendations', true,
    'push_recommendations', true
  )
);

-- Ensure one preferences row per user
CREATE UNIQUE INDEX IF NOT EXISTS user_preferences_user_id_key ON public.user_preferences (user_id);

-- Enable RLS
ALTER TABLE public.user_preferences ENABLE ROW LEVEL SECURITY;

-- Policies
CREATE POLICY "Users can view their own preferences"
ON public.user_preferences
FOR SELECT
USING (auth.uid() = user_id);

CREATE POLICY "Users can insert their own preferences"
ON public.user_preferences
FOR INSERT
WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update their own preferences"
ON public.user_preferences
FOR UPDATE
USING (auth.uid() = user_id);

-- Updated_at trigger
CREATE TRIGGER user_preferences_set_updated_at
BEFORE UPDATE ON public.user_preferences
FOR EACH ROW
EXECUTE FUNCTION public.update_updated_at_column();