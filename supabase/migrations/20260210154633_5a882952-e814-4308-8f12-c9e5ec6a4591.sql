
-- UC Reports
CREATE TABLE IF NOT EXISTS public.uc_reports (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  company_id uuid NOT NULL REFERENCES public.companies(id) ON DELETE CASCADE,
  project_id uuid NOT NULL REFERENCES public.projects(id) ON DELETE CASCADE,
  grant_id uuid REFERENCES public.grants(id) ON DELETE SET NULL,
  tranche_id uuid REFERENCES public.grant_tranches(id) ON DELETE SET NULL,
  period_start date NOT NULL,
  period_end date NOT NULL,
  total_utilized numeric(14,2) NOT NULL DEFAULT 0,
  pdf_path text,
  created_by uuid,
  created_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.uc_reports ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Members can manage UC reports"
  ON public.uc_reports FOR ALL
  USING (is_company_member(company_id))
  WITH CHECK (is_company_member(company_id));

-- SOE Reports
CREATE TABLE IF NOT EXISTS public.soe_reports (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  company_id uuid NOT NULL REFERENCES public.companies(id) ON DELETE CASCADE,
  project_id uuid NOT NULL REFERENCES public.projects(id) ON DELETE CASCADE,
  grant_id uuid REFERENCES public.grants(id) ON DELETE SET NULL,
  tranche_id uuid REFERENCES public.grant_tranches(id) ON DELETE SET NULL,
  period_start date NOT NULL,
  period_end date NOT NULL,
  total_amount numeric(14,2) NOT NULL DEFAULT 0,
  pdf_path text,
  csv_path text,
  created_by uuid,
  created_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.soe_reports ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Members can manage SOE reports"
  ON public.soe_reports FOR ALL
  USING (is_company_member(company_id))
  WITH CHECK (is_company_member(company_id));

-- Required Documents (evidence checklist)
CREATE TABLE IF NOT EXISTS public.required_documents (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  company_id uuid NOT NULL REFERENCES public.companies(id) ON DELETE CASCADE,
  project_id uuid NOT NULL REFERENCES public.projects(id) ON DELETE CASCADE,
  entity_type text NOT NULL,
  entity_id uuid NOT NULL,
  title text NOT NULL,
  description text,
  is_mandatory boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.required_documents ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Members can manage required documents"
  ON public.required_documents FOR ALL
  USING (is_company_member(company_id))
  WITH CHECK (is_company_member(company_id));

-- Document Links (fulfill required docs)
CREATE TABLE IF NOT EXISTS public.document_links (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  company_id uuid NOT NULL REFERENCES public.companies(id) ON DELETE CASCADE,
  required_document_id uuid REFERENCES public.required_documents(id) ON DELETE SET NULL,
  document_id uuid NOT NULL REFERENCES public.documents(id) ON DELETE CASCADE,
  created_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.document_links ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Members can manage document links"
  ON public.document_links FOR ALL
  USING (is_company_member(company_id))
  WITH CHECK (is_company_member(company_id));

-- Indexes
CREATE INDEX IF NOT EXISTS idx_uc_reports_project ON public.uc_reports(project_id);
CREATE INDEX IF NOT EXISTS idx_soe_reports_project ON public.soe_reports(project_id);
CREATE INDEX IF NOT EXISTS idx_required_documents_entity ON public.required_documents(entity_type, entity_id);
CREATE INDEX IF NOT EXISTS idx_document_links_required ON public.document_links(required_document_id);
