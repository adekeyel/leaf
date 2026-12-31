BEGIN;
-- Companies the signed-in recruiter may post for
CREATE FUNCTION public.recruiter_companies() RETURNS TABLE (id uuid, name text)
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT p.id, coalesce(p.company_name, p.full_name) FROM recruiter_seats s JOIN profiles p ON p.id = s.company_id
  WHERE s.recruiter_id = auth.uid() AND s.status = 'active' AND s.can_post_jobs $$;
CREATE FUNCTION public.recruits_for(_company uuid) RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT EXISTS (SELECT 1 FROM public.recruiter_companies() c WHERE c.id = _company) $$;

CREATE POLICY "recruiters see company jobs" ON public.jobs FOR SELECT TO authenticated USING (public.recruits_for(employer_id));
CREATE POLICY "recruiters post company jobs" ON public.jobs FOR INSERT TO authenticated WITH CHECK (public.recruits_for(employer_id));
CREATE POLICY "recruiters edit company jobs" ON public.jobs FOR UPDATE TO authenticated
  USING (public.recruits_for(employer_id)) WITH CHECK (public.recruits_for(employer_id));

-- A recruiter opens a conversation in their own name with an applicant they manage
CREATE FUNCTION public.recruiter_start_conversation(_application uuid) RETURNS uuid
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE cand uuid; job uuid; cid uuid;
BEGIN
  IF NOT public.recruiter_can(_application) THEN RAISE EXCEPTION 'Not allowed'; END IF;
  SELECT applicant_id, job_id INTO cand, job FROM applications WHERE id = _application;
  SELECT id INTO cid FROM conversations WHERE employer_id = auth.uid() AND candidate_id = cand AND job_id = job;
  IF cid IS NULL THEN
    INSERT INTO conversations (employer_id, candidate_id, job_id) VALUES (auth.uid(), cand, job) RETURNING id INTO cid;
  END IF;
  RETURN cid;
END $$;

-- Once a seat is revoked, the recruiter can no longer message that company's applicants
CREATE POLICY "recruiter needs an active seat" ON public.messages AS RESTRICTIVE FOR INSERT TO authenticated
WITH CHECK (NOT EXISTS (
  SELECT 1 FROM public.conversations c JOIN public.jobs j ON j.id = c.job_id
  WHERE c.id = conversation_id AND c.employer_id = auth.uid() AND j.employer_id <> auth.uid()
    AND NOT EXISTS (SELECT 1 FROM public.recruiter_seats s WHERE s.company_id = j.employer_id
      AND s.recruiter_id = auth.uid() AND s.status = 'active' AND s.can_manage_candidates)));

REVOKE ALL ON FUNCTION public.recruiter_companies(), public.recruits_for(uuid), public.recruiter_start_conversation(uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.recruiter_companies(), public.recruits_for(uuid), public.recruiter_start_conversation(uuid) TO authenticated;
COMMIT;
