
-- Update the welcome DM trigger function with new message
CREATE OR REPLACE FUNCTION public.send_welcome_dm()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $$
BEGIN
  IF NEW.user_id = '00000000-0000-0000-0000-000000000001' THEN
    RETURN NEW;
  END IF;

  INSERT INTO public.direct_messages (sender_id, recipient_id, message)
  VALUES (
    '00000000-0000-0000-0000-000000000001',
    NEW.user_id,
    'Hey ' || COALESCE(NEW.display_name, 'there') || '! 👋 Welcome to Shomi! We''re a new platform and we''d love your feedback as we grow. If you have any questions, ideas, or just want to say hi, drop us a line at ask@shomievents.com — we''re all ears! 🎉'
  );

  RETURN NEW;
END;
$$;
