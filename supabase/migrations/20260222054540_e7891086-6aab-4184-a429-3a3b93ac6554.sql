
-- 1. Fix event_attendees INSERT RLS: allow event creators to add themselves
DROP POLICY IF EXISTS "Users can join public events" ON public.event_attendees;
CREATE POLICY "Users can join public events or own events" ON public.event_attendees
  FOR INSERT WITH CHECK (
    (auth.uid() = user_id) AND (
      -- Event is public
      EXISTS (
        SELECT 1 FROM user_created_events
        WHERE user_created_events.event_id = event_attendees.event_id
          AND user_created_events.is_private = false
      )
      -- OR user is the event creator
      OR EXISTS (
        SELECT 1 FROM user_created_events
        WHERE user_created_events.event_id = event_attendees.event_id
          AND user_created_events.creator_id = auth.uid()
      )
      -- OR user has an accepted invitation
      OR EXISTS (
        SELECT 1 FROM event_invitations
        WHERE event_invitations.event_id = event_attendees.event_id
          AND event_invitations.invited_user_id = auth.uid()
          AND event_invitations.status = 'accepted'
      )
      -- OR user has a pending invitation (RSVP'ing)
      OR EXISTS (
        SELECT 1 FROM event_invitations
        WHERE event_invitations.event_id = event_attendees.event_id
          AND event_invitations.invited_user_id = auth.uid()
      )
    )
  );

-- 2. Also fix SELECT to let invited users see attendees
DROP POLICY IF EXISTS "Users can view event attendees for events they can see" ON public.event_attendees;
CREATE POLICY "Users can view event attendees for accessible events" ON public.event_attendees
  FOR SELECT USING (
    EXISTS (
      SELECT 1 FROM user_created_events
      WHERE user_created_events.event_id = event_attendees.event_id
        AND (
          user_created_events.is_private = false
          OR user_created_events.creator_id = auth.uid()
          OR EXISTS (
            SELECT 1 FROM event_invitations
            WHERE event_invitations.event_id = event_attendees.event_id
              AND event_invitations.invited_user_id = auth.uid()
          )
        )
    )
  );

-- 3. Create trigger to notify attendees when event is updated
CREATE OR REPLACE FUNCTION public.notify_attendees_on_event_update()
  RETURNS trigger
  LANGUAGE plpgsql
  SECURITY DEFINER
  SET search_path TO 'public'
AS $function$
DECLARE
  attendee_record RECORD;
  change_details TEXT := '';
BEGIN
  -- Build change description
  IF OLD.title IS DISTINCT FROM NEW.title THEN
    change_details := change_details || 'Title changed. ';
  END IF;
  IF OLD.start_date IS DISTINCT FROM NEW.start_date THEN
    change_details := change_details || 'Start time updated. ';
  END IF;
  IF OLD.end_date IS DISTINCT FROM NEW.end_date THEN
    change_details := change_details || 'End time updated. ';
  END IF;
  IF OLD.location IS DISTINCT FROM NEW.location THEN
    change_details := change_details || 'Location changed. ';
  END IF;
  IF OLD.description IS DISTINCT FROM NEW.description THEN
    change_details := change_details || 'Description updated. ';
  END IF;

  -- Only notify if something meaningful changed
  IF change_details = '' THEN
    RETURN NEW;
  END IF;

  -- Notify all attendees except the creator
  FOR attendee_record IN
    SELECT ea.user_id FROM event_attendees ea
    WHERE ea.event_id = NEW.event_id
      AND ea.user_id <> NEW.creator_id
  LOOP
    INSERT INTO public.notifications (user_id, title, message, type, action_url)
    VALUES (
      attendee_record.user_id,
      'Event Updated: ' || NEW.title,
      change_details,
      'event_update',
      '/events/' || NEW.event_id
    );
  END LOOP;

  RETURN NEW;
END;
$function$;

CREATE TRIGGER on_event_update
  AFTER UPDATE ON public.user_created_events
  FOR EACH ROW
  EXECUTE FUNCTION public.notify_attendees_on_event_update();
