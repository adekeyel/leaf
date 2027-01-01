BEGIN;
-- Interview, offer, hire, message and stage for one application (job owner or super admin)
CREATE FUNCTION public.applicant_action(_application uuid, _action text, _data jsonb DEFAULT '{}') RETURNS uuid
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE a applications; j jobs; p profiles; out_id uuid;
BEGIN
  SELECT * INTO a FROM applications WHERE id = _application FOR UPDATE;
  SELECT * INTO j FROM jobs WHERE id = a.job_id;
  IF a.id IS NULL OR NOT (j.employer_id = auth.uid() OR public.has_role(auth.uid(),'super_admin')) THEN
    RAISE EXCEPTION 'Not allowed';
  END IF;

  IF _action = 'stage' THEN
    IF _data->>'stage' NOT IN ('applied','shortlisted','interview','offer','hired','rejected') THEN RAISE EXCEPTION 'Unknown stage'; END IF;
    UPDATE applications SET status = _data->>'stage' WHERE id = a.id;

  ELSIF _action = 'interview' THEN
    INSERT INTO interviews (job_id, application_id, employer_id, candidate_id, scheduled_at, location, meeting_url, notes)
    VALUES (j.id, a.id, j.employer_id, a.applicant_id, (_data->>'scheduled_at')::timestamptz,
      nullif(_data->>'location',''), nullif(_data->>'meeting_url',''), nullif(_data->>'notes',''));
    UPDATE applications SET status = 'interview' WHERE id = a.id;

  ELSIF _action = 'offer' THEN
    INSERT INTO offers (employer_id, candidate_id, job_id, application_id, job_title, salary_amount, currency, start_date, message)
    VALUES (j.employer_id, a.applicant_id, j.id, a.id, j.title, nullif(_data->>'salary','')::numeric,
      coalesce(nullif(_data->>'currency',''),'NGN'), nullif(_data->>'start_date','')::date, nullif(_data->>'message',''));
    UPDATE applications SET status = 'offer' WHERE id = a.id;
    INSERT INTO notifications (user_id, type, title, body, link)
    VALUES (a.applicant_id, 'offer', 'You have a job offer: ' || j.title, 'Open LEAF to read and respond.', '/offers');

  ELSIF _action = 'hire' THEN
    SELECT * INTO p FROM profiles WHERE id = a.applicant_id;
    IF NOT EXISTS (SELECT 1 FROM employees WHERE company_id = j.employer_id AND user_id = a.applicant_id) THEN
      INSERT INTO employees (company_id, user_id, full_name, email, job_title, currency)
      VALUES (j.employer_id, a.applicant_id, coalesce(p.full_name, p.email), p.email, j.title, 'NGN');
    END IF;
    UPDATE applications SET status = 'hired' WHERE id = a.id;

  ELSIF _action = 'message' THEN
    SELECT id INTO out_id FROM conversations WHERE employer_id = auth.uid() AND candidate_id = a.applicant_id LIMIT 1;
    IF out_id IS NULL THEN
      INSERT INTO conversations (employer_id, candidate_id, job_id) VALUES (auth.uid(), a.applicant_id, j.id) RETURNING id INTO out_id;
    END IF;
  ELSE
    RAISE EXCEPTION 'Unknown action';
  END IF;
  RETURN out_id;
END $$;
REVOKE ALL ON FUNCTION public.applicant_action(uuid,text,jsonb) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.applicant_action(uuid,text,jsonb) TO authenticated;

-- A super admin may message applicants to any job
ALTER POLICY "recruiter needs an active seat" ON public.messages WITH CHECK (public.has_role(auth.uid(),'super_admin') OR NOT EXISTS (
  SELECT 1 FROM public.conversations c JOIN public.jobs j ON j.id = c.job_id
  WHERE c.id = conversation_id AND c.employer_id = auth.uid() AND j.employer_id <> auth.uid()
    AND NOT EXISTS (SELECT 1 FROM public.recruiter_seats s WHERE s.company_id = j.employer_id
      AND s.recruiter_id = auth.uid() AND s.status = 'active' AND s.can_manage_candidates)));
COMMIT;
