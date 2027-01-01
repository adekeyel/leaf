-- Forward every contact and support message to the right inbox
CREATE OR REPLACE FUNCTION public.forward_contact() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE inbox text;
BEGIN
  inbox := CASE
    WHEN NEW.subject ~* 'career|recruitment job|employment' THEN 'careers@4go.com.ng'
    WHEN NEW.subject ~* 'abuse|fraud|privacy|security|account' THEN 'admin@4go.com.ng'
    ELSE 'info@4go.com.ng' END;
  PERFORM public.send_email(inbox, 'LEAF ' || NEW.subject,
    concat_ws(E'\n', 'From: ' || NEW.name, 'Email: ' || NEW.email, '', NEW.message));
  RETURN NEW;
END $$;
DROP TRIGGER IF EXISTS contact_forward ON public.contact_messages;
CREATE TRIGGER contact_forward AFTER INSERT ON public.contact_messages FOR EACH ROW EXECUTE FUNCTION public.forward_contact();
