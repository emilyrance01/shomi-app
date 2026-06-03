-- Create a gallery table for hosts to showcase their venue/event images
CREATE TABLE public.host_gallery (
  id uuid NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  host_id uuid NOT NULL,
  image_url text NOT NULL,
  caption text,
  image_type text NOT NULL DEFAULT 'venue', -- 'venue', 'event', 'branding'
  created_at timestamp with time zone NOT NULL DEFAULT now(),
  updated_at timestamp with time zone NOT NULL DEFAULT now()
);

-- Enable RLS on host_gallery
ALTER TABLE public.host_gallery ENABLE ROW LEVEL SECURITY;

-- RLS policies for host_gallery
CREATE POLICY "Hosts can manage their own gallery"
ON public.host_gallery
FOR ALL
USING (host_id IN (
  SELECT hosts.id FROM hosts WHERE hosts.user_id = auth.uid()
))
WITH CHECK (host_id IN (
  SELECT hosts.id FROM hosts WHERE hosts.user_id = auth.uid()
));

CREATE POLICY "Anyone can view host gallery"
ON public.host_gallery
FOR SELECT
USING (true);

-- Add trigger for updated_at
CREATE TRIGGER update_host_gallery_updated_at
BEFORE UPDATE ON public.host_gallery
FOR EACH ROW
EXECUTE FUNCTION public.update_updated_at_column();