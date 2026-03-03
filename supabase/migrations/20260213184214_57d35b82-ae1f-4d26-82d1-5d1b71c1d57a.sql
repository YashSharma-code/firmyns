
-- Equity Events ledger (event-driven cap table history)
CREATE TABLE public.equity_events (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  company_id UUID NOT NULL REFERENCES public.companies(id),
  event_type TEXT NOT NULL CHECK (event_type IN (
    'incorporation', 'founder_shares', 'esop_pool_creation', 'esop_grant',
    'advisor_grant', 'vesting', 'transfer', 'funding_round',
    'convertible_conversion', 'buyback'
  )),
  event_date DATE NOT NULL,
  stakeholder_name TEXT NOT NULL,
  stakeholder_type TEXT CHECK (stakeholder_type IN ('founder', 'investor', 'employee', 'advisor', 'esop_pool', 'institution')),
  shares_issued INTEGER NOT NULL DEFAULT 0,
  shares_cancelled INTEGER NOT NULL DEFAULT 0,
  share_price NUMERIC,
  percentage_change NUMERIC,
  notes TEXT,
  linked_document_id UUID REFERENCES public.documents(id),
  linked_funding_round_id UUID REFERENCES public.funding_rounds(id),
  linked_esop_grant_id UUID REFERENCES public.esop_grants(id),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  created_by UUID
);

ALTER TABLE public.equity_events ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Company members can view equity events"
  ON public.equity_events FOR SELECT
  USING (public.is_company_member(company_id));

CREATE POLICY "Company members can insert equity events"
  ON public.equity_events FOR INSERT
  WITH CHECK (public.is_company_member(company_id));

CREATE POLICY "Company members can update equity events"
  ON public.equity_events FOR UPDATE
  USING (public.is_company_member(company_id));

CREATE POLICY "Company members can delete equity events"
  ON public.equity_events FOR DELETE
  USING (public.is_company_member(company_id));

CREATE INDEX idx_equity_events_company ON public.equity_events(company_id);
CREATE INDEX idx_equity_events_date ON public.equity_events(company_id, event_date);

-- External Contributors (Advisors, Mentors, etc.)
CREATE TABLE public.external_contributors (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  company_id UUID NOT NULL REFERENCES public.companies(id),
  contributor_type TEXT NOT NULL CHECK (contributor_type IN ('advisor', 'mentor', 'scientific_advisor', 'board_observer')),
  name TEXT NOT NULL,
  email TEXT,
  role_description TEXT,
  start_date DATE,
  end_date DATE,
  is_active BOOLEAN NOT NULL DEFAULT true,
  agreement_document_id UUID REFERENCES public.documents(id),
  equity_percentage_promised NUMERIC DEFAULT 0,
  vesting_duration_months INTEGER DEFAULT 24,
  vesting_frequency TEXT DEFAULT 'monthly',
  cliff_months INTEGER DEFAULT 0,
  vesting_start_date DATE,
  notes TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

ALTER TABLE public.external_contributors ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Company members can view contributors"
  ON public.external_contributors FOR SELECT
  USING (public.is_company_member(company_id));

CREATE POLICY "Company members can insert contributors"
  ON public.external_contributors FOR INSERT
  WITH CHECK (public.is_company_member(company_id));

CREATE POLICY "Company members can update contributors"
  ON public.external_contributors FOR UPDATE
  USING (public.is_company_member(company_id));

CREATE POLICY "Company members can delete contributors"
  ON public.external_contributors FOR DELETE
  USING (public.is_company_member(company_id));

CREATE INDEX idx_external_contributors_company ON public.external_contributors(company_id);

CREATE TRIGGER update_external_contributors_updated_at
  BEFORE UPDATE ON public.external_contributors
  FOR EACH ROW
  EXECUTE FUNCTION public.update_updated_at_column();
