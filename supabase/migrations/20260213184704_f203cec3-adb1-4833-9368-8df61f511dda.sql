
-- Convertible Instruments (SAFEs and Convertible Notes)
CREATE TABLE public.convertible_instruments (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  company_id UUID NOT NULL REFERENCES public.companies(id),
  instrument_type TEXT NOT NULL CHECK (instrument_type IN ('safe', 'convertible_note')),
  investor_name TEXT NOT NULL,
  investment_amount NUMERIC NOT NULL DEFAULT 0,
  valuation_cap NUMERIC,
  discount_percentage NUMERIC DEFAULT 0,
  investment_date DATE,
  -- Convertible Note specific
  interest_rate NUMERIC DEFAULT 0,
  maturity_date DATE,
  -- Conversion
  status TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'converted', 'matured', 'cancelled')),
  conversion_trigger TEXT DEFAULT 'next_priced_round',
  converted_at TIMESTAMPTZ,
  converted_round_id UUID REFERENCES public.funding_rounds(id),
  converted_shares INTEGER DEFAULT 0,
  converted_share_price NUMERIC,
  -- Document
  agreement_document_id UUID REFERENCES public.documents(id),
  notes TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

ALTER TABLE public.convertible_instruments ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Company members can view convertibles"
  ON public.convertible_instruments FOR SELECT
  USING (public.is_company_member(company_id));

CREATE POLICY "Company members can insert convertibles"
  ON public.convertible_instruments FOR INSERT
  WITH CHECK (public.is_company_member(company_id));

CREATE POLICY "Company members can update convertibles"
  ON public.convertible_instruments FOR UPDATE
  USING (public.is_company_member(company_id));

CREATE POLICY "Company members can delete convertibles"
  ON public.convertible_instruments FOR DELETE
  USING (public.is_company_member(company_id));

CREATE INDEX idx_convertible_instruments_company ON public.convertible_instruments(company_id);

CREATE TRIGGER update_convertible_instruments_updated_at
  BEFORE UPDATE ON public.convertible_instruments
  FOR EACH ROW
  EXECUTE FUNCTION public.update_updated_at_column();
