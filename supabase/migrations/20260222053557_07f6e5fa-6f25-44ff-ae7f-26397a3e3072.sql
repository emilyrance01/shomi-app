
CREATE OR REPLACE FUNCTION public.notify_on_follow_request()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE
  sender_name text;
BEGIN
  -- Only notify on pending requests
  IF NEW.status <> 'pending' THEN
    RETURN NEW;
  END IF;

  -- Get sender display name
  SELECT display_name INTO sender_name
  FROM public.profiles
  WHERE user_id = NEW.follower_id
  LIMIT 1;

  -- Insert notification for the target user
  INSERT INTO public.notifications (user_id, title, message, type, action_url)
  VALUES (
    NEW.following_id,
    'New Follow Request',
    COALESCE(sender_name, 'Someone') || ' wants to follow you',
    'follow_request',
    '/profile'
  );

  RETURN NEW;
END;
$function$;

CREATE TRIGGER on_follow_request_insert
  AFTER INSERT ON public.user_follows
  FOR EACH ROW
  EXECUTE FUNCTION public.notify_on_follow_request();
