BEGIN;
-- Admins can notify anyone. Others only themselves or someone they deal with, with in-app links only.
CREATE POLICY "limit who can be notified" ON public.notifications AS RESTRICTIVE FOR INSERT TO authenticated
WITH CHECK (
  public.has_role(auth.uid(),'admin') OR public.has_role(auth.uid(),'super_admin')
  OR (
    length(title) <= 200 AND length(coalesce(body,'')) <= 1000
    AND (link IS NULL OR link ~ '^/([a-z0-9-]+(/[a-z0-9-]+)*)?$')
    AND (
      user_id = auth.uid()
      OR EXISTS (SELECT 1 FROM public.conversations c WHERE (c.employer_id = auth.uid() AND c.candidate_id = user_id) OR (c.candidate_id = auth.uid() AND c.employer_id = user_id))
      OR EXISTS (SELECT 1 FROM public.offers o WHERE (o.employer_id = auth.uid() AND o.candidate_id = user_id) OR (o.candidate_id = auth.uid() AND o.employer_id = user_id))
    )
  )
);

-- An offer can only go to someone who applied to that employer, so it can't be faked to reach a stranger
CREATE POLICY "offers only to applicants" ON public.offers AS RESTRICTIVE FOR INSERT TO authenticated
WITH CHECK (EXISTS (
  SELECT 1 FROM public.applications a JOIN public.jobs j ON j.id = a.job_id
  WHERE j.employer_id = offers.employer_id AND a.applicant_id = offers.candidate_id));
REVOKE UPDATE ON public.offers FROM authenticated;
DO $$ BEGIN
  EXECUTE (SELECT 'GRANT UPDATE (' || string_agg(quote_ident(column_name), ',') || ') ON public.offers TO authenticated'
    FROM information_schema.columns WHERE table_schema='public' AND table_name='offers'
    AND column_name NOT IN ('id','employer_id','candidate_id'));
END $$;
COMMIT;
