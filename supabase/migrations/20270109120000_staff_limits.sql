BEGIN;
-- Link staff records to the account that owns the CONFIRMED email address
CREATE FUNCTION public.claim_employee_records() RETURNS TABLE (employee_id uuid, company_id uuid, company text, job_title text)
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE mail text;
BEGIN
  SELECT lower(u.email) INTO mail FROM auth.users u WHERE u.id = auth.uid() AND u.email_confirmed_at IS NOT NULL;
  IF mail IS NOT NULL THEN
    UPDATE employees e SET user_id = auth.uid() WHERE e.user_id IS NULL AND lower(e.email) = mail;
    UPDATE payslips s SET user_id = auth.uid() FROM employees e WHERE s.employee_id = e.id AND e.user_id = auth.uid() AND s.user_id IS DISTINCT FROM auth.uid();
  END IF;
  RETURN QUERY SELECT e.id, e.company_id, coalesce(p.company_name, p.full_name), e.job_title::text
    FROM employees e JOIN profiles p ON p.id = e.company_id WHERE e.user_id = auth.uid();
END $$;
REVOKE ALL ON FUNCTION public.claim_employee_records() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.claim_employee_records() TO authenticated;

-- Staff can only request their own leave, as pending
CREATE POLICY "staff request own leave" ON public.leave_requests AS RESTRICTIVE FOR INSERT TO authenticated
WITH CHECK (auth.uid() = company_id OR (status = 'pending' AND EXISTS (SELECT 1 FROM public.employees e
  WHERE e.id = leave_requests.employee_id AND e.user_id = auth.uid() AND e.company_id = leave_requests.company_id)));

-- Plan limits (empty = unlimited)
ALTER TABLE public.plans ADD COLUMN max_jobs int CHECK (max_jobs >= 0), ADD COLUMN max_seats int CHECK (max_seats >= 0);
CREATE FUNCTION public.enforce_plan_limit() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE owner uuid; tier text; lim int; used int; pl plans;
BEGIN
  IF auth.uid() IS NULL OR public.has_role(auth.uid(),'super_admin') THEN RETURN NEW; END IF;
  owner := CASE WHEN TG_TABLE_NAME = 'jobs' THEN (to_jsonb(NEW)->>'employer_id')::uuid ELSE (to_jsonb(NEW)->>'company_id')::uuid END;
  PERFORM 1 FROM profiles WHERE id = owner FOR UPDATE;
  SELECT subscription_tier::text INTO tier FROM profiles WHERE id = owner;
  IF tier = 'free' THEN
    SELECT * INTO pl FROM plans WHERE audience = 'company' AND plans.tier = 'free' LIMIT 1;
  ELSE
    SELECT p.* INTO pl FROM payments y JOIN plans p ON p.id = y.plan_id WHERE y.user_id = owner AND y.status = 'paid' ORDER BY y.paid_at DESC LIMIT 1;
  END IF;
  IF TG_TABLE_NAME = 'jobs' THEN
    lim := pl.max_jobs;
    SELECT count(*) INTO used FROM jobs WHERE employer_id = owner AND status = 'published' AND id <> (to_jsonb(NEW)->>'id')::uuid;
  ELSE
    lim := pl.max_seats;
    SELECT count(*) INTO used FROM recruiter_seats WHERE company_id = owner;
  END IF;
  IF lim IS NOT NULL AND used >= lim THEN
    RAISE EXCEPTION 'Your plan allows % %. Upgrade your plan to add more.', lim, CASE WHEN TG_TABLE_NAME = 'jobs' THEN 'live job(s)' ELSE 'recruiter seat(s)' END;
  END IF;
  RETURN NEW;
END $$;
CREATE TRIGGER jobs_plan_limit BEFORE INSERT OR UPDATE OF status ON public.jobs
  FOR EACH ROW WHEN (NEW.status = 'published') EXECUTE FUNCTION public.enforce_plan_limit();
CREATE TRIGGER seats_plan_limit BEFORE INSERT ON public.recruiter_seats FOR EACH ROW EXECUTE FUNCTION public.enforce_plan_limit();
COMMIT;
