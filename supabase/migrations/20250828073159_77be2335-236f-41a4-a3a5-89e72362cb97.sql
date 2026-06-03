-- Add missing location column to hosted_events to match app payload
ALTER TABLE public.hosted_events
ADD COLUMN IF NOT EXISTS location TEXT;