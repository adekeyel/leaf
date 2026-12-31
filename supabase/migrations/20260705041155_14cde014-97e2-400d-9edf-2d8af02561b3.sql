
CREATE POLICY "cac owner upload" ON storage.objects
  FOR INSERT TO authenticated
  WITH CHECK (bucket_id = 'cac-documents' AND (storage.foldername(name))[1] = auth.uid()::text);
CREATE POLICY "cac owner read" ON storage.objects
  FOR SELECT TO authenticated
  USING (bucket_id = 'cac-documents' AND (storage.foldername(name))[1] = auth.uid()::text);
CREATE POLICY "cac owner update" ON storage.objects
  FOR UPDATE TO authenticated
  USING (bucket_id = 'cac-documents' AND (storage.foldername(name))[1] = auth.uid()::text);
CREATE POLICY "cac admin read" ON storage.objects
  FOR SELECT TO authenticated
  USING (bucket_id = 'cac-documents' AND (public.has_role(auth.uid(), 'super_admin') OR public.has_role(auth.uid(), 'admin')));
