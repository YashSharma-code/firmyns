
-- =====================================================
-- STARTUP DATA-SHARING SYSTEM - Tables & Policies
-- =====================================================

-- 1. DOCUMENT VISIBILITY ENUM
CREATE TYPE public.doc_visibility AS ENUM (
  'private',
  'incubator_only',
  'funding_agency_only',
  'investors_only',
  'shared_via_application',
  'public'
);

-- 2. ADD visibility + soft delete columns to documents table
ALTER TABLE public.documents
  ADD COLUMN IF NOT EXISTS visibility public.doc_visibility NOT NULL DEFAULT 'private',
  ADD COLUMN IF NOT EXISTS is_confidential boolean NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS is_deleted boolean NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS deleted_at timestamptz,
  ADD COLUMN IF NOT EXISTS deleted_by uuid,
  ADD COLUMN IF NOT EXISTS permanent_delete_after timestamptz;

-- 3. POLICY VERSIONS TABLE
CREATE TABLE public.policy_versions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  policy_type text NOT NULL,
  version text NOT NULL,
  title text NOT NULL,
  content text NOT NULL,
  effective_from timestamptz NOT NULL DEFAULT now(),
  is_current boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE public.policy_versions ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Anyone authenticated can read policies" ON public.policy_versions FOR SELECT TO authenticated USING (true);

-- 4. CONSENT LOGS TABLE
CREATE TABLE public.consent_logs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL,
  company_id uuid REFERENCES public.companies(id),
  policy_version_id uuid NOT NULL REFERENCES public.policy_versions(id),
  policy_type text NOT NULL,
  accepted boolean NOT NULL DEFAULT true,
  ip_address text,
  user_agent text,
  accepted_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE public.consent_logs ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Users can read own consent logs" ON public.consent_logs FOR SELECT TO authenticated USING (user_id = auth.uid());
CREATE POLICY "Users can insert own consent logs" ON public.consent_logs FOR INSERT TO authenticated WITH CHECK (user_id = auth.uid());

-- 5. INCUBATION PROGRAMS TABLE
CREATE TABLE public.incubation_programs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  description text,
  organization_name text NOT NULL,
  program_type text NOT NULL DEFAULT 'incubation',
  managed_by_company_id uuid REFERENCES public.companies(id),
  managed_by_user_id uuid,
  application_deadline timestamptz,
  status text NOT NULL DEFAULT 'active',
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE public.incubation_programs ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Authenticated users can read programs" ON public.incubation_programs FOR SELECT TO authenticated USING (true);
CREATE POLICY "Program managers can update" ON public.incubation_programs FOR UPDATE TO authenticated
  USING (managed_by_user_id = auth.uid() OR public.has_role(auth.uid(), 'super_admin'));
CREATE POLICY "Super admin or incubator_admin can create" ON public.incubation_programs FOR INSERT TO authenticated
  WITH CHECK (public.has_role(auth.uid(), 'super_admin') OR public.has_role(auth.uid(), 'incubator_admin'));

-- 6. PROGRAM APPLICATIONS TABLE
CREATE TABLE public.program_applications (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  program_id uuid NOT NULL REFERENCES public.incubation_programs(id),
  company_id uuid NOT NULL REFERENCES public.companies(id),
  applied_by uuid NOT NULL,
  status text NOT NULL DEFAULT 'submitted',
  reviewer_notes text,
  reviewed_by uuid,
  reviewed_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE public.program_applications ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Startups can see own applications" ON public.program_applications FOR SELECT TO authenticated
  USING (applied_by = auth.uid() OR public.is_company_member(company_id));
CREATE POLICY "Program managers can see applications" ON public.program_applications FOR SELECT TO authenticated
  USING (EXISTS (
    SELECT 1 FROM public.incubation_programs ip
    WHERE ip.id = program_id AND (ip.managed_by_user_id = auth.uid() OR public.has_role(auth.uid(), 'super_admin'))
  ));
CREATE POLICY "Startups can create applications" ON public.program_applications FOR INSERT TO authenticated
  WITH CHECK (applied_by = auth.uid());
CREATE POLICY "Program managers can update applications" ON public.program_applications FOR UPDATE TO authenticated
  USING (EXISTS (
    SELECT 1 FROM public.incubation_programs ip
    WHERE ip.id = program_id AND (ip.managed_by_user_id = auth.uid() OR public.has_role(auth.uid(), 'super_admin'))
  ));

-- 7. STARTUP ACCESS GRANTS
CREATE TABLE public.startup_access_grants (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  company_id uuid NOT NULL REFERENCES public.companies(id),
  granted_to_user_id uuid NOT NULL,
  granted_by uuid NOT NULL,
  role_type text NOT NULL,
  access_level text NOT NULL DEFAULT 'read',
  reason text,
  is_active boolean NOT NULL DEFAULT true,
  granted_at timestamptz NOT NULL DEFAULT now(),
  revoked_at timestamptz,
  revoked_by uuid,
  UNIQUE(company_id, granted_to_user_id)
);
ALTER TABLE public.startup_access_grants ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Startup founders can manage grants" ON public.startup_access_grants FOR ALL TO authenticated
  USING (public.is_company_member(company_id) OR public.has_role(auth.uid(), 'super_admin'))
  WITH CHECK (public.is_company_member(company_id) OR public.has_role(auth.uid(), 'super_admin'));
CREATE POLICY "Granted users can see own grants" ON public.startup_access_grants FOR SELECT TO authenticated
  USING (granted_to_user_id = auth.uid());

-- 8. DOCUMENT ACCESS LOG
CREATE TABLE public.document_access_log (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  document_id uuid NOT NULL REFERENCES public.documents(id),
  company_id uuid NOT NULL REFERENCES public.companies(id),
  user_id uuid NOT NULL,
  action text NOT NULL,
  audit_reason text,
  ip_address text,
  created_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE public.document_access_log ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Company members can read doc access logs" ON public.document_access_log FOR SELECT TO authenticated
  USING (public.is_company_member(company_id) OR public.has_role(auth.uid(), 'super_admin'));
CREATE POLICY "Authenticated users can log access" ON public.document_access_log FOR INSERT TO authenticated
  WITH CHECK (user_id = auth.uid());

-- 9. PLATFORM SETTINGS
CREATE TABLE public.platform_settings (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  key text NOT NULL UNIQUE,
  value text NOT NULL,
  description text,
  updated_by uuid,
  updated_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE public.platform_settings ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Authenticated can read settings" ON public.platform_settings FOR SELECT TO authenticated USING (true);
CREATE POLICY "Super admin can manage settings" ON public.platform_settings FOR ALL TO authenticated
  USING (public.has_role(auth.uid(), 'super_admin'))
  WITH CHECK (public.has_role(auth.uid(), 'super_admin'));

INSERT INTO public.platform_settings (key, value, description) VALUES
  ('retention_days', '90', 'Days before soft-deleted documents are permanently removed'),
  ('platform_name', 'Firmyn', 'Platform display name');

-- 10. INCUBATOR FEEDBACK TABLE
CREATE TABLE public.incubator_feedback (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  program_application_id uuid NOT NULL REFERENCES public.program_applications(id),
  company_id uuid NOT NULL REFERENCES public.companies(id),
  reviewer_user_id uuid NOT NULL,
  feedback_type text NOT NULL DEFAULT 'general',
  content text NOT NULL,
  is_visible_to_startup boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE public.incubator_feedback ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Reviewers can manage feedback" ON public.incubator_feedback FOR ALL TO authenticated
  USING (reviewer_user_id = auth.uid() OR public.has_role(auth.uid(), 'super_admin'))
  WITH CHECK (reviewer_user_id = auth.uid() OR public.has_role(auth.uid(), 'super_admin'));
CREATE POLICY "Startups see visible feedback" ON public.incubator_feedback FOR SELECT TO authenticated
  USING (public.is_company_member(company_id) AND is_visible_to_startup = true);

-- 11. INVESTOR INTEREST TABLE
CREATE TABLE public.investor_interests (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  company_id uuid NOT NULL REFERENCES public.companies(id),
  investor_user_id uuid NOT NULL,
  interest_level text NOT NULL DEFAULT 'interested',
  notes text,
  document_access_requested boolean NOT NULL DEFAULT false,
  access_approved boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE public.investor_interests ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Investors can manage own interests" ON public.investor_interests FOR ALL TO authenticated
  USING (investor_user_id = auth.uid())
  WITH CHECK (investor_user_id = auth.uid());
CREATE POLICY "Startup founders can see interests" ON public.investor_interests FOR SELECT TO authenticated
  USING (public.is_company_member(company_id));
CREATE POLICY "Startup founders can approve access" ON public.investor_interests FOR UPDATE TO authenticated
  USING (public.is_company_member(company_id));

-- 12. SEED DEFAULT POLICY VERSIONS
INSERT INTO public.policy_versions (policy_type, version, title, content) VALUES
  ('terms_of_use', '1.0', 'Terms of Use',
   'By using this platform, you agree to abide by all applicable laws and regulations. You are responsible for maintaining the confidentiality of your account credentials. The platform reserves the right to suspend accounts that violate these terms.'),
  ('privacy_policy', '1.0', 'Privacy Policy',
   'We collect and process personal data necessary for platform operation. Your data is stored securely and never sold to third parties. You may request data export or deletion at any time. We use industry-standard encryption and access controls.'),
  ('data_retention', '1.0', 'Data Retention Policy',
   'Documents marked for deletion enter a 90-day soft-delete period. After this period, data is permanently removed. Audit logs are retained indefinitely for compliance purposes. You may request early permanent deletion by contacting support.'),
  ('data_sharing_consent', '1.0', 'Data Sharing Consent',
   'The startup consents that selected information and documents may be shared with verified incubation centres, government agencies, funding bodies, and registered investors for evaluation purposes. Sharing is controlled by document visibility settings set by the startup founder. Access logs are maintained for all shared documents.');

-- 13. ADD onboarding_completed flag to company_users
ALTER TABLE public.company_users
  ADD COLUMN IF NOT EXISTS onboarding_completed boolean NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS consent_completed boolean NOT NULL DEFAULT false;

-- 14. FUNCTION: Check document access
CREATE OR REPLACE FUNCTION public.can_access_document(
  _user_id uuid,
  _document_id uuid
)
RETURNS boolean
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  _doc RECORD;
BEGIN
  SELECT d.company_id, d.visibility, d.is_deleted, d.is_confidential
  INTO _doc FROM public.documents d WHERE d.id = _document_id;
  IF NOT FOUND OR _doc.is_deleted THEN RETURN false; END IF;
  IF public.has_role(_user_id, 'super_admin') THEN RETURN true; END IF;
  IF public.is_company_member(_doc.company_id) THEN RETURN true; END IF;
  CASE _doc.visibility
    WHEN 'public' THEN RETURN true;
    WHEN 'private' THEN RETURN false;
    WHEN 'incubator_only' THEN
      RETURN EXISTS (
        SELECT 1 FROM public.startup_access_grants sag
        WHERE sag.company_id = _doc.company_id AND sag.granted_to_user_id = _user_id
          AND sag.role_type = 'incubator_admin' AND sag.is_active = true
      ) OR EXISTS (
        SELECT 1 FROM public.program_applications pa
        JOIN public.incubation_programs ip ON ip.id = pa.program_id
        WHERE pa.company_id = _doc.company_id AND ip.managed_by_user_id = _user_id
          AND pa.status IN ('submitted', 'under_review', 'accepted')
      );
    WHEN 'funding_agency_only' THEN
      RETURN EXISTS (
        SELECT 1 FROM public.startup_access_grants sag
        WHERE sag.company_id = _doc.company_id AND sag.granted_to_user_id = _user_id
          AND sag.role_type = 'funding_reviewer' AND sag.is_active = true
      );
    WHEN 'investors_only' THEN
      RETURN EXISTS (
        SELECT 1 FROM public.startup_access_grants sag
        WHERE sag.company_id = _doc.company_id AND sag.granted_to_user_id = _user_id
          AND sag.role_type = 'investor' AND sag.is_active = true
      );
    WHEN 'shared_via_application' THEN
      RETURN EXISTS (
        SELECT 1 FROM public.program_applications pa
        JOIN public.incubation_programs ip ON ip.id = pa.program_id
        WHERE pa.company_id = _doc.company_id
          AND (ip.managed_by_user_id = _user_id OR public.has_role(_user_id, 'funding_reviewer'))
          AND pa.status IN ('submitted', 'under_review', 'accepted')
      );
    ELSE RETURN false;
  END CASE;
END;
$$;

-- 15. Add module_permissions for new roles
INSERT INTO public.module_permissions (role, module, can_read, can_create, can_approve, can_export)
VALUES
  ('incubator_admin', 'projects', true, false, false, false),
  ('incubator_admin', 'documents', true, false, false, false),
  ('incubator_admin', 'reports', true, false, false, true),
  ('funding_reviewer', 'projects', true, false, false, false),
  ('funding_reviewer', 'documents', true, false, false, false),
  ('funding_reviewer', 'reports', true, false, false, true),
  ('super_admin', 'projects', true, true, true, true),
  ('super_admin', 'documents', true, true, true, true),
  ('super_admin', 'reports', true, true, true, true),
  ('super_admin', 'settings', true, true, true, true),
  ('super_admin', 'compliance', true, true, true, true),
  ('super_admin', 'finance', true, true, true, true)
ON CONFLICT DO NOTHING;

-- 16. Triggers
CREATE TRIGGER update_incubation_programs_updated_at
  BEFORE UPDATE ON public.incubation_programs
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

CREATE TRIGGER update_program_applications_updated_at
  BEFORE UPDATE ON public.program_applications
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

CREATE TRIGGER update_investor_interests_updated_at
  BEFORE UPDATE ON public.investor_interests
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();
