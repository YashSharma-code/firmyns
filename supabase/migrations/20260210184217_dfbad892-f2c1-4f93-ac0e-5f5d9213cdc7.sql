
-- Add 'csr_grantor' role to app_role enum
ALTER TYPE public.app_role ADD VALUE IF NOT EXISTS 'csr_grantor';

-- Invitations table
CREATE TABLE public.invitations (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  company_id UUID NOT NULL REFERENCES public.companies(id) ON DELETE CASCADE,
  email TEXT NOT NULL,
  role app_role NOT NULL DEFAULT 'viewer',
  invited_by UUID REFERENCES auth.users(id),
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'accepted', 'expired', 'revoked')),
  token UUID NOT NULL DEFAULT gen_random_uuid(),
  expires_at TIMESTAMPTZ NOT NULL DEFAULT (now() + interval '7 days'),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  accepted_at TIMESTAMPTZ
);
ALTER TABLE public.invitations ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Company members can view invitations"
  ON public.invitations FOR SELECT TO authenticated
  USING (public.is_company_member(company_id));

CREATE POLICY "Admins/founders can manage invitations"
  ON public.invitations FOR ALL TO authenticated
  USING (public.is_company_member(company_id) AND (
    public.has_role(auth.uid(), 'founder') OR public.has_role(auth.uid(), 'admin')
  ));

-- Scoped access table
CREATE TABLE public.scoped_access (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  company_id UUID NOT NULL REFERENCES public.companies(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  scope_type TEXT NOT NULL CHECK (scope_type IN ('project', 'financial_year', 'funding_round')),
  scope_value TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  created_by UUID REFERENCES auth.users(id),
  UNIQUE(company_id, user_id, scope_type, scope_value)
);
ALTER TABLE public.scoped_access ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Company members can view scoped access"
  ON public.scoped_access FOR SELECT TO authenticated
  USING (public.is_company_member(company_id));

CREATE POLICY "Admins/founders can manage scoped access"
  ON public.scoped_access FOR ALL TO authenticated
  USING (public.is_company_member(company_id) AND (
    public.has_role(auth.uid(), 'founder') OR public.has_role(auth.uid(), 'admin')
  ));

-- Activity tracking table
CREATE TABLE public.activity_log (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  company_id UUID NOT NULL REFERENCES public.companies(id) ON DELETE CASCADE,
  user_id UUID NOT NULL,
  action TEXT NOT NULL CHECK (action IN ('viewed', 'downloaded', 'edited', 'approved', 'created', 'deleted')),
  entity_type TEXT NOT NULL,
  entity_id TEXT,
  entity_label TEXT,
  metadata JSONB DEFAULT '{}'::jsonb,
  ip_address TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
ALTER TABLE public.activity_log ENABLE ROW LEVEL SECURITY;

-- Activity log is read-only for admins, insert-only for system
CREATE POLICY "Admins/founders can view activity log"
  ON public.activity_log FOR SELECT TO authenticated
  USING (public.is_company_member(company_id) AND (
    public.has_role(auth.uid(), 'founder') OR public.has_role(auth.uid(), 'admin') OR public.has_role(auth.uid(), 'auditor')
  ));

CREATE POLICY "Authenticated users can insert activity"
  ON public.activity_log FOR INSERT TO authenticated
  WITH CHECK (public.is_company_member(company_id) AND user_id = auth.uid());

-- No UPDATE or DELETE policies on activity_log (immutable audit trail)

-- Update module_permissions for new roles
-- First clear existing and re-seed with comprehensive permissions

DELETE FROM public.module_permissions;

-- All modules list
-- overview, projects, sales, finance, procurement, payroll, travel, vendors, assets, leases, compliance, documents, risk-contracts, technology, ownership, data-room, reports, settings

-- FOUNDER: full access to everything
INSERT INTO public.module_permissions (role, module, can_read, can_create, can_approve, can_export) VALUES
  ('founder', 'overview', true, true, true, true),
  ('founder', 'projects', true, true, true, true),
  ('founder', 'sales', true, true, true, true),
  ('founder', 'finance', true, true, true, true),
  ('founder', 'procurement', true, true, true, true),
  ('founder', 'payroll', true, true, true, true),
  ('founder', 'travel', true, true, true, true),
  ('founder', 'vendors', true, true, true, true),
  ('founder', 'assets', true, true, true, true),
  ('founder', 'leases', true, true, true, true),
  ('founder', 'compliance', true, true, true, true),
  ('founder', 'documents', true, true, true, true),
  ('founder', 'risk-contracts', true, true, true, true),
  ('founder', 'technology', true, true, true, true),
  ('founder', 'ownership', true, true, true, true),
  ('founder', 'data-room', true, true, true, true),
  ('founder', 'reports', true, true, true, true),
  ('founder', 'settings', true, true, true, true);

-- ADMIN: all operational modules except ownership changes
INSERT INTO public.module_permissions (role, module, can_read, can_create, can_approve, can_export) VALUES
  ('admin', 'overview', true, true, true, true),
  ('admin', 'projects', true, true, true, true),
  ('admin', 'sales', true, true, true, true),
  ('admin', 'finance', true, true, true, true),
  ('admin', 'procurement', true, true, true, true),
  ('admin', 'payroll', true, true, true, true),
  ('admin', 'travel', true, true, true, true),
  ('admin', 'vendors', true, true, true, true),
  ('admin', 'assets', true, true, true, true),
  ('admin', 'leases', true, true, true, true),
  ('admin', 'compliance', true, true, true, true),
  ('admin', 'documents', true, true, true, true),
  ('admin', 'risk-contracts', true, true, true, true),
  ('admin', 'technology', true, true, true, true),
  ('admin', 'ownership', true, false, false, true),
  ('admin', 'data-room', true, true, true, true),
  ('admin', 'reports', true, true, true, true),
  ('admin', 'settings', true, true, true, true);

-- FINANCE: finance, GST, payroll processing, vendors, procurement
INSERT INTO public.module_permissions (role, module, can_read, can_create, can_approve, can_export) VALUES
  ('finance', 'overview', true, false, false, true),
  ('finance', 'finance', true, true, true, true),
  ('finance', 'procurement', true, true, true, true),
  ('finance', 'payroll', true, true, true, true),
  ('finance', 'vendors', true, true, false, true),
  ('finance', 'sales', true, true, true, true),
  ('finance', 'compliance', true, true, false, true),
  ('finance', 'reports', true, false, false, true),
  ('finance', 'documents', true, true, false, true),
  ('finance', 'leases', true, true, false, true),
  ('finance', 'assets', true, true, false, true);

-- HR: employees, payroll inputs, contracts
INSERT INTO public.module_permissions (role, module, can_read, can_create, can_approve, can_export) VALUES
  ('hr', 'overview', true, false, false, false),
  ('hr', 'payroll', true, true, true, true),
  ('hr', 'travel', true, true, true, true),
  ('hr', 'compliance', true, true, false, true),
  ('hr', 'documents', true, true, false, true),
  ('hr', 'risk-contracts', true, true, false, true);

-- PROJECT_MANAGER: projects, milestones, UC/SOE, vendor bills (project only)
INSERT INTO public.module_permissions (role, module, can_read, can_create, can_approve, can_export) VALUES
  ('project_manager', 'overview', true, false, false, true),
  ('project_manager', 'projects', true, true, true, true),
  ('project_manager', 'procurement', true, true, false, true),
  ('project_manager', 'vendors', true, true, false, true),
  ('project_manager', 'compliance', true, true, false, true),
  ('project_manager', 'documents', true, true, false, true),
  ('project_manager', 'reports', true, false, false, true),
  ('project_manager', 'assets', true, true, false, true);

-- EMPLOYEE: submit expenses, view payslip only
INSERT INTO public.module_permissions (role, module, can_read, can_create, can_approve, can_export) VALUES
  ('employee', 'overview', true, false, false, false),
  ('employee', 'travel', true, true, false, false),
  ('employee', 'procurement', true, true, false, false),
  ('employee', 'documents', true, true, false, false);

-- AUDITOR: read-only finance, compliance, reports, audit logs
INSERT INTO public.module_permissions (role, module, can_read, can_create, can_approve, can_export) VALUES
  ('auditor', 'overview', true, false, false, true),
  ('auditor', 'finance', true, false, false, true),
  ('auditor', 'compliance', true, false, false, true),
  ('auditor', 'reports', true, false, false, true),
  ('auditor', 'documents', true, false, false, true),
  ('auditor', 'procurement', true, false, false, true),
  ('auditor', 'payroll', true, false, false, true);

-- INVESTOR: read-only readiness score, financial summary, cap table, data room, reports
INSERT INTO public.module_permissions (role, module, can_read, can_create, can_approve, can_export) VALUES
  ('investor', 'overview', true, false, false, false),
  ('investor', 'finance', true, false, false, false),
  ('investor', 'ownership', true, false, false, false),
  ('investor', 'data-room', true, false, false, false),
  ('investor', 'reports', true, false, false, false),
  ('investor', 'technology', true, false, false, false);

-- CSR_GRANTOR: read-only project progress, milestone utilization, employment, UC/SOE
INSERT INTO public.module_permissions (role, module, can_read, can_create, can_approve, can_export) VALUES
  ('csr_grantor', 'overview', true, false, false, false),
  ('csr_grantor', 'projects', true, false, false, true),
  ('csr_grantor', 'reports', true, false, false, true),
  ('csr_grantor', 'compliance', true, false, false, false);

-- ACCOUNTANT: keep for backward compat
INSERT INTO public.module_permissions (role, module, can_read, can_create, can_approve, can_export) VALUES
  ('accountant', 'overview', true, false, false, true),
  ('accountant', 'finance', true, true, true, true),
  ('accountant', 'procurement', true, true, true, true),
  ('accountant', 'payroll', true, true, true, true),
  ('accountant', 'vendors', true, true, false, true),
  ('accountant', 'sales', true, true, true, true),
  ('accountant', 'compliance', true, true, false, true),
  ('accountant', 'reports', true, false, false, true),
  ('accountant', 'documents', true, true, false, true),
  ('accountant', 'leases', true, true, false, true);

-- VENDOR: limited vendor portal access
INSERT INTO public.module_permissions (role, module, can_read, can_create, can_approve, can_export) VALUES
  ('vendor', 'overview', true, false, false, false),
  ('vendor', 'procurement', true, true, false, false),
  ('vendor', 'documents', true, true, false, false);

-- VIEWER: read-only everything
INSERT INTO public.module_permissions (role, module, can_read, can_create, can_approve, can_export) VALUES
  ('viewer', 'overview', true, false, false, false),
  ('viewer', 'projects', true, false, false, false),
  ('viewer', 'finance', true, false, false, false),
  ('viewer', 'sales', true, false, false, false),
  ('viewer', 'procurement', true, false, false, false),
  ('viewer', 'compliance', true, false, false, false),
  ('viewer', 'documents', true, false, false, false),
  ('viewer', 'reports', true, false, false, false);
