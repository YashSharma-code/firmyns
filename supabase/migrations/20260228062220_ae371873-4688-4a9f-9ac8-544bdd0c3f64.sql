
-- Founder / key team member profiles (enriched beyond employees table)
CREATE TABLE public.founder_profiles (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  company_id uuid NOT NULL REFERENCES public.companies(id) ON DELETE CASCADE,
  employee_id uuid REFERENCES public.employees(id) ON DELETE SET NULL,
  full_name text NOT NULL,
  title text, -- e.g. "Co-Founder & CTO"
  role_category text DEFAULT 'founder', -- founder, co_founder, key_hire, advisor
  email text,
  phone text,
  linkedin_url text,
  photo_url text,
  domain_expertise text[], -- e.g. ["AI/ML", "Product", "Supply Chain"]
  skill_tags text[], -- e.g. ["Tech", "Ops", "Sales", "Domain", "Finance"]
  education text,
  prior_experience text, -- key prior roles
  prior_exits text, -- previous exit history
  equity_percentage numeric(6,3),
  vesting_status text DEFAULT 'not_applicable', -- vesting, fully_vested, not_applicable
  bio text, -- short professional bio
  responsibilities text, -- what they own in the company
  joined_date date,
  is_active boolean DEFAULT true,
  display_order integer DEFAULT 0,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

ALTER TABLE public.founder_profiles ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Company members can view founder profiles"
  ON public.founder_profiles FOR SELECT TO authenticated
  USING (public.is_company_member(company_id));

CREATE POLICY "Admins and founders can manage founder profiles"
  ON public.founder_profiles FOR ALL TO authenticated
  USING (public.is_company_member(company_id))
  WITH CHECK (public.is_company_member(company_id));

-- Key agreements tracker (SHA, vesting, founder agreements)
CREATE TABLE public.key_agreements (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  company_id uuid NOT NULL REFERENCES public.companies(id) ON DELETE CASCADE,
  agreement_type text NOT NULL, -- sha, vesting_schedule, founders_agreement, nda, ip_assignment, employment_agreement, advisory_agreement
  title text NOT NULL,
  parties text[], -- names of parties involved
  execution_date date,
  expiry_date date,
  status text DEFAULT 'pending', -- pending, signed, expired, under_review, not_applicable
  document_id uuid REFERENCES public.documents(id) ON DELETE SET NULL,
  document_path text, -- fallback if not in documents table
  key_terms text, -- summary of key terms
  notes text,
  uploaded_by uuid,
  signed_by text[], -- names of signatories
  is_critical boolean DEFAULT false, -- investors specifically look for this
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

ALTER TABLE public.key_agreements ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Company members can view key agreements"
  ON public.key_agreements FOR SELECT TO authenticated
  USING (public.is_company_member(company_id));

CREATE POLICY "Admins and founders can manage key agreements"
  ON public.key_agreements FOR ALL TO authenticated
  USING (public.is_company_member(company_id))
  WITH CHECK (public.is_company_member(company_id));

-- Triggers for updated_at
CREATE TRIGGER update_founder_profiles_updated_at
  BEFORE UPDATE ON public.founder_profiles
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

CREATE TRIGGER update_key_agreements_updated_at
  BEFORE UPDATE ON public.key_agreements
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();
