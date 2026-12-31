BEGIN;
CREATE TABLE public.plans (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  audience text NOT NULL CHECK (audience IN ('talent','company')),
  price_ngn numeric CHECK (price_ngn > 0),
  duration_days int NOT NULL DEFAULT 30 CHECK (duration_days > 0),
  tier text NOT NULL DEFAULT 'pro' CHECK (tier IN ('pro','enterprise')),
  features text[] NOT NULL DEFAULT '{}',
  active boolean NOT NULL DEFAULT true,
  sort int NOT NULL DEFAULT 0);
ALTER TABLE public.plans ENABLE ROW LEVEL SECURITY;
GRANT SELECT ON public.plans TO anon;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.plans TO authenticated;
GRANT ALL ON public.plans TO service_role;
CREATE POLICY "see active plans" ON public.plans FOR SELECT USING (active);
CREATE POLICY "super admin manages plans" ON public.plans FOR ALL TO authenticated
  USING (public.has_role(auth.uid(),'super_admin')) WITH CHECK (public.has_role(auth.uid(),'super_admin'));
INSERT INTO public.plans (name,audience,tier,sort,features) VALUES
 ('Premium','talent','pro',1,'{All AI tools,AI interview practice,Resume optimization,Priority support}'),
 ('Starter','company','pro',2,'{Basic AI matching,Email support}'),
 ('Professional','company','pro',3,'{AI shortlisting,Analytics dashboard}'),
 ('Business','company','enterprise',4,'{Full AI suite,Advanced analytics,Priority support}');

ALTER TABLE public.payments
  ADD COLUMN plan_id uuid REFERENCES public.plans(id) ON DELETE SET NULL,
  ADD COLUMN tier text NOT NULL DEFAULT 'pro',
  ADD COLUMN days int NOT NULL DEFAULT 30;
CREATE POLICY "super admin reads payments" ON public.payments FOR SELECT TO authenticated
  USING (public.has_role(auth.uid(),'super_admin'));

CREATE OR REPLACE FUNCTION public.activate_payment(_reference text) RETURNS void
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE p payments;
BEGIN
  UPDATE payments SET status='paid', paid_at=now() WHERE reference=_reference AND status='pending' RETURNING * INTO p;
  IF p.reference IS NULL THEN RETURN; END IF;
  UPDATE profiles SET subscription_tier = p.tier,
    subscription_expires_at = greatest(coalesce(subscription_expires_at, now()), now()) + make_interval(days => p.days)
   WHERE id = p.user_id;
END $$;

DO $do$ BEGIN
  IF EXISTS (SELECT 1 FROM pg_extension WHERE extname='pg_cron') THEN
    PERFORM cron.schedule('expire-plans','0 1 * * *', $$
      UPDATE public.profiles SET subscription_tier='free', subscription_expires_at=NULL WHERE subscription_expires_at < now() $$);
  END IF;
END $do$;
COMMIT;
