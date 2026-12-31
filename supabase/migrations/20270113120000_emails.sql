BEGIN;
CREATE EXTENSION IF NOT EXISTS pg_net;
-- Email through Resend. The key is read from Supabase Vault (secret name: resend_api_key).
CREATE TABLE public.email_log (id bigserial PRIMARY KEY, recipient text NOT NULL, subject text NOT NULL, created_at timestamptz NOT NULL DEFAULT now(), request_id bigint);
ALTER TABLE public.email_log ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.email_log FROM anon, authenticated;

CREATE FUNCTION public.send_email(_to text, _subject text, _text text) RETURNS void
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE key text; sender text; rid bigint;
BEGIN
  SELECT decrypted_secret INTO key FROM vault.decrypted_secrets WHERE name = 'resend_api_key';
  SELECT decrypted_secret INTO sender FROM vault.decrypted_secrets WHERE name = 'email_from';
  -- At most 20 an hour to one address
  IF key IS NULL OR _to IS NULL OR (SELECT count(*) FROM email_log WHERE recipient = lower(_to) AND created_at > now() - interval '1 hour') >= 20 THEN
    RETURN;
  END IF;
  SELECT net.http_post(
    url := 'https://api.resend.com/emails',
    headers := jsonb_build_object('Authorization', 'Bearer ' || key, 'Content-Type', 'application/json'),
    body := jsonb_build_object('from', coalesce(sender, 'LEAF <onboarding@resend.dev>'), 'to', jsonb_build_array(_to), 'subject', left(_subject, 200), 'text', _text)
  ) INTO rid;
  INSERT INTO email_log (recipient, subject, request_id) VALUES (lower(_to), left(_subject, 200), rid);
EXCEPTION WHEN OTHERS THEN
  RAISE WARNING 'email not sent: %', SQLERRM; -- email problems never block the app
END $$;
REVOKE ALL ON FUNCTION public.send_email(text,text,text) FROM PUBLIC, anon, authenticated;

CREATE FUNCTION public.site_url() RETURNS text LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS
$$ SELECT coalesce((SELECT decrypted_secret FROM vault.decrypted_secrets WHERE name = 'site_url'), 'http://localhost:8080') $$;
REVOKE ALL ON FUNCTION public.site_url() FROM PUBLIC, anon, authenticated;

-- Every in-app notification is also emailed
CREATE FUNCTION public.email_notification() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  IF NEW.user_id IS NOT NULL THEN
    PERFORM public.send_email((SELECT email::text FROM auth.users WHERE id = NEW.user_id), NEW.title,
      concat_ws(E'\n\n', NEW.title, NEW.body, CASE WHEN NEW.link LIKE '/%' THEN public.site_url() || NEW.link END));
  END IF;
  RETURN NEW;
END $$;
CREATE TRIGGER notifications_email AFTER INSERT ON public.notifications FOR EACH ROW EXECUTE FUNCTION public.email_notification();

-- Application updates
CREATE FUNCTION public.notify_application() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE j jobs;
BEGIN
  SELECT * INTO j FROM jobs WHERE id = NEW.job_id;
  IF TG_OP = 'INSERT' THEN
    INSERT INTO notifications (user_id, type, title, body, link)
    VALUES (j.employer_id, 'application', 'New application: ' || j.title, 'Someone applied to your job.', '/company/candidates');
  ELSIF NEW.status IS DISTINCT FROM OLD.status THEN
    INSERT INTO notifications (user_id, type, title, body, link)
    VALUES (NEW.applicant_id, 'application', 'Application update: ' || j.title, 'Your application is now: ' || NEW.status || '.', '/applications');
  END IF;
  RETURN NEW;
END $$;
CREATE TRIGGER applications_notify AFTER INSERT OR UPDATE ON public.applications FOR EACH ROW EXECUTE FUNCTION public.notify_application();

CREATE FUNCTION public.notify_interview() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  INSERT INTO notifications (user_id, type, title, body, link)
  VALUES (NEW.candidate_id, 'interview', 'You have an interview invitation', 'Open LEAF to see the date and details.', '/interviews');
  RETURN NEW;
END $$;
CREATE TRIGGER interviews_notify AFTER INSERT ON public.interviews FOR EACH ROW EXECUTE FUNCTION public.notify_interview();

-- Invitations to recruiters and staff
CREATE FUNCTION public.email_invitation() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE company text; role text;
BEGIN
  SELECT coalesce(company_name, full_name, 'A company') INTO company FROM profiles WHERE id = NEW.company_id;
  role := CASE WHEN TG_TABLE_NAME = 'recruiter_seats' THEN 'a recruiter' ELSE 'a staff member' END;
  IF (SELECT count(*) FROM email_log WHERE subject LIKE company || ' added you%' AND created_at > now() - interval '1 day') < 30 THEN
    PERFORM public.send_email(NEW.email, company || ' added you as ' || role || ' on LEAF',
      company || ' added you as ' || role || E'.\n\nSign up as a job seeker with this email address, then confirm it:\n' || public.site_url() || '/signup');
  END IF;
  RETURN NEW;
END $$;
CREATE TRIGGER seats_invite AFTER INSERT ON public.recruiter_seats FOR EACH ROW EXECUTE FUNCTION public.email_invitation();
CREATE TRIGGER employees_invite AFTER INSERT ON public.employees FOR EACH ROW WHEN (NEW.email IS NOT NULL) EXECUTE FUNCTION public.email_invitation();
COMMIT;
