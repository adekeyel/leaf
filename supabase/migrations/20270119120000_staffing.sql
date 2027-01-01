BEGIN;
INSERT INTO public.site_content (key, data) VALUES ('staffing', '{"on": false, "price": 0}') ON CONFLICT (key) DO NOTHING;
CREATE TABLE public.staffing_requests (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  company_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  company text, roles text NOT NULL, headcount int NOT NULL CHECK (headcount > 0), details text,
  amount numeric NOT NULL,
  status text NOT NULL DEFAULT 'awaiting_payment' CHECK (status IN ('awaiting_payment','paid','in_progress','completed','cancelled')),
  created_at timestamptz NOT NULL DEFAULT now());
ALTER TABLE public.staffing_requests ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.staffing_requests FROM anon, authenticated;
GRANT SELECT, UPDATE (status) ON public.staffing_requests TO authenticated;
GRANT ALL ON public.staffing_requests TO service_role;
CREATE POLICY "company sees own requests" ON public.staffing_requests FOR SELECT TO authenticated
  USING (auth.uid() = company_id OR public.has_role(auth.uid(),'super_admin'));
CREATE POLICY "super admin updates requests" ON public.staffing_requests FOR UPDATE TO authenticated
  USING (public.has_role(auth.uid(),'super_admin'));

ALTER TABLE public.payments ADD COLUMN staffing_request_id uuid REFERENCES public.staffing_requests(id) ON DELETE SET NULL;

-- A staffing payment marks the request paid and never changes the subscription
CREATE OR REPLACE FUNCTION public.activate_payment(_reference text) RETURNS void
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE p payments;
BEGIN
  UPDATE payments SET status='paid', paid_at=now() WHERE reference=_reference AND status='pending' RETURNING * INTO p;
  IF p.reference IS NULL THEN RETURN; END IF;
  IF p.staffing_request_id IS NOT NULL THEN
    UPDATE staffing_requests SET status='paid' WHERE id = p.staffing_request_id;
    PERFORM public.send_email('info@4go.com.ng', 'LEAF: paid staffing request', 'A company has paid for staffing. Open the admin dashboard to see it.');
    RETURN;
  END IF;
  UPDATE profiles SET subscription_tier = p.tier,
    subscription_expires_at = greatest(coalesce(subscription_expires_at, now()), now()) + make_interval(days => p.days)
   WHERE id = p.user_id;
END $$;
COMMIT;
