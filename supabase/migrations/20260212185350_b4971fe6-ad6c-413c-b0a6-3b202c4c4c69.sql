
-- Fix: grant_tranches already exists, just add missing columns/constraints if needed
-- Also add FK for decisions -> investor_contacts that wasn't applied

-- Enhance employees
ALTER TABLE public.employees
  ADD COLUMN IF NOT EXISTS offer_letter_path TEXT,
  ADD COLUMN IF NOT EXISTS probation_end_date DATE,
  ADD COLUMN IF NOT EXISTS reporting_manager TEXT,
  ADD COLUMN IF NOT EXISTS esop_eligible BOOLEAN DEFAULT false;

-- Enhance contracts_register
ALTER TABLE public.contracts_register
  ADD COLUMN IF NOT EXISTS vendor_type TEXT DEFAULT 'vendor',
  ADD COLUMN IF NOT EXISTS services_provided TEXT,
  ADD COLUMN IF NOT EXISTS payment_terms TEXT,
  ADD COLUMN IF NOT EXISTS deliverables TEXT,
  ADD COLUMN IF NOT EXISTS ip_ownership BOOLEAN DEFAULT false,
  ADD COLUMN IF NOT EXISTS nda_signed BOOLEAN DEFAULT false;

-- Enhance milestones
ALTER TABLE public.milestones
  ADD COLUMN IF NOT EXISTS expected_deliverable TEXT,
  ADD COLUMN IF NOT EXISTS required_documents TEXT,
  ADD COLUMN IF NOT EXISTS review_meeting_date DATE,
  ADD COLUMN IF NOT EXISTS grant_id UUID REFERENCES public.grants(id);
