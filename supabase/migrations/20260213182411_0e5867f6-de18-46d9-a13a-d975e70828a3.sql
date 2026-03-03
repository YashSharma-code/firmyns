
-- Extend csr_grants with reporting and UC/SOE fields
ALTER TABLE public.csr_grants
  ADD COLUMN IF NOT EXISTS agreement_ref TEXT,
  ADD COLUMN IF NOT EXISTS reporting_cadence TEXT DEFAULT 'quarterly',
  ADD COLUMN IF NOT EXISTS next_report_date DATE,
  ADD COLUMN IF NOT EXISTS uc_soe_required BOOLEAN DEFAULT false,
  ADD COLUMN IF NOT EXISTS uc_soe_due_date DATE,
  ADD COLUMN IF NOT EXISTS uc_soe_status TEXT DEFAULT 'pending',
  ADD COLUMN IF NOT EXISTS discount_rate NUMERIC DEFAULT 12,
  ADD COLUMN IF NOT EXISTS monthly_burn NUMERIC DEFAULT 0;

-- Extend csr_tranches with expected date, conditions, risk fields
ALTER TABLE public.csr_tranches
  ADD COLUMN IF NOT EXISTS tranche_name TEXT,
  ADD COLUMN IF NOT EXISTS expected_date DATE,
  ADD COLUMN IF NOT EXISTS conditions_checklist JSONB DEFAULT '[]'::jsonb,
  ADD COLUMN IF NOT EXISTS conditions_completed INTEGER DEFAULT 0,
  ADD COLUMN IF NOT EXISTS conditions_total INTEGER DEFAULT 0,
  ADD COLUMN IF NOT EXISTS proofs_required INTEGER DEFAULT 0,
  ADD COLUMN IF NOT EXISTS proofs_uploaded INTEGER DEFAULT 0,
  ADD COLUMN IF NOT EXISTS risk_haircut NUMERIC DEFAULT 0,
  ADD COLUMN IF NOT EXISTS risk_status TEXT DEFAULT 'green',
  ADD COLUMN IF NOT EXISTS uc_soe_status TEXT DEFAULT 'pending';

-- Filter grant-type funding rounds out of equity context
-- Add a flag to funding_rounds to mark non-dilutive
ALTER TABLE public.funding_rounds
  ADD COLUMN IF NOT EXISTS is_non_dilutive BOOLEAN DEFAULT false;

-- Mark existing grant-type funding rounds as non-dilutive
UPDATE public.funding_rounds SET is_non_dilutive = true WHERE round_type = 'grant';
