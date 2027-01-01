BEGIN;
ALTER TABLE public.site_pages ADD COLUMN IF NOT EXISTS blocks jsonb NOT NULL DEFAULT '[]';
-- Earlier copied pages would now appear twice, under the original design
UPDATE public.site_pages SET published = false
WHERE slug IN ('home','faq','pricing','careers','contact','about','platform','ai','companies','talent','help','support','privacy','terms')
  AND blocks <> '[]'::jsonb;

CREATE FUNCTION public.has_my_feature(_key text) RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS
$$ SELECT _key = ANY(public.features_of(auth.uid())) $$;
REVOKE ALL ON FUNCTION public.has_my_feature(text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.has_my_feature(text) TO authenticated;

-- Employers need the candidates or pipeline feature to see and move applicants
CREATE POLICY "plan needed to see applicants" ON public.applications AS RESTRICTIVE FOR SELECT TO authenticated
USING (applicant_id = auth.uid() OR public.has_role(auth.uid(),'super_admin')
  OR public.has_my_feature('candidates') OR public.has_my_feature('pipeline')
  OR NOT EXISTS (SELECT 1 FROM public.jobs j WHERE j.id = job_id AND j.employer_id = auth.uid()));
CREATE POLICY "plan needed to move applicants" ON public.applications AS RESTRICTIVE FOR UPDATE TO authenticated
USING (applicant_id = auth.uid() OR public.has_role(auth.uid(),'super_admin')
  OR public.has_my_feature('candidates') OR public.has_my_feature('pipeline')
  OR NOT EXISTS (SELECT 1 FROM public.jobs j WHERE j.id = job_id AND j.employer_id = auth.uid()));

CREATE TRIGGER need_lifecycle BEFORE INSERT ON public.employee_events FOR EACH ROW EXECUTE FUNCTION public.require_feature('lifecycle','company_id');
CREATE TRIGGER need_leave BEFORE INSERT ON public.leave_requests FOR EACH ROW EXECUTE FUNCTION public.require_feature('leave','company_id');

CREATE FUNCTION public.require_messaging() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  IF auth.role() = 'authenticated' AND NOT public.has_role(auth.uid(),'super_admin')
     AND EXISTS (SELECT 1 FROM conversations c JOIN profiles p ON p.id = c.employer_id
                 WHERE c.id = NEW.conversation_id AND c.employer_id = auth.uid() AND p.account_type::text = 'company')
     AND NOT public.has_my_feature('messaging') THEN
    RAISE EXCEPTION 'Your plan does not include messaging. Choose a plan to continue.';
  END IF;
  RETURN NEW;
END $$;
CREATE TRIGGER need_messaging BEFORE INSERT ON public.messages FOR EACH ROW EXECUTE FUNCTION public.require_messaging();
COMMIT;
