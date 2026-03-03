
-- 1) Add voided/reversal columns to expenses
ALTER TABLE public.expenses
  ADD COLUMN IF NOT EXISTS voided_at timestamptz DEFAULT NULL,
  ADD COLUMN IF NOT EXISTS voided_by uuid DEFAULT NULL,
  ADD COLUMN IF NOT EXISTS void_reason text DEFAULT NULL,
  ADD COLUMN IF NOT EXISTS is_voided boolean NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS reversal_of_id uuid REFERENCES public.expenses(id) DEFAULT NULL,
  ADD COLUMN IF NOT EXISTS invoice_number text DEFAULT NULL;

-- 2) Unique constraint: vendor bills (vendor_id + invoice_number + financial_year)
-- We use a partial unique index since invoice_number can be null
CREATE UNIQUE INDEX IF NOT EXISTS idx_expense_vendor_invoice_dedup
  ON public.expenses (company_id, vendor_id, invoice_number)
  WHERE invoice_number IS NOT NULL AND is_deleted = false AND is_voided = false;

-- 3) Unique PO number per project
CREATE UNIQUE INDEX IF NOT EXISTS idx_po_number_project_dedup
  ON public.purchase_orders (company_id, project_id, po_number);

-- 4) Payment duplicate detection index (advisory, not strict unique since we want warnings not blocks)
CREATE INDEX IF NOT EXISTS idx_payment_dedup_check
  ON public.expenses (company_id, payment_bank_account_id, transaction_ref, paid_amount, payment_date)
  WHERE payment_date IS NOT NULL AND transaction_ref IS NOT NULL;

-- 5) Add voided columns to invoices too
ALTER TABLE public.invoices
  ADD COLUMN IF NOT EXISTS is_voided boolean NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS voided_at timestamptz DEFAULT NULL,
  ADD COLUMN IF NOT EXISTS voided_by uuid DEFAULT NULL,
  ADD COLUMN IF NOT EXISTS void_reason text DEFAULT NULL;
