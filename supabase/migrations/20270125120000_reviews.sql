BEGIN;
CREATE TABLE public.site_reviews (
  user_id uuid PRIMARY KEY DEFAULT auth.uid() REFERENCES auth.users(id) ON DELETE CASCADE,
  name text NOT NULL CHECK (length(name) BETWEEN 2 AND 60),
  rating int NOT NULL CHECK (rating BETWEEN 1 AND 5),
  comment text NOT NULL CHECK (length(comment) BETWEEN 5 AND 500),
  approved boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now());
ALTER TABLE public.site_reviews ENABLE ROW LEVEL SECURITY;
-- Visitors never receive the account id behind a review
GRANT SELECT (name, rating, comment, approved, created_at) ON public.site_reviews TO anon;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.site_reviews TO authenticated;
CREATE POLICY "read approved or own" ON public.site_reviews FOR SELECT TO anon, authenticated USING (approved OR auth.uid() = user_id);
CREATE POLICY "write own, unapproved" ON public.site_reviews FOR INSERT TO authenticated WITH CHECK (auth.uid() = user_id AND NOT approved);
CREATE POLICY "edit own, back to unapproved" ON public.site_reviews FOR UPDATE TO authenticated
  USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id AND NOT approved);
CREATE POLICY "delete own" ON public.site_reviews FOR DELETE TO authenticated USING (auth.uid() = user_id);
CREATE POLICY "super admin moderates" ON public.site_reviews FOR ALL TO authenticated
  USING (public.has_role(auth.uid(),'super_admin')) WITH CHECK (public.has_role(auth.uid(),'super_admin'));
COMMIT;
