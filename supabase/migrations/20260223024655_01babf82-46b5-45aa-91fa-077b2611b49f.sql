
-- Add bank details and employment category to employees
ALTER TABLE public.employees
  ADD COLUMN IF NOT EXISTS account_holder_name text,
  ADD COLUMN IF NOT EXISTS bank_name text,
  ADD COLUMN IF NOT EXISTS bank_branch text,
  ADD COLUMN IF NOT EXISTS upi_id text,
  ADD COLUMN IF NOT EXISTS employment_category text DEFAULT 'direct';

-- Create skill development programs table
CREATE TABLE public.skill_development_programs (
  id uuid NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  company_id uuid NOT NULL REFERENCES public.companies(id),
  project_id uuid REFERENCES public.projects(id),
  program_name text NOT NULL,
  description text,
  start_date date,
  end_date date,
  trainer_name text,
  training_provider text,
  budget_allocated numeric DEFAULT 0,
  budget_spent numeric DEFAULT 0,
  status text DEFAULT 'planned',
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

-- Create program participants (attendees + completion tracking)
CREATE TABLE public.skill_program_participants (
  id uuid NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  program_id uuid NOT NULL REFERENCES public.skill_development_programs(id) ON DELETE CASCADE,
  employee_id uuid NOT NULL REFERENCES public.employees(id),
  company_id uuid NOT NULL REFERENCES public.companies(id),
  completion_status text DEFAULT 'enrolled',
  certificate_path text,
  pre_assessment_score numeric,
  post_assessment_score numeric,
  remarks text,
  completed_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now()
);

-- Enable RLS
ALTER TABLE public.skill_development_programs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.skill_program_participants ENABLE ROW LEVEL SECURITY;

-- RLS policies for skill_development_programs
CREATE POLICY "Users can view their company programs"
  ON public.skill_development_programs FOR SELECT
  USING (public.is_company_member(company_id));

CREATE POLICY "Users can create programs"
  ON public.skill_development_programs FOR INSERT
  WITH CHECK (public.is_company_member(company_id));

CREATE POLICY "Users can update their company programs"
  ON public.skill_development_programs FOR UPDATE
  USING (public.is_company_member(company_id));

CREATE POLICY "Users can delete their company programs"
  ON public.skill_development_programs FOR DELETE
  USING (public.is_company_member(company_id));

-- RLS policies for skill_program_participants
CREATE POLICY "Users can view their company participants"
  ON public.skill_program_participants FOR SELECT
  USING (public.is_company_member(company_id));

CREATE POLICY "Users can manage participants"
  ON public.skill_program_participants FOR INSERT
  WITH CHECK (public.is_company_member(company_id));

CREATE POLICY "Users can update participants"
  ON public.skill_program_participants FOR UPDATE
  USING (public.is_company_member(company_id));

CREATE POLICY "Users can delete participants"
  ON public.skill_program_participants FOR DELETE
  USING (public.is_company_member(company_id));

-- Trigger for updated_at
CREATE TRIGGER update_skill_programs_updated_at
  BEFORE UPDATE ON public.skill_development_programs
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();
