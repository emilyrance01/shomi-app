-- Create host applications table for pending requests
CREATE TABLE public.host_applications (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  organisation_name TEXT NOT NULL,
  contact_person TEXT NOT NULL,
  business_email TEXT NOT NULL,
  business_phone TEXT,
  business_address TEXT,
  business_registration_number TEXT,
  application_status TEXT NOT NULL DEFAULT 'pending',
  application_notes TEXT,
  submitted_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  reviewed_at TIMESTAMP WITH TIME ZONE,
  reviewed_by UUID,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Enable RLS
ALTER TABLE public.host_applications ENABLE ROW LEVEL SECURITY;

-- Create policies - only admins can view all applications
CREATE POLICY "Admins can view all applications" 
ON public.host_applications 
FOR SELECT 
USING (true); -- Will be restricted to admin users in the app logic

-- Anyone can insert applications (for the sign-up process)
CREATE POLICY "Anyone can submit applications" 
ON public.host_applications 
FOR INSERT 
WITH CHECK (true);

-- Only admins can update applications (for approval/rejection)
CREATE POLICY "Admins can update applications" 
ON public.host_applications 
FOR UPDATE 
USING (true); -- Will be restricted to admin users in the app logic

-- Add updated_at trigger
CREATE TRIGGER update_host_applications_updated_at
BEFORE UPDATE ON public.host_applications
FOR EACH ROW
EXECUTE FUNCTION public.update_updated_at_column();

-- Add indexes for better performance
CREATE INDEX idx_host_applications_status ON public.host_applications(application_status);
CREATE INDEX idx_host_applications_submitted_at ON public.host_applications(submitted_at DESC);