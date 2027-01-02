BEGIN;
-- 1. Message alerts are created by the database from the conversation itself, so they can only reach the other participant
CREATE FUNCTION public.alert_message() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE c conversations;
BEGIN
  SELECT * INTO c FROM conversations WHERE id = NEW.conversation_id;
  IF NEW.sender_id IN (c.employer_id, c.candidate_id) THEN
    INSERT INTO notifications (user_id, type, title, body, link)
    VALUES (CASE WHEN NEW.sender_id = c.employer_id THEN c.candidate_id ELSE c.employer_id END,
      'message', 'New message', left(NEW.body, 1000), '/messages');
  END IF;
  RETURN NEW;
END $$;
CREATE TRIGGER messages_alert AFTER INSERT ON public.messages FOR EACH ROW EXECUTE FUNCTION public.alert_message();
CREATE FUNCTION public.block_client_message_alerts() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
  IF NEW.type::text = 'message' AND pg_trigger_depth() < 2 THEN RETURN NULL; END IF;
  RETURN NEW;
END $$;
CREATE TRIGGER notifications_a_block BEFORE INSERT ON public.notifications FOR EACH ROW EXECUTE FUNCTION public.block_client_message_alerts();

-- 2. Sender name and reply address on each email
CREATE FUNCTION public.send_email(_to text, _subject text, _text text, _from_name text, _reply_to text) RETURNS void
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE key text; sender text; address text; label text; rid bigint;
BEGIN
  SELECT decrypted_secret INTO key FROM vault.decrypted_secrets WHERE name = 'resend_api_key';
  SELECT decrypted_secret INTO sender FROM vault.decrypted_secrets WHERE name = 'email_from';
  IF key IS NULL OR _to IS NULL OR (SELECT count(*) FROM email_log WHERE recipient = lower(_to) AND created_at > now() - interval '1 hour') >= 20 THEN RETURN; END IF;
  sender := coalesce(sender, 'LEAF <onboarding@resend.dev>');
  address := coalesce(substring(sender from '<([^>]+)>'), sender);
  label := nullif(trim(regexp_replace(coalesce(_from_name,''), '[<>",;:\r\n]', ' ', 'g')), '');
  IF label IS NOT NULL THEN sender := CASE WHEN label = 'LEAF Team' THEN label ELSE label || ' via LEAF' END || ' <' || address || '>'; END IF;
  SELECT net.http_post(
    url := 'https://api.resend.com/emails',
    headers := jsonb_build_object('Authorization', 'Bearer ' || key, 'Content-Type', 'application/json'),
    body := jsonb_strip_nulls(jsonb_build_object('from', sender, 'to', jsonb_build_array(_to), 'reply_to', _reply_to,
      'subject', left(_subject, 200), 'text', _text, 'html', public.email_html(left(_subject, 200), _text)))
  ) INTO rid;
  INSERT INTO email_log (recipient, subject, request_id) VALUES (lower(_to), left(_subject, 200), rid);
EXCEPTION WHEN OTHERS THEN
  RAISE WARNING 'email not sent: %', SQLERRM;
END $$;
REVOKE ALL ON FUNCTION public.send_email(text,text,text,text,text) FROM PUBLIC, anon, authenticated;

CREATE OR REPLACE FUNCTION public.email_notification() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE target text; from_name text; reply text; me uuid := auth.uid(); to_admin boolean;
BEGIN
  IF NEW.user_id IS NULL THEN RETURN NEW; END IF;
  to_admin := public.has_role(NEW.user_id,'super_admin');
  IF to_admin THEN
    target := CASE WHEN EXISTS (SELECT 1 FROM jobs WHERE on_careers AND NEW.title = 'New application: ' || title)
      THEN 'careers@4go.com.ng' ELSE 'admin@4go.com.ng' END;
  ELSE
    SELECT email::text INTO target FROM auth.users WHERE id = NEW.user_id;
  END IF;
  IF me IS NOT NULL AND me <> NEW.user_id THEN
    from_name := public.display_name(me);
    IF public.has_role(me,'super_admin') THEN
      reply := 'admin@4go.com.ng';
    -- Replies go to a company, or to the admin inbox's correspondent. A job seeker's address is not disclosed to companies.
    ELSIF to_admin OR (SELECT account_type::text FROM profiles WHERE id = me) = 'company' THEN
      SELECT email::text INTO reply FROM auth.users WHERE id = me;
    END IF;
  END IF;
  PERFORM public.send_email(target, NEW.title,
    concat_ws(E'\n\n', NEW.title, NEW.body, CASE WHEN NEW.link LIKE '/%' THEN public.site_url() || NEW.link END), from_name, reply);
  RETURN NEW;
END $$;

-- 3. Readable job addresses and a country for each job
ALTER TABLE public.jobs ADD COLUMN IF NOT EXISTS slug text, ADD COLUMN IF NOT EXISTS country text;
CREATE FUNCTION public.set_job_slug() RETURNS trigger LANGUAGE plpgsql SET search_path = public AS $$
BEGIN
  IF TG_OP = 'UPDATE' AND OLD.slug IS NOT NULL THEN NEW.slug := OLD.slug; RETURN NEW; END IF; -- shared links must not break
  NEW.slug := coalesce(nullif(trim(both '-' from left(regexp_replace(lower(NEW.title || coalesce('-at-' || nullif(NEW.company,''),'')), '[^a-z0-9]+', '-', 'g'), 70)), ''), 'job')
    || '-' || left(NEW.id::text, 6);
  RETURN NEW;
END $$;
CREATE TRIGGER jobs_slug BEFORE INSERT OR UPDATE ON public.jobs FOR EACH ROW EXECUTE FUNCTION public.set_job_slug();
ALTER TABLE public.jobs DISABLE TRIGGER USER;
ALTER TABLE public.jobs ENABLE TRIGGER jobs_slug;
UPDATE public.jobs SET slug = NULL;
ALTER TABLE public.jobs ENABLE TRIGGER USER;
CREATE UNIQUE INDEX jobs_slug_key ON public.jobs (slug);

-- 4. Activity log (never message contents)
CREATE FUNCTION public.log_activity() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE n jsonb := to_jsonb(CASE WHEN TG_OP = 'DELETE' THEN OLD ELSE NEW END); o jsonb; info jsonb;
BEGIN
  IF TG_OP = 'UPDATE' THEN
    o := to_jsonb(OLD);
    SELECT jsonb_object_agg(k, n->k) INTO info FROM unnest(TG_ARGV) k WHERE n->k IS DISTINCT FROM o->k;
    IF info IS NULL THEN RETURN NULL; END IF;
  ELSE
    SELECT jsonb_object_agg(k, n->k) INTO info FROM unnest(TG_ARGV) k;
  END IF;
  INSERT INTO audit_logs (actor_id, action, entity, entity_id, metadata)
  VALUES (auth.uid(), lower(TG_OP) || ' ' || TG_TABLE_NAME, TG_TABLE_NAME, coalesce(n->>'id', n->>'reference', n->>'user_id'), coalesce(info,'{}'));
  RETURN NULL;
EXCEPTION WHEN OTHERS THEN RETURN NULL;
END $$;
CREATE TRIGGER log_jobs AFTER INSERT OR UPDATE OR DELETE ON public.jobs FOR EACH ROW EXECUTE FUNCTION public.log_activity('title','status');
CREATE TRIGGER log_applications AFTER INSERT OR UPDATE ON public.applications FOR EACH ROW EXECUTE FUNCTION public.log_activity('status');
CREATE TRIGGER log_accounts AFTER INSERT OR UPDATE ON public.profiles FOR EACH ROW EXECUTE FUNCTION public.log_activity('account_type','subscription_tier','cac_status');
CREATE TRIGGER log_roles AFTER INSERT OR DELETE ON public.user_roles FOR EACH ROW EXECUTE FUNCTION public.log_activity('role');
CREATE TRIGGER log_payments AFTER INSERT OR UPDATE ON public.payments FOR EACH ROW EXECUTE FUNCTION public.log_activity('amount','status');
CREATE TRIGGER log_plans AFTER INSERT OR UPDATE OR DELETE ON public.plans FOR EACH ROW EXECUTE FUNCTION public.log_activity('name','price_ngn','tier','active');
COMMIT;
