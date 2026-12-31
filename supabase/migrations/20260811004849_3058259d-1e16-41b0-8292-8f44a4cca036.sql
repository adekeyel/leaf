-- Restrict profile visibility: replace the blanket authenticated read policy.
DROP POLICY IF EXISTS "authenticated can read profiles" ON public.profiles;

CREATE OR REPLACE FUNCTION public.can_view_profile(_viewer uuid, _target uuid)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT
    _viewer = _target
    OR public.has_role(_viewer, 'admin')
    OR public.has_role(_viewer, 'super_admin')
    -- employer <-> applicant relationship
    OR EXISTS (
      SELECT 1 FROM public.applications a
      JOIN public.jobs j ON j.id = a.job_id
      WHERE (j.employer_id = _viewer AND a.applicant_id = _target)
         OR (a.applicant_id = _viewer AND j.employer_id = _target)
    )
    -- conversation participants
    OR EXISTS (
      SELECT 1 FROM public.conversations c
      WHERE (c.employer_id = _viewer AND c.candidate_id = _target)
         OR (c.candidate_id = _viewer AND c.employer_id = _target)
    )
    -- offers
    OR EXISTS (
      SELECT 1 FROM public.offers o
      WHERE (o.employer_id = _viewer AND o.candidate_id = _target)
         OR (o.candidate_id = _viewer AND o.employer_id = _target)
    )
    -- interviews
    OR EXISTS (
      SELECT 1 FROM public.interviews i
      WHERE (i.employer_id = _viewer AND i.candidate_id = _target)
         OR (i.candidate_id = _viewer AND i.employer_id = _target)
    )
    -- employment relationship
    OR EXISTS (
      SELECT 1 FROM public.employees e
      WHERE (e.company_id = _viewer AND e.user_id = _target)
         OR (e.user_id = _viewer AND e.company_id = _target)
    )
    -- recruiter seats
    OR EXISTS (
      SELECT 1 FROM public.recruiter_seats s
      WHERE (s.company_id = _viewer AND s.recruiter_id = _target)
         OR (s.recruiter_id = _viewer AND s.company_id = _target)
    );
$$;

CREATE POLICY "profiles readable by owner and related parties"
ON public.profiles FOR SELECT TO authenticated
USING (public.can_view_profile(auth.uid(), id));