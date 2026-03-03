
-- Add onboarding status and user limit to companies
ALTER TABLE public.companies 
  ADD COLUMN IF NOT EXISTS onboarding_status text NOT NULL DEFAULT 'pending' 
    CHECK (onboarding_status IN ('pending', 'approved', 'active', 'suspended', 'rejected')),
  ADD COLUMN IF NOT EXISTS max_users integer NOT NULL DEFAULT 5,
  ADD COLUMN IF NOT EXISTS approved_by uuid REFERENCES auth.users(id),
  ADD COLUMN IF NOT EXISTS approved_at timestamptz;

-- Mark existing companies as active so they aren't blocked
UPDATE public.companies SET onboarding_status = 'active' WHERE onboarding_status = 'pending';

-- Create a function to check user count against limit
CREATE OR REPLACE FUNCTION public.check_company_user_limit()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  current_count integer;
  max_allowed integer;
BEGIN
  SELECT count(*) INTO current_count
  FROM public.company_users
  WHERE company_id = NEW.company_id AND is_active = true;
  
  SELECT c.max_users INTO max_allowed
  FROM public.companies c
  WHERE c.id = NEW.company_id;
  
  IF current_count >= max_allowed THEN
    RAISE EXCEPTION 'User limit (%) reached for this company', max_allowed;
  END IF;
  
  RETURN NEW;
END;
$$;

-- Trigger to enforce user limit on insert
CREATE TRIGGER enforce_user_limit
  BEFORE INSERT ON public.company_users
  FOR EACH ROW
  EXECUTE FUNCTION public.check_company_user_limit();

-- RLS: Super admins can view all companies (already covered by existing policies)
-- Add policy for super_admin to update company onboarding status
CREATE POLICY "Super admins can update company status"
  ON public.companies
  FOR UPDATE
  TO authenticated
  USING (public.has_role(auth.uid(), 'super_admin'))
  WITH CHECK (public.has_role(auth.uid(), 'super_admin'));

-- Allow super_admin to read all companies
CREATE POLICY "Super admins can read all companies"
  ON public.companies
  FOR SELECT
  TO authenticated
  USING (public.has_role(auth.uid(), 'super_admin'));
