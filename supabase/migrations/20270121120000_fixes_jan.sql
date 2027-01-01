BEGIN;
-- Admin mail goes to the company inboxes, not a personal address
CREATE OR REPLACE FUNCTION public.email_notification() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE target text;
BEGIN
  IF NEW.user_id IS NULL THEN RETURN NEW; END IF;
  IF public.has_role(NEW.user_id,'super_admin') THEN
    target := CASE WHEN EXISTS (SELECT 1 FROM jobs WHERE on_careers AND NEW.title = 'New application: ' || title)
      THEN 'careers@4go.com.ng' ELSE 'admin@4go.com.ng' END;
  ELSE
    SELECT email::text INTO target FROM auth.users WHERE id = NEW.user_id;
  END IF;
  PERFORM public.send_email(target, NEW.title,
    concat_ws(E'\n\n', NEW.title, NEW.body, CASE WHEN NEW.link LIKE '/%' THEN public.site_url() || NEW.link END));
  RETURN NEW;
END $$;

-- Role and company shown on the interview page
CREATE FUNCTION public.my_interview_jobs() RETURNS TABLE (interview_id uuid, title text, company text)
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT i.id, j.title, coalesce(nullif(j.company,''), p.company_name, p.full_name) FROM interviews i
  LEFT JOIN jobs j ON j.id = i.job_id LEFT JOIN profiles p ON p.id = i.employer_id
  WHERE auth.uid() IN (i.candidate_id, i.employer_id) $$;
REVOKE ALL ON FUNCTION public.my_interview_jobs() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.my_interview_jobs() TO authenticated;

-- A free plan lasts for its number of days from sign-up (36500 or more = forever)
ALTER FUNCTION public.features_of(uuid) RENAME TO plan_features;
CREATE FUNCTION public.features_of(_user uuid) RETURNS text[] LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = public AS $$
BEGIN
  IF NOT public.has_role(_user,'super_admin') AND EXISTS (
    SELECT 1 FROM profiles u JOIN plans p ON p.audience = u.account_type::text AND p.tier = 'free' AND p.active
    WHERE u.id = _user AND u.subscription_tier::text = 'free' AND p.duration_days < 36500
      AND u.created_at + make_interval(days => p.duration_days) < now()) THEN
    RETURN '{}';
  END IF;
  RETURN public.plan_features(_user);
END $$;
REVOKE ALL ON FUNCTION public.features_of(uuid), public.plan_features(uuid) FROM PUBLIC, anon, authenticated;
COMMIT;
