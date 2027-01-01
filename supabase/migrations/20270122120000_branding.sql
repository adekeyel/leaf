BEGIN;
-- How a person is presented to others: never a bare email prefix for admins or companies
CREATE OR REPLACE FUNCTION public.display_name(_user uuid) RETURNS text LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT CASE
    WHEN public.has_role(p.id,'super_admin') THEN 'LEAF Team'
    WHEN p.account_type::text = 'company' THEN coalesce(nullif(p.company_name,''), nullif(p.full_name,''), 'Employer')
    ELSE coalesce(nullif(p.full_name,''), split_part(p.email,'@',1)) END
  FROM profiles p WHERE p.id = _user $$;
REVOKE ALL ON FUNCTION public.display_name(uuid) FROM PUBLIC, anon, authenticated;

-- Names used on the Messages page
ALTER FUNCTION public.contact_cards(uuid[]) RENAME TO contact_cards_raw;
REVOKE ALL ON FUNCTION public.contact_cards_raw(uuid[]) FROM PUBLIC, anon, authenticated;
CREATE FUNCTION public.contact_cards(_ids uuid[]) RETURNS TABLE (id uuid, full_name text, company_name text, email text, priority boolean)
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT c.id, public.display_name(c.id),
    CASE WHEN public.has_role(c.id,'super_admin') THEN 'LEAF Team' ELSE c.company_name END,
    CASE WHEN public.has_role(c.id,'super_admin') THEN 'admin@4go.com.ng' ELSE c.email END, c.priority
  FROM public.contact_cards_raw(_ids) c $$;
REVOKE ALL ON FUNCTION public.contact_cards(uuid[]) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.contact_cards(uuid[]) TO authenticated;

-- Message alerts carry that name
CREATE FUNCTION public.name_message_alert() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  IF NEW.type::text = 'message' AND auth.uid() IS NOT NULL THEN
    NEW.title := 'New message from ' || coalesce(public.display_name(auth.uid()), 'LEAF');
  END IF;
  RETURN NEW;
END $$;
CREATE TRIGGER notifications_name BEFORE INSERT ON public.notifications FOR EACH ROW EXECUTE FUNCTION public.name_message_alert();

-- Branded email: header, message, button and company footer
CREATE OR REPLACE FUNCTION public.email_html(_subject text, _text text) RETURNS text LANGUAGE plpgsql IMMUTABLE AS $$
DECLARE link text; body text;
BEGIN
  link := substring(_text from '(https?://[^[:space:]<>"]+)\s*$');
  body := CASE WHEN link IS NULL THEN _text ELSE rtrim(left(_text, length(rtrim(_text)) - length(link)), E' \n') END;
  IF body LIKE _subject || E'\n%' THEN body := ltrim(substr(body, length(_subject) + 1), E'\n'); END IF;
  body := replace(replace(replace(replace(body,'&','&amp;'),'<','&lt;'),'>','&gt;'), E'\n', '<br>');
  RETURN '<div style="background:#f5f7f2;padding:24px 12px;font-family:Arial,sans-serif;color:#0b1f13">'
    || '<div style="max-width:520px;margin:0 auto;background:#fff;border-radius:12px;overflow:hidden">'
    || '<div style="background:#0b1f13;color:#fff;padding:16px 24px;font-size:20px;font-weight:bold">LEAF</div>'
    || '<div style="padding:24px"><h1 style="font-size:18px;margin:0 0 12px">'
    || replace(replace(replace(_subject,'&','&amp;'),'<','&lt;'),'>','&gt;') || '</h1>'
    || '<p style="font-size:15px;line-height:1.6;margin:0">' || body || '</p>'
    || coalesce('<p style="margin:24px 0 0"><a href="' || link || '" style="background:#0a7a3b;color:#fff;text-decoration:none;padding:12px 22px;border-radius:8px;display:inline-block;font-weight:bold">Open LEAF</a></p>', '')
    || '</div><div style="border-top:1px solid #e3e8df;padding:16px 24px;font-size:12px;color:#5c6b61">'
    || '4GO Technology LTD · CAC Reg. No. 9820418<br>07067755717 · info@4go.com.ng</div></div></div>';
END $$;

CREATE OR REPLACE FUNCTION public.send_email(_to text, _subject text, _text text) RETURNS void
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE key text; sender text; rid bigint;
BEGIN
  SELECT decrypted_secret INTO key FROM vault.decrypted_secrets WHERE name = 'resend_api_key';
  SELECT decrypted_secret INTO sender FROM vault.decrypted_secrets WHERE name = 'email_from';
  IF key IS NULL OR _to IS NULL OR (SELECT count(*) FROM email_log WHERE recipient = lower(_to) AND created_at > now() - interval '1 hour') >= 20 THEN
    RETURN;
  END IF;
  SELECT net.http_post(
    url := 'https://api.resend.com/emails',
    headers := jsonb_build_object('Authorization', 'Bearer ' || key, 'Content-Type', 'application/json'),
    body := jsonb_build_object('from', coalesce(sender, 'LEAF <onboarding@resend.dev>'), 'to', jsonb_build_array(_to),
      'subject', left(_subject, 200), 'text', _text, 'html', public.email_html(left(_subject, 200), _text))
  ) INTO rid;
  INSERT INTO email_log (recipient, subject, request_id) VALUES (lower(_to), left(_subject, 200), rid);
EXCEPTION WHEN OTHERS THEN
  RAISE WARNING 'email not sent: %', SQLERRM;
END $$;
COMMIT;
