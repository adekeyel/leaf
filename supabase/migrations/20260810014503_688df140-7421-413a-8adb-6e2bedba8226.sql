-- ============ ENUMS ============
CREATE TYPE public.notification_type AS ENUM ('system','application','interview','offer','message','payroll','verification','broadcast');
CREATE TYPE public.offer_status AS ENUM ('sent','accepted','declined','withdrawn','expired');
CREATE TYPE public.education_level AS ENUM ('none','primary','secondary','vocational','diploma','bachelor','master','phd','professional');
CREATE TYPE public.verification_status AS ENUM ('not_submitted','pending','approved','rejected');
CREATE TYPE public.work_mode AS ENUM ('onsite','remote','hybrid');
CREATE TYPE public.lifecycle_event_type AS ENUM ('promotion','transfer','probation_update','disciplinary','performance_review','contract_change','resignation','termination','exit_interview');
CREATE TYPE public.seat_status AS ENUM ('invited','active','revoked');

-- ============ PROFILES: verification + search fields ============
ALTER TABLE public.profiles
  ADD COLUMN IF NOT EXISTS id_document_url TEXT,
  ADD COLUMN IF NOT EXISTS id_filename TEXT,
  ADD COLUMN IF NOT EXISTS id_uploaded_at TIMESTAMPTZ,
  ADD COLUMN IF NOT EXISTS id_status public.verification_status NOT NULL DEFAULT 'not_submitted',
  ADD COLUMN IF NOT EXISTS id_rejection_reason TEXT,
  ADD COLUMN IF NOT EXISTS education_level public.education_level,
  ADD COLUMN IF NOT EXISTS certifications TEXT[] NOT NULL DEFAULT '{}',
  ADD COLUMN IF NOT EXISTS languages TEXT[] NOT NULL DEFAULT '{}',
  ADD COLUMN IF NOT EXISTS industry TEXT,
  ADD COLUMN IF NOT EXISTS availability TEXT,
  ADD COLUMN IF NOT EXISTS country TEXT,
  ADD COLUMN IF NOT EXISTS trust_score INTEGER NOT NULL DEFAULT 50;

-- ============ JOBS: global search fields ============
ALTER TABLE public.jobs
  ADD COLUMN IF NOT EXISTS country TEXT,
  ADD COLUMN IF NOT EXISTS state TEXT,
  ADD COLUMN IF NOT EXISTS city TEXT,
  ADD COLUMN IF NOT EXISTS work_mode public.work_mode NOT NULL DEFAULT 'onsite',
  ADD COLUMN IF NOT EXISTS employment_type public.employment_type NOT NULL DEFAULT 'full_time',
  ADD COLUMN IF NOT EXISTS industry TEXT,
  ADD COLUMN IF NOT EXISTS salary_min NUMERIC,
  ADD COLUMN IF NOT EXISTS salary_max NUMERIC,
  ADD COLUMN IF NOT EXISTS salary_currency TEXT NOT NULL DEFAULT 'USD',
  ADD COLUMN IF NOT EXISTS min_experience INTEGER,
  ADD COLUMN IF NOT EXISTS education_required public.education_level,
  ADD COLUMN IF NOT EXISTS languages TEXT[] NOT NULL DEFAULT '{}',
  ADD COLUMN IF NOT EXISTS featured BOOLEAN NOT NULL DEFAULT false;

CREATE INDEX IF NOT EXISTS jobs_country_idx ON public.jobs (country);
CREATE INDEX IF NOT EXISTS jobs_industry_idx ON public.jobs (industry);
CREATE INDEX IF NOT EXISTS jobs_status_created_idx ON public.jobs (status, created_at DESC);

-- ============ CONVERSATIONS / MESSAGES ============
CREATE TABLE public.conversations (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  employer_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  candidate_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  job_id UUID REFERENCES public.jobs(id) ON DELETE SET NULL,
  subject TEXT,
  last_message_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (employer_id, candidate_id, job_id)
);
GRANT SELECT, INSERT, UPDATE ON public.conversations TO authenticated;
GRANT ALL ON public.conversations TO service_role;
ALTER TABLE public.conversations ENABLE ROW LEVEL SECURITY;
CREATE POLICY "participants read conversations" ON public.conversations FOR SELECT TO authenticated
  USING (auth.uid() = employer_id OR auth.uid() = candidate_id OR public.has_role(auth.uid(),'admin') OR public.has_role(auth.uid(),'super_admin'));
CREATE POLICY "participants create conversations" ON public.conversations FOR INSERT TO authenticated
  WITH CHECK (auth.uid() = employer_id OR auth.uid() = candidate_id);
CREATE POLICY "participants update conversations" ON public.conversations FOR UPDATE TO authenticated
  USING (auth.uid() = employer_id OR auth.uid() = candidate_id)
  WITH CHECK (auth.uid() = employer_id OR auth.uid() = candidate_id);
CREATE TRIGGER touch_conversations BEFORE UPDATE ON public.conversations FOR EACH ROW EXECUTE FUNCTION public.touch_updated_at();

CREATE TABLE public.messages (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  conversation_id UUID NOT NULL REFERENCES public.conversations(id) ON DELETE CASCADE,
  sender_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  body TEXT NOT NULL,
  read_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS messages_conversation_idx ON public.messages (conversation_id, created_at);
GRANT SELECT, INSERT, UPDATE ON public.messages TO authenticated;
GRANT ALL ON public.messages TO service_role;
ALTER TABLE public.messages ENABLE ROW LEVEL SECURITY;
CREATE POLICY "participants read messages" ON public.messages FOR SELECT TO authenticated
  USING (EXISTS (SELECT 1 FROM public.conversations c WHERE c.id = conversation_id
    AND (auth.uid() = c.employer_id OR auth.uid() = c.candidate_id OR public.has_role(auth.uid(),'admin') OR public.has_role(auth.uid(),'super_admin'))));
CREATE POLICY "participants send messages" ON public.messages FOR INSERT TO authenticated
  WITH CHECK (auth.uid() = sender_id AND EXISTS (SELECT 1 FROM public.conversations c WHERE c.id = conversation_id
    AND (auth.uid() = c.employer_id OR auth.uid() = c.candidate_id)));
CREATE POLICY "participants mark read" ON public.messages FOR UPDATE TO authenticated
  USING (EXISTS (SELECT 1 FROM public.conversations c WHERE c.id = conversation_id AND (auth.uid() = c.employer_id OR auth.uid() = c.candidate_id)))
  WITH CHECK (EXISTS (SELECT 1 FROM public.conversations c WHERE c.id = conversation_id AND (auth.uid() = c.employer_id OR auth.uid() = c.candidate_id)));

-- ============ NOTIFICATIONS ============
CREATE TABLE public.notifications (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
  type public.notification_type NOT NULL DEFAULT 'system',
  title TEXT NOT NULL,
  body TEXT,
  link TEXT,
  read_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS notifications_user_idx ON public.notifications (user_id, created_at DESC);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.notifications TO authenticated;
GRANT ALL ON public.notifications TO service_role;
ALTER TABLE public.notifications ENABLE ROW LEVEL SECURITY;
CREATE POLICY "users read own or broadcast notifications" ON public.notifications FOR SELECT TO authenticated
  USING (user_id IS NULL OR auth.uid() = user_id OR public.has_role(auth.uid(),'admin') OR public.has_role(auth.uid(),'super_admin'));
CREATE POLICY "authenticated create notifications" ON public.notifications FOR INSERT TO authenticated
  WITH CHECK ((user_id IS NOT NULL) OR public.has_role(auth.uid(),'admin') OR public.has_role(auth.uid(),'super_admin'));
CREATE POLICY "users update own notifications" ON public.notifications FOR UPDATE TO authenticated
  USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);
CREATE POLICY "users delete own notifications" ON public.notifications FOR DELETE TO authenticated
  USING (auth.uid() = user_id);

-- ============ OFFERS ============
CREATE TABLE public.offers (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  employer_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  candidate_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  job_id UUID REFERENCES public.jobs(id) ON DELETE SET NULL,
  application_id UUID REFERENCES public.applications(id) ON DELETE SET NULL,
  job_title TEXT NOT NULL,
  salary_amount NUMERIC,
  currency TEXT NOT NULL DEFAULT 'USD',
  pay_frequency public.pay_frequency NOT NULL DEFAULT 'monthly',
  employment_type public.employment_type NOT NULL DEFAULT 'full_time',
  start_date DATE,
  message TEXT,
  status public.offer_status NOT NULL DEFAULT 'sent',
  responded_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE ON public.offers TO authenticated;
GRANT ALL ON public.offers TO service_role;
ALTER TABLE public.offers ENABLE ROW LEVEL SECURITY;
CREATE POLICY "employer manages own offers" ON public.offers FOR ALL TO authenticated
  USING (auth.uid() = employer_id) WITH CHECK (auth.uid() = employer_id);
CREATE POLICY "candidate reads own offers" ON public.offers FOR SELECT TO authenticated
  USING (auth.uid() = candidate_id OR public.has_role(auth.uid(),'admin') OR public.has_role(auth.uid(),'super_admin'));
CREATE POLICY "candidate responds to offers" ON public.offers FOR UPDATE TO authenticated
  USING (auth.uid() = candidate_id) WITH CHECK (auth.uid() = candidate_id);
CREATE TRIGGER touch_offers BEFORE UPDATE ON public.offers FOR EACH ROW EXECUTE FUNCTION public.touch_updated_at();

-- ============ RECRUITER SEATS ============
CREATE TABLE public.recruiter_seats (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  company_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  recruiter_id UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  email TEXT NOT NULL,
  full_name TEXT,
  title TEXT,
  can_post_jobs BOOLEAN NOT NULL DEFAULT true,
  can_manage_candidates BOOLEAN NOT NULL DEFAULT true,
  can_manage_payroll BOOLEAN NOT NULL DEFAULT false,
  status public.seat_status NOT NULL DEFAULT 'invited',
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (company_id, email)
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.recruiter_seats TO authenticated;
GRANT ALL ON public.recruiter_seats TO service_role;
ALTER TABLE public.recruiter_seats ENABLE ROW LEVEL SECURITY;
CREATE POLICY "company manages seats" ON public.recruiter_seats FOR ALL TO authenticated
  USING (auth.uid() = company_id) WITH CHECK (auth.uid() = company_id);
CREATE POLICY "recruiter reads own seat" ON public.recruiter_seats FOR SELECT TO authenticated
  USING (auth.uid() = recruiter_id OR public.has_role(auth.uid(),'admin') OR public.has_role(auth.uid(),'super_admin'));
CREATE TRIGGER touch_recruiter_seats BEFORE UPDATE ON public.recruiter_seats FOR EACH ROW EXECUTE FUNCTION public.touch_updated_at();

-- ============ AUDIT LOG ============
CREATE TABLE public.audit_logs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  actor_id UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  action TEXT NOT NULL,
  entity TEXT,
  entity_id TEXT,
  metadata JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS audit_logs_created_idx ON public.audit_logs (created_at DESC);
GRANT SELECT, INSERT ON public.audit_logs TO authenticated;
GRANT ALL ON public.audit_logs TO service_role;
ALTER TABLE public.audit_logs ENABLE ROW LEVEL SECURITY;
CREATE POLICY "admins read audit logs" ON public.audit_logs FOR SELECT TO authenticated
  USING (public.has_role(auth.uid(),'admin') OR public.has_role(auth.uid(),'super_admin'));
CREATE POLICY "authenticated write audit logs" ON public.audit_logs FOR INSERT TO authenticated
  WITH CHECK (auth.uid() = actor_id);

-- ============ EMPLOYEE LIFECYCLE EVENTS ============
CREATE TABLE public.employee_events (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  employee_id UUID NOT NULL REFERENCES public.employees(id) ON DELETE CASCADE,
  company_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  event_type public.lifecycle_event_type NOT NULL,
  effective_date DATE NOT NULL DEFAULT CURRENT_DATE,
  title TEXT,
  notes TEXT,
  rating INTEGER,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.employee_events TO authenticated;
GRANT ALL ON public.employee_events TO service_role;
ALTER TABLE public.employee_events ENABLE ROW LEVEL SECURITY;
CREATE POLICY "company manages employee events" ON public.employee_events FOR ALL TO authenticated
  USING (auth.uid() = company_id) WITH CHECK (auth.uid() = company_id);
CREATE POLICY "employee reads own events" ON public.employee_events FOR SELECT TO authenticated
  USING (EXISTS (SELECT 1 FROM public.employees e WHERE e.id = employee_id AND e.user_id = auth.uid())
     OR public.has_role(auth.uid(),'admin') OR public.has_role(auth.uid(),'super_admin'));
CREATE TRIGGER touch_employee_events BEFORE UPDATE ON public.employee_events FOR EACH ROW EXECUTE FUNCTION public.touch_updated_at();