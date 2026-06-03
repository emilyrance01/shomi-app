-- Update user_events table to support multiple statuses including 'liked'
-- First, let's see what statuses we currently have and add 'liked' as an option

-- Add a check constraint to ensure valid status values
ALTER TABLE public.user_events 
DROP CONSTRAINT IF EXISTS user_events_status_check;

ALTER TABLE public.user_events 
ADD CONSTRAINT user_events_status_check 
CHECK (status IN ('going', 'liked', 'interested', 'not_going'));

-- Update the default status comment for clarity
COMMENT ON COLUMN public.user_events.status IS 'User status for the event: going, liked, interested, not_going';