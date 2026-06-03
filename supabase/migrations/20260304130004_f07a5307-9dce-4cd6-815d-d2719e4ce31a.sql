
-- Create trigger function to send welcome DM to new users
CREATE OR REPLACE FUNCTION public.send_welcome_dm()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $$
BEGIN
  -- Don't send welcome message to the system account itself
  IF NEW.user_id = '00000000-0000-0000-0000-000000000001' THEN
    RETURN NEW;
  END IF;

  INSERT INTO public.direct_messages (sender_id, recipient_id, message)
  VALUES (
    '00000000-0000-0000-0000-000000000001',
    NEW.user_id,
    'Hey ' || COALESCE(NEW.display_name, 'there') || '! 👋 Welcome to Shomi! We''re so excited to have you here. Explore events near you, connect with friends, and never miss out on what''s happening. If you need any help, we''re just a message away. Enjoy! 🎉'
  );

  RETURN NEW;
END;
$$;

-- Create trigger on profiles table
CREATE TRIGGER on_new_profile_welcome_dm
  AFTER INSERT ON public.profiles
  FOR EACH ROW
  EXECUTE FUNCTION public.send_welcome_dm();
