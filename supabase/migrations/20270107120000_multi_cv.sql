BEGIN;
CREATE TABLE public.applicant_cvs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  label text NOT NULL CHECK (length(label) <= 80),
  path text NOT NULL,
  headline text, bio text, skills text[] NOT NULL DEFAULT '{}',
  years_experience int, recent_employer text,
  created_at timestamptz NOT NULL DEFAULT now(),
  CHECK (path LIKE user_id::text || '/%'));
ALTER TABLE public.applicant_cvs ENABLE ROW LEVEL SECURITY;
GRANT SELECT, INSERT, DELETE ON public.applicant_cvs TO authenticated;
CREATE POLICY "own cvs" ON public.applicant_cvs FOR ALL TO authenticated USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);

-- Premium: three CVs. Free: one.
CREATE FUNCTION public.limit_cvs() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE cap int;
BEGIN
  SELECT CASE WHEN subscription_tier = 'free' THEN 1 ELSE 3 END INTO cap FROM profiles WHERE id = NEW.user_id FOR UPDATE;
  IF (SELECT count(*) FROM applicant_cvs WHERE user_id = NEW.user_id) >= coalesce(cap,1) THEN
    RAISE EXCEPTION 'Your plan allows % CV(s). Delete one or upgrade.', coalesce(cap,1);
  END IF;
  RETURN NEW;
END $$;
CREATE TRIGGER cvs_limit BEFORE INSERT ON public.applicant_cvs FOR EACH ROW EXECUTE FUNCTION public.limit_cvs();

-- Simple keyword match between a CV and a job
CREATE FUNCTION public.words(t text) RETURNS text LANGUAGE sql IMMUTABLE AS
$$ SELECT ' ' || trim(regexp_replace(lower(coalesce(t,'')), '[^a-z0-9+#]+', ' ', 'g')) || ' ' $$;

CREATE FUNCTION public.matched_skills(_cv uuid, _job uuid) RETURNS text[] LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT coalesce(array_agg(s), '{}') FROM applicant_cvs c, unnest(c.skills) s, jobs j
  WHERE c.id = _cv AND j.id = _job AND length(trim(public.words(s))) >= 2
    AND strpos(public.words(j.title || ' ' || coalesce(j.description,'')), public.words(s)) > 0 $$;

CREATE FUNCTION public.cv_score(_cv uuid, _job uuid) RETURNS int LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT cardinality(public.matched_skills(_cv,_job))
   + 2 * (SELECT count(*)::int FROM applicant_cvs c, jobs j, unnest(string_to_array(trim(public.words(j.title)),' ')) w
          WHERE c.id=_cv AND j.id=_job AND length(w) >= 4
            AND w NOT IN ('officer','manager','senior','junior','assistant','lead','intern','staff','remote')
            AND strpos(public.words(c.headline), ' '||w||' ') > 0) $$;

-- The signed-in person's CVs ranked for one job
CREATE FUNCTION public.my_cv_matches(_job uuid) RETURNS TABLE (cv_id uuid, label text, score int)
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT c.id, c.label, public.cv_score(c.id,_job) FROM applicant_cvs c WHERE c.user_id = auth.uid() ORDER BY 3 DESC, c.created_at $$;

CREATE FUNCTION public.notify_cv_match(_user uuid, _job uuid) RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  INSERT INTO notifications (user_id, type, title, body, link)
  SELECT _user, 'application', 'A job matches your CV "' || c.label || '"',
         j.title || coalesce(' at ' || j.company, '') || '. Apply with your "' || c.label || '" CV.', '/jobs/' || j.id
  FROM applicant_cvs c JOIN jobs j ON j.id = _job JOIN profiles p ON p.id = c.user_id
  WHERE c.user_id = _user AND p.subscription_tier <> 'free' AND j.status = 'published' AND public.cv_score(c.id,_job) >= 2
    AND NOT EXISTS (SELECT 1 FROM notifications n WHERE n.user_id = _user AND n.link = '/jobs/' || j.id)
  ORDER BY public.cv_score(c.id,_job) DESC LIMIT 1;
END $$;

CREATE FUNCTION public.on_job_published() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  PERFORM public.notify_cv_match(u.user_id, NEW.id) FROM (SELECT DISTINCT user_id FROM applicant_cvs) u;
  RETURN NEW;
END $$;
CREATE TRIGGER jobs_notify_matches AFTER INSERT OR UPDATE OF status ON public.jobs
  FOR EACH ROW WHEN (NEW.status = 'published') EXECUTE FUNCTION public.on_job_published();

CREATE FUNCTION public.on_cv_added() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  PERFORM public.notify_cv_match(NEW.user_id, j.id) FROM (SELECT id FROM jobs WHERE status = 'published'
     AND public.cv_score(NEW.id, id) >= 2 ORDER BY created_at DESC LIMIT 5) j;
  RETURN NEW;
END $$;
CREATE TRIGGER cvs_notify_matches AFTER INSERT ON public.applicant_cvs FOR EACH ROW EXECUTE FUNCTION public.on_cv_added();
REVOKE ALL ON FUNCTION public.notify_cv_match(uuid,uuid), public.matched_skills(uuid,uuid), public.cv_score(uuid,uuid) FROM PUBLIC, anon, authenticated;

-- Each application keeps a fixed copy of what was sent
ALTER TABLE public.applications ADD COLUMN cv_id uuid, ADD COLUMN cv_snapshot jsonb;
CREATE FUNCTION public.snapshot_cv() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE p profiles; c applicant_cvs;
BEGIN
  IF TG_OP = 'UPDATE' THEN NEW.cv_id := OLD.cv_id; NEW.cv_snapshot := OLD.cv_snapshot; RETURN NEW; END IF;
  SELECT * INTO p FROM profiles WHERE id = NEW.applicant_id;
  SELECT * INTO c FROM applicant_cvs WHERE id = NEW.cv_id AND user_id = NEW.applicant_id;
  NEW.cv_id := c.id;
  NEW.cv_snapshot := jsonb_build_object('full_name', p.full_name, 'email', p.email, 'phone', p.phone, 'location', p.location)
    || CASE WHEN c.id IS NOT NULL THEN jsonb_build_object('cv_label', c.label, 'path', c.path, 'headline', c.headline, 'bio', c.bio,
         'skills', to_jsonb(c.skills), 'matched_skills', to_jsonb(public.matched_skills(c.id, NEW.job_id)),
         'years_experience', c.years_experience, 'recent_employer', c.recent_employer)
       ELSE jsonb_build_object('path', p.cv_url, 'headline', p.headline, 'bio', p.bio, 'skills', to_jsonb(p.skills),
         'years_experience', p.years_experience, 'recent_employer', p.recent_employer) END;
  RETURN NEW;
END $$;
CREATE TRIGGER applications_snapshot BEFORE INSERT OR UPDATE ON public.applications FOR EACH ROW EXECUTE FUNCTION public.snapshot_cv();

CREATE POLICY "employer reads sent cv" ON storage.objects FOR SELECT TO authenticated
USING (bucket_id = 'cvs' AND EXISTS (SELECT 1 FROM public.applications a JOIN public.jobs j ON j.id = a.job_id
  WHERE j.employer_id = auth.uid() AND a.cv_snapshot->>'path' = storage.objects.name
    AND a.applicant_id::text = (storage.foldername(storage.objects.name))[1]));
COMMIT;
