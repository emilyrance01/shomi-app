
-- Block anonymous access to profiles table
CREATE POLICY "Block anonymous access to profiles"
ON public.profiles
FOR SELECT
TO anon
USING (false);

-- Block anonymous/public SELECT access to host_applications
CREATE POLICY "Block anonymous access to host_applications"
ON public.host_applications
FOR SELECT
TO anon
USING (false);

-- Allow applicants to view their own applications
CREATE POLICY "Users can view their own applications"
ON public.host_applications
FOR SELECT
USING (auth.uid() = submitted_by);
