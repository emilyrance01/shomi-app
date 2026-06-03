-- Add latitude and longitude fields to both event tables for map functionality

-- Add location coordinates to user_created_events table
ALTER TABLE public.user_created_events 
ADD COLUMN latitude numeric,
ADD COLUMN longitude numeric;

-- Add location coordinates to hosted_events table  
ALTER TABLE public.hosted_events
ADD COLUMN latitude numeric,
ADD COLUMN longitude numeric;

-- Create index for efficient location-based queries
CREATE INDEX idx_user_created_events_location ON public.user_created_events (latitude, longitude);
CREATE INDEX idx_hosted_events_location ON public.hosted_events (latitude, longitude);

-- Add a function to calculate distance between two points (for proximity searches)
CREATE OR REPLACE FUNCTION public.calculate_distance(lat1 numeric, lon1 numeric, lat2 numeric, lon2 numeric)
RETURNS numeric AS $$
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
$$ LANGUAGE plpgsql;