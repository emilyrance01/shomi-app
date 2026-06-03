-- Strengthen host_applications privacy and enable applicant self-view
BEGIN;

-- 1) Add submitted_by column to tie applications to a user (nullable to preserve existing rows)
ALTER TABLE public.host_applications
ADD COLUMN IF NOT EXISTS submitted_by uuid;

-- Optional performance index for frequent lookups
CREATE INDEX IF NOT EXISTS idx_host_applications_submitted_by
  ON public.host_applications (submitted_by);

-- 2) RLS policies
-- Remove existing broad admin policy to replace cleanly
DROP POLICY IF EXISTS "Admins can manage all host applications" ON public.host_applications;

-- Ensure insert-only policy for anyone (anon/auth) remains for submission
DROP POLICY IF EXISTS "Anyone can submit applications" ON public.host_applications;
CREATE POLICY "Anyone can submit applications"
ON public.host_applications
FOR INSERT
WITH CHECK (true);

-- Admins can manage everything (read/write/delete)
CREATE POLICY "Admins can manage all host applications"
ON public.host_applications
FOR ALL
USING (is_admin(auth.uid()))
WITH CHECK (is_admin(auth.uid()));

-- Applicants can view only their own applications
DROP POLICY IF EXISTS "Applicants can view their own applications" ON public.host_applications;
CREATE POLICY "Applicants can view their own applications"
ON public.host_applications
FOR SELECT
USING (submitted_by IS NOT NULL AND auth.uid() = submitted_by);

COMMIT;