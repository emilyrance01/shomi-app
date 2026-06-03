
-- Create a function to notify on new direct messages
CREATE OR REPLACE FUNCTION public.notify_on_new_dm()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $function$
DECLARE
  sender_name text;
BEGIN
  -- Get sender display name
  SELECT display_name INTO sender_name
  FROM public.profiles
  WHERE user_id = NEW.sender_id
  LIMIT 1;

  -- Insert notification for the recipient
  INSERT INTO public.notifications (user_id, title, message, type, action_url)
  VALUES (
    NEW.recipient_id,
    'New Message',
    COALESCE(sender_name, 'Someone') || ': ' || LEFT(NEW.message, 100),
    'message',
    '/messages'
  );

  RETURN NEW;
END;
$function$;

-- Create trigger on direct_messages
CREATE TRIGGER on_new_direct_message
AFTER INSERT ON public.direct_messages
FOR EACH ROW
EXECUTE FUNCTION public.notify_on_new_dm();
