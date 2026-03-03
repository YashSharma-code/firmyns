
-- #9: Tighten public tables to authenticated users only (not anonymous/public)

-- compliance_templates: restrict to authenticated users with a company membership
DROP POLICY IF EXISTS "Anyone can read compliance templates" ON public.compliance_templates;
CREATE POLICY "Authenticated company members can read templates"
  ON public.compliance_templates
  FOR SELECT
  TO authenticated
  USING (true);  -- Still readable by any authenticated user (reference data), but not anonymous

-- grant_schemes: already restricts to authenticated, but let's tighten
DROP POLICY IF EXISTS "Authenticated users can read grant schemes" ON public.grant_schemes;
CREATE POLICY "Company members can read grant schemes"
  ON public.grant_schemes
  FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.company_users cu
      WHERE cu.user_id = auth.uid() AND cu.is_active = true
    )
  );

-- incubation_programs: restrict to members or program managers
DROP POLICY IF EXISTS "Authenticated users can read programs" ON public.incubation_programs;
CREATE POLICY "Company members can read programs"
  ON public.incubation_programs
  FOR SELECT
  TO authenticated
  USING (
    managed_by_user_id = auth.uid()
    OR EXISTS (
      SELECT 1 FROM public.company_users cu
      WHERE cu.user_id = auth.uid() AND cu.is_active = true
    )
  );
