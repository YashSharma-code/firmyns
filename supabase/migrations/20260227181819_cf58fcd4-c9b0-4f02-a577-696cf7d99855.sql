-- 1. Create user_module_overrides table for per-user permission overrides
CREATE TABLE public.user_module_overrides (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  company_id uuid NOT NULL REFERENCES public.companies(id) ON DELETE CASCADE,
  user_id uuid NOT NULL,
  module text NOT NULL,
  can_read boolean DEFAULT NULL,
  can_create boolean DEFAULT NULL,
  can_approve boolean DEFAULT NULL,
  can_export boolean DEFAULT NULL,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now(),
  created_by uuid,
  UNIQUE(company_id, user_id, module)
);

-- RLS
ALTER TABLE public.user_module_overrides ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Company members can read overrides"
  ON public.user_module_overrides FOR SELECT
  USING (public.is_company_member(company_id));

CREATE POLICY "Admins can manage overrides"
  ON public.user_module_overrides FOR ALL
  USING (
    EXISTS (
      SELECT 1 FROM public.company_users cu
      WHERE cu.company_id = user_module_overrides.company_id
        AND cu.user_id = auth.uid()
        AND cu.is_active = true
        AND cu.role IN ('admin', 'founder')
    )
  );

-- 2. Add approval_status to company_users for signup approval flow
ALTER TABLE public.company_users ADD COLUMN IF NOT EXISTS approval_status text DEFAULT 'approved' NOT NULL;

-- Updated at trigger
CREATE TRIGGER set_updated_at_user_module_overrides
  BEFORE UPDATE ON public.user_module_overrides
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();