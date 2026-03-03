
-- ===================================================
-- TDS LEDGER for tracking TDS deductions on payments
-- ===================================================
CREATE TABLE public.tds_ledger (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  company_id UUID NOT NULL REFERENCES public.companies(id),
  vendor_id UUID REFERENCES public.contacts(id),
  expense_id UUID REFERENCES public.expenses(id),
  payment_id UUID REFERENCES public.expense_payments(id),
  tds_section TEXT NOT NULL DEFAULT '194C',
  tds_rate NUMERIC NOT NULL DEFAULT 0,
  base_amount NUMERIC NOT NULL DEFAULT 0,
  tds_amount NUMERIC NOT NULL DEFAULT 0,
  payment_date DATE NOT NULL DEFAULT CURRENT_DATE,
  deposited BOOLEAN NOT NULL DEFAULT false,
  deposited_date DATE,
  challan_number TEXT,
  financial_year TEXT,
  quarter TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
ALTER TABLE public.tds_ledger ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Members can manage TDS ledger" ON public.tds_ledger FOR ALL
  USING (is_company_member(company_id)) WITH CHECK (is_company_member(company_id));

-- ===================================================
-- CSR GRANTS
-- ===================================================
CREATE TABLE public.csr_grants (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  company_id UUID NOT NULL REFERENCES public.companies(id),
  project_id UUID REFERENCES public.projects(id),
  grant_name TEXT NOT NULL,
  sanctioned_amount NUMERIC NOT NULL DEFAULT 0,
  grant_category TEXT,
  funding_agency TEXT,
  sanction_date DATE,
  start_date DATE,
  end_date DATE,
  status TEXT NOT NULL DEFAULT 'active',
  notes TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
ALTER TABLE public.csr_grants ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Members can manage CSR grants" ON public.csr_grants FOR ALL
  USING (is_company_member(company_id)) WITH CHECK (is_company_member(company_id));

-- CSR TRANCHES (funds received)
CREATE TABLE public.csr_tranches (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  company_id UUID NOT NULL REFERENCES public.companies(id),
  grant_id UUID NOT NULL REFERENCES public.csr_grants(id) ON DELETE CASCADE,
  tranche_number INTEGER NOT NULL DEFAULT 1,
  amount NUMERIC NOT NULL DEFAULT 0,
  received_date DATE NOT NULL DEFAULT CURRENT_DATE,
  reference TEXT,
  notes TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
ALTER TABLE public.csr_tranches ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Members can manage CSR tranches" ON public.csr_tranches FOR ALL
  USING (is_company_member(company_id)) WITH CHECK (is_company_member(company_id));

-- CSR BUDGET HEADS
CREATE TABLE public.csr_budget_heads (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  company_id UUID NOT NULL REFERENCES public.companies(id),
  grant_id UUID NOT NULL REFERENCES public.csr_grants(id) ON DELETE CASCADE,
  head_name TEXT NOT NULL,
  approved_amount NUMERIC NOT NULL DEFAULT 0,
  notes TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
ALTER TABLE public.csr_budget_heads ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Members can manage CSR budget heads" ON public.csr_budget_heads FOR ALL
  USING (is_company_member(company_id)) WITH CHECK (is_company_member(company_id));

-- READINESS REPORTS (for generated PDF reports with shareable links)
CREATE TABLE public.readiness_reports (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  company_id UUID NOT NULL REFERENCES public.companies(id),
  generated_by UUID,
  title TEXT NOT NULL DEFAULT 'Investment Readiness Report',
  report_data JSONB NOT NULL DEFAULT '{}'::jsonb,
  readiness_score INTEGER NOT NULL DEFAULT 0,
  share_token TEXT DEFAULT encode(extensions.gen_random_bytes(32), 'hex'),
  expires_at TIMESTAMPTZ,
  is_active BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
ALTER TABLE public.readiness_reports ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Members can manage readiness reports" ON public.readiness_reports FOR ALL
  USING (is_company_member(company_id)) WITH CHECK (is_company_member(company_id));

-- Add GSTIN field to invoices for multi-GST registration support
ALTER TABLE public.invoices ADD COLUMN IF NOT EXISTS seller_gstin TEXT;
ALTER TABLE public.invoices ADD COLUMN IF NOT EXISTS buyer_gstin TEXT;
ALTER TABLE public.invoices ADD COLUMN IF NOT EXISTS cgst_amount NUMERIC DEFAULT 0;
ALTER TABLE public.invoices ADD COLUMN IF NOT EXISTS sgst_amount NUMERIC DEFAULT 0;
ALTER TABLE public.invoices ADD COLUMN IF NOT EXISTS igst_amount NUMERIC DEFAULT 0;
ALTER TABLE public.invoices ADD COLUMN IF NOT EXISTS location_id UUID REFERENCES public.business_locations(id);

-- Add CSR grant linkage to expenses
ALTER TABLE public.expenses ADD COLUMN IF NOT EXISTS csr_grant_id UUID REFERENCES public.csr_grants(id);
ALTER TABLE public.expenses ADD COLUMN IF NOT EXISTS csr_budget_head_id UUID REFERENCES public.csr_budget_heads(id);

-- Auto-generate TDS task trigger on expense payment
CREATE OR REPLACE FUNCTION public.fn_auto_tds_on_payment()
RETURNS TRIGGER AS $$
DECLARE
  v_vendor RECORD;
  v_expense RECORD;
BEGIN
  -- Get expense and vendor info
  SELECT * INTO v_expense FROM expenses WHERE id = NEW.expense_id;
  IF v_expense IS NULL OR v_expense.vendor_id IS NULL THEN RETURN NEW; END IF;
  
  SELECT * INTO v_vendor FROM contacts WHERE id = v_expense.vendor_id;
  IF v_vendor IS NULL OR NOT COALESCE(v_vendor.tds_applicable, false) THEN RETURN NEW; END IF;
  
  -- Calculate TDS
  INSERT INTO tds_ledger (company_id, vendor_id, expense_id, payment_id, tds_section, tds_rate, base_amount, tds_amount, payment_date, financial_year, quarter)
  VALUES (
    NEW.company_id, v_expense.vendor_id, NEW.expense_id, NEW.id,
    COALESCE(v_vendor.tds_section, '194C'),
    COALESCE(v_vendor.tds_rate, 0),
    NEW.amount,
    ROUND(NEW.amount * COALESCE(v_vendor.tds_rate, 0) / 100, 2),
    NEW.payment_date,
    CASE WHEN EXTRACT(MONTH FROM NEW.payment_date) >= 4 
      THEN EXTRACT(YEAR FROM NEW.payment_date)::text || '-' || (EXTRACT(YEAR FROM NEW.payment_date) + 1)::text
      ELSE (EXTRACT(YEAR FROM NEW.payment_date) - 1)::text || '-' || EXTRACT(YEAR FROM NEW.payment_date)::text
    END,
    CASE 
      WHEN EXTRACT(MONTH FROM NEW.payment_date) IN (4,5,6) THEN 'Q1'
      WHEN EXTRACT(MONTH FROM NEW.payment_date) IN (7,8,9) THEN 'Q2'
      WHEN EXTRACT(MONTH FROM NEW.payment_date) IN (10,11,12) THEN 'Q3'
      ELSE 'Q4'
    END
  );
  
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public;

CREATE TRIGGER trg_auto_tds_on_payment
  AFTER INSERT ON public.expense_payments
  FOR EACH ROW
  WHEN (NEW.is_voided = false)
  EXECUTE FUNCTION public.fn_auto_tds_on_payment();

-- Enable realtime for new tables
ALTER PUBLICATION supabase_realtime ADD TABLE public.tds_ledger;
ALTER PUBLICATION supabase_realtime ADD TABLE public.csr_grants;
ALTER PUBLICATION supabase_realtime ADD TABLE public.csr_tranches;
