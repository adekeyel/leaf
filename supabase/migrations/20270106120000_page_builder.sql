BEGIN;
ALTER TABLE public.site_pages ADD COLUMN blocks jsonb NOT NULL DEFAULT '[]';
INSERT INTO storage.buckets (id,name,public) VALUES ('site','site',true) ON CONFLICT (id) DO NOTHING;
CREATE POLICY "super admin uploads site images" ON storage.objects FOR INSERT TO authenticated
  WITH CHECK (bucket_id = 'site' AND public.has_role(auth.uid(),'super_admin'));
COMMIT;
