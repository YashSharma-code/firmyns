
-- Salary revisions table to track increments
CREATE TABLE public.salary_revisions (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  company_id UUID NOT NULL REFERENCES public.companies(id),
  employee_id UUID NOT NULL REFERENCES public.employees(id),
  previous_salary NUMERIC NOT NULL DEFAULT 0,
  new_salary NUMERIC NOT NULL DEFAULT 0,
  previous_basic NUMERIC,
  new_basic NUMERIC,
  previous_hra NUMERIC,
  new_hra NUMERIC,
  previous_special_allowance NUMERIC,
  new_special_allowance NUMERIC,
  effective_date DATE NOT NULL,
  reason TEXT,
  approved_by UUID,
  is_applied BOOLEAN NOT NULL DEFAULT false,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

ALTER TABLE public.salary_revisions ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Company members can manage salary revisions"
  ON public.salary_revisions
  FOR ALL
  USING (public.is_company_member(company_id))
  WITH CHECK (public.is_company_member(company_id));

-- Payroll auto-prepare status tracking
ALTER TABLE public.payroll_runs ADD COLUMN IF NOT EXISTS auto_prepared BOOLEAN DEFAULT false;
ALTER TABLE public.payroll_runs ADD COLUMN IF NOT EXISTS prepared_at TIMESTAMPTZ;
ALTER TABLE public.payroll_runs ADD COLUMN IF NOT EXISTS increment_check_done BOOLEAN DEFAULT false;

-- Index for efficient lookups
CREATE INDEX idx_salary_revisions_effective ON public.salary_revisions(company_id, effective_date, is_applied);
