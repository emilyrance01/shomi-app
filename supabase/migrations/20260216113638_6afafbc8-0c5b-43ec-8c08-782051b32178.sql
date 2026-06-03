
-- Fix direct_messages: drop all existing policies and recreate as PERMISSIVE

DROP POLICY IF EXISTS "Users can send messages" ON public.direct_messages;
DROP POLICY IF EXISTS "Users can view their own messages" ON public.direct_messages;
DROP POLICY IF EXISTS "Recipients can mark messages as read" ON public.direct_messages;

-- Create PERMISSIVE policies (default behavior when AS PERMISSIVE or no AS clause with explicit PERMISSIVE)
CREATE POLICY "Users can send messages"
ON public.direct_messages
AS PERMISSIVE
FOR INSERT
TO authenticated
WITH CHECK (auth.uid() = sender_id);

CREATE POLICY "Users can view their own messages"
ON public.direct_messages
AS PERMISSIVE
FOR SELECT
TO authenticated
USING ((auth.uid() = sender_id) OR (auth.uid() = recipient_id));

CREATE POLICY "Recipients can mark messages as read"
ON public.direct_messages
AS PERMISSIVE
FOR UPDATE
TO authenticated
USING (auth.uid() = recipient_id);
