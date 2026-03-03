
ALTER TABLE public.company_profiles
  ADD COLUMN IF NOT EXISTS problem_statement text,
  ADD COLUMN IF NOT EXISTS solution_description text,
  ADD COLUMN IF NOT EXISTS target_customers text,
  ADD COLUMN IF NOT EXISTS technology_description text,
  ADD COLUMN IF NOT EXISTS revenue_model_detail text,
  ADD COLUMN IF NOT EXISTS social_impact text,
  ADD COLUMN IF NOT EXISTS use_case_examples text,
  ADD COLUMN IF NOT EXISTS competitive_landscape text;
