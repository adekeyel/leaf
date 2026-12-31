BEGIN;
CREATE TABLE public.site_content (key text PRIMARY KEY, data jsonb NOT NULL);
ALTER TABLE public.site_content ENABLE ROW LEVEL SECURITY;
GRANT SELECT ON public.site_content TO anon;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.site_content TO authenticated;
CREATE POLICY "anyone reads content" ON public.site_content FOR SELECT USING (true);
CREATE POLICY "super admin edits content" ON public.site_content FOR ALL TO authenticated
  USING (public.has_role(auth.uid(),'super_admin')) WITH CHECK (public.has_role(auth.uid(),'super_admin'));
COMMIT;
