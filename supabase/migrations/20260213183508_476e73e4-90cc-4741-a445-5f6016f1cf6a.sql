
-- Payment Acknowledgements table
CREATE TABLE public.payment_acknowledgements (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  company_id UUID NOT NULL REFERENCES public.companies(id),
  expense_payment_id UUID NOT NULL REFERENCES public.expense_payments(id),
  vendor_id UUID REFERENCES public.contacts(id),
  expense_id UUID REFERENCES public.expenses(id),
  project_id UUID REFERENCES public.projects(id),
  grant_id UUID REFERENCES public.csr_grants(id),
  tranche_id UUID REFERENCES public.csr_tranches(id),

  -- Certificate fields
  invoice_number TEXT,
  invoice_date TEXT,
  po_reference TEXT,
  payment_amount NUMERIC NOT NULL DEFAULT 0,
  payment_date TEXT NOT NULL,
  payment_mode TEXT,
  bank_reference TEXT,

  -- Confirmation
  status TEXT NOT NULL DEFAULT 'recorded' CHECK (status IN ('recorded', 'awaiting_confirmation', 'confirmed')),
  confirmation_token TEXT UNIQUE,
  confirmation_deadline TEXT,
  confirmed_at TIMESTAMPTZ,
  confirmed_by_name TEXT,
  receipt_document_id UUID REFERENCES public.documents(id),

  -- Alert config
  alert_days INTEGER NOT NULL DEFAULT 14,

  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Enable RLS
ALTER TABLE public.payment_acknowledgements ENABLE ROW LEVEL SECURITY;

-- RLS policies
CREATE POLICY "Company members can view acknowledgements"
ON public.payment_acknowledgements FOR SELECT
USING (public.is_company_member(company_id));

CREATE POLICY "Company members can create acknowledgements"
ON public.payment_acknowledgements FOR INSERT
WITH CHECK (public.is_company_member(company_id));

CREATE POLICY "Company members can update acknowledgements"
ON public.payment_acknowledgements FOR UPDATE
USING (public.is_company_member(company_id));

-- Public confirmation policy (token-based, no auth needed)
CREATE POLICY "Public token confirmation"
ON public.payment_acknowledgements FOR UPDATE
USING (confirmation_token IS NOT NULL AND status = 'awaiting_confirmation');

-- Timestamp trigger
CREATE TRIGGER update_payment_acknowledgements_updated_at
BEFORE UPDATE ON public.payment_acknowledgements
FOR EACH ROW
EXECUTE FUNCTION public.update_updated_at_column();

-- Index for token lookups
CREATE INDEX idx_payment_ack_token ON public.payment_acknowledgements(confirmation_token) WHERE confirmation_token IS NOT NULL;
CREATE INDEX idx_payment_ack_company ON public.payment_acknowledgements(company_id);
CREATE INDEX idx_payment_ack_status ON public.payment_acknowledgements(company_id, status);
