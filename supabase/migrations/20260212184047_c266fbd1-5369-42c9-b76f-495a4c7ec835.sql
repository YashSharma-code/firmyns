
-- ============================================================
-- 1. Business Locations table (multi-location + GST registration)
-- ============================================================
CREATE TABLE public.business_locations (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  company_id UUID NOT NULL REFERENCES public.companies(id),
  location_name TEXT NOT NULL,
  location_type TEXT NOT NULL DEFAULT 'branch_office',
  full_address TEXT,
  state TEXT,
  state_code TEXT,
  contact_person TEXT,
  contact_email TEXT,
  contact_phone TEXT,
  is_primary_registered BOOLEAN NOT NULL DEFAULT false,
  -- GST registration fields (optional per location)
  gstin TEXT,
  gst_registration_type TEXT, -- 'regular' or 'composition'
  gst_registration_date DATE,
  gst_jurisdiction TEXT,
  gst_username TEXT,
  gst_filing_frequency TEXT DEFAULT 'monthly', -- 'monthly' or 'quarterly'
  is_active BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

ALTER TABLE public.business_locations ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Members can manage business locations"
  ON public.business_locations FOR ALL
  USING (is_company_member(company_id))
  WITH CHECK (is_company_member(company_id));

CREATE TRIGGER update_business_locations_updated_at
  BEFORE UPDATE ON public.business_locations
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

-- ============================================================
-- 2. Regulatory Licenses table
-- ============================================================
CREATE TABLE public.regulatory_licenses (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  company_id UUID NOT NULL REFERENCES public.companies(id),
  location_id UUID REFERENCES public.business_locations(id),
  license_name TEXT NOT NULL,
  license_category TEXT NOT NULL DEFAULT 'business',
  issuing_authority TEXT,
  license_number TEXT,
  issue_date DATE,
  expiry_date DATE,
  renewal_due_date DATE,
  status TEXT NOT NULL DEFAULT 'required',
  document_path TEXT,
  notes TEXT,
  is_mandatory BOOLEAN NOT NULL DEFAULT false,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

ALTER TABLE public.regulatory_licenses ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Members can manage regulatory licenses"
  ON public.regulatory_licenses FOR ALL
  USING (is_company_member(company_id))
  WITH CHECK (is_company_member(company_id));

CREATE TRIGGER update_regulatory_licenses_updated_at
  BEFORE UPDATE ON public.regulatory_licenses
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

-- ============================================================
-- 3. Add location_id to compliance_items
-- ============================================================
ALTER TABLE public.compliance_items
  ADD COLUMN location_id UUID REFERENCES public.business_locations(id),
  ADD COLUMN gstin TEXT,
  ADD COLUMN location_name TEXT;

-- ============================================================
-- 4. Add location_id to leases
-- ============================================================
ALTER TABLE public.leases
  ADD COLUMN location_id UUID REFERENCES public.business_locations(id);

-- ============================================================
-- 5. Add business profiling fields to companies
-- ============================================================
ALTER TABLE public.companies
  ADD COLUMN industry_type TEXT,
  ADD COLUMN uses_machinery BOOLEAN DEFAULT false,
  ADD COLUMN handles_chemicals BOOLEAN DEFAULT false,
  ADD COLUMN food_related BOOLEAN DEFAULT false;
