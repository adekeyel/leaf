
-- CAC docs + status on profiles
ALTER TABLE public.profiles
  ADD COLUMN IF NOT EXISTS cac_document_url TEXT,
  ADD COLUMN IF NOT EXISTS cac_filename TEXT,
  ADD COLUMN IF NOT EXISTS cac_uploaded_at TIMESTAMPTZ,
  ADD COLUMN IF NOT EXISTS cac_status TEXT NOT NULL DEFAULT 'not_submitted',
  ADD COLUMN IF NOT EXISTS cac_rejection_reason TEXT;

-- Interviews table
CREATE TABLE IF NOT EXISTS public.interviews (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  job_id UUID REFERENCES public.jobs(id) ON DELETE CASCADE,
  application_id UUID REFERENCES public.applications(id) ON DELETE CASCADE,
  employer_id UUID NOT NULL,
  candidate_id UUID NOT NULL,
  scheduled_at TIMESTAMPTZ NOT NULL,
  location TEXT,
  meeting_url TEXT,
  notes TEXT,
  status TEXT NOT NULL DEFAULT 'scheduled',
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.interviews TO authenticated;
GRANT ALL ON public.interviews TO service_role;
ALTER TABLE public.interviews ENABLE ROW LEVEL SECURITY;

CREATE POLICY "employer manages own interviews" ON public.interviews
  FOR ALL TO authenticated
  USING (auth.uid() = employer_id) WITH CHECK (auth.uid() = employer_id);
CREATE POLICY "candidate views own interviews" ON public.interviews
  FOR SELECT TO authenticated
  USING (auth.uid() = candidate_id);
CREATE POLICY "admins view all interviews" ON public.interviews
  FOR SELECT TO authenticated
  USING (public.has_role(auth.uid(), 'super_admin') OR public.has_role(auth.uid(), 'admin'));

CREATE TRIGGER interviews_touch BEFORE UPDATE ON public.interviews
  FOR EACH ROW EXECUTE FUNCTION public.touch_updated_at();

-- Admin RLS on profiles + user_roles + jobs + applications
CREATE POLICY "admins view all profiles" ON public.profiles
  FOR SELECT TO authenticated
  USING (public.has_role(auth.uid(), 'super_admin') OR public.has_role(auth.uid(), 'admin'));
CREATE POLICY "admins update all profiles" ON public.profiles
  FOR UPDATE TO authenticated
  USING (public.has_role(auth.uid(), 'super_admin') OR public.has_role(auth.uid(), 'admin'))
  WITH CHECK (public.has_role(auth.uid(), 'super_admin') OR public.has_role(auth.uid(), 'admin'));
CREATE POLICY "admins view all roles" ON public.user_roles
  FOR SELECT TO authenticated
  USING (public.has_role(auth.uid(), 'super_admin') OR public.has_role(auth.uid(), 'admin'));
CREATE POLICY "super admin manages roles" ON public.user_roles
  FOR ALL TO authenticated
  USING (public.has_role(auth.uid(), 'super_admin'))
  WITH CHECK (public.has_role(auth.uid(), 'super_admin'));

-- Gate job publishing on CAC approval via trigger
CREATE OR REPLACE FUNCTION public.enforce_cac_before_publish()
RETURNS TRIGGER LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE s TEXT;
BEGIN
  IF NEW.status = 'published' THEN
    SELECT cac_status INTO s FROM public.profiles WHERE id = NEW.employer_id;
    IF s IS DISTINCT FROM 'approved' THEN
      RAISE EXCEPTION 'Company CAC document must be approved before publishing jobs';
    END IF;
  END IF;
  RETURN NEW;
END;$$;

DROP TRIGGER IF EXISTS jobs_enforce_cac ON public.jobs;
CREATE TRIGGER jobs_enforce_cac BEFORE INSERT OR UPDATE ON public.jobs
  FOR EACH ROW EXECUTE FUNCTION public.enforce_cac_before_publish();

-- Auto-approve super admin's own CAC (bypass gating for the platform owner)
UPDATE public.profiles SET cac_status = 'approved'
  WHERE id IN (SELECT id FROM auth.users WHERE lower(email) = 'markharry5873@gmail.com');
