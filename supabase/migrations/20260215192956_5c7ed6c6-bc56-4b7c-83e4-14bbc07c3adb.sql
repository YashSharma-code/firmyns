
-- Alter existing grant_tranches to match required schema
ALTER TABLE public.grant_tranches
  ADD COLUMN IF NOT EXISTS program_id UUID REFERENCES public.incubation_programs(id),
  ADD COLUMN IF NOT EXISTS tranche_number INT NOT NULL DEFAULT 1,
  ADD COLUMN IF NOT EXISTS title TEXT NOT NULL DEFAULT 'Tranche',
  ADD COLUMN IF NOT EXISTS received_amount NUMERIC NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS updated_at TIMESTAMPTZ NOT NULL DEFAULT now();

-- Update status check to include 'current' and 'closed'
ALTER TABLE public.grant_tranches DROP CONSTRAINT IF EXISTS grant_tranches_status_check;
ALTER TABLE public.grant_tranches ADD CONSTRAINT grant_tranches_status_check
  CHECK (status IN ('planned', 'current', 'closed', 'received', 'pending'));

-- Unique partial index: only ONE current tranche per company+program
CREATE UNIQUE INDEX IF NOT EXISTS uq_one_current_tranche
  ON public.grant_tranches (company_id, COALESCE(program_id, '00000000-0000-0000-0000-000000000000'::uuid))
  WHERE status = 'current';

-- Auto-update updated_at trigger
DROP TRIGGER IF EXISTS update_grant_tranches_updated_at ON public.grant_tranches;
CREATE TRIGGER update_grant_tranches_updated_at
  BEFORE UPDATE ON public.grant_tranches
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

-- Auto-close previous current tranche
CREATE OR REPLACE FUNCTION public.fn_auto_close_previous_tranche()
RETURNS TRIGGER AS $$
BEGIN
  IF NEW.status = 'current' AND (OLD IS NULL OR OLD.status IS DISTINCT FROM 'current') THEN
    UPDATE public.grant_tranches
    SET status = 'closed', updated_at = now()
    WHERE company_id = NEW.company_id
      AND COALESCE(program_id, '00000000-0000-0000-0000-000000000000'::uuid) = COALESCE(NEW.program_id, '00000000-0000-0000-0000-000000000000'::uuid)
      AND status = 'current'
      AND id != NEW.id;
  END IF;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SET search_path = public;

DROP TRIGGER IF EXISTS trg_auto_close_previous_tranche ON public.grant_tranches;
CREATE TRIGGER trg_auto_close_previous_tranche
  BEFORE INSERT OR UPDATE ON public.grant_tranches
  FOR EACH ROW EXECUTE FUNCTION public.fn_auto_close_previous_tranche();

-- Create tranche_expenditures table
CREATE TABLE public.tranche_expenditures (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  company_id UUID NOT NULL REFERENCES public.companies(id),
  tranche_id UUID NOT NULL REFERENCES public.grant_tranches(id),
  amount NUMERIC NOT NULL DEFAULT 0,
  category TEXT,
  description TEXT,
  expense_date DATE NOT NULL DEFAULT CURRENT_DATE,
  proof_document_id UUID REFERENCES public.documents(id),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

ALTER TABLE public.tranche_expenditures ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Company members can view tranche expenditures"
  ON public.tranche_expenditures FOR SELECT
  USING (public.is_company_member(company_id));

CREATE POLICY "Company members can insert tranche expenditures"
  ON public.tranche_expenditures FOR INSERT
  WITH CHECK (public.is_company_member(company_id));

CREATE POLICY "Company members can update tranche expenditures"
  ON public.tranche_expenditures FOR UPDATE
  USING (public.is_company_member(company_id));

CREATE POLICY "Company members can delete tranche expenditures"
  ON public.tranche_expenditures FOR DELETE
  USING (public.is_company_member(company_id));

CREATE TRIGGER update_tranche_expenditures_updated_at
  BEFORE UPDATE ON public.tranche_expenditures
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

-- Stakeholder read access
CREATE POLICY "Granted stakeholders can view tranche expenditures"
  ON public.tranche_expenditures FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM public.startup_access_grants sag
      WHERE sag.company_id = tranche_expenditures.company_id
        AND sag.granted_to_user_id = auth.uid()
        AND sag.is_active = true
    )
  );

-- DB function: single source of truth
CREATE OR REPLACE FUNCTION public.get_grant_utilization(_company_id UUID, _program_id UUID DEFAULT NULL)
RETURNS TABLE (
  current_tranche_id UUID,
  tranche_title TEXT,
  tranche_number INT,
  tranche_received NUMERIC,
  tranche_spent NUMERIC,
  utilization_percent NUMERIC,
  remaining_amount NUMERIC,
  is_overutilized BOOLEAN
) AS $$
BEGIN
  RETURN QUERY
  SELECT
    gt.id,
    COALESCE(gt.title, gt.tranche_name, 'Tranche') AS tranche_title,
    gt.tranche_number,
    COALESCE(gt.received_amount, 0),
    COALESCE(spent.total, 0),
    CASE
      WHEN COALESCE(gt.received_amount, 0) > 0
        THEN ROUND((COALESCE(spent.total, 0) / gt.received_amount) * 100, 2)
      ELSE 0
    END,
    COALESCE(gt.received_amount, 0) - COALESCE(spent.total, 0),
    COALESCE(spent.total, 0) > COALESCE(gt.received_amount, 0)
  FROM public.grant_tranches gt
  LEFT JOIN LATERAL (
    SELECT SUM(te.amount) AS total
    FROM public.tranche_expenditures te
    WHERE te.tranche_id = gt.id
  ) spent ON true
  WHERE gt.company_id = _company_id
    AND gt.status = 'current'
    AND (_program_id IS NULL OR gt.program_id = _program_id)
  LIMIT 1;
END;
$$ LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = public;

GRANT EXECUTE ON FUNCTION public.get_grant_utilization(UUID, UUID) TO authenticated;
