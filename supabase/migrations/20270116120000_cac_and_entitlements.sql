BEGIN;
-- Only admins decide CAC approval
CREATE FUNCTION public.protect_cac() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  IF auth.role() IN ('anon','authenticated') AND NOT (public.has_role(auth.uid(),'admin') OR public.has_role(auth.uid(),'super_admin'))
     AND NEW.cac_status IS DISTINCT FROM OLD.cac_status AND NEW.cac_status::text <> 'pending' THEN
    NEW.cac_status := OLD.cac_status;
  END IF;
  RETURN NEW;
END $$;
CREATE TRIGGER profiles_protect_cac BEFORE UPDATE ON public.profiles FOR EACH ROW EXECUTE FUNCTION public.protect_cac();

-- What each plan unlocks (empty list = nothing, NULL = everything)
ALTER TABLE public.plans ADD COLUMN modules text[];
UPDATE public.plans SET modules = '{}' WHERE tier = 'free' AND audience = 'talent';

CREATE FUNCTION public.features_of(_user uuid) RETURNS text[] LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = public AS $$
DECLARE tier text; kind text; pl plans; every text[];
BEGIN
  SELECT subscription_tier::text, account_type::text INTO tier, kind FROM profiles WHERE id = _user;
  every := CASE WHEN kind = 'company'
    THEN ARRAY['post_jobs','candidates','pipeline','interviews','offers','messaging','workforce','lifecycle','leave','payroll','analytics','recruiter_seats','ai_tools']
    ELSE ARRAY['ai_tools','multi_cv','match_alerts'] END;
  IF public.has_role(_user,'admin') OR public.has_role(_user,'super_admin') THEN RETURN every; END IF;
  IF tier = 'free' THEN
    SELECT * INTO pl FROM plans p WHERE p.audience = kind AND p.tier = 'free' AND p.active LIMIT 1;
    IF pl.id IS NULL THEN
      -- No free plan: companies must buy one, as soon as there is one on sale
      IF kind = 'company' AND NOT EXISTS (SELECT 1 FROM plans WHERE audience = 'company' AND active AND price_ngn > 0) THEN RETURN every; END IF;
      RETURN '{}';
    END IF;
  ELSE
    SELECT p.* INTO pl FROM payments y JOIN plans p ON p.id = y.plan_id WHERE y.user_id = _user AND y.status = 'paid' ORDER BY y.paid_at DESC LIMIT 1;
  END IF;
  RETURN coalesce(pl.modules, every);
END $$;
CREATE FUNCTION public.my_features() RETURNS text[] LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS
$$ SELECT public.features_of(auth.uid()) $$;
REVOKE ALL ON FUNCTION public.features_of(uuid), public.my_features() FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.my_features() TO authenticated;

-- The database refuses what a plan does not include
CREATE FUNCTION public.require_feature() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE owner uuid := (to_jsonb(NEW)->>TG_ARGV[1])::uuid;
BEGIN
  IF auth.role() = 'authenticated' AND NOT public.has_role(auth.uid(),'super_admin')
     AND NOT TG_ARGV[0] = ANY(public.features_of(owner)) THEN
    RAISE EXCEPTION 'Your plan does not include this feature. Choose a plan to continue.';
  END IF;
  RETURN NEW;
END $$;
CREATE TRIGGER need_post_jobs BEFORE INSERT ON public.jobs FOR EACH ROW EXECUTE FUNCTION public.require_feature('post_jobs','employer_id');
CREATE TRIGGER need_interviews BEFORE INSERT ON public.interviews FOR EACH ROW EXECUTE FUNCTION public.require_feature('interviews','employer_id');
CREATE TRIGGER need_offers BEFORE INSERT ON public.offers FOR EACH ROW EXECUTE FUNCTION public.require_feature('offers','employer_id');
CREATE TRIGGER need_workforce BEFORE INSERT ON public.employees FOR EACH ROW EXECUTE FUNCTION public.require_feature('workforce','company_id');
CREATE TRIGGER need_payroll BEFORE INSERT ON public.payroll_runs FOR EACH ROW EXECUTE FUNCTION public.require_feature('payroll','company_id');
CREATE TRIGGER need_seats BEFORE INSERT ON public.recruiter_seats FOR EACH ROW EXECUTE FUNCTION public.require_feature('recruiter_seats','company_id');

CREATE OR REPLACE FUNCTION public.limit_cvs() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE cap int;
BEGIN
  PERFORM 1 FROM profiles WHERE id = NEW.user_id FOR UPDATE;
  cap := CASE WHEN 'multi_cv' = ANY(public.features_of(NEW.user_id)) THEN 3 ELSE 1 END;
  IF (SELECT count(*) FROM applicant_cvs WHERE user_id = NEW.user_id) >= cap THEN
    RAISE EXCEPTION 'Your plan allows % CV(s). Delete one or upgrade.', cap;
  END IF;
  RETURN NEW;
END $$;
COMMIT;
