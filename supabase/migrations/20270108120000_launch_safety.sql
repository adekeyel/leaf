BEGIN;
-- Give older applications a sent copy before profile access is closed
ALTER TABLE public.applications DISABLE TRIGGER applications_snapshot;
UPDATE public.applications a SET cv_snapshot = jsonb_build_object(
  'full_name', p.full_name, 'email', p.email, 'phone', p.phone, 'location', p.location, 'path', p.cv_url,
  'headline', p.headline, 'bio', p.bio, 'skills', to_jsonb(p.skills), 'years_experience', p.years_experience, 'recent_employer', p.recent_employer)
FROM public.profiles p WHERE p.id = a.applicant_id AND a.cv_snapshot IS NULL;
ALTER TABLE public.applications ENABLE TRIGGER applications_snapshot;

-- A full profile is visible only to its owner and admins
CREATE OR REPLACE FUNCTION public.can_view_profile(_viewer uuid, _target uuid) RETURNS boolean
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS
$$ SELECT _viewer = _target OR public.has_role(_viewer,'admin') OR public.has_role(_viewer,'super_admin') $$;
DROP POLICY IF EXISTS "cvs employer read applicants" ON storage.objects;

-- Interviews only with applicants, so they can't be used to look strangers up
CREATE POLICY "interviews only with applicants" ON public.interviews AS RESTRICTIVE FOR INSERT TO authenticated
WITH CHECK (EXISTS (SELECT 1 FROM public.applications a JOIN public.jobs j ON j.id = a.job_id
  WHERE j.employer_id = interviews.employer_id AND a.applicant_id = interviews.candidate_id));

-- Names (not profiles) of people you deal with
CREATE FUNCTION public.contact_cards(_ids uuid[]) RETURNS TABLE (id uuid, full_name text, company_name text, email text, priority boolean)
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT p.id, p.full_name, p.company_name, p.email, p.subscription_tier = 'enterprise' FROM profiles p
  WHERE p.id = ANY(_ids) AND (p.id = auth.uid()
    OR EXISTS (SELECT 1 FROM applications a JOIN jobs j ON j.id = a.job_id
       WHERE (j.employer_id = auth.uid() AND a.applicant_id = p.id) OR (a.applicant_id = auth.uid() AND j.employer_id = p.id))
    OR EXISTS (SELECT 1 FROM conversations c WHERE (c.employer_id = auth.uid() AND c.candidate_id = p.id) OR (c.candidate_id = auth.uid() AND c.employer_id = p.id))
    OR EXISTS (SELECT 1 FROM offers o WHERE (o.employer_id = auth.uid() AND o.candidate_id = p.id) OR (o.candidate_id = auth.uid() AND o.employer_id = p.id))
    OR EXISTS (SELECT 1 FROM interviews i WHERE (i.employer_id = auth.uid() AND i.candidate_id = p.id) OR (i.candidate_id = auth.uid() AND i.employer_id = p.id))) $$;

CREATE FUNCTION public.find_applicant(_email text) RETURNS uuid LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT p.id FROM profiles p JOIN applications a ON a.applicant_id = p.id JOIN jobs j ON j.id = a.job_id
  WHERE j.employer_id = auth.uid() AND lower(p.email) = lower(trim(_email)) LIMIT 1 $$;
REVOKE ALL ON FUNCTION public.contact_cards(uuid[]), public.find_applicant(text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.contact_cards(uuid[]), public.find_applicant(text) TO authenticated;

-- Contact form flood limits
CREATE FUNCTION public.limit_contact() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  NEW.created_at := now();
  IF (SELECT count(*) FROM contact_messages WHERE lower(email) = lower(NEW.email) AND created_at > now() - interval '1 hour') >= 3
     OR (SELECT count(*) FROM contact_messages WHERE created_at > now() - interval '10 minutes') >= 20 THEN
    RAISE EXCEPTION 'Too many messages. Please try again later.';
  END IF;
  RETURN NEW;
END $$;
CREATE TRIGGER contact_limit BEFORE INSERT ON public.contact_messages FOR EACH ROW EXECUTE FUNCTION public.limit_contact();
COMMIT;
