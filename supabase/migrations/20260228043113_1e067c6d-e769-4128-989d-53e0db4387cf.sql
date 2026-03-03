
-- Create a platform-level company for super admins
INSERT INTO public.companies (id, name, onboarding_status, max_users, email)
VALUES ('00000000-0000-0000-0000-000000000001', 'Firmyn Platform', 'active', 100, 'managefirmyn@gmail.com')
ON CONFLICT (id) DO NOTHING;

-- Create a trigger function to auto-assign super_admin role for designated emails
CREATE OR REPLACE FUNCTION public.auto_assign_super_admin()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $$
DECLARE
  _email text;
BEGIN
  SELECT email INTO _email FROM auth.users WHERE id = NEW.id;
  
  IF _email = 'managefirmyn@gmail.com' THEN
    INSERT INTO public.company_users (company_id, user_id, role, is_active, approval_status)
    VALUES ('00000000-0000-0000-0000-000000000001', NEW.id, 'super_admin', true, 'approved')
    ON CONFLICT DO NOTHING;
  END IF;
  
  RETURN NEW;
END;
$$;

-- Attach trigger to auth.users on insert
CREATE OR REPLACE TRIGGER trg_auto_super_admin
AFTER INSERT ON auth.users
FOR EACH ROW
EXECUTE FUNCTION public.auto_assign_super_admin();
