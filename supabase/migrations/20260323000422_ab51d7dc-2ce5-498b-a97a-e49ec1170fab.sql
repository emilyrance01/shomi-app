
-- Table to store shareable invite links for events
CREATE TABLE public.event_invite_links (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  event_id text NOT NULL,
  created_by uuid NOT NULL,
  token text NOT NULL DEFAULT encode(gen_random_bytes(16), 'hex'),
  max_uses integer DEFAULT NULL,
  use_count integer NOT NULL DEFAULT 0,
  expires_at timestamp with time zone DEFAULT NULL,
  created_at timestamp with time zone NOT NULL DEFAULT now(),
  UNIQUE(token)
);

-- Table to track which invite tokens have been claimed after signup
CREATE TABLE public.event_invite_claims (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  token text NOT NULL,
  user_id uuid NOT NULL,
  claimed_at timestamp with time zone NOT NULL DEFAULT now(),
  UNIQUE(token, user_id)
);

ALTER TABLE public.event_invite_links ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.event_invite_claims ENABLE ROW LEVEL SECURITY;

-- Anyone (even anon) can read invite links by token (needed for the landing page)
CREATE POLICY "Anyone can view invite links by token"
ON public.event_invite_links FOR SELECT TO public
USING (true);

-- Authenticated users can create invite links for their own events
CREATE POLICY "Creators can create invite links"
ON public.event_invite_links FOR INSERT TO authenticated
WITH CHECK (auth.uid() = created_by);

-- Claims: authenticated users can insert their own claims
CREATE POLICY "Users can claim invites"
ON public.event_invite_claims FOR INSERT TO authenticated
WITH CHECK (auth.uid() = user_id);

-- Users can view their own claims
CREATE POLICY "Users can view their own claims"
ON public.event_invite_claims FOR SELECT TO authenticated
USING (auth.uid() = user_id);
