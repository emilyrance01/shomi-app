-- Add business types enum
CREATE TYPE public.business_type AS ENUM ('venue', 'band', 'team', 'host');

-- Add columns to hosts table for enhanced business signup
ALTER TABLE public.hosts 
ADD COLUMN business_type public.business_type DEFAULT 'venue',
ADD COLUMN genres text[] DEFAULT '{}',
ADD COLUMN description text,
ADD COLUMN website_url text,
ADD COLUMN social_media_handles jsonb DEFAULT '{}',
ADD COLUMN capacity integer,
ADD COLUMN venue_features text[] DEFAULT '{}',
ADD COLUMN target_audience text[] DEFAULT '{}',
ADD COLUMN price_range text,
ADD COLUMN operating_hours jsonb DEFAULT '{}',
ADD COLUMN location_coordinates point;

-- Update host_applications table with same fields
ALTER TABLE public.host_applications
ADD COLUMN business_type public.business_type DEFAULT 'venue',
ADD COLUMN genres text[] DEFAULT '{}',
ADD COLUMN description text,
ADD COLUMN website_url text,
ADD COLUMN social_media_handles jsonb DEFAULT '{}',
ADD COLUMN capacity integer,
ADD COLUMN venue_features text[] DEFAULT '{}',
ADD COLUMN target_audience text[] DEFAULT '{}',
ADD COLUMN price_range text,
ADD COLUMN operating_hours jsonb DEFAULT '{}';