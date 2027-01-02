BEGIN;
CREATE TABLE public.push_subscriptions (
  endpoint text PRIMARY KEY CHECK (length(endpoint) < 1000 AND endpoint LIKE 'https://%'),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  title text, body text, link text,
  created_at timestamptz NOT NULL DEFAULT now());
ALTER TABLE public.push_subscriptions ENABLE ROW LEVEL SECURITY;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.push_subscriptions TO authenticated;
GRANT ALL ON public.push_subscriptions TO service_role;
CREATE POLICY "own devices" ON public.push_subscriptions FOR ALL TO authenticated
  USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);

-- Each new notification (or admin broadcast) is pushed to the devices concerned
CREATE FUNCTION public.push_notification() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE secret text; targets jsonb;
BEGIN
  SELECT decrypted_secret INTO secret FROM vault.decrypted_secrets WHERE name = 'push_secret';
  IF secret IS NULL THEN RETURN NEW; END IF;
  WITH sent AS (
    UPDATE push_subscriptions SET title = NEW.title, body = left(NEW.body, 300), link = NEW.link
    WHERE NEW.user_id IS NULL OR user_id = NEW.user_id RETURNING endpoint)
  SELECT jsonb_agg(endpoint) INTO targets FROM sent;
  IF targets IS NOT NULL THEN
    PERFORM net.http_post(url := public.site_url() || '/api/push',
      headers := jsonb_build_object('Content-Type','application/json','x-push-secret', secret),
      body := jsonb_build_object('send', targets));
  END IF;
  RETURN NEW;
EXCEPTION WHEN OTHERS THEN
  RAISE WARNING 'push not sent: %', SQLERRM;
  RETURN NEW;
END $$;
CREATE TRIGGER notifications_push AFTER INSERT ON public.notifications FOR EACH ROW EXECUTE FUNCTION public.push_notification();

-- Job alerts: use saved CVs, or the profile's skills when there are none
CREATE OR REPLACE FUNCTION public.notify_cv_match(_user uuid, _job uuid) RETURNS void
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE j jobs; label text;
BEGIN
  SELECT * INTO j FROM jobs WHERE id = _job AND status = 'published';
  IF j.id IS NULL OR NOT 'match_alerts' = ANY(public.features_of(_user))
     OR EXISTS (SELECT 1 FROM notifications WHERE user_id = _user AND link = '/jobs/' || _job) THEN RETURN; END IF;
  SELECT c.label INTO label FROM applicant_cvs c WHERE c.user_id = _user AND public.cv_score(c.id,_job) >= 2
    ORDER BY public.cv_score(c.id,_job) DESC LIMIT 1;
  IF label IS NULL THEN
    IF EXISTS (SELECT 1 FROM applicant_cvs WHERE user_id = _user) OR (
      SELECT count(*) FROM profiles p, unnest(p.skills) s WHERE p.id = _user AND length(trim(public.words(s))) >= 2
        AND strpos(public.words(j.title || ' ' || coalesce(j.description,'')), public.words(s)) > 0) < 2 THEN RETURN; END IF;
  END IF;
  INSERT INTO notifications (user_id, type, title, body, link) VALUES (_user, 'application',
    CASE WHEN label IS NULL THEN 'A new job fits your profile' ELSE 'A job matches your CV "' || label || '"' END,
    j.title || coalesce(' at ' || j.company, ''), '/jobs/' || j.id);
END $$;
CREATE OR REPLACE FUNCTION public.on_job_published() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  PERFORM public.notify_cv_match(p.id, NEW.id) FROM profiles p
  WHERE p.account_type::text = 'talent' AND (cardinality(p.skills) > 0 OR EXISTS (SELECT 1 FROM applicant_cvs c WHERE c.user_id = p.id));
  RETURN NEW;
END $$;
COMMIT;
