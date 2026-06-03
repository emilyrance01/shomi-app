-- Create storage bucket for event images
INSERT INTO storage.buckets (id, name, public) VALUES ('event-images', 'event-images', true);

-- Create RLS policies for event images bucket
CREATE POLICY "Allow hosts to upload event images" 
ON storage.objects 
FOR INSERT 
WITH CHECK (
  bucket_id = 'event-images' 
  AND auth.uid() IN (
    SELECT user_id FROM public.hosts WHERE verification_status = 'verified'
  )
);

CREATE POLICY "Allow public access to event images" 
ON storage.objects 
FOR SELECT 
USING (bucket_id = 'event-images');

CREATE POLICY "Allow hosts to update their event images" 
ON storage.objects 
FOR UPDATE 
USING (
  bucket_id = 'event-images' 
  AND auth.uid() IN (
    SELECT user_id FROM public.hosts WHERE verification_status = 'verified'
  )
);

CREATE POLICY "Allow hosts to delete their event images" 
ON storage.objects 
FOR DELETE 
USING (
  bucket_id = 'event-images' 
  AND auth.uid() IN (
    SELECT user_id FROM public.hosts WHERE verification_status = 'verified'
  )
);