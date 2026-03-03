
-- A) Employees: richer fields
ALTER TABLE public.employees
  ADD COLUMN IF NOT EXISTS employee_code text,
  ADD COLUMN IF NOT EXISTS designation text,
  ADD COLUMN IF NOT EXISTS department text,
  ADD COLUMN IF NOT EXISTS employment_type text DEFAULT 'full_time',
  ADD COLUMN IF NOT EXISTS pan text,
  ADD COLUMN IF NOT EXISTS uan text,
  ADD COLUMN IF NOT EXISTS pf_enabled boolean DEFAULT false,
  ADD COLUMN IF NOT EXISTS esi_enabled boolean DEFAULT false,
  ADD COLUMN IF NOT EXISTS bank_account text,
  ADD COLUMN IF NOT EXISTS ifsc text,
  ADD COLUMN IF NOT EXISTS address text,
  ADD COLUMN IF NOT EXISTS exit_date date;

CREATE INDEX IF NOT EXISTS idx_employees_company_code ON public.employees(company_id, employee_code);

-- B) Vendor registration enhancements + TDS flags
ALTER TABLE public.contacts
  ADD COLUMN IF NOT EXISTS pan text,
  ADD COLUMN IF NOT EXISTS msme boolean DEFAULT false,
  ADD COLUMN IF NOT EXISTS bank_account text,
  ADD COLUMN IF NOT EXISTS ifsc text,
  ADD COLUMN IF NOT EXISTS tds_applicable boolean DEFAULT false,
  ADD COLUMN IF NOT EXISTS tds_section text,
  ADD COLUMN IF NOT EXISTS tds_rate numeric(5,2) DEFAULT 0;

-- C) Partial payments for expenses (Payables)
CREATE TABLE IF NOT EXISTS public.expense_payments (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  company_id uuid NOT NULL REFERENCES public.companies(id) ON DELETE CASCADE,
  expense_id uuid NOT NULL REFERENCES public.expenses(id) ON DELETE CASCADE,
  payment_date date NOT NULL DEFAULT current_date,
  amount numeric(14,2) NOT NULL,
  method text,
  reference text,
  notes text,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_expense_payments_expense ON public.expense_payments(expense_id);

ALTER TABLE public.expenses
  ADD COLUMN IF NOT EXISTS due_date date,
  ADD COLUMN IF NOT EXISTS paid_amount numeric(14,2) NOT NULL DEFAULT 0;

ALTER TABLE public.expense_payments ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Members can manage expense payments"
ON public.expense_payments FOR ALL
USING (is_company_member(company_id))
WITH CHECK (is_company_member(company_id));

CREATE OR REPLACE FUNCTION public.refresh_expense_paid_amount()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  UPDATE public.expenses e
  SET paid_amount = coalesce((
    SELECT sum(p.amount) FROM public.expense_payments p
    WHERE p.expense_id = e.id
  ), 0)
  WHERE e.id = coalesce(NEW.expense_id, OLD.expense_id);
  RETURN NULL;
END;
$$;

CREATE TRIGGER trg_refresh_expense_paid_amount_ins
AFTER INSERT ON public.expense_payments
FOR EACH ROW EXECUTE FUNCTION public.refresh_expense_paid_amount();

CREATE TRIGGER trg_refresh_expense_paid_amount_upd
AFTER UPDATE ON public.expense_payments
FOR EACH ROW EXECUTE FUNCTION public.refresh_expense_paid_amount();

CREATE TRIGGER trg_refresh_expense_paid_amount_del
AFTER DELETE ON public.expense_payments
FOR EACH ROW EXECUTE FUNCTION public.refresh_expense_paid_amount();

-- D) Sales Quotations
CREATE TABLE IF NOT EXISTS public.sales_quotations (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  company_id uuid NOT NULL REFERENCES public.companies(id) ON DELETE CASCADE,
  project_id uuid NOT NULL REFERENCES public.projects(id) ON DELETE RESTRICT,
  customer_id uuid NOT NULL REFERENCES public.contacts(id) ON DELETE RESTRICT,
  quotation_number text NOT NULL,
  quotation_date date NOT NULL DEFAULT current_date,
  valid_until date,
  status text NOT NULL DEFAULT 'draft',
  notes text,
  taxable_value numeric(14,2) NOT NULL DEFAULT 0,
  gst_amount numeric(14,2) NOT NULL DEFAULT 0,
  total_amount numeric(14,2) NOT NULL DEFAULT 0,
  converted_invoice_id uuid REFERENCES public.invoices(id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE(company_id, quotation_number)
);

CREATE TABLE IF NOT EXISTS public.sales_quotation_items (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  company_id uuid NOT NULL REFERENCES public.companies(id) ON DELETE CASCADE,
  quotation_id uuid NOT NULL REFERENCES public.sales_quotations(id) ON DELETE CASCADE,
  description text NOT NULL,
  hsn_sac text,
  quantity numeric(12,2) NOT NULL DEFAULT 1,
  rate numeric(14,2) NOT NULL DEFAULT 0,
  taxable_value numeric(14,2) NOT NULL DEFAULT 0,
  gst_rate numeric(5,2) NOT NULL DEFAULT 0,
  gst_amount numeric(14,2) NOT NULL DEFAULT 0,
  line_total numeric(14,2) NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.sales_quotations ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.sales_quotation_items ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Members can manage sales quotations"
ON public.sales_quotations FOR ALL
USING (is_company_member(company_id))
WITH CHECK (is_company_member(company_id));

CREATE POLICY "Members can manage sales quotation items"
ON public.sales_quotation_items FOR ALL
USING (is_company_member(company_id))
WITH CHECK (is_company_member(company_id));

-- E) Procurement: Purchase Requests → Vendor Quotations → Comparative → PO
CREATE TABLE IF NOT EXISTS public.purchase_requests (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  company_id uuid NOT NULL REFERENCES public.companies(id) ON DELETE CASCADE,
  project_id uuid NOT NULL REFERENCES public.projects(id) ON DELETE RESTRICT,
  budget_head_id uuid REFERENCES public.project_budget_heads(id) ON DELETE SET NULL,
  milestone_id uuid REFERENCES public.milestones(id) ON DELETE SET NULL,
  title text NOT NULL,
  description text,
  estimated_value numeric(14,2) NOT NULL DEFAULT 0,
  required_by date,
  status text NOT NULL DEFAULT 'draft',
  created_by uuid,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.vendor_quotations (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  company_id uuid NOT NULL REFERENCES public.companies(id) ON DELETE CASCADE,
  purchase_request_id uuid NOT NULL REFERENCES public.purchase_requests(id) ON DELETE CASCADE,
  vendor_id uuid NOT NULL REFERENCES public.contacts(id) ON DELETE RESTRICT,
  quotation_ref text,
  amount numeric(14,2) NOT NULL DEFAULT 0,
  gst_amount numeric(14,2) NOT NULL DEFAULT 0,
  total_amount numeric(14,2) NOT NULL DEFAULT 0,
  delivery_timeline text,
  payment_terms text,
  warranty_terms text,
  notes text,
  status text NOT NULL DEFAULT 'received',
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.comparative_statements (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  company_id uuid NOT NULL REFERENCES public.companies(id) ON DELETE CASCADE,
  purchase_request_id uuid NOT NULL REFERENCES public.purchase_requests(id) ON DELETE CASCADE,
  policy_threshold numeric(14,2) NOT NULL DEFAULT 1000000,
  required_quotes int NOT NULL DEFAULT 3,
  justification text,
  status text NOT NULL DEFAULT 'draft',
  approved_by uuid,
  approved_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE(purchase_request_id)
);

CREATE TABLE IF NOT EXISTS public.purchase_orders (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  company_id uuid NOT NULL REFERENCES public.companies(id) ON DELETE CASCADE,
  project_id uuid NOT NULL REFERENCES public.projects(id) ON DELETE RESTRICT,
  purchase_request_id uuid REFERENCES public.purchase_requests(id) ON DELETE SET NULL,
  vendor_quotation_id uuid REFERENCES public.vendor_quotations(id) ON DELETE SET NULL,
  vendor_id uuid NOT NULL REFERENCES public.contacts(id) ON DELETE RESTRICT,
  po_number text NOT NULL,
  po_date date NOT NULL DEFAULT current_date,
  expected_delivery date,
  amount numeric(14,2) NOT NULL DEFAULT 0,
  gst_amount numeric(14,2) NOT NULL DEFAULT 0,
  total_amount numeric(14,2) NOT NULL DEFAULT 0,
  status text NOT NULL DEFAULT 'draft',
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE(company_id, po_number)
);

ALTER TABLE public.purchase_requests ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.vendor_quotations ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.comparative_statements ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.purchase_orders ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Members can manage purchase requests"
ON public.purchase_requests FOR ALL
USING (is_company_member(company_id))
WITH CHECK (is_company_member(company_id));

CREATE POLICY "Members can manage vendor quotations"
ON public.vendor_quotations FOR ALL
USING (is_company_member(company_id))
WITH CHECK (is_company_member(company_id));

CREATE POLICY "Members can manage comparative statements"
ON public.comparative_statements FOR ALL
USING (is_company_member(company_id))
WITH CHECK (is_company_member(company_id));

CREATE POLICY "Members can manage purchase orders"
ON public.purchase_orders FOR ALL
USING (is_company_member(company_id))
WITH CHECK (is_company_member(company_id));

-- F) Milestone timeline improvements
ALTER TABLE public.milestones
  ADD COLUMN IF NOT EXISTS owner text,
  ADD COLUMN IF NOT EXISTS start_quarter text,
  ADD COLUMN IF NOT EXISTS end_quarter text;

-- G) Compliance calendar tables
CREATE TABLE IF NOT EXISTS public.compliance_items (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  company_id uuid NOT NULL REFERENCES public.companies(id) ON DELETE CASCADE,
  project_id uuid REFERENCES public.projects(id) ON DELETE SET NULL,
  category text NOT NULL,
  name text NOT NULL,
  frequency text,
  due_date date NOT NULL,
  status text NOT NULL DEFAULT 'upcoming',
  penalty_note text,
  notes text,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.compliance_completions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  company_id uuid NOT NULL REFERENCES public.companies(id) ON DELETE CASCADE,
  compliance_item_id uuid NOT NULL REFERENCES public.compliance_items(id) ON DELETE CASCADE,
  completed_on date NOT NULL DEFAULT current_date,
  document_id uuid REFERENCES public.documents(id) ON DELETE SET NULL,
  remarks text,
  created_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.compliance_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.compliance_completions ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Members can manage compliance items"
ON public.compliance_items FOR ALL
USING (is_company_member(company_id))
WITH CHECK (is_company_member(company_id));

CREATE POLICY "Members can manage compliance completions"
ON public.compliance_completions FOR ALL
USING (is_company_member(company_id))
WITH CHECK (is_company_member(company_id));

-- Indexes for new tables
CREATE INDEX IF NOT EXISTS idx_sales_quotations_company ON public.sales_quotations(company_id);
CREATE INDEX IF NOT EXISTS idx_purchase_requests_company ON public.purchase_requests(company_id);
CREATE INDEX IF NOT EXISTS idx_purchase_orders_company ON public.purchase_orders(company_id);
CREATE INDEX IF NOT EXISTS idx_compliance_items_company ON public.compliance_items(company_id, due_date);
CREATE INDEX IF NOT EXISTS idx_compliance_items_status ON public.compliance_items(company_id, status);
