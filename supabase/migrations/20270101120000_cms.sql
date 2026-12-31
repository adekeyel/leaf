BEGIN;
CREATE TABLE public.site_pages (
  slug text PRIMARY KEY CHECK (slug ~ '^[a-z0-9-]+$'),
  title text NOT NULL,
  body text NOT NULL DEFAULT '',
  published boolean NOT NULL DEFAULT false,
  show_in_footer boolean NOT NULL DEFAULT false);
ALTER TABLE public.site_pages ENABLE ROW LEVEL SECURITY;
GRANT SELECT ON public.site_pages TO anon;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.site_pages TO authenticated;
CREATE POLICY "read published pages" ON public.site_pages FOR SELECT USING (published);
CREATE POLICY "super admin manages pages" ON public.site_pages FOR ALL TO authenticated
  USING (public.has_role(auth.uid(),'super_admin')) WITH CHECK (public.has_role(auth.uid(),'super_admin'));

CREATE POLICY "super admin manages jobs" ON public.jobs FOR ALL TO authenticated
  USING (public.has_role(auth.uid(),'super_admin')) WITH CHECK (public.has_role(auth.uid(),'super_admin'));

CREATE OR REPLACE FUNCTION public.enforce_cac_before_publish() RETURNS trigger
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  IF NEW.status = 'published' AND NOT public.has_role(auth.uid(),'super_admin')
     AND (SELECT cac_status FROM public.profiles WHERE id = NEW.employer_id) IS DISTINCT FROM 'approved' THEN
    RAISE EXCEPTION 'Company CAC document must be approved before publishing jobs';
  END IF;
  RETURN NEW;
END $$;
COMMIT;
