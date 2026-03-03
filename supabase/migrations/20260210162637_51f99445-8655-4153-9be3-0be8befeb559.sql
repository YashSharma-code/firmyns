
-- 1. Chart of Accounts
CREATE TABLE IF NOT EXISTS public.chart_of_accounts (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  company_id UUID NOT NULL REFERENCES public.companies(id),
  account_code TEXT NOT NULL,
  account_name TEXT NOT NULL,
  account_type TEXT NOT NULL DEFAULT 'expense',
  parent_id UUID REFERENCES public.chart_of_accounts(id),
  is_active BOOLEAN NOT NULL DEFAULT true,
  description TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
ALTER TABLE public.chart_of_accounts ENABLE ROW LEVEL SECURITY;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE tablename='chart_of_accounts' AND policyname='Members can manage COA') THEN
    CREATE POLICY "Members can manage COA" ON public.chart_of_accounts FOR ALL USING (is_company_member(company_id)) WITH CHECK (is_company_member(company_id));
  END IF;
END $$;
CREATE INDEX IF NOT EXISTS idx_coa_company ON public.chart_of_accounts(company_id);

-- 2. Bank Accounts
CREATE TABLE IF NOT EXISTS public.bank_accounts (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  company_id UUID NOT NULL REFERENCES public.companies(id),
  account_name TEXT NOT NULL,
  bank_name TEXT,
  account_number TEXT,
  ifsc TEXT,
  opening_balance NUMERIC NOT NULL DEFAULT 0,
  current_balance NUMERIC NOT NULL DEFAULT 0,
  is_primary BOOLEAN NOT NULL DEFAULT false,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
ALTER TABLE public.bank_accounts ENABLE ROW LEVEL SECURITY;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE tablename='bank_accounts' AND policyname='Members can manage bank accounts') THEN
    CREATE POLICY "Members can manage bank accounts" ON public.bank_accounts FOR ALL USING (is_company_member(company_id)) WITH CHECK (is_company_member(company_id));
  END IF;
END $$;

-- 3. Bank Transactions
CREATE TABLE IF NOT EXISTS public.bank_transactions (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  company_id UUID NOT NULL REFERENCES public.companies(id),
  bank_account_id UUID NOT NULL REFERENCES public.bank_accounts(id),
  transaction_date DATE NOT NULL DEFAULT CURRENT_DATE,
  description TEXT,
  debit NUMERIC NOT NULL DEFAULT 0,
  credit NUMERIC NOT NULL DEFAULT 0,
  balance NUMERIC NOT NULL DEFAULT 0,
  reference TEXT,
  is_reconciled BOOLEAN NOT NULL DEFAULT false,
  reconciled_entity_type TEXT,
  reconciled_entity_id UUID,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
ALTER TABLE public.bank_transactions ENABLE ROW LEVEL SECURITY;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE tablename='bank_transactions' AND policyname='Members can manage bank txns') THEN
    CREATE POLICY "Members can manage bank txns" ON public.bank_transactions FOR ALL USING (is_company_member(company_id)) WITH CHECK (is_company_member(company_id));
  END IF;
END $$;
CREATE INDEX IF NOT EXISTS idx_bank_txn_account ON public.bank_transactions(bank_account_id);

-- 4. Travel Requests
CREATE TABLE IF NOT EXISTS public.travel_requests (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  company_id UUID NOT NULL REFERENCES public.companies(id),
  employee_id UUID NOT NULL REFERENCES public.employees(id),
  project_id UUID REFERENCES public.projects(id),
  budget_head_id UUID REFERENCES public.project_budget_heads(id),
  purpose TEXT NOT NULL,
  destination TEXT,
  travel_start DATE,
  travel_end DATE,
  estimated_cost NUMERIC NOT NULL DEFAULT 0,
  actual_cost NUMERIC NOT NULL DEFAULT 0,
  status TEXT NOT NULL DEFAULT 'draft',
  approved_by UUID,
  approved_at TIMESTAMPTZ,
  notes TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
ALTER TABLE public.travel_requests ENABLE ROW LEVEL SECURITY;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE tablename='travel_requests' AND policyname='Members can manage travel') THEN
    CREATE POLICY "Members can manage travel" ON public.travel_requests FOR ALL USING (is_company_member(company_id)) WITH CHECK (is_company_member(company_id));
  END IF;
END $$;

-- 5. Reimbursement Claims
CREATE TABLE IF NOT EXISTS public.reimbursement_claims (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  company_id UUID NOT NULL REFERENCES public.companies(id),
  employee_id UUID NOT NULL REFERENCES public.employees(id),
  travel_request_id UUID REFERENCES public.travel_requests(id),
  project_id UUID REFERENCES public.projects(id),
  budget_head_id UUID REFERENCES public.project_budget_heads(id),
  claim_date DATE NOT NULL DEFAULT CURRENT_DATE,
  category TEXT NOT NULL DEFAULT 'travel',
  description TEXT,
  amount NUMERIC NOT NULL DEFAULT 0,
  receipt_document_id UUID REFERENCES public.documents(id),
  status TEXT NOT NULL DEFAULT 'draft',
  approved_by UUID,
  approved_at TIMESTAMPTZ,
  paid_date DATE,
  payment_ref TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
ALTER TABLE public.reimbursement_claims ENABLE ROW LEVEL SECURITY;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE tablename='reimbursement_claims' AND policyname='Members can manage reimbursements') THEN
    CREATE POLICY "Members can manage reimbursements" ON public.reimbursement_claims FOR ALL USING (is_company_member(company_id)) WITH CHECK (is_company_member(company_id));
  END IF;
END $$;

-- 6. Salary Components
CREATE TABLE IF NOT EXISTS public.salary_components (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  company_id UUID NOT NULL REFERENCES public.companies(id),
  employee_id UUID NOT NULL REFERENCES public.employees(id),
  component_name TEXT NOT NULL,
  component_type TEXT NOT NULL DEFAULT 'earning',
  amount NUMERIC NOT NULL DEFAULT 0,
  percentage_of_basic NUMERIC,
  is_taxable BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
ALTER TABLE public.salary_components ENABLE ROW LEVEL SECURITY;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE tablename='salary_components' AND policyname='Members can manage salary components') THEN
    CREATE POLICY "Members can manage salary components" ON public.salary_components FOR ALL USING (is_company_member(company_id)) WITH CHECK (is_company_member(company_id));
  END IF;
END $$;
CREATE INDEX IF NOT EXISTS idx_salary_comp_employee ON public.salary_components(employee_id);

-- 7. Asset depreciation columns
ALTER TABLE public.assets
  ADD COLUMN IF NOT EXISTS depreciation_method TEXT DEFAULT 'straight_line',
  ADD COLUMN IF NOT EXISTS useful_life_years INTEGER DEFAULT 5,
  ADD COLUMN IF NOT EXISTS salvage_value NUMERIC DEFAULT 0,
  ADD COLUMN IF NOT EXISTS location TEXT,
  ADD COLUMN IF NOT EXISTS custodian TEXT;

-- 8. Employee salary structure columns
ALTER TABLE public.employees
  ADD COLUMN IF NOT EXISTS basic_salary NUMERIC DEFAULT 0,
  ADD COLUMN IF NOT EXISTS hra NUMERIC DEFAULT 0,
  ADD COLUMN IF NOT EXISTS special_allowance NUMERIC DEFAULT 0,
  ADD COLUMN IF NOT EXISTS professional_tax NUMERIC DEFAULT 0,
  ADD COLUMN IF NOT EXISTS tds_rate NUMERIC DEFAULT 0;

-- 9. COA link on expenses
ALTER TABLE public.expenses
  ADD COLUMN IF NOT EXISTS account_id UUID REFERENCES public.chart_of_accounts(id);

-- 10. Decision Notes
CREATE TABLE IF NOT EXISTS public.decision_notes (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  company_id UUID NOT NULL REFERENCES public.companies(id),
  entity_type TEXT NOT NULL,
  entity_id UUID NOT NULL,
  note_type TEXT NOT NULL DEFAULT 'comment',
  content TEXT NOT NULL,
  created_by UUID,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
ALTER TABLE public.decision_notes ENABLE ROW LEVEL SECURITY;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE tablename='decision_notes' AND policyname='Members can manage decision notes') THEN
    CREATE POLICY "Members can manage decision notes" ON public.decision_notes FOR ALL USING (is_company_member(company_id)) WITH CHECK (is_company_member(company_id));
  END IF;
END $$;
CREATE INDEX IF NOT EXISTS idx_decision_entity ON public.decision_notes(entity_type, entity_id);
