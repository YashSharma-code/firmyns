-- Security definer function to auto-create a pending company + membership on self-registration
CREATE OR REPLACE FUNCTION public.create_pending_company(_user_id uuid, _company_name text, _user_email text)
RETURNS uuid
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $$
DECLARE
  _company_id uuid;
BEGIN
  -- Create pending company
  INSERT INTO public.companies (name, email, onboarding_status, max_users)
  VALUES (_company_name, _user_email, 'pending', 5)
  RETURNING id INTO _company_id;

  -- Create company_users row with pending approval
  INSERT INTO public.company_users (company_id, user_id, role, is_active, approval_status)
  VALUES (_company_id, _user_id, 'founder', true, 'pending');

  RETURN _company_id;
END;
$$;