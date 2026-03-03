
-- Invoice payments (receivables) table
CREATE TABLE IF NOT EXISTS public.invoice_payments (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  company_id UUID NOT NULL REFERENCES public.companies(id),
  invoice_id UUID NOT NULL REFERENCES public.invoices(id),
  amount NUMERIC NOT NULL DEFAULT 0,
  payment_date DATE NOT NULL DEFAULT CURRENT_DATE,
  payment_mode TEXT,
  reference TEXT,
  bank_account_id UUID REFERENCES public.bank_accounts(id),
  notes TEXT,
  is_voided BOOLEAN NOT NULL DEFAULT false,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

ALTER TABLE public.invoice_payments ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Company members can manage invoice payments"
  ON public.invoice_payments FOR ALL
  USING (public.is_company_member(company_id))
  WITH CHECK (public.is_company_member(company_id));

-- Add paid_amount and payment_status to invoices if not exists
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'invoices' AND column_name = 'paid_amount') THEN
    ALTER TABLE public.invoices ADD COLUMN paid_amount NUMERIC NOT NULL DEFAULT 0;
  END IF;
END $$;

-- Trigger to auto-refresh invoice paid_amount on payment insert/update/delete
CREATE OR REPLACE FUNCTION public.refresh_invoice_paid_amount()
RETURNS TRIGGER AS $$
BEGIN
  UPDATE public.invoices i
  SET paid_amount = COALESCE((
    SELECT SUM(p.amount) FROM public.invoice_payments p
    WHERE p.invoice_id = i.id AND NOT p.is_voided
  ), 0),
  status = CASE
    WHEN COALESCE((SELECT SUM(p.amount) FROM public.invoice_payments p WHERE p.invoice_id = i.id AND NOT p.is_voided), 0) >= i.total_amount THEN 'paid'
    WHEN COALESCE((SELECT SUM(p.amount) FROM public.invoice_payments p WHERE p.invoice_id = i.id AND NOT p.is_voided), 0) > 0 THEN 'partial'
    ELSE 'unpaid'
  END
  WHERE i.id = COALESCE(NEW.invoice_id, OLD.invoice_id);
  RETURN NULL;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public;

CREATE TRIGGER trg_refresh_invoice_paid
  AFTER INSERT OR UPDATE OR DELETE ON public.invoice_payments
  FOR EACH ROW EXECUTE FUNCTION public.refresh_invoice_paid_amount();

-- Auto-generate GST/TDS filing compliance tasks function
CREATE OR REPLACE FUNCTION public.fn_generate_filing_reminders()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = 'public'
AS $$
DECLARE
  v_next_month DATE;
  v_fy TEXT;
  v_quarter TEXT;
BEGIN
  v_next_month := (date_trunc('month', CURRENT_DATE) + interval '1 month')::date;
  
  -- GSTR-1 reminder (due 11th of next month)
  IF NOT EXISTS (
    SELECT 1 FROM compliance_items 
    WHERE company_id = NEW.company_id 
      AND category = 'GST' 
      AND name LIKE 'GSTR-1%'
      AND due_date = (v_next_month + interval '10 days')::date
  ) THEN
    INSERT INTO compliance_items (company_id, category, name, due_date, status, frequency, notes)
    VALUES (
      NEW.company_id, 'GST', 
      'GSTR-1 Filing - ' || to_char(CURRENT_DATE, 'Mon YYYY'),
      (v_next_month + interval '10 days')::date,
      'pending', 'monthly',
      'Monthly outward supplies return'
    );
  END IF;

  -- GSTR-3B reminder (due 20th of next month)
  IF NOT EXISTS (
    SELECT 1 FROM compliance_items 
    WHERE company_id = NEW.company_id 
      AND category = 'GST' 
      AND name LIKE 'GSTR-3B%'
      AND due_date = (v_next_month + interval '19 days')::date
  ) THEN
    INSERT INTO compliance_items (company_id, category, name, due_date, status, frequency, notes)
    VALUES (
      NEW.company_id, 'GST',
      'GSTR-3B Filing - ' || to_char(CURRENT_DATE, 'Mon YYYY'),
      (v_next_month + interval '19 days')::date,
      'pending', 'monthly',
      'Monthly summary return with tax payment'
    );
  END IF;

  RETURN NEW;
END;
$$;

-- Trigger on invoice creation to generate GST filing reminders
DROP TRIGGER IF EXISTS trg_gst_filing_reminder ON public.invoices;
CREATE TRIGGER trg_gst_filing_reminder
  AFTER INSERT ON public.invoices
  FOR EACH ROW EXECUTE FUNCTION public.fn_generate_filing_reminders();

-- TDS filing reminder function
CREATE OR REPLACE FUNCTION public.fn_tds_filing_reminder()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = 'public'
AS $$
DECLARE
  v_quarter_end DATE;
  v_due_date DATE;
  v_quarter_label TEXT;
BEGIN
  -- Determine quarter end and due date
  v_quarter_end := CASE
    WHEN EXTRACT(MONTH FROM NEW.payment_date) IN (4,5,6) THEN (date_trunc('year', NEW.payment_date) + interval '6 months - 1 day')::date
    WHEN EXTRACT(MONTH FROM NEW.payment_date) IN (7,8,9) THEN (date_trunc('year', NEW.payment_date) + interval '9 months - 1 day')::date
    WHEN EXTRACT(MONTH FROM NEW.payment_date) IN (10,11,12) THEN (date_trunc('year', NEW.payment_date) + interval '12 months - 1 day')::date
    ELSE (date_trunc('year', NEW.payment_date) + interval '3 months - 1 day')::date
  END;
  v_due_date := v_quarter_end + interval '31 days';
  v_quarter_label := NEW.quarter || ' ' || NEW.financial_year;

  IF NOT EXISTS (
    SELECT 1 FROM compliance_items 
    WHERE company_id = NEW.company_id 
      AND category = 'TDS' 
      AND name LIKE 'TDS Return%' || v_quarter_label || '%'
  ) THEN
    INSERT INTO compliance_items (company_id, category, name, due_date, status, frequency, notes)
    VALUES (
      NEW.company_id, 'TDS',
      'TDS Return Filing - ' || v_quarter_label,
      v_due_date,
      'pending', 'quarterly',
      'Quarterly TDS return for ' || v_quarter_label
    );
  END IF;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_tds_filing_reminder ON public.tds_ledger;
CREATE TRIGGER trg_tds_filing_reminder
  AFTER INSERT ON public.tds_ledger
  FOR EACH ROW EXECUTE FUNCTION public.fn_tds_filing_reminder();
