-- Super admins can open applicants’ CVs
CREATE POLICY "cvs super admin read" ON storage.objects FOR SELECT TO authenticated
USING (bucket_id = 'cvs' AND public.has_role(auth.uid(), 'super_admin'));
