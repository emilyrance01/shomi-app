-- Allow all authenticated users to view published and approved hosted events
CREATE POLICY "Anyone can view published approved events"
ON public.hosted_events
FOR SELECT
TO authenticated
USING (status = 'published' AND approval_status = 'approved');