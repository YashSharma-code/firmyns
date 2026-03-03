
-- Storage buckets for document management
INSERT INTO storage.buckets (id, name, public) VALUES ('receipts', 'receipts', false) ON CONFLICT (id) DO NOTHING;
INSERT INTO storage.buckets (id, name, public) VALUES ('contracts', 'contracts', false) ON CONFLICT (id) DO NOTHING;
INSERT INTO storage.buckets (id, name, public) VALUES ('compliance-filings', 'compliance-filings', false) ON CONFLICT (id) DO NOTHING;
INSERT INTO storage.buckets (id, name, public) VALUES ('audit-documents', 'audit-documents', false) ON CONFLICT (id) DO NOTHING;
INSERT INTO storage.buckets (id, name, public) VALUES ('uc-soe-reports', 'uc-soe-reports', false) ON CONFLICT (id) DO NOTHING;

-- RLS policies for storage - allow authenticated company members to upload/view
CREATE POLICY "Authenticated users can upload receipts" ON storage.objects FOR INSERT WITH CHECK (bucket_id = 'receipts' AND auth.uid() IS NOT NULL);
CREATE POLICY "Authenticated users can view receipts" ON storage.objects FOR SELECT USING (bucket_id = 'receipts' AND auth.uid() IS NOT NULL);
CREATE POLICY "Authenticated users can delete receipts" ON storage.objects FOR DELETE USING (bucket_id = 'receipts' AND auth.uid() IS NOT NULL);

CREATE POLICY "Authenticated users can upload contracts" ON storage.objects FOR INSERT WITH CHECK (bucket_id = 'contracts' AND auth.uid() IS NOT NULL);
CREATE POLICY "Authenticated users can view contracts" ON storage.objects FOR SELECT USING (bucket_id = 'contracts' AND auth.uid() IS NOT NULL);
CREATE POLICY "Authenticated users can delete contracts" ON storage.objects FOR DELETE USING (bucket_id = 'contracts' AND auth.uid() IS NOT NULL);

CREATE POLICY "Authenticated users can upload compliance filings" ON storage.objects FOR INSERT WITH CHECK (bucket_id = 'compliance-filings' AND auth.uid() IS NOT NULL);
CREATE POLICY "Authenticated users can view compliance filings" ON storage.objects FOR SELECT USING (bucket_id = 'compliance-filings' AND auth.uid() IS NOT NULL);
CREATE POLICY "Authenticated users can delete compliance filings" ON storage.objects FOR DELETE USING (bucket_id = 'compliance-filings' AND auth.uid() IS NOT NULL);

CREATE POLICY "Authenticated users can upload audit documents" ON storage.objects FOR INSERT WITH CHECK (bucket_id = 'audit-documents' AND auth.uid() IS NOT NULL);
CREATE POLICY "Authenticated users can view audit documents" ON storage.objects FOR SELECT USING (bucket_id = 'audit-documents' AND auth.uid() IS NOT NULL);
CREATE POLICY "Authenticated users can delete audit documents" ON storage.objects FOR DELETE USING (bucket_id = 'audit-documents' AND auth.uid() IS NOT NULL);

CREATE POLICY "Authenticated users can upload uc-soe" ON storage.objects FOR INSERT WITH CHECK (bucket_id = 'uc-soe-reports' AND auth.uid() IS NOT NULL);
CREATE POLICY "Authenticated users can view uc-soe" ON storage.objects FOR SELECT USING (bucket_id = 'uc-soe-reports' AND auth.uid() IS NOT NULL);
CREATE POLICY "Authenticated users can delete uc-soe" ON storage.objects FOR DELETE USING (bucket_id = 'uc-soe-reports' AND auth.uid() IS NOT NULL);
