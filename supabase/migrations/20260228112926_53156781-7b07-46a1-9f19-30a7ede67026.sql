
-- 1. Create helper function to get user's role(s) for module_permissions filtering
CREATE OR REPLACE FUNCTION public.get_user_roles(_user_id uuid)
RETURNS SETOF text
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT role::text FROM public.company_users
  WHERE user_id = _user_id AND is_active = true;
$$;

-- 2. Tighten module_permissions: only return rows matching user's own role(s)
DROP POLICY IF EXISTS "Anyone authenticated can read permissions" ON public.module_permissions;

CREATE POLICY "Users can read own role permissions"
  ON public.module_permissions
  FOR SELECT
  TO authenticated
  USING (role IN (SELECT public.get_user_roles(auth.uid())));

-- 3. Harden platform_settings: restrict read to super_admin only
DROP POLICY IF EXISTS "Authenticated can read settings" ON public.platform_settings;

CREATE POLICY "Super admin can read settings"
  ON public.platform_settings
  FOR SELECT
  TO authenticated
  USING (public.has_role(auth.uid(), 'super_admin'));
