-- Create venue_posts table for businesses to showcase their venue
CREATE TABLE public.venue_posts (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  venue_id UUID NOT NULL,
  host_id UUID NOT NULL,
  title TEXT NOT NULL,
  content TEXT,
  image_urls TEXT[] DEFAULT '{}',
  post_type TEXT NOT NULL DEFAULT 'general' CHECK (post_type IN ('general', 'event', 'facility', 'review')),
  is_featured BOOLEAN DEFAULT false,
  status TEXT NOT NULL DEFAULT 'published' CHECK (status IN ('draft', 'published', 'archived')),
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Enable Row Level Security
ALTER TABLE public.venue_posts ENABLE ROW LEVEL SECURITY;

-- Create policies for venue posts
CREATE POLICY "Hosts can manage their venue posts" 
ON public.venue_posts 
FOR ALL 
USING (host_id IN ( SELECT hosts.id FROM hosts WHERE hosts.user_id = auth.uid()));

CREATE POLICY "Published venue posts are viewable by everyone" 
ON public.venue_posts 
FOR SELECT 
USING (status = 'published');

-- Create trigger for automatic timestamp updates
CREATE TRIGGER update_venue_posts_updated_at
BEFORE UPDATE ON public.venue_posts
FOR EACH ROW
EXECUTE FUNCTION public.update_updated_at_column();

-- Add foreign key constraints (informational - not enforced due to RLS)
COMMENT ON TABLE public.venue_posts IS 'Posts created by hosts to showcase their venues with photos and descriptions';
COMMENT ON COLUMN public.venue_posts.venue_id IS 'References venues.id';
COMMENT ON COLUMN public.venue_posts.host_id IS 'References hosts.id';