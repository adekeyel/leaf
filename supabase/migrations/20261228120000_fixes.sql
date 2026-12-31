BEGIN;
-- Employers can open the current CV of people who applied to their jobs
CREATE POLICY "cvs employer read applicants" ON storage.objects FOR SELECT TO authenticated
USING (bucket_id = 'cvs' AND EXISTS (
  SELECT 1 FROM public.applications a
  JOIN public.jobs j ON j.id = a.job_id
  JOIN public.profiles p ON p.id = a.applicant_id
  WHERE j.employer_id = auth.uid() AND p.cv_url = storage.objects.name
    AND p.id::text = (storage.foldername(storage.objects.name))[1]));

-- Only employers can open a conversation, and only with their applicants
DROP POLICY "participants create conversations" ON public.conversations;
CREATE POLICY "employers message applicants" ON public.conversations FOR INSERT TO authenticated
WITH CHECK (auth.uid() = employer_id AND EXISTS (
  SELECT 1 FROM public.applications a JOIN public.jobs j ON j.id = a.job_id
  WHERE j.employer_id = auth.uid() AND a.applicant_id = candidate_id));
REVOKE UPDATE ON public.conversations FROM authenticated;
GRANT UPDATE (last_message_at) ON public.conversations TO authenticated;

CREATE TABLE public.saved_jobs (
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  job_id uuid NOT NULL REFERENCES public.jobs(id) ON DELETE CASCADE,
  created_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (user_id, job_id));
ALTER TABLE public.saved_jobs ENABLE ROW LEVEL SECURITY;
GRANT SELECT, INSERT, DELETE ON public.saved_jobs TO authenticated;
CREATE POLICY "own saved jobs" ON public.saved_jobs FOR ALL TO authenticated
  USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);

CREATE TABLE public.contact_messages (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL CHECK (length(name) <= 200),
  email text NOT NULL CHECK (length(email) <= 320),
  subject text NOT NULL CHECK (length(subject) <= 300),
  message text NOT NULL CHECK (length(message) <= 5000),
  created_at timestamptz NOT NULL DEFAULT now());
ALTER TABLE public.contact_messages ENABLE ROW LEVEL SECURITY;
GRANT INSERT ON public.contact_messages TO anon, authenticated;
GRANT SELECT ON public.contact_messages TO authenticated;
CREATE POLICY "anyone can send" ON public.contact_messages FOR INSERT TO anon, authenticated WITH CHECK (true);
CREATE POLICY "super admin reads" ON public.contact_messages FOR SELECT TO authenticated
  USING (public.has_role(auth.uid(), 'super_admin'));
COMMIT;
