
-- =============================================
-- GRANT INTELLIGENCE MODULE — Schema
-- =============================================

-- Grant Schemes Catalog (admin-managed)
CREATE TABLE public.grant_schemes (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  issuer text NOT NULL,
  central_or_state text NOT NULL DEFAULT 'central',
  states text[] DEFAULT '{}',
  sector_tags text[] DEFAULT '{}',
  legal_types text[] DEFAULT '{}',
  min_company_age_months int,
  max_company_age_months int,
  min_turnover numeric,
  max_turnover numeric,
  required_registrations text[] DEFAULT '{}',
  funding_type text DEFAULT 'grant',
  max_ticket_size numeric DEFAULT 0,
  cofunding_required boolean DEFAULT false,
  matching_ratio text,
  reporting_intensity_score int DEFAULT 3 CHECK (reporting_intensity_score BETWEEN 1 AND 5),
  deadline_type text DEFAULT 'rolling',
  deadline_date date,
  application_frequency text,
  required_documents text[] DEFAULT '{}',
  description text,
  source_url text,
  source_pdf_path text,
  eligibility_summary text,
  last_verified_at timestamptz,
  is_active boolean DEFAULT true,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

ALTER TABLE public.grant_schemes ENABLE ROW LEVEL SECURITY;

-- Grant schemes are readable by all authenticated users
CREATE POLICY "Authenticated users can read grant schemes"
  ON public.grant_schemes FOR SELECT TO authenticated
  USING (true);

-- Only admins can manage schemes (via edge function / service role)
CREATE POLICY "Service role manages grant schemes"
  ON public.grant_schemes FOR ALL
  USING (false) WITH CHECK (false);

-- Company Grant Matches (saved matches per company)
CREATE TABLE public.company_grant_matches (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  company_id uuid NOT NULL REFERENCES public.companies(id) ON DELETE CASCADE,
  grant_scheme_id uuid NOT NULL REFERENCES public.grant_schemes(id) ON DELETE CASCADE,
  fit_score int DEFAULT 0 CHECK (fit_score BETWEEN 0 AND 100),
  match_reasons jsonb DEFAULT '[]',
  hard_filter_passed boolean DEFAULT true,
  scoring_breakdown jsonb DEFAULT '{}',
  eligibility_gaps jsonb DEFAULT '[]',
  status text DEFAULT 'matched',
  saved_at timestamptz,
  applied_at timestamptz,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now(),
  UNIQUE (company_id, grant_scheme_id)
);

ALTER TABLE public.company_grant_matches ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users see own company grant matches"
  ON public.company_grant_matches FOR SELECT TO authenticated
  USING (public.is_company_member(company_id));

CREATE POLICY "Users insert own company grant matches"
  ON public.company_grant_matches FOR INSERT TO authenticated
  WITH CHECK (public.is_company_member(company_id));

CREATE POLICY "Users update own company grant matches"
  ON public.company_grant_matches FOR UPDATE TO authenticated
  USING (public.is_company_member(company_id));

CREATE POLICY "Users delete own company grant matches"
  ON public.company_grant_matches FOR DELETE TO authenticated
  USING (public.is_company_member(company_id));

-- Extend company_profiles with grant-relevant fields
ALTER TABLE public.company_profiles
  ADD COLUMN IF NOT EXISTS legal_type text,
  ADD COLUMN IF NOT EXISTS incorporation_date date,
  ADD COLUMN IF NOT EXISTS revenue_band text,
  ADD COLUMN IF NOT EXISTS employee_band text,
  ADD COLUMN IF NOT EXISTS funding_stage_detail text,
  ADD COLUMN IF NOT EXISTS dpiit_status text DEFAULT 'not_registered',
  ADD COLUMN IF NOT EXISTS msme_udyam_status text DEFAULT 'not_registered',
  ADD COLUMN IF NOT EXISTS gstin_status text DEFAULT 'not_registered',
  ADD COLUMN IF NOT EXISTS ngo_darpan text,
  ADD COLUMN IF NOT EXISTS csr1_status text,
  ADD COLUMN IF NOT EXISTS women_led boolean DEFAULT false,
  ADD COLUMN IF NOT EXISTS rural_focus boolean DEFAULT false,
  ADD COLUMN IF NOT EXISTS export_oriented boolean DEFAULT false,
  ADD COLUMN IF NOT EXISTS climate_impact boolean DEFAULT false,
  ADD COLUMN IF NOT EXISTS trl_level int,
  ADD COLUMN IF NOT EXISTS sector_tags text[] DEFAULT '{}',
  ADD COLUMN IF NOT EXISTS registration_state text;

-- Triggers for updated_at
CREATE TRIGGER update_grant_schemes_updated_at
  BEFORE UPDATE ON public.grant_schemes
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

CREATE TRIGGER update_company_grant_matches_updated_at
  BEFORE UPDATE ON public.company_grant_matches
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();
