
-- Fix direct_messages RLS policies - convert from RESTRICTIVE to PERMISSIVE

DROP POLICY IF EXISTS "Users can send messages" ON public.direct_messages;
CREATE POLICY "Users can send messages"
ON public.direct_messages
FOR INSERT
TO authenticated
WITH CHECK (auth.uid() = sender_id);

DROP POLICY IF EXISTS "Users can view their own messages" ON public.direct_messages;
CREATE POLICY "Users can view their own messages"
ON public.direct_messages
FOR SELECT
TO authenticated
USING ((auth.uid() = sender_id) OR (auth.uid() = recipient_id));

DROP POLICY IF EXISTS "Recipients can mark messages as read" ON public.direct_messages;
CREATE POLICY "Recipients can mark messages as read"
ON public.direct_messages
FOR UPDATE
TO authenticated
USING (auth.uid() = recipient_id);
