-- Create venues table for host organizations
CREATE TABLE public.venues (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  host_id UUID NOT NULL,
  name TEXT NOT NULL,
  description TEXT,
  address TEXT,
  city TEXT,
  country TEXT,
  capacity INTEGER,
  venue_type TEXT,
  amenities TEXT[],
  contact_email TEXT,
  contact_phone TEXT,
  website_url TEXT,
  image_urls TEXT[],
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Create hosts table for venue managers/event organizers
CREATE TABLE public.hosts (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID NOT NULL UNIQUE,
  organization_name TEXT NOT NULL,
  contact_person TEXT NOT NULL,
  business_email TEXT NOT NULL,
  business_phone TEXT,
  business_address TEXT,
  business_registration_number TEXT,
  verification_status TEXT NOT NULL DEFAULT 'pending',
  subscription_plan TEXT DEFAULT 'free',
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Create hosted_events table for events created by hosts
CREATE TABLE public.hosted_events (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  host_id UUID NOT NULL,
  venue_id UUID,
  event_id TEXT NOT NULL UNIQUE, -- External event ID from event API
  title TEXT NOT NULL,
  description TEXT,
  start_date TIMESTAMP WITH TIME ZONE NOT NULL,
  end_date TIMESTAMP WITH TIME ZONE NOT NULL,
  max_capacity INTEGER,
  ticket_price DECIMAL(10,2),
  currency TEXT DEFAULT 'USD',
  status TEXT NOT NULL DEFAULT 'draft',
  approval_status TEXT NOT NULL DEFAULT 'pending',
  category TEXT,
  tags TEXT[],
  image_url TEXT,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Create event_analytics table for tracking metrics
CREATE TABLE public.event_analytics (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  hosted_event_id UUID NOT NULL,
  date DATE NOT NULL,
  views INTEGER DEFAULT 0,
  registrations INTEGER DEFAULT 0,
  check_ins INTEGER DEFAULT 0,
  revenue DECIMAL(10,2) DEFAULT 0,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  UNIQUE(hosted_event_id, date)
);

-- Enable Row Level Security
ALTER TABLE public.venues ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.hosts ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.hosted_events ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.event_analytics ENABLE ROW LEVEL SECURITY;

-- Create RLS policies for venues
CREATE POLICY "Hosts can view their own venues" 
ON public.venues 
FOR SELECT 
USING (host_id IN (SELECT id FROM hosts WHERE user_id = auth.uid()));

CREATE POLICY "Hosts can create venues" 
ON public.venues 
FOR INSERT 
WITH CHECK (host_id IN (SELECT id FROM hosts WHERE user_id = auth.uid()));

CREATE POLICY "Hosts can update their own venues" 
ON public.venues 
FOR UPDATE 
USING (host_id IN (SELECT id FROM hosts WHERE user_id = auth.uid()));

CREATE POLICY "Hosts can delete their own venues" 
ON public.venues 
FOR DELETE 
USING (host_id IN (SELECT id FROM hosts WHERE user_id = auth.uid()));

-- Create RLS policies for hosts
CREATE POLICY "Users can view their own host profile" 
ON public.hosts 
FOR SELECT 
USING (auth.uid() = user_id);

CREATE POLICY "Users can create their own host profile" 
ON public.hosts 
FOR INSERT 
WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update their own host profile" 
ON public.hosts 
FOR UPDATE 
USING (auth.uid() = user_id);

-- Create RLS policies for hosted_events
CREATE POLICY "Hosts can manage their own events" 
ON public.hosted_events 
FOR ALL 
USING (host_id IN (SELECT id FROM hosts WHERE user_id = auth.uid()));

-- Create RLS policies for event_analytics
CREATE POLICY "Hosts can view their event analytics" 
ON public.event_analytics 
FOR SELECT 
USING (hosted_event_id IN (SELECT id FROM hosted_events WHERE host_id IN (SELECT id FROM hosts WHERE user_id = auth.uid())));

CREATE POLICY "System can insert analytics" 
ON public.event_analytics 
FOR INSERT 
WITH CHECK (true);

CREATE POLICY "System can update analytics" 
ON public.event_analytics 
FOR UPDATE 
USING (true);

-- Add foreign key constraints
ALTER TABLE public.venues 
ADD CONSTRAINT fk_venues_host_id 
FOREIGN KEY (host_id) REFERENCES public.hosts(id) ON DELETE CASCADE;

ALTER TABLE public.hosted_events 
ADD CONSTRAINT fk_hosted_events_host_id 
FOREIGN KEY (host_id) REFERENCES public.hosts(id) ON DELETE CASCADE;

ALTER TABLE public.hosted_events 
ADD CONSTRAINT fk_hosted_events_venue_id 
FOREIGN KEY (venue_id) REFERENCES public.venues(id) ON DELETE SET NULL;

ALTER TABLE public.event_analytics 
ADD CONSTRAINT fk_event_analytics_hosted_event_id 
FOREIGN KEY (hosted_event_id) REFERENCES public.hosted_events(id) ON DELETE CASCADE;

-- Create triggers for updated_at columns
CREATE TRIGGER update_venues_updated_at
BEFORE UPDATE ON public.venues
FOR EACH ROW
EXECUTE FUNCTION public.update_updated_at_column();

CREATE TRIGGER update_hosts_updated_at
BEFORE UPDATE ON public.hosts
FOR EACH ROW
EXECUTE FUNCTION public.update_updated_at_column();

CREATE TRIGGER update_hosted_events_updated_at
BEFORE UPDATE ON public.hosted_events
FOR EACH ROW
EXECUTE FUNCTION public.update_updated_at_column();

CREATE TRIGGER update_event_analytics_updated_at
BEFORE UPDATE ON public.event_analytics
FOR EACH ROW
EXECUTE FUNCTION public.update_updated_at_column();