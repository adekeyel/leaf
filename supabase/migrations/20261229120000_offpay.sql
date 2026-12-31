BEGIN;
ALTER TABLE public.profiles ADD COLUMN subscription_expires_at timestamptz;

CREATE TABLE public.payments (
  reference text PRIMARY KEY,
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  amount numeric NOT NULL,
  status text NOT NULL DEFAULT 'pending',
  created_at timestamptz NOT NULL DEFAULT now(),
  paid_at timestamptz);
ALTER TABLE public.payments ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.payments FROM anon, authenticated;
GRANT SELECT ON public.payments TO authenticated;
GRANT ALL ON public.payments TO service_role;
CREATE POLICY "own payments" ON public.payments FOR SELECT TO authenticated USING (auth.uid() = user_id);

-- Signed-in users can't change their own plan or expiry; the server and admins can
CREATE OR REPLACE FUNCTION public.protect_subscription_tier() RETURNS trigger
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  IF auth.role() IN ('anon','authenticated')
     AND NOT (public.has_role(auth.uid(), 'admin') OR public.has_role(auth.uid(), 'super_admin')) THEN
    NEW.subscription_tier := OLD.subscription_tier;
    NEW.subscription_expires_at := OLD.subscription_expires_at;
  END IF;
  RETURN NEW;
END $$;

-- Marks a payment paid once and adds 30 days
CREATE FUNCTION public.activate_payment(_reference text) RETURNS void
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE uid uuid;
BEGIN
  UPDATE payments SET status = 'paid', paid_at = now()
   WHERE reference = _reference AND status = 'pending' RETURNING user_id INTO uid;
  IF uid IS NULL THEN RETURN; END IF;
  UPDATE profiles SET
    subscription_tier = CASE WHEN subscription_tier = 'enterprise' THEN subscription_tier ELSE 'pro' END,
    subscription_expires_at = greatest(coalesce(subscription_expires_at, now()), now()) + interval '30 days'
   WHERE id = uid;
END $$;
REVOKE ALL ON FUNCTION public.activate_payment(text) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.activate_payment(text) TO service_role;
COMMIT;

-- Daily: end paid plans that have run out (plans set by an admin have no expiry)
CREATE EXTENSION IF NOT EXISTS pg_cron;
SELECT cron.schedule('expire-plans', '0 1 * * *', $$
  UPDATE public.profiles SET subscription_tier = 'free', subscription_expires_at = NULL
  WHERE subscription_expires_at < now() AND subscription_tier = 'pro' $$);
