
-- Fix hosted_events: ensure the ALL policy has WITH CHECK so INSERT + SELECT works
DROP POLICY IF EXISTS "Hosts can manage their own events" ON public.hosted_events;
CREATE POLICY "Hosts can manage their own events"
ON public.hosted_events FOR ALL
TO authenticated
USING (host_id IN (SELECT hosts.id FROM hosts WHERE hosts.user_id = auth.uid()))
WITH CHECK (host_id IN (SELECT hosts.id FROM hosts WHERE hosts.user_id = auth.uid()));
