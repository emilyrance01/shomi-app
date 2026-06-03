
-- Add virtual event support to hosted_events
ALTER TABLE public.hosted_events
  ADD COLUMN IF NOT EXISTS is_virtual boolean NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS virtual_url text;

-- Add virtual event support to user_created_events
ALTER TABLE public.user_created_events
  ADD COLUMN IF NOT EXISTS is_virtual boolean NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS virtual_url text;
