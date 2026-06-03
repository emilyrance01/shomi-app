-- Create user_created_events table for personal events
CREATE TABLE public.user_created_events (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  event_id TEXT NOT NULL UNIQUE,
  creator_id UUID NOT NULL,
  title TEXT NOT NULL,
  description TEXT,
  start_date TIMESTAMP WITH TIME ZONE NOT NULL,
  end_date TIMESTAMP WITH TIME ZONE NOT NULL,
  location TEXT NOT NULL,
  category TEXT,
  max_capacity INTEGER,
  is_private BOOLEAN NOT NULL DEFAULT false,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Enable Row Level Security
ALTER TABLE public.user_created_events ENABLE ROW LEVEL SECURITY;

-- Create policies for user_created_events
CREATE POLICY "Users can create their own events" 
ON public.user_created_events 
FOR INSERT 
WITH CHECK (auth.uid() = creator_id);

CREATE POLICY "Users can view their own events" 
ON public.user_created_events 
FOR SELECT 
USING (auth.uid() = creator_id);

CREATE POLICY "Users can view public events" 
ON public.user_created_events 
FOR SELECT 
USING (is_private = false);

CREATE POLICY "Users can view private events they're invited to"
ON public.user_created_events
FOR SELECT
USING (
  is_private = true AND (
    auth.uid() = creator_id OR 
    EXISTS (
      SELECT 1 FROM event_invitations 
      WHERE event_id = user_created_events.event_id 
      AND invited_user_id = auth.uid()
      AND status = 'accepted'
    )
  )
);

CREATE POLICY "Users can update their own events" 
ON public.user_created_events 
FOR UPDATE 
USING (auth.uid() = creator_id);

CREATE POLICY "Users can delete their own events" 
ON public.user_created_events 
FOR DELETE 
USING (auth.uid() = creator_id);

-- Create event_invitations table for friend invitations
CREATE TABLE public.event_invitations (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  event_id TEXT NOT NULL,
  invited_user_id UUID NOT NULL,
  invited_by_user_id UUID NOT NULL,
  status TEXT NOT NULL DEFAULT 'pending',
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  UNIQUE(event_id, invited_user_id)
);

-- Enable RLS for event_invitations
ALTER TABLE public.event_invitations ENABLE ROW LEVEL SECURITY;

-- Policies for event_invitations
CREATE POLICY "Event creators can invite users"
ON public.event_invitations
FOR INSERT
WITH CHECK (
  auth.uid() = invited_by_user_id AND
  EXISTS (
    SELECT 1 FROM user_created_events 
    WHERE event_id = event_invitations.event_id 
    AND creator_id = auth.uid()
  )
);

CREATE POLICY "Users can view their own invitations"
ON public.event_invitations
FOR SELECT
USING (auth.uid() = invited_user_id);

CREATE POLICY "Event creators can view their sent invitations"
ON public.event_invitations
FOR SELECT
USING (auth.uid() = invited_by_user_id);

CREATE POLICY "Users can update their own invitation responses"
ON public.event_invitations
FOR UPDATE
USING (auth.uid() = invited_user_id);

-- Create event_attendees table for tracking who's going
CREATE TABLE public.event_attendees (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  event_id TEXT NOT NULL,
  user_id UUID NOT NULL,
  status TEXT NOT NULL DEFAULT 'going',
  joined_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  UNIQUE(event_id, user_id)
);

-- Enable RLS for event_attendees
ALTER TABLE public.event_attendees ENABLE ROW LEVEL SECURITY;

-- Policies for event_attendees
CREATE POLICY "Users can join public events"
ON public.event_attendees
FOR INSERT
WITH CHECK (
  auth.uid() = user_id AND (
    EXISTS (
      SELECT 1 FROM user_created_events 
      WHERE event_id = event_attendees.event_id 
      AND is_private = false
    ) OR
    EXISTS (
      SELECT 1 FROM event_invitations
      WHERE event_id = event_attendees.event_id
      AND invited_user_id = auth.uid()
      AND status = 'accepted'
    )
  )
);

CREATE POLICY "Users can view event attendees for events they can see"
ON public.event_attendees
FOR SELECT
USING (
  EXISTS (
    SELECT 1 FROM user_created_events 
    WHERE event_id = event_attendees.event_id 
    AND (
      is_private = false OR 
      creator_id = auth.uid() OR
      EXISTS (
        SELECT 1 FROM event_invitations
        WHERE event_id = event_attendees.event_id
        AND invited_user_id = auth.uid()
        AND status = 'accepted'
      )
    )
  )
);

CREATE POLICY "Users can update their own attendance"
ON public.event_attendees
FOR UPDATE
USING (auth.uid() = user_id);

CREATE POLICY "Users can remove themselves from events"
ON public.event_attendees
FOR DELETE
USING (auth.uid() = user_id);

-- Add triggers for updating timestamps
CREATE TRIGGER update_user_created_events_updated_at
BEFORE UPDATE ON public.user_created_events
FOR EACH ROW
EXECUTE FUNCTION public.update_updated_at_column();

CREATE TRIGGER update_event_invitations_updated_at
BEFORE UPDATE ON public.event_invitations
FOR EACH ROW
EXECUTE FUNCTION public.update_updated_at_column();