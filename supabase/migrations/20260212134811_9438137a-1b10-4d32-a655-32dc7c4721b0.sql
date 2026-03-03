
-- Create the update_updated_at_column function if it doesn't exist
CREATE OR REPLACE FUNCTION public.update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SET search_path = public;

-- Due Diligence Checklist Status table
CREATE TABLE public.dd_checklist_status (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  company_id UUID NOT NULL REFERENCES public.companies(id),
  item_key TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'missing',
  document_id UUID REFERENCES public.documents(id),
  uploaded_at TIMESTAMPTZ,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  owner_user_id UUID,
  reviewer_user_id UUID,
  remarks TEXT,
  expiry_date DATE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE(company_id, item_key)
);

ALTER TABLE public.dd_checklist_status ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Members can view dd checklist"
ON public.dd_checklist_status FOR SELECT
USING (is_company_member(company_id));

CREATE POLICY "Members can insert dd checklist"
ON public.dd_checklist_status FOR INSERT
WITH CHECK (is_company_member(company_id));

CREATE POLICY "Members can update dd checklist"
ON public.dd_checklist_status FOR UPDATE
USING (is_company_member(company_id));

CREATE POLICY "Members can delete dd checklist"
ON public.dd_checklist_status FOR DELETE
USING (is_company_member(company_id));

CREATE TRIGGER update_dd_checklist_status_updated_at
BEFORE UPDATE ON public.dd_checklist_status
FOR EACH ROW
EXECUTE FUNCTION public.update_updated_at_column();

CREATE INDEX idx_dd_checklist_company ON public.dd_checklist_status(company_id);
