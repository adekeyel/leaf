-- Respect each person's notification choices
CREATE OR REPLACE FUNCTION public.apply_notification_prefs() RETURNS trigger
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE k text;
BEGIN
  k := CASE
    WHEN NEW.title LIKE 'A job matches your CV%' THEN 'job_matches'
    WHEN NEW.type::text IN ('application','interview','offer') THEN 'application_updates'
    WHEN NEW.type::text = 'message' THEN 'recruiter_messages' END;
  IF k IS NOT NULL AND (SELECT notification_prefs->>k FROM profiles WHERE id = NEW.user_id) = 'false' THEN
    RETURN NULL;
  END IF;
  RETURN NEW;
END $$;
DROP TRIGGER IF EXISTS notifications_prefs ON public.notifications;
CREATE TRIGGER notifications_prefs BEFORE INSERT ON public.notifications
  FOR EACH ROW EXECUTE FUNCTION public.apply_notification_prefs();
