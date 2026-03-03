
-- =============================================
-- TECHNOLOGY & IP TABLES
-- =============================================

-- Technology Profile (one per company)
CREATE TABLE public.technology_profiles (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  company_id uuid NOT NULL REFERENCES public.companies(id),
  problem_solved text,
  technology_description text,
  unique_approach text,
  competing_solutions text,
  differentiation text,
  reverse_engineering_risk text CHECK (reverse_engineering_risk IN ('low','medium','high')),
  founder_dependency text CHECK (founder_dependency IN ('low','medium','high')),
  scalability_potential text CHECK (scalability_potential IN ('low','medium','high')),
  defensibility_score numeric DEFAULT 0,
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE(company_id)
);
ALTER TABLE public.technology_profiles ENABLE ROW LEVEL SECURITY;
CREATE POLICY "tech_profiles_select" ON public.technology_profiles FOR SELECT USING (public.is_company_member(company_id));
CREATE POLICY "tech_profiles_insert" ON public.technology_profiles FOR INSERT WITH CHECK (public.is_company_member(company_id));
CREATE POLICY "tech_profiles_update" ON public.technology_profiles FOR UPDATE USING (public.is_company_member(company_id));
CREATE POLICY "tech_profiles_delete" ON public.technology_profiles FOR DELETE USING (public.is_company_member(company_id));

-- Innovation Register
CREATE TABLE public.innovation_register (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  company_id uuid NOT NULL REFERENCES public.companies(id),
  project_id uuid REFERENCES public.projects(id),
  innovation_title text NOT NULL,
  date_created date NOT NULL DEFAULT CURRENT_DATE,
  contributors text[],
  description text,
  prototype_status text DEFAULT 'concept' CHECK (prototype_status IN ('concept','prototype','pilot','production')),
  repository_link text,
  drawings_path text,
  lab_notes_path text,
  created_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE public.innovation_register ENABLE ROW LEVEL SECURITY;
CREATE POLICY "innovation_select" ON public.innovation_register FOR SELECT USING (public.is_company_member(company_id));
CREATE POLICY "innovation_insert" ON public.innovation_register FOR INSERT WITH CHECK (public.is_company_member(company_id));
CREATE POLICY "innovation_update" ON public.innovation_register FOR UPDATE USING (public.is_company_member(company_id));
CREATE POLICY "innovation_delete" ON public.innovation_register FOR DELETE USING (public.is_company_member(company_id));

-- Trade Secrets
CREATE TABLE public.trade_secrets (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  company_id uuid NOT NULL REFERENCES public.companies(id),
  title text NOT NULL,
  category text CHECK (category IN ('manufacturing_process','calibration','formula','algorithm','dataset','other')),
  description text,
  nda_required boolean DEFAULT true,
  document_path text,
  created_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE public.trade_secrets ENABLE ROW LEVEL SECURITY;
CREATE POLICY "trade_secrets_select" ON public.trade_secrets FOR SELECT USING (public.is_company_member(company_id));
CREATE POLICY "trade_secrets_insert" ON public.trade_secrets FOR INSERT WITH CHECK (public.is_company_member(company_id));
CREATE POLICY "trade_secrets_update" ON public.trade_secrets FOR UPDATE USING (public.is_company_member(company_id));
CREATE POLICY "trade_secrets_delete" ON public.trade_secrets FOR DELETE USING (public.is_company_member(company_id));

-- Trade Secret Access Log
CREATE TABLE public.trade_secret_access_log (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  company_id uuid NOT NULL REFERENCES public.companies(id),
  trade_secret_id uuid NOT NULL REFERENCES public.trade_secrets(id) ON DELETE CASCADE,
  accessed_by uuid,
  accessed_at timestamptz NOT NULL DEFAULT now(),
  action text DEFAULT 'view'
);
ALTER TABLE public.trade_secret_access_log ENABLE ROW LEVEL SECURITY;
CREATE POLICY "ts_log_select" ON public.trade_secret_access_log FOR SELECT USING (public.is_company_member(company_id));
CREATE POLICY "ts_log_insert" ON public.trade_secret_access_log FOR INSERT WITH CHECK (public.is_company_member(company_id));

-- Open Source Dependencies
CREATE TABLE public.oss_dependencies (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  company_id uuid NOT NULL REFERENCES public.companies(id),
  project_id uuid REFERENCES public.projects(id),
  library_name text NOT NULL,
  version text,
  license_type text NOT NULL,
  commercial_use_allowed boolean DEFAULT true,
  risk_flag text DEFAULT 'none' CHECK (risk_flag IN ('none','low','medium','high')),
  notes text,
  created_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE public.oss_dependencies ENABLE ROW LEVEL SECURITY;
CREATE POLICY "oss_select" ON public.oss_dependencies FOR SELECT USING (public.is_company_member(company_id));
CREATE POLICY "oss_insert" ON public.oss_dependencies FOR INSERT WITH CHECK (public.is_company_member(company_id));
CREATE POLICY "oss_update" ON public.oss_dependencies FOR UPDATE USING (public.is_company_member(company_id));
CREATE POLICY "oss_delete" ON public.oss_dependencies FOR DELETE USING (public.is_company_member(company_id));

-- Licensing & Royalties
CREATE TABLE public.licensing_agreements (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  company_id uuid NOT NULL REFERENCES public.companies(id),
  ip_asset_id uuid REFERENCES public.ip_assets(id),
  licensed_from text,
  licensed_to text,
  royalty_percentage numeric DEFAULT 0,
  is_exclusive boolean DEFAULT false,
  payment_schedule text,
  start_date date,
  end_date date,
  value numeric DEFAULT 0,
  notes text,
  created_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE public.licensing_agreements ENABLE ROW LEVEL SECURITY;
CREATE POLICY "licensing_select" ON public.licensing_agreements FOR SELECT USING (public.is_company_member(company_id));
CREATE POLICY "licensing_insert" ON public.licensing_agreements FOR INSERT WITH CHECK (public.is_company_member(company_id));
CREATE POLICY "licensing_update" ON public.licensing_agreements FOR UPDATE USING (public.is_company_member(company_id));
CREATE POLICY "licensing_delete" ON public.licensing_agreements FOR DELETE USING (public.is_company_member(company_id));

-- =============================================
-- CAP TABLE & ESOP TABLES
-- =============================================

-- Funding Rounds
CREATE TABLE public.funding_rounds (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  company_id uuid NOT NULL REFERENCES public.companies(id),
  round_name text NOT NULL,
  round_type text DEFAULT 'equity' CHECK (round_type IN ('pre_seed','seed','series_a','series_b','series_c','bridge','debt','grant')),
  date date,
  pre_money_valuation numeric DEFAULT 0,
  amount_raised numeric DEFAULT 0,
  post_money_valuation numeric DEFAULT 0,
  notes text,
  created_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE public.funding_rounds ENABLE ROW LEVEL SECURITY;
CREATE POLICY "rounds_select" ON public.funding_rounds FOR SELECT USING (public.is_company_member(company_id));
CREATE POLICY "rounds_insert" ON public.funding_rounds FOR INSERT WITH CHECK (public.is_company_member(company_id));
CREATE POLICY "rounds_update" ON public.funding_rounds FOR UPDATE USING (public.is_company_member(company_id));
CREATE POLICY "rounds_delete" ON public.funding_rounds FOR DELETE USING (public.is_company_member(company_id));

-- Cap Table
CREATE TABLE public.cap_table_entries (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  company_id uuid NOT NULL REFERENCES public.companies(id),
  funding_round_id uuid REFERENCES public.funding_rounds(id),
  shareholder_name text NOT NULL,
  shareholder_type text DEFAULT 'individual' CHECK (shareholder_type IN ('founder','individual','institution','esop_pool','government')),
  share_type text DEFAULT 'equity' CHECK (share_type IN ('equity','preference','esop','convertible_note')),
  shares numeric NOT NULL DEFAULT 0,
  percentage numeric DEFAULT 0,
  investment_amount numeric DEFAULT 0,
  date date,
  notes text,
  created_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE public.cap_table_entries ENABLE ROW LEVEL SECURITY;
CREATE POLICY "cap_select" ON public.cap_table_entries FOR SELECT USING (public.is_company_member(company_id));
CREATE POLICY "cap_insert" ON public.cap_table_entries FOR INSERT WITH CHECK (public.is_company_member(company_id));
CREATE POLICY "cap_update" ON public.cap_table_entries FOR UPDATE USING (public.is_company_member(company_id));
CREATE POLICY "cap_delete" ON public.cap_table_entries FOR DELETE USING (public.is_company_member(company_id));

-- Founder Agreements
CREATE TABLE public.founder_agreements (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  company_id uuid NOT NULL REFERENCES public.companies(id),
  founder_name text NOT NULL,
  role text,
  equity_percent numeric DEFAULT 0,
  vesting_start date,
  cliff_months integer DEFAULT 12,
  vesting_months integer DEFAULT 48,
  vesting_schedule text DEFAULT 'monthly' CHECK (vesting_schedule IN ('monthly','quarterly','annual')),
  total_shares numeric DEFAULT 0,
  document_path text,
  created_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE public.founder_agreements ENABLE ROW LEVEL SECURITY;
CREATE POLICY "founder_select" ON public.founder_agreements FOR SELECT USING (public.is_company_member(company_id));
CREATE POLICY "founder_insert" ON public.founder_agreements FOR INSERT WITH CHECK (public.is_company_member(company_id));
CREATE POLICY "founder_update" ON public.founder_agreements FOR UPDATE USING (public.is_company_member(company_id));
CREATE POLICY "founder_delete" ON public.founder_agreements FOR DELETE USING (public.is_company_member(company_id));

-- ESOP Grants
CREATE TABLE public.esop_grants (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  company_id uuid NOT NULL REFERENCES public.companies(id),
  employee_id uuid REFERENCES public.employees(id),
  employee_name text NOT NULL,
  grant_date date NOT NULL,
  options_granted numeric NOT NULL DEFAULT 0,
  strike_price numeric DEFAULT 0,
  vesting_start date,
  cliff_months integer DEFAULT 12,
  vesting_months integer DEFAULT 48,
  vesting_schedule text DEFAULT 'monthly',
  exercised numeric DEFAULT 0,
  status text DEFAULT 'active' CHECK (status IN ('active','partially_exercised','fully_exercised','cancelled','expired')),
  created_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE public.esop_grants ENABLE ROW LEVEL SECURITY;
CREATE POLICY "esop_select" ON public.esop_grants FOR SELECT USING (public.is_company_member(company_id));
CREATE POLICY "esop_insert" ON public.esop_grants FOR INSERT WITH CHECK (public.is_company_member(company_id));
CREATE POLICY "esop_update" ON public.esop_grants FOR UPDATE USING (public.is_company_member(company_id));
CREATE POLICY "esop_delete" ON public.esop_grants FOR DELETE USING (public.is_company_member(company_id));

-- =============================================
-- RISK & CONTRACTS TABLES
-- =============================================

-- Risk Register
CREATE TABLE public.risk_register (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  company_id uuid NOT NULL REFERENCES public.companies(id),
  project_id uuid REFERENCES public.projects(id),
  risk_type text NOT NULL CHECK (risk_type IN ('technical','financial','legal','operational','regulatory','market')),
  title text NOT NULL,
  description text,
  impact text DEFAULT 'medium' CHECK (impact IN ('low','medium','high','critical')),
  probability text DEFAULT 'medium' CHECK (probability IN ('low','medium','high','critical')),
  mitigation_plan text,
  owner text,
  status text DEFAULT 'open' CHECK (status IN ('open','mitigating','accepted','closed')),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE public.risk_register ENABLE ROW LEVEL SECURITY;
CREATE POLICY "risk_select" ON public.risk_register FOR SELECT USING (public.is_company_member(company_id));
CREATE POLICY "risk_insert" ON public.risk_register FOR INSERT WITH CHECK (public.is_company_member(company_id));
CREATE POLICY "risk_update" ON public.risk_register FOR UPDATE USING (public.is_company_member(company_id));
CREATE POLICY "risk_delete" ON public.risk_register FOR DELETE USING (public.is_company_member(company_id));

-- Contracts Register
CREATE TABLE public.contracts_register (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  company_id uuid NOT NULL REFERENCES public.companies(id),
  project_id uuid REFERENCES public.projects(id),
  contract_party text NOT NULL,
  contract_type text NOT NULL CHECK (contract_type IN ('vendor','lease','nda','employment','service','license','partnership','other')),
  title text NOT NULL,
  start_date date,
  end_date date,
  value numeric DEFAULT 0,
  renewal_alert_days integer DEFAULT 30,
  document_path text,
  status text DEFAULT 'active' CHECK (status IN ('draft','active','expired','terminated','renewed')),
  notes text,
  created_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE public.contracts_register ENABLE ROW LEVEL SECURITY;
CREATE POLICY "contracts_select" ON public.contracts_register FOR SELECT USING (public.is_company_member(company_id));
CREATE POLICY "contracts_insert" ON public.contracts_register FOR INSERT WITH CHECK (public.is_company_member(company_id));
CREATE POLICY "contracts_update" ON public.contracts_register FOR UPDATE USING (public.is_company_member(company_id));
CREATE POLICY "contracts_delete" ON public.contracts_register FOR DELETE USING (public.is_company_member(company_id));

-- =============================================
-- DATA ROOM
-- =============================================

-- Data Rooms
CREATE TABLE public.data_rooms (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  company_id uuid NOT NULL REFERENCES public.companies(id),
  title text NOT NULL DEFAULT 'Investor Data Room',
  share_token text UNIQUE DEFAULT encode(gen_random_bytes(32), 'hex'),
  is_active boolean DEFAULT true,
  expires_at timestamptz,
  created_by uuid,
  created_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE public.data_rooms ENABLE ROW LEVEL SECURITY;
CREATE POLICY "dr_select" ON public.data_rooms FOR SELECT USING (public.is_company_member(company_id));
CREATE POLICY "dr_insert" ON public.data_rooms FOR INSERT WITH CHECK (public.is_company_member(company_id));
CREATE POLICY "dr_update" ON public.data_rooms FOR UPDATE USING (public.is_company_member(company_id));
CREATE POLICY "dr_delete" ON public.data_rooms FOR DELETE USING (public.is_company_member(company_id));

-- Data Room Access Log
CREATE TABLE public.data_room_access_log (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  data_room_id uuid NOT NULL REFERENCES public.data_rooms(id) ON DELETE CASCADE,
  company_id uuid NOT NULL REFERENCES public.companies(id),
  investor_email text,
  investor_name text,
  accessed_at timestamptz NOT NULL DEFAULT now(),
  sections_viewed text[]
);
ALTER TABLE public.data_room_access_log ENABLE ROW LEVEL SECURITY;
CREATE POLICY "dra_select" ON public.data_room_access_log FOR SELECT USING (public.is_company_member(company_id));
CREATE POLICY "dra_insert" ON public.data_room_access_log FOR INSERT WITH CHECK (true);
