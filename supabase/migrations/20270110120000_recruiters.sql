BEGIN;
-- Accept invitations sent to the signed-in person's CONFIRMED email
CREATE FUNCTION public.claim_recruiter_seats() RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  UPDATE recruiter_seats s SET recruiter_id = auth.uid(), status = 'active' FROM auth.users u
  WHERE u.id = auth.uid() AND u.email_confirmed_at IS NOT NULL AND lower(s.email) = lower(u.email) AND s.status = 'invited';
END $$;

-- Applications an active recruiter may manage
CREATE FUNCTION public.recruiter_can(_application uuid) RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT EXISTS (SELECT 1 FROM applications a JOIN jobs j ON j.id = a.job_id
    JOIN recruiter_seats s ON s.company_id = j.employer_id
    WHERE a.id = _application AND s.recruiter_id = auth.uid() AND s.status = 'active' AND s.can_manage_candidates) $$;

CREATE FUNCTION public.recruiting_applications() RETURNS TABLE (id uuid, job_title text, company text, status text, sent jsonb, created_at timestamptz)
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT a.id, j.title, j.company, a.status::text, a.cv_snapshot, a.created_at FROM applications a JOIN jobs j ON j.id = a.job_id
  WHERE public.recruiter_can(a.id) ORDER BY a.created_at DESC $$;

CREATE FUNCTION public.recruiter_set_stage(_application uuid, _stage text) RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  IF NOT public.recruiter_can(_application) OR _stage NOT IN ('applied','shortlisted','interview','offer','hired','rejected') THEN
    RAISE EXCEPTION 'Not allowed';
  END IF;
  UPDATE applications SET status = _stage WHERE id = _application;
END $$;
REVOKE ALL ON FUNCTION public.claim_recruiter_seats(), public.recruiter_can(uuid), public.recruiting_applications(), public.recruiter_set_stage(uuid,text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.claim_recruiter_seats(), public.recruiter_can(uuid), public.recruiting_applications(), public.recruiter_set_stage(uuid,text) TO authenticated;

CREATE POLICY "recruiter reads sent cv" ON storage.objects FOR SELECT TO authenticated
USING (bucket_id = 'cvs' AND EXISTS (SELECT 1 FROM public.applications a
  WHERE a.cv_snapshot->>'path' = storage.objects.name AND a.applicant_id::text = (storage.foldername(storage.objects.name))[1]
    AND public.recruiter_can(a.id)));
COMMIT;
