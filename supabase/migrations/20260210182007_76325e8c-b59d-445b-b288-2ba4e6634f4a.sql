
-- ============================================================
-- 1. EXTEND COMPANIES TABLE with profile & branding fields
-- ============================================================
ALTER TABLE public.companies
  ADD COLUMN IF NOT EXISTS trade_name text,
  ADD COLUMN IF NOT EXISTS cin text,
  ADD COLUMN IF NOT EXISTS pan text,
  ADD COLUMN IF NOT EXISTS website text,
  ADD COLUMN IF NOT EXISTS email text,
  ADD COLUMN IF NOT EXISTS phone text,
  ADD COLUMN IF NOT EXISTS registered_address text,
  ADD COLUMN IF NOT EXISTS corporate_office_address text,
  ADD COLUMN IF NOT EXISTS logo_url text,
  ADD COLUMN IF NOT EXISTS letterhead_url text,
  ADD COLUMN IF NOT EXISTS signature_block text,
  ADD COLUMN IF NOT EXISTS gst_state text;

-- ============================================================
-- 2. COMPANY BRANCHES
-- ============================================================
CREATE TABLE IF NOT EXISTS public.company_branches (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  company_id uuid NOT NULL REFERENCES public.companies(id) ON DELETE CASCADE,
  branch_name text NOT NULL,
  address text,
  city text,
  state text,
  pincode text,
  is_active boolean DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE public.company_branches ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Company members can manage branches"
  ON public.company_branches FOR ALL
  USING (public.is_company_member(company_id))
  WITH CHECK (public.is_company_member(company_id));

-- ============================================================
-- 3. LEASES TABLE
-- ============================================================
CREATE TABLE IF NOT EXISTS public.leases (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  company_id uuid NOT NULL REFERENCES public.companies(id) ON DELETE CASCADE,
  project_id uuid REFERENCES public.projects(id),
  lease_type text NOT NULL DEFAULT 'office',
  lessor_name text NOT NULL,
  contract_value numeric DEFAULT 0,
  security_deposit numeric DEFAULT 0,
  start_date date,
  end_date date,
  rent_amount numeric DEFAULT 0,
  billing_cycle text DEFAULT 'monthly',
  escalation_percentage numeric DEFAULT 0,
  payment_mode text,
  next_due_date date,
  status text DEFAULT 'active',
  notes text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE public.leases ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Company members can manage leases"
  ON public.leases FOR ALL
  USING (public.is_company_member(company_id))
  WITH CHECK (public.is_company_member(company_id));

-- ============================================================
-- 4. ONBOARDING PROGRESS
-- ============================================================
CREATE TABLE IF NOT EXISTS public.onboarding_progress (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  company_id uuid NOT NULL REFERENCES public.companies(id) ON DELETE CASCADE,
  user_id uuid NOT NULL,
  completed_steps jsonb DEFAULT '[]'::jsonb,
  is_completed boolean DEFAULT false,
  is_dismissed boolean DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE(company_id, user_id)
);
ALTER TABLE public.onboarding_progress ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Users can manage own onboarding"
  ON public.onboarding_progress FOR ALL
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

-- ============================================================
-- 5. EXTEND APP_ROLE ENUM
-- ============================================================
DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_enum WHERE enumlabel = 'auditor' AND enumtypid = (SELECT oid FROM pg_type WHERE typname = 'app_role')) THEN
    ALTER TYPE public.app_role ADD VALUE 'auditor';
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_enum WHERE enumlabel = 'investor' AND enumtypid = (SELECT oid FROM pg_type WHERE typname = 'app_role')) THEN
    ALTER TYPE public.app_role ADD VALUE 'investor';
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_enum WHERE enumlabel = 'vendor' AND enumtypid = (SELECT oid FROM pg_type WHERE typname = 'app_role')) THEN
    ALTER TYPE public.app_role ADD VALUE 'vendor';
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_enum WHERE enumlabel = 'employee' AND enumtypid = (SELECT oid FROM pg_type WHERE typname = 'app_role')) THEN
    ALTER TYPE public.app_role ADD VALUE 'employee';
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_enum WHERE enumlabel = 'finance' AND enumtypid = (SELECT oid FROM pg_type WHERE typname = 'app_role')) THEN
    ALTER TYPE public.app_role ADD VALUE 'finance';
  END IF;
END$$;

-- ============================================================
-- 6. MODULE PERMISSIONS TABLE
-- ============================================================
CREATE TABLE IF NOT EXISTS public.module_permissions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  role text NOT NULL,
  module text NOT NULL,
  can_read boolean DEFAULT false,
  can_create boolean DEFAULT false,
  can_approve boolean DEFAULT false,
  can_export boolean DEFAULT false,
  UNIQUE(role, module)
);
ALTER TABLE public.module_permissions ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Anyone authenticated can read permissions"
  ON public.module_permissions FOR SELECT
  TO authenticated
  USING (true);

-- Seed default permissions
INSERT INTO public.module_permissions (role, module, can_read, can_create, can_approve, can_export) VALUES
  -- Admin/Founder: full access
  ('admin', 'overview', true, true, true, true),
  ('admin', 'projects', true, true, true, true),
  ('admin', 'finance', true, true, true, true),
  ('admin', 'sales', true, true, true, true),
  ('admin', 'procurement', true, true, true, true),
  ('admin', 'payroll', true, true, true, true),
  ('admin', 'compliance', true, true, true, true),
  ('admin', 'technology', true, true, true, true),
  ('admin', 'ownership', true, true, true, true),
  ('admin', 'risk-contracts', true, true, true, true),
  ('admin', 'data-room', true, true, true, true),
  ('admin', 'reports', true, true, true, true),
  ('admin', 'settings', true, true, true, true),
  ('admin', 'assets', true, true, true, true),
  ('admin', 'documents', true, true, true, true),
  ('admin', 'vendors', true, true, true, true),
  ('admin', 'travel', true, true, true, true),
  ('admin', 'leases', true, true, true, true),
  -- Founder same as admin
  ('founder', 'overview', true, true, true, true),
  ('founder', 'projects', true, true, true, true),
  ('founder', 'finance', true, true, true, true),
  ('founder', 'sales', true, true, true, true),
  ('founder', 'procurement', true, true, true, true),
  ('founder', 'payroll', true, true, true, true),
  ('founder', 'compliance', true, true, true, true),
  ('founder', 'technology', true, true, true, true),
  ('founder', 'ownership', true, true, true, true),
  ('founder', 'risk-contracts', true, true, true, true),
  ('founder', 'data-room', true, true, true, true),
  ('founder', 'reports', true, true, true, true),
  ('founder', 'settings', true, true, true, true),
  ('founder', 'assets', true, true, true, true),
  ('founder', 'documents', true, true, true, true),
  ('founder', 'vendors', true, true, true, true),
  ('founder', 'travel', true, true, true, true),
  ('founder', 'leases', true, true, true, true),
  -- Finance
  ('finance', 'overview', true, false, false, true),
  ('finance', 'finance', true, true, true, true),
  ('finance', 'sales', true, true, true, true),
  ('finance', 'procurement', true, true, true, true),
  ('finance', 'payroll', true, true, true, true),
  ('finance', 'compliance', true, true, false, true),
  ('finance', 'reports', true, false, false, true),
  ('finance', 'vendors', true, true, false, true),
  ('finance', 'leases', true, true, false, true),
  ('finance', 'documents', true, true, false, true),
  -- Accountant same as finance
  ('accountant', 'overview', true, false, false, true),
  ('accountant', 'finance', true, true, true, true),
  ('accountant', 'sales', true, true, true, true),
  ('accountant', 'procurement', true, true, true, true),
  ('accountant', 'payroll', true, true, true, true),
  ('accountant', 'compliance', true, true, false, true),
  ('accountant', 'reports', true, false, false, true),
  ('accountant', 'vendors', true, true, false, true),
  ('accountant', 'leases', true, true, false, true),
  ('accountant', 'documents', true, true, false, true),
  -- HR
  ('hr', 'overview', true, false, false, false),
  ('hr', 'payroll', true, true, true, true),
  ('hr', 'travel', true, true, true, true),
  ('hr', 'documents', true, true, false, false),
  -- Project Manager
  ('project_manager', 'overview', true, false, false, false),
  ('project_manager', 'projects', true, true, false, true),
  ('project_manager', 'procurement', true, true, false, true),
  ('project_manager', 'technology', true, true, false, true),
  ('project_manager', 'assets', true, true, false, true),
  ('project_manager', 'documents', true, true, false, false),
  ('project_manager', 'vendors', true, false, false, false),
  -- Auditor (read-only)
  ('auditor', 'overview', true, false, false, true),
  ('auditor', 'finance', true, false, false, true),
  ('auditor', 'compliance', true, false, false, true),
  ('auditor', 'reports', true, false, false, true),
  ('auditor', 'documents', true, false, false, true),
  ('auditor', 'procurement', true, false, false, true),
  ('auditor', 'payroll', true, false, false, true),
  -- Investor (data room + reports only)
  ('investor', 'overview', true, false, false, false),
  ('investor', 'data-room', true, false, false, true),
  ('investor', 'reports', true, false, false, true),
  -- Viewer
  ('viewer', 'overview', true, false, false, false),
  ('viewer', 'projects', true, false, false, false),
  ('viewer', 'reports', true, false, false, false),
  -- Vendor portal
  ('vendor', 'procurement', true, false, false, false),
  ('vendor', 'documents', true, true, false, false),
  -- Employee self-service
  ('employee', 'overview', true, false, false, false),
  ('employee', 'payroll', true, false, false, false),
  ('employee', 'travel', true, true, false, false),
  ('employee', 'documents', true, true, false, false)
ON CONFLICT (role, module) DO NOTHING;

-- ============================================================
-- 7. READINESS SCORE SNAPSHOTS
-- ============================================================
CREATE TABLE IF NOT EXISTS public.readiness_scores (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  company_id uuid NOT NULL REFERENCES public.companies(id) ON DELETE CASCADE,
  score integer NOT NULL DEFAULT 0,
  finance_score integer DEFAULT 0,
  compliance_score integer DEFAULT 0,
  operations_score integer DEFAULT 0,
  governance_score integer DEFAULT 0,
  technology_score integer DEFAULT 0,
  details jsonb DEFAULT '{}'::jsonb,
  computed_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE public.readiness_scores ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Company members can manage readiness scores"
  ON public.readiness_scores FOR ALL
  USING (public.is_company_member(company_id))
  WITH CHECK (public.is_company_member(company_id));

-- ============================================================
-- 8. HELPER FUNCTION: check module access by role
-- ============================================================
CREATE OR REPLACE FUNCTION public.has_module_access(
  _user_id uuid,
  _module text,
  _action text DEFAULT 'read'
)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.company_users cu
    JOIN public.module_permissions mp ON mp.role = cu.role::text
    WHERE cu.user_id = _user_id
      AND cu.is_active = true
      AND mp.module = _module
      AND CASE _action
        WHEN 'read' THEN mp.can_read
        WHEN 'create' THEN mp.can_create
        WHEN 'approve' THEN mp.can_approve
        WHEN 'export' THEN mp.can_export
        ELSE mp.can_read
      END = true
  );
$$;
