-- Add image_url to user_created_events and set cover image for the specified event
ALTER TABLE public.user_created_events
  ADD COLUMN IF NOT EXISTS image_url TEXT;

-- Set the uploaded cover image for the requested event
UPDATE public.user_created_events
SET image_url = '/lovable-uploads/deb8f1ce-5ec8-45ea-97b4-02e80450fea5.png'
WHERE event_id = '7ba5dbd2-1034-408f-ba8f-7e136bfaebc6';