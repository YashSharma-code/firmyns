
-- EXTENSIONS
create extension if not exists "uuid-ossp";
create extension if not exists pgcrypto;

-- ENUMS
create type public.app_role as enum ('admin','founder','accountant','hr','project_manager','viewer');
create type public.project_type as enum ('project','admin','capital','research','program');
create type public.contact_type as enum ('customer','vendor');
create type public.expense_status as enum ('draft','submitted','approved','paid','rejected');
create type public.document_entity as enum ('expense','invoice','project','employee','payment','other');
create type public.approval_status as enum ('draft','submitted','approved','rejected','locked');
create type public.evidence_status as enum ('self_declared','evidence_backed','reviewer_verified');
create type public.share_scope as enum ('internal','incubator','investor');
create type public.report_status as enum ('draft','final');
create type public.ip_type as enum ('patent','provisional_patent','trademark','copyright','design','trade_secret','license','research_mou');
create type public.stock_move_type as enum ('in','out','issue_to_project','adjustment');

-- CORE: COMPANIES
create table public.companies (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  gstin text,
  address text,
  financial_year_start_month int not null default 4,
  currency text not null default 'INR',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
alter table public.companies enable row level security;

-- MEMBERSHIP
create table public.company_users (
  id uuid primary key default gen_random_uuid(),
  company_id uuid not null references public.companies(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  role public.app_role not null default 'viewer',
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  unique(company_id, user_id)
);
alter table public.company_users enable row level security;

-- RLS HELPER FUNCTION
create or replace function public.is_company_member(cid uuid)
returns boolean language sql stable security definer set search_path = public as $$
  select exists (
    select 1 from public.company_users cu
    where cu.company_id = cid and cu.user_id = auth.uid() and cu.is_active = true
  );
$$;

-- has_role helper
create or replace function public.has_role(_user_id uuid, _role public.app_role)
returns boolean language sql stable security definer set search_path = public as $$
  select exists (
    select 1 from public.company_users
    where user_id = _user_id and role = _role
  );
$$;

-- RLS: companies
create policy "Members can view their companies" on public.companies for select using (public.is_company_member(id));
create policy "Admins can insert companies" on public.companies for insert with check (true);
create policy "Admins can update companies" on public.companies for update using (public.is_company_member(id));

-- RLS: company_users
create policy "Members can view company users" on public.company_users for select using (public.is_company_member(company_id));
create policy "Users can insert own membership" on public.company_users for insert with check (auth.uid() = user_id);
create policy "Admins can manage memberships" on public.company_users for update using (public.is_company_member(company_id));

-- PROJECTS
create table public.projects (
  id uuid primary key default gen_random_uuid(),
  company_id uuid not null references public.companies(id) on delete cascade,
  parent_project_id uuid references public.projects(id) on delete set null,
  code text,
  name text not null,
  type public.project_type not null default 'project',
  funding_source text,
  budget_total numeric(14,2) not null default 0,
  start_date date,
  end_date date,
  status text not null default 'active',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique(company_id, code)
);
alter table public.projects enable row level security;
create policy "Members can view projects" on public.projects for select using (public.is_company_member(company_id));
create policy "Members can insert projects" on public.projects for insert with check (public.is_company_member(company_id));
create policy "Members can update projects" on public.projects for update using (public.is_company_member(company_id));
create policy "Members can delete projects" on public.projects for delete using (public.is_company_member(company_id));

-- PROJECT BUDGET HEADS
create table public.project_budget_heads (
  id uuid primary key default gen_random_uuid(),
  company_id uuid not null references public.companies(id) on delete cascade,
  project_id uuid not null references public.projects(id) on delete cascade,
  head_name text not null,
  budget_amount numeric(14,2) not null default 0,
  created_at timestamptz not null default now(),
  unique(project_id, head_name)
);
alter table public.project_budget_heads enable row level security;
create policy "Members can manage budget heads" on public.project_budget_heads for all using (public.is_company_member(company_id)) with check (public.is_company_member(company_id));

-- MILESTONES
create table public.milestones (
  id uuid primary key default gen_random_uuid(),
  company_id uuid not null references public.companies(id) on delete cascade,
  project_id uuid not null references public.projects(id) on delete cascade,
  title text not null,
  description text,
  due_date date,
  completion_percent int not null default 0 check (completion_percent between 0 and 100),
  status text not null default 'active',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
alter table public.milestones enable row level security;
create policy "Members can manage milestones" on public.milestones for all using (public.is_company_member(company_id)) with check (public.is_company_member(company_id));

-- CONTACTS
create table public.contacts (
  id uuid primary key default gen_random_uuid(),
  company_id uuid not null references public.companies(id) on delete cascade,
  type public.contact_type not null,
  name text not null,
  email text,
  phone text,
  gstin text,
  address text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
alter table public.contacts enable row level security;
create policy "Members can manage contacts" on public.contacts for all using (public.is_company_member(company_id)) with check (public.is_company_member(company_id));

-- EXPENSE CATEGORIES
create table public.expense_categories (
  id uuid primary key default gen_random_uuid(),
  company_id uuid not null references public.companies(id) on delete cascade,
  name text not null,
  created_at timestamptz not null default now(),
  unique(company_id, name)
);
alter table public.expense_categories enable row level security;
create policy "Members can manage categories" on public.expense_categories for all using (public.is_company_member(company_id)) with check (public.is_company_member(company_id));

-- EXPENSES
create table public.expenses (
  id uuid primary key default gen_random_uuid(),
  company_id uuid not null references public.companies(id) on delete cascade,
  project_id uuid not null references public.projects(id) on delete restrict,
  milestone_id uuid references public.milestones(id) on delete set null,
  budget_head_id uuid references public.project_budget_heads(id) on delete set null,
  vendor_id uuid references public.contacts(id) on delete set null,
  category_id uuid references public.expense_categories(id) on delete set null,
  expense_date date not null default current_date,
  description text,
  purpose_note text,
  amount numeric(14,2) not null,
  gst_rate numeric(5,2) default 0,
  gst_amount numeric(14,2) default 0,
  status public.expense_status not null default 'draft',
  payment_method text,
  payment_ref text,
  created_by uuid references auth.users(id) on delete set null,
  approved_by uuid references auth.users(id) on delete set null,
  approved_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
alter table public.expenses enable row level security;
create policy "Members can manage expenses" on public.expenses for all using (public.is_company_member(company_id)) with check (public.is_company_member(company_id));

-- INVOICES
create table public.invoices (
  id uuid primary key default gen_random_uuid(),
  company_id uuid not null references public.companies(id) on delete cascade,
  project_id uuid not null references public.projects(id) on delete restrict,
  customer_id uuid not null references public.contacts(id) on delete restrict,
  invoice_number text not null,
  invoice_date date not null default current_date,
  due_date date,
  place_of_supply text,
  gst_type text,
  taxable_value numeric(14,2) not null default 0,
  gst_amount numeric(14,2) not null default 0,
  total_amount numeric(14,2) not null default 0,
  status text not null default 'unpaid',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique(company_id, invoice_number)
);
alter table public.invoices enable row level security;
create policy "Members can manage invoices" on public.invoices for all using (public.is_company_member(company_id)) with check (public.is_company_member(company_id));

-- INVOICE ITEMS
create table public.invoice_items (
  id uuid primary key default gen_random_uuid(),
  company_id uuid not null references public.companies(id) on delete cascade,
  invoice_id uuid not null references public.invoices(id) on delete cascade,
  description text not null,
  hsn_sac text,
  quantity numeric(12,2) not null default 1,
  rate numeric(14,2) not null default 0,
  taxable_value numeric(14,2) not null default 0,
  gst_rate numeric(5,2) not null default 0,
  gst_amount numeric(14,2) not null default 0,
  line_total numeric(14,2) not null default 0,
  created_at timestamptz not null default now()
);
alter table public.invoice_items enable row level security;
create policy "Members can manage invoice items" on public.invoice_items for all using (public.is_company_member(company_id)) with check (public.is_company_member(company_id));

-- PAYMENTS
create table public.payments (
  id uuid primary key default gen_random_uuid(),
  company_id uuid not null references public.companies(id) on delete cascade,
  invoice_id uuid references public.invoices(id) on delete set null,
  payment_date date not null default current_date,
  amount numeric(14,2) not null,
  method text,
  reference text,
  created_at timestamptz not null default now()
);
alter table public.payments enable row level security;
create policy "Members can manage payments" on public.payments for all using (public.is_company_member(company_id)) with check (public.is_company_member(company_id));

-- EWAYBILLS
create table public.ewaybills (
  id uuid primary key default gen_random_uuid(),
  company_id uuid not null references public.companies(id) on delete cascade,
  invoice_id uuid references public.invoices(id) on delete set null,
  project_id uuid references public.projects(id) on delete set null,
  eway_bill_number text,
  generated_date date,
  valid_upto date,
  transporter_name text,
  transporter_id text,
  vehicle_number text,
  from_place text,
  to_place text,
  distance_km int,
  supply_type text,
  notes text,
  created_at timestamptz not null default now()
);
alter table public.ewaybills enable row level security;
create policy "Members can manage ewaybills" on public.ewaybills for all using (public.is_company_member(company_id)) with check (public.is_company_member(company_id));

-- EMPLOYEES
create table public.employees (
  id uuid primary key default gen_random_uuid(),
  company_id uuid not null references public.companies(id) on delete cascade,
  name text not null,
  email text,
  phone text,
  join_date date,
  status text not null default 'active',
  primary_project_id uuid references public.projects(id) on delete set null,
  monthly_salary numeric(14,2) not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
alter table public.employees enable row level security;
create policy "Members can manage employees" on public.employees for all using (public.is_company_member(company_id)) with check (public.is_company_member(company_id));

-- PAYROLL RUNS
create table public.payroll_runs (
  id uuid primary key default gen_random_uuid(),
  company_id uuid not null references public.companies(id) on delete cascade,
  payroll_month date not null,
  status text not null default 'draft',
  created_by uuid references auth.users(id) on delete set null,
  finalized_by uuid references auth.users(id) on delete set null,
  finalized_at timestamptz,
  created_at timestamptz not null default now(),
  unique(company_id, payroll_month)
);
alter table public.payroll_runs enable row level security;
create policy "Members can manage payroll" on public.payroll_runs for all using (public.is_company_member(company_id)) with check (public.is_company_member(company_id));

-- PAYSLIPS
create table public.payslips (
  id uuid primary key default gen_random_uuid(),
  company_id uuid not null references public.companies(id) on delete cascade,
  payroll_run_id uuid not null references public.payroll_runs(id) on delete cascade,
  employee_id uuid not null references public.employees(id) on delete restrict,
  project_id uuid not null references public.projects(id) on delete restrict,
  gross numeric(14,2) not null default 0,
  deductions numeric(14,2) not null default 0,
  net_pay numeric(14,2) not null default 0,
  generated_pdf_path text,
  created_at timestamptz not null default now(),
  unique(payroll_run_id, employee_id)
);
alter table public.payslips enable row level security;
create policy "Members can manage payslips" on public.payslips for all using (public.is_company_member(company_id)) with check (public.is_company_member(company_id));

-- ASSETS
create table public.assets (
  id uuid primary key default gen_random_uuid(),
  company_id uuid not null references public.companies(id) on delete cascade,
  project_id uuid references public.projects(id) on delete set null,
  name text not null,
  category text,
  purchase_date date,
  purchase_value numeric(14,2) default 0,
  serial_number text,
  warranty_upto date,
  assigned_to_employee_id uuid references public.employees(id) on delete set null,
  notes text,
  created_at timestamptz not null default now()
);
alter table public.assets enable row level security;
create policy "Members can manage assets" on public.assets for all using (public.is_company_member(company_id)) with check (public.is_company_member(company_id));

-- ITEMS (INVENTORY)
create table public.items (
  id uuid primary key default gen_random_uuid(),
  company_id uuid not null references public.companies(id) on delete cascade,
  sku text,
  name text not null,
  uom text default 'pcs',
  hsn_sac text,
  created_at timestamptz not null default now(),
  unique(company_id, sku)
);
alter table public.items enable row level security;
create policy "Members can manage items" on public.items for all using (public.is_company_member(company_id)) with check (public.is_company_member(company_id));

-- STOCK MOVES
create table public.stock_moves (
  id uuid primary key default gen_random_uuid(),
  company_id uuid not null references public.companies(id) on delete cascade,
  item_id uuid not null references public.items(id) on delete cascade,
  move_type public.stock_move_type not null,
  move_date date not null default current_date,
  quantity numeric(14,2) not null,
  unit_cost numeric(14,2) default 0,
  project_id uuid references public.projects(id) on delete set null,
  milestone_id uuid references public.milestones(id) on delete set null,
  linked_expense_id uuid references public.expenses(id) on delete set null,
  notes text,
  created_at timestamptz not null default now()
);
alter table public.stock_moves enable row level security;
create policy "Members can manage stock moves" on public.stock_moves for all using (public.is_company_member(company_id)) with check (public.is_company_member(company_id));

-- DOCUMENTS
create table public.documents (
  id uuid primary key default gen_random_uuid(),
  company_id uuid not null references public.companies(id) on delete cascade,
  entity_type public.document_entity not null,
  entity_id uuid,
  file_path text not null,
  file_name text,
  mime_type text,
  notes text,
  uploaded_by uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now()
);
alter table public.documents enable row level security;
create policy "Members can manage documents" on public.documents for all using (public.is_company_member(company_id)) with check (public.is_company_member(company_id));

-- APPROVALS
create table public.approvals (
  id uuid primary key default gen_random_uuid(),
  company_id uuid not null references public.companies(id) on delete cascade,
  entity_type public.document_entity not null,
  entity_id uuid not null,
  status public.approval_status not null default 'draft',
  requested_by uuid references auth.users(id) on delete set null,
  approved_by uuid references auth.users(id) on delete set null,
  approved_at timestamptz,
  comment text,
  created_at timestamptz not null default now(),
  unique(company_id, entity_type, entity_id)
);
alter table public.approvals enable row level security;
create policy "Members can manage approvals" on public.approvals for all using (public.is_company_member(company_id)) with check (public.is_company_member(company_id));

-- AUDIT LOG
create table public.audit_log (
  id uuid primary key default gen_random_uuid(),
  company_id uuid not null references public.companies(id) on delete cascade,
  actor_user_id uuid references auth.users(id) on delete set null,
  action text not null,
  entity_type text,
  entity_id uuid,
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);
alter table public.audit_log enable row level security;
create policy "Members can view audit log" on public.audit_log for select using (public.is_company_member(company_id));
create policy "Members can insert audit log" on public.audit_log for insert with check (public.is_company_member(company_id));

-- GRANTS
create table public.grants (
  id uuid primary key default gen_random_uuid(),
  company_id uuid not null references public.companies(id) on delete cascade,
  project_id uuid not null references public.projects(id) on delete cascade,
  donor_name text,
  grant_name text not null,
  sanctioned_amount numeric(14,2) not null default 0,
  start_date date,
  end_date date,
  notes text,
  created_at timestamptz not null default now()
);
alter table public.grants enable row level security;
create policy "Members can manage grants" on public.grants for all using (public.is_company_member(company_id)) with check (public.is_company_member(company_id));

-- GRANT TRANCHES
create table public.grant_tranches (
  id uuid primary key default gen_random_uuid(),
  company_id uuid not null references public.companies(id) on delete cascade,
  grant_id uuid not null references public.grants(id) on delete cascade,
  tranche_name text,
  amount numeric(14,2) not null default 0,
  received_date date,
  utilization_deadline date,
  status text not null default 'planned',
  created_at timestamptz not null default now()
);
alter table public.grant_tranches enable row level security;
create policy "Members can manage tranches" on public.grant_tranches for all using (public.is_company_member(company_id)) with check (public.is_company_member(company_id));

-- TRANCHE LINKS
create table public.tranche_links (
  id uuid primary key default gen_random_uuid(),
  company_id uuid not null references public.companies(id) on delete cascade,
  tranche_id uuid not null references public.grant_tranches(id) on delete cascade,
  entity_type text not null,
  entity_id uuid not null,
  created_at timestamptz not null default now()
);
alter table public.tranche_links enable row level security;
create policy "Members can manage tranche links" on public.tranche_links for all using (public.is_company_member(company_id)) with check (public.is_company_member(company_id));

-- COMPANY PROFILES
create table public.company_profiles (
  id uuid primary key default gen_random_uuid(),
  company_id uuid not null references public.companies(id) on delete cascade,
  sector text,
  business_model text,
  stage text,
  website text,
  tam numeric(18,2),
  sam numeric(18,2),
  som numeric(18,2),
  market_notes text,
  value_proposition text,
  differentiation text,
  moat_notes text,
  updated_by uuid references auth.users(id) on delete set null,
  updated_at timestamptz not null default now(),
  unique(company_id)
);
alter table public.company_profiles enable row level security;
create policy "Members can manage profiles" on public.company_profiles for all using (public.is_company_member(company_id)) with check (public.is_company_member(company_id));

-- READINESS TECH (TRL)
create table public.readiness_tech (
  id uuid primary key default gen_random_uuid(),
  company_id uuid not null references public.companies(id) on delete cascade,
  project_id uuid references public.projects(id) on delete set null,
  trl_level int not null check (trl_level between 1 and 9),
  status public.evidence_status not null default 'self_declared',
  declared_by uuid references auth.users(id) on delete set null,
  declared_at timestamptz not null default now(),
  verified_by uuid references auth.users(id) on delete set null,
  verified_at timestamptz,
  notes text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique(company_id, project_id)
);
alter table public.readiness_tech enable row level security;
create policy "Members can manage TRL" on public.readiness_tech for all using (public.is_company_member(company_id)) with check (public.is_company_member(company_id));

-- READINESS TECH EVIDENCE
create table public.readiness_tech_evidence (
  id uuid primary key default gen_random_uuid(),
  company_id uuid not null references public.companies(id) on delete cascade,
  readiness_tech_id uuid not null references public.readiness_tech(id) on delete cascade,
  document_id uuid not null references public.documents(id) on delete cascade,
  evidence_type text,
  created_at timestamptz not null default now(),
  unique(readiness_tech_id, document_id)
);
alter table public.readiness_tech_evidence enable row level security;
create policy "Members can manage tech evidence" on public.readiness_tech_evidence for all using (public.is_company_member(company_id)) with check (public.is_company_member(company_id));

-- BRL SNAPSHOTS
create table public.readiness_brl_snapshots (
  id uuid primary key default gen_random_uuid(),
  company_id uuid not null references public.companies(id) on delete cascade,
  project_id uuid references public.projects(id) on delete set null,
  period_start date not null,
  period_end date not null,
  score_total int not null check (score_total between 0 and 100),
  score_revenue int not null check (score_revenue between 0 and 25),
  score_ops int not null check (score_ops between 0 and 25),
  score_discipline int not null check (score_discipline between 0 and 25),
  score_governance int not null check (score_governance between 0 and 25),
  brl_estimated_low int not null check (brl_estimated_low between 1 and 9),
  brl_estimated_high int not null check (brl_estimated_high between 1 and 9),
  computed_by uuid references auth.users(id) on delete set null,
  computed_at timestamptz not null default now(),
  inputs jsonb not null default '{}'::jsonb,
  rationale jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  unique(company_id, project_id, period_start, period_end)
);
alter table public.readiness_brl_snapshots enable row level security;
create policy "Members can manage BRL snapshots" on public.readiness_brl_snapshots for all using (public.is_company_member(company_id)) with check (public.is_company_member(company_id));

-- READINESS SIGNALS
create table public.readiness_signals (
  id uuid primary key default gen_random_uuid(),
  company_id uuid not null references public.companies(id) on delete cascade,
  snapshot_id uuid not null references public.readiness_brl_snapshots(id) on delete cascade,
  signal_code text not null,
  severity text not null default 'info',
  title text not null,
  description text,
  entity_type text,
  entity_id uuid,
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);
alter table public.readiness_signals enable row level security;
create policy "Members can manage signals" on public.readiness_signals for all using (public.is_company_member(company_id)) with check (public.is_company_member(company_id));

-- IP ASSETS
create table public.ip_assets (
  id uuid primary key default gen_random_uuid(),
  company_id uuid not null references public.companies(id) on delete cascade,
  project_id uuid references public.projects(id) on delete set null,
  ip_type public.ip_type not null,
  title text not null,
  jurisdiction text,
  application_number text,
  filing_date date,
  status text,
  owner text,
  notes text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
alter table public.ip_assets enable row level security;
create policy "Members can manage IP" on public.ip_assets for all using (public.is_company_member(company_id)) with check (public.is_company_member(company_id));

-- IP EVIDENCE
create table public.ip_evidence (
  id uuid primary key default gen_random_uuid(),
  company_id uuid not null references public.companies(id) on delete cascade,
  ip_asset_id uuid not null references public.ip_assets(id) on delete cascade,
  document_id uuid not null references public.documents(id) on delete cascade,
  created_at timestamptz not null default now(),
  unique(ip_asset_id, document_id)
);
alter table public.ip_evidence enable row level security;
create policy "Members can manage IP evidence" on public.ip_evidence for all using (public.is_company_member(company_id)) with check (public.is_company_member(company_id));

-- INVESTMENT READINESS REPORTS
create table public.investment_readiness_reports (
  id uuid primary key default gen_random_uuid(),
  company_id uuid not null references public.companies(id) on delete cascade,
  snapshot_id uuid references public.readiness_brl_snapshots(id) on delete set null,
  readiness_tech_id uuid references public.readiness_tech(id) on delete set null,
  report_title text not null default 'Investment Readiness Report',
  period_start date,
  period_end date,
  status public.report_status not null default 'draft',
  share_scope public.share_scope not null default 'internal',
  pdf_path text,
  share_token text unique,
  expires_at timestamptz,
  generated_by uuid references auth.users(id) on delete set null,
  generated_at timestamptz not null default now(),
  content jsonb not null default '{}'::jsonb
);
alter table public.investment_readiness_reports enable row level security;
create policy "Members can manage reports" on public.investment_readiness_reports for all using (public.is_company_member(company_id)) with check (public.is_company_member(company_id));

-- INDEXES
create index idx_projects_company on public.projects(company_id);
create index idx_expenses_company_date on public.expenses(company_id, expense_date);
create index idx_expenses_project_date on public.expenses(project_id, expense_date);
create index idx_invoices_company_date on public.invoices(company_id, invoice_date);
create index idx_payments_invoice on public.payments(invoice_id);
create index idx_employees_company on public.employees(company_id);
create index idx_documents_entity on public.documents(company_id, entity_type, entity_id);
create index idx_audit_company_time on public.audit_log(company_id, created_at desc);
create index idx_brl_company_period on public.readiness_brl_snapshots(company_id, period_start, period_end);
create index idx_ip_company on public.ip_assets(company_id);
create index idx_reports_company_time on public.investment_readiness_reports(company_id, generated_at desc);
